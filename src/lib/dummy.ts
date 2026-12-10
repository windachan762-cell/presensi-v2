// AKUN DUMMY — hanya untuk testing login di tahap frontend.
// Bukan backend/database: kredensial ini dicek di sisi klien saja
// dan WAJIB diganti dengan autentikasi backend sungguhan nanti.
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
} from "./admin-data";
import { bacaSnapshotAkunServer } from "./akun-server";
export const AKUN_DUMMY = {
  nama: "Nabila Windasari, S.Pd.",
  nip: "198504122010011002",
  email: "nabila@ypp.sch.id",
  kataSandi: "dummy123",
  peran: "guru",
} as const;

// AKUN DUMMY ADMIN PEMILIK — akun utama pemilik panel Admin Sekolah.
export const AKUN_ADMIN = {
  nama: "Admin Utama",
  email: "admin@ypp.sch.id",
  kataSandi: "admin123",
  peran: "pemilik",
} as const;

// AKUN DUMMY ADMIN BIASA — staf admin tanpa hak mengelola akun admin.
export const AKUN_ADMIN_BIASA = {
  nama: "Staf Admin",
  email: "staf@ypp.sch.id",
  kataSandi: "staf123",
  peran: "admin",
} as const;

/* ---------- Kredensial efektif (override ganti email/sandi) ---------- */
// Perubahan email/sandi yang dilakukan dari panel disimpan sebagai
// override di localStorage dan langsung berlaku pada login berikutnya.
// Kunci peta = email ASLI akun dummy; nilai = email/sandi pengganti.
export const KUNCI_KREDENSIAL_UBAH = "presensi-v2:kredensial-ubah";

export type OverrideKredensial = {
  emailBaru?: string;
  sandiBaru?: string;
  /** ISO waktu sandi terakhir diubah lewat override ini (F8) — dasar
      teks "Terakhir diubah …" di halaman Keamanan; tanpa catatan ini
      halaman menampilkan teks netral, BUKAN klaim karangan. */
  sandiDiubahPada?: string;
};
export type PetaKredensialUbah = Record<string, OverrideKredensial>;

export type AkunDummy = {
  nama: string;
  nip?: string;
  email: string;
  /** Email asli akun (sebelum override) — kunci peta override. */
  emailAsli: string;
  kataSandi: string;
  peran: string;
};

const AKUN_DASAR: AkunDummy[] = [
  { ...AKUN_DUMMY, emailAsli: AKUN_DUMMY.email },
  { ...AKUN_ADMIN, emailAsli: AKUN_ADMIN.email },
  { ...AKUN_ADMIN_BIASA, emailAsli: AKUN_ADMIN_BIASA.email },
];

export function bacaKredensialUbah(): PetaKredensialUbah {
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_KREDENSIAL_UBAH);
    if (!mentah) return {};
    const peta = JSON.parse(mentah) as PetaKredensialUbah;
    if (!peta || typeof peta !== "object" || Array.isArray(peta)) return {};
    const hasil: PetaKredensialUbah = {};
    for (const [kunci, o] of Object.entries(peta)) {
      if (o && typeof o === "object" && !Array.isArray(o)) hasil[kunci] = o;
    }
    return hasil;
  } catch {
    return {};
  }
}

