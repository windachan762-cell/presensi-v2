/* Kode Pemulihan — nama di layar masuk untuk "Kode Cadangan" di
   Pengaturan → Kode Cadangan. Satu kode hanya berlaku satu kali:
   kode yang berhasil dipakai untuk masuk langsung hangus.

   Penyimpanan per akun (email efektif) di satu kunci peta:
   "presensi-v2:kode-pemulihan" = { "<email>": { kode: [...] } }.
   Kode lama guru yang tersimpan di kunci tunggal lama
   "presensi-v2:kode-cadangan" (lib/pengaturan.ts) dimigrasikan ke
   catatan akun guru saat pertama kali dibaca — isinya tidak diubah.

   Logika cocok/hangus ditulis murni (tanpa DOM) agar bisa diuji
   langsung dengan Node; lapisan penyimpanan menerima objek
   penyimpanan apa pun yang punya getItem/setItem. */

import { AKUN_DUMMY } from "./dummy";
import { KODE_CADANGAN_BAWAAN, KUNCI_KODE_CADANGAN } from "./pengaturan";

export const KUNCI_KODE_PEMULIHAN = "presensi-v2:kode-pemulihan";

/** Batas tebakan per putaran login — dipakai bersama oleh kode
    autentikator (OTP) dan kode pemulihan di layar masuk. */
export const MAKS_PERCOBAAN_VERIFIKASI = 5;

export interface EntriKodePemulihan {
  kode: string;
  terpakai: boolean;
}

export interface CatatanKodePemulihan {
  kode: EntriKodePemulihan[];
}

export type AlasanGagalPemulihan = "belum-ada" | "habis" | "salah";

export type HasilVerifikasiPemulihan =
  | { ok: true; catatan: CatatanKodePemulihan; sisa: number }
  | { ok: false; alasan: AlasanGagalPemulihan };

export interface PenyimpananKode {
  getItem(kunci: string): string | null;
  setItem(kunci: string, nilai: string): void;
}

/* ---------- Logika murni ---------- */

/** Inti perbandingan kode: hanya huruf/angka, huruf besar — tanda
    hubung, spasi, dan besar/kecil huruf diabaikan. */
export function intiKode(kode: string): string {
  return kode.replace(/[^a-z0-9]/gi, "").toUpperCase();
}

/** Bentuk rapi kode untuk ditampilkan/disimpan: 8 karakter menjadi
    "####-####"; selain itu kembalikan intinya apa adanya. */
export function normalisasiKodePemulihan(masukan: string): string {
  const inti = intiKode(masukan);
  if (inti.length === 8) return `${inti.slice(0, 4)}-${inti.slice(4)}`;
  return inti;
}

/** Catatan baru dari daftar kode mentah (semua belum terpakai). */
export function buatCatatanKodePemulihan(
  daftar: string[],
): CatatanKodePemulihan {
  return {
    kode: daftar.map((k) => ({
      kode: normalisasiKodePemulihan(k),
      terpakai: false,
    })),
  };
}

/** Jumlah kode yang masih bisa dipakai dari satu catatan. */
export function sisaKodePemulihan(
  catatan: CatatanKodePemulihan | null,
): number {
  if (!catatan) return 0;
  return catatan.kode.filter((e) => !e.terpakai).length;
}

/**
 * Verifikasi satu kode pemulihan terhadap catatan akun.
 * - catatan null            -> "belum-ada" (akun belum membuat kode)
 * - semua kode sudah hangus -> "habis"
 * - kode cocok & tersedia   -> ok + catatan BARU (kode itu kini
 *   terpakai) + sisa kode setelah pemakaian
 * - selain itu              -> "salah"
 * Fungsi ini murni: catatan asal tidak diubah.
 */
export function verifikasiKodePemulihan(
  catatan: CatatanKodePemulihan | null,
  masukan: string,
): HasilVerifikasiPemulihan {
  if (!catatan) return { ok: false, alasan: "belum-ada" };
  if (sisaKodePemulihan(catatan) === 0) return { ok: false, alasan: "habis" };
  const target = intiKode(masukan);
  if (!target) return { ok: false, alasan: "salah" };
  const idx = catatan.kode.findIndex(
    (e) => !e.terpakai && intiKode(e.kode) === target,
  );
  if (idx < 0) return { ok: false, alasan: "salah" };
  const baru: CatatanKodePemulihan = {
    kode: catatan.kode.map((e, i) =>
      i === idx ? { ...e, terpakai: true } : e,
    ),
  };
  return { ok: true, catatan: baru, sisa: sisaKodePemulihan(baru) };
}

/** Penghitung percobaan bersama layar masuk: satu kegagalan (OTP
    atau kode pemulihan) mengurangi sisa; putaran habis pada 0. */
export function sisaSetelahGagal(sisa: number): {
  sisa: number;
  putaranHabis: boolean;
} {
  const berikut = Math.max(0, sisa - 1);
  return { sisa: berikut, putaranHabis: berikut <= 0 };
}

/* ---------- Lapisan penyimpanan ---------- */

function penyimpananBrowser(): PenyimpananKode | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function kunciEmail(email: string): string {
  return email.trim().toLowerCase();
}

function catatanSehat(data: unknown): CatatanKodePemulihan | null {
  if (!data || typeof data !== "object") return null;
  const mentah = (data as { kode?: unknown }).kode;
  if (!Array.isArray(mentah)) return null;
  const kode: EntriKodePemulihan[] = [];
  for (const e of mentah) {
    if (
      e &&
      typeof e === "object" &&
      typeof (e as EntriKodePemulihan).kode === "string"
    ) {
      kode.push({
        kode: (e as EntriKodePemulihan).kode,
        terpakai: (e as EntriKodePemulihan).terpakai === true,
      });
    }
  }
  return kode.length > 0 ? { kode } : null;
}

function bacaPeta(
  simpan: PenyimpananKode,
): Record<string, CatatanKodePemulihan> {
  try {
    const mentah = simpan.getItem(KUNCI_KODE_PEMULIHAN);
    if (!mentah) return {};
    const data = JSON.parse(mentah) as Record<string, unknown>;
    const peta: Record<string, CatatanKodePemulihan> = {};
    for (const [email, nilai] of Object.entries(data ?? {})) {
      const sehat = catatanSehat(nilai);
      if (sehat) peta[email] = sehat;
    }
    return peta;
  } catch {
    return {};
  }
}

/** Simpan catatan satu akun ke peta penyimpanan. */
export function simpanCatatanKodePemulihan(
  email: string,
  catatan: CatatanKodePemulihan,
  penyimpanan?: PenyimpananKode,
): void {
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (!simpan) return;
  try {
    const peta = bacaPeta(simpan);
    peta[kunciEmail(email)] = catatan;
    simpan.setItem(KUNCI_KODE_PEMULIHAN, JSON.stringify(peta));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

/**
 * Baca catatan akun. Bila akun guru belum punya catatan tetapi kunci
 * lama "presensi-v2:kode-cadangan" berisi kode yang pernah dibuat
 * user, kode itu dimigrasikan apa adanya menjadi catatan akun guru.
 * Mengembalikan null bila akun memang belum punya kode pemulihan.
 */
export function bacaCatatanKodePemulihan(
  email: string,
  penyimpanan?: PenyimpananKode,
): CatatanKodePemulihan | null {
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (!simpan) return null;
  const kunci = kunciEmail(email);
  const peta = bacaPeta(simpan);
  if (peta[kunci]) return peta[kunci];

  // Migrasi kunci lama — hanya milik akun guru (kunci lama memang
  // hanya pernah dipakai halaman Pengaturan Guru).
  if (kunci === AKUN_DUMMY.email.toLowerCase()) {
    try {
      const mentah = simpan.getItem(KUNCI_KODE_CADANGAN);
      if (mentah) {
        const data = JSON.parse(mentah) as unknown;
        if (
          Array.isArray(data) &&
          data.length > 0 &&
          data.every((k) => typeof k === "string")
        ) {
          const catatan = buatCatatanKodePemulihan(data as string[]);
          simpanCatatanKodePemulihan(email, catatan, simpan);
          return catatan;
        }
      }
    } catch {
      /* abaikan — akun dianggap belum punya kode */
    }
  }
  return null;
}

/**
 * Baca catatan untuk halaman Pengaturan: bila belum ada, terbitkan
 * catatan dari kode bawaan yang memang ditampilkan halaman itu
 * (atau hasil migrasi kunci lama) dan simpan, supaya kode yang
 * terlihat pengguna selalu benar-benar berlaku di layar masuk.
 */
export function bacaAtauBuatCatatanKodePemulihan(
  email: string,
  penyimpanan?: PenyimpananKode,
): CatatanKodePemulihan {
  const ada = bacaCatatanKodePemulihan(email, penyimpanan);
  if (ada) return ada;
  const catatan = buatCatatanKodePemulihan(KODE_CADANGAN_BAWAAN);
  simpanCatatanKodePemulihan(email, catatan, penyimpanan);
  return catatan;
}

/**
 * Pakai satu kode pemulihan untuk masuk: verifikasi + hanguskan +
 * simpan dalam satu langkah. Mengembalikan hasil verifikasi yang
 * sama seperti verifikasiKodePemulihan().
 */
export function pakaiKodePemulihan(
  email: string,
  masukan: string,
  penyimpanan?: PenyimpananKode,
): HasilVerifikasiPemulihan {
  const simpan = penyimpanan ?? penyimpananBrowser();
  const catatan = bacaCatatanKodePemulihan(email, penyimpanan);
  const hasil = verifikasiKodePemulihan(catatan, masukan);
  if (hasil.ok && simpan) {
    simpanCatatanKodePemulihan(email, hasil.catatan, simpan);
  }
  return hasil;
}