export function simpanKredensialUbah(
  emailAkun: string,
  ubah: OverrideKredensial,
): void {
  if (typeof window === "undefined") return;
  try {
    const peta = bacaKredensialUbah();
    const kunci = emailAkun.trim().toLowerCase();
    peta[kunci] = { ...(peta[kunci] ?? {}), ...ubah };
    // Setiap penulisan sandi baru mencatat waktunya (F8).
    if (ubah.sandiBaru) {
      peta[kunci].sandiDiubahPada = new Date().toISOString();
    }
    window.localStorage.setItem(KUNCI_KREDENSIAL_UBAH, JSON.stringify(peta));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

/**
 * Waktu sandi akun terakhir diubah (ISO), dari catatan override
 * kredensial akun itu; null bila belum pernah ada perubahan tercatat
 * (halaman Keamanan menampilkan "Belum ada catatan perubahan").
 */
export function bacaSandiDiubahPada(emailAsli: string): string | null {
  const o = bacaKredensialUbah()[emailAsli.trim().toLowerCase()];
  return o?.sandiDiubahPada ?? null;
}

/** Terapkan override ganti email/sandi pada satu akun. */
function terapkanOverride(
  akun: AkunDummy,
  peta: PetaKredensialUbah,
): AkunDummy {
  const o = peta[akun.emailAsli.toLowerCase()];
  if (!o) return akun;
  return {
    ...akun,
    email:
      typeof o.emailBaru === "string" && o.emailBaru.trim()
        ? o.emailBaru.trim()
        : akun.email,
    kataSandi:
      typeof o.sandiBaru === "string" && o.sandiBaru
        ? o.sandiBaru
        : akun.kataSandi,
  };
}

/**
 * Akun login dari DATASET guru (halaman Data Guru admin).
 *
 * Perbaikan bug yang dilaporkan user 2026-12-10: guru yang baru
 * ditambahkan admin TIDAK bisa masuk — selalu "NIP/Email atau kata
 * sandi salah" padahal benar — karena pencocokan login sebelumnya
 * hanya mengenal 3 akun dummy; record dataset tidak pernah menjadi
 * akun. Kini dataset ikut diselesaikan menjadi akun:
 * - hanya guru berstatus AKTIF yang punya email DAN sandi akun
 *   (field `sandiAwal` pada dataset) — guru nonaktif tidak menjadi
 *   akun sama sekali, sehingga loginnya ditolak dengan pesan umum
 *   yang sama seperti sandi salah;
 * - `emailAsli` = email dataset, menjadi kunci override
 *   kredensial-ubah (sandi sementara hasil ACC lupa/reset sandi dan
 *   sandi baru hasil ACC ubah sandi berlaku lewat mekanisme itu);
 * - peran selalu "guru"; NIP kosong → akun tanpa NIP (masuk lewat
 *   email saja — NIP memang boleh kosong sejak perbaikan yang sama).
 */
export function akunDariDatasetGuru(): AkunDummy[] {
  const dataset = gabungGuru(
    bacaGuruTambahan(),
    bacaGuruEdit(),
    bacaGuruTerhapus(),
  );
  const hasil: AkunDummy[] = [];
  for (const g of dataset) {
    const email = (g.email ?? "").trim();
    const sandi = g.sandiAwal ?? "";
    if (!email || !sandi.trim()) continue;
    if (g.aktif === false) continue;
    const nip = (g.nip ?? "").trim();
    hasil.push({
      nama: g.nama,
      nip: nip ? nip : undefined,
      email,
      emailAsli: email,
      kataSandi: sandi,
      peran: "guru",
    });
  }
  return hasil;
}

/**
 * SEMUA akun yang bisa masuk: akun dummy + akun dataset guru, dengan
 * override ganti email/sandi diterapkan di atas semuanya. Untuk email
 * yang sama akun dummy menang atas dataset — record dataset milik
 * guru dummy (mis. Nabila) adalah orang yang sama dengan akun dummy.
 */
export function akunEfektif(): AkunDummy[] {
  const peta = bacaKredensialUbah();
  const dasar = AKUN_DASAR.map((akun) => terapkanOverride(akun, peta));
  const emailDummy = new Set<string>([
    ...AKUN_DASAR.map((a) => a.emailAsli.toLowerCase()),
    ...dasar.map((a) => a.email.toLowerCase()),
  ]);
  const hasil = [...dasar];
  for (const akunMentah of akunDariDatasetGuru()) {
    if (emailDummy.has(akunMentah.emailAsli.toLowerCase())) continue;
    const akun = terapkanOverride(akunMentah, peta);
    const kunci = akun.email.toLowerCase();
    if (hasil.some((a) => a.email.toLowerCase() === kunci)) continue;
    hasil.push(akun);
  }
  return hasil;
}

/** Cari akun efektif berdasarkan email efektifnya (tidak peka huruf). */
export function cariAkun(email: string): AkunDummy | undefined {
  const target = email.trim().toLowerCase();
  if (!target) return undefined;
  return akunEfektif().find((a) => a.email.toLowerCase() === target);
}

/** Akun bila pasangan email + sandi cocok dengan kredensial efektif. */
export function cocokkanLogin(
  email: string,
  sandi: string,
): AkunDummy | undefined {
  const akun = cariAkun(email);
  if (!akun || akun.kataSandi !== sandi) return undefined;
  return akun;
}

/* ---------- Profil tunggal akun yang sedang login ---------- */
// SEMUA tampilan & record yang mewakili "saya / pengguna ini" WAJIB
// mengambil identitas dari sini — jangan mengetik nama pribadi di
// halaman. Sumbernya: sesi tersimpan ("presensi-v2:akun-aktif",
// kunci yang sama dengan lib/sesi-login.ts) dicocokkan ke akunEfektif.

const KUNCI_AKUN_AKTIF_PROFIL = "presensi-v2:akun-aktif";

/* Sentinel sandi untuk wajah akun yang identitasnya datang dari
   snapshot server: TIDAK akan pernah cocok dengan masukan apa pun,
   sehingga jalur verifikasi lokal lama selalu gagal tertutup dan
   semua aksi keamanan sungguhan dinilai server (Tahap B). */
const SANDI_SERVER_SENTINEL = " server-tanpa-sandi-lokal ";

function akunDariSnapshot(): AkunDummy | null {
  const s = bacaSnapshotAkunServer();
  if (!s) return null;
  return {
    nama: s.nama || s.email,
    nip: s.nip ? s.nip : undefined,
    email: s.email,
    emailAsli: s.email,
    kataSandi: SANDI_SERVER_SENTINEL,
    peran:
      s.peran === "pemilik"
        ? "pemilik"
        : s.peran === "admin"
          ? "admin"
          : "guru",
  };
}

/** Akun efektif milik sesi yang sedang login; null bila tak ada sesi. */
export function akunLoginAktif(): AkunDummy | null {
  if (typeof window === "undefined") return null;
  /* Pengerasan total 2026-12-10: identitas sesi yang sah datang
     dari SNAPSHOT SERVER (ditulis GerbangRute/alur masuk dari
     respons server) — didahulukan dari daftar benih lokal.
     Fallback lama (akun-aktif → daftar lokal) hanya berjalan di
     halaman publik sebelum gerbang menulis snapshot. */
  const snap = akunDariSnapshot();
  if (snap) return snap;
  try {
    const mentah = window.localStorage.getItem(KUNCI_AKUN_AKTIF_PROFIL);
    if (!mentah) return null;
    const sesi = JSON.parse(mentah) as { email?: string };
    if (!sesi.email?.trim()) return null;
    return cariAkun(sesi.email) ?? null;
  } catch {
    return null;
  }
}

/** Profil guru yang sedang login (bawaan: akun guru dummy). */
export function profilGuruLogin(): AkunDummy {
  const akun = akunLoginAktif();
  if (akun && akun.peran === "guru") return akun;
  /* Wajah guru pasangan benih — identitas saja; sandi sentinel
     (bukan lagi sandi benih mentah). */
  return {
    ...AKUN_DUMMY,
    emailAsli: AKUN_DUMMY.email,
    kataSandi: SANDI_SERVER_SENTINEL,
  };
}

/* ---------- Verifikasi sandi untuk AKSI KEAMANAN (Bagian C) ----------
   Perbaikan bug 2026-12-10: modal nonaktifkan 2FA dan halaman ubah
   sandi guru dulu membandingkan sandi masukan dengan AKUN_DUMMY
   mentah (sandi akun guru bawaan) — pemilik yang masuk sebagai
   admin lalu beralih ke mode guru ditolak "sandi salah" padahal
   memasukkan sandi adminnya yang BENAR, dan override ganti sandi
   pun diabaikan. SEMUA pemeriksaan sandi aksi keamanan kini wajib
   lewat resolusi di bawah: akun SESI yang berjalan + kredensial
   EFEKTIF (override diterapkan) — persis resolusi yang dipakai
   login (cocokkanLogin). */

/** Akun pasangan dua-wajah dari satu akun efektif: akun guru dummy
    dan akun pemilik adalah dua wajah orang yang sama (model yang
    sama seperti foto profil di lib/profil-akun). Akun lain (staf)
    tidak punya pasangan → null. */
export function akunPasangan(akun: AkunDummy): AkunDummy | null {
  const target =
    akun.emailAsli === AKUN_DUMMY.email
      ? AKUN_ADMIN.email
      : akun.emailAsli === AKUN_ADMIN.email
        ? AKUN_DUMMY.email
        : null;
  if (!target) return null;
  return akunEfektif().find((a) => a.emailAsli === target) ?? null;
}

/** Akun yang identitasnya dipakai aksi keamanan yang sedang berjalan:
    akun sesi efektif; tanpa sesi → akun guru bawaan EFEKTIF
    (override tetap diterapkan; konvensi akses langsung aplikasi). */
export function akunUntukAksiKeamanan(): AkunDummy {
  return (
    akunLoginAktif() ??
    cariAkun(AKUN_DUMMY.email) ?? { ...AKUN_DUMMY, emailAsli: AKUN_DUMMY.email }
  );
}

/**
 * Verifikasi kata sandi untuk aksi keamanan terhadap akun yang
 * sedang berjalan (kredensial efektif, override termasuk).
 * `terimaPasangan` = true HANYA untuk keadaan bersama milik orang
 * yang sama pada kedua wajah (keadaan 2FA disimpan per ORANG di
 * lib/totp dan dibagikan kedua wajah) — sandi efektif wajah
 * pasangan pun diterima. Untuk mengganti sandi akun, JANGAN pakai opsi ini:
 * sandi yang diverifikasi harus sandi akun itu sendiri.
 */
export function verifikasiSandiBerjalan(
  sandi: string,
  terimaPasangan = false,
): boolean {
  const akun = akunUntukAksiKeamanan();
  if (sandi === akun.kataSandi) return true;
  if (terimaPasangan) {
    const pasangan = akunPasangan(akun);
    if (pasangan && sandi === pasangan.kataSandi) return true;
  }
  return false;
}

/** Peran efektif sesi yang berjalan (dari akun sesi efektif);
    null bila tidak ada sesi yang cocok. */
export function peranSesiBerjalan(): string | null {
  return akunLoginAktif()?.peran ?? null;
}

/** true bila sesi berjalan adalah admin/pemilik (punya hak switch
    mode) — penentu alur langsung vs alur pengajuan di sisi guru. */
export function sesiPunyaHakAdmin(): boolean {
  const peran = peranSesiBerjalan();
  return peran === "admin" || peran === "pemilik";
}

/** Profil admin/pemilik yang sedang login (bawaan: akun pemilik). */
export function profilAdminLogin(): AkunDummy {
  const akun = akunLoginAktif();
  if (akun && akun.peran !== "guru") return akun;
  /* Wajah pemilik pasangan benih — identitas saja; sandi sentinel
     (bukan lagi sandi benih mentah). Di halaman terproteksi jalur
     ini tak terjangkau tanpa sesi sah (GerbangRute). */
  return {
    ...AKUN_ADMIN,
    emailAsli: AKUN_ADMIN.email,
    kataSandi: SANDI_SERVER_SENTINEL,
  };
}
