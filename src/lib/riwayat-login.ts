// Riwayat Login Presensi V2 (tahap frontend, localStorage perangkat).
// Setiap akun menyimpan maksimal 5 entri terbaru; entri berumur lebih
// dari 60 hari dibersihkan saat dibaca/ditulis. Info perangkat hanya
// berasal dari userAgent peramban — alamat IP/lokasi TIDAK tersedia
// di tahap frontend dan tidak dikarang.

export const KUNCI_RIWAYAT_LOGIN = "presensi-v2:riwayat-login";
export const MAKS_RIWAYAT_LOGIN = 5;
export const LAMA_RIWAYAT_HARI = 60;

export type JenisRiwayatLogin = "masuk" | "keluar" | "keluar-perangkat-lain";

export interface EntriRiwayatLogin {
  email: string;
  nama: string;
  peran: string;
  /** Waktu peristiwa (ISO). */
  pada: string;
  jenis: JenisRiwayatLogin;
  /** Label perangkat dari userAgent, mis. "Android · Chrome". */
  labelPerangkat: string;
  /** True bila sesi masuk memakai centang "Ingat saya" (60 hari). */
  ingatSaya: boolean;
}

type PetaRiwayat = Record<string, EntriRiwayatLogin[]>;

function bacaPeta(): PetaRiwayat {
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_RIWAYAT_LOGIN);
    if (!mentah) return {};
    const peta = JSON.parse(mentah) as PetaRiwayat;
    return peta && typeof peta === "object" ? peta : {};
  } catch {
    return {};
  }
}

function simpanPeta(peta: PetaRiwayat) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_RIWAYAT_LOGIN, JSON.stringify(peta));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

function batasBawah(): number {
  return Date.now() - LAMA_RIWAYAT_HARI * 24 * 60 * 60 * 1000;
}

/** Saring entri: buang yang lebih tua dari 60 hari, urut terbaru dulu, maks 5. */
function saringEntri(entri: EntriRiwayatLogin[]): EntriRiwayatLogin[] {
  const bawah = batasBawah();
  return entri
    .filter((e) => {
      const t = Date.parse(e.pada);
      return !Number.isNaN(t) && t >= bawah;
    })
    .sort((a, b) => Date.parse(b.pada) - Date.parse(a.pada))
    .slice(0, MAKS_RIWAYAT_LOGIN);
}

/** Catat satu peristiwa login untuk sebuah akun. */
export function catatRiwayatLogin(entri: EntriRiwayatLogin): void {
  const kunci = entri.email.trim().toLowerCase();
  if (!kunci) return;
  const peta = bacaPeta();
  peta[kunci] = saringEntri([entri, ...(peta[kunci] ?? [])]);
  simpanPeta(peta);
}

/** Riwayat milik satu akun (maks 5, terbaru dulu, sudah dibersihkan). */
export function bacaRiwayatLogin(email: string): EntriRiwayatLogin[] {
  const kunci = email.trim().toLowerCase();
  if (!kunci) return [];
  const peta = bacaPeta();
  const bersih = saringEntri(peta[kunci] ?? []);
  if (bersih.length !== (peta[kunci] ?? []).length) {
    peta[kunci] = bersih;
    simpanPeta(peta);
  }
  return bersih;
}

export interface RiwayatPerAkun {
  email: string;
  nama: string;
  peran: string;
  entri: EntriRiwayatLogin[];
}

/** Semua akun yang punya riwayat, untuk tampilan Admin Sekolah. */
export function bacaSemuaRiwayatLogin(): RiwayatPerAkun[] {
  const peta = bacaPeta();
  const hasil: RiwayatPerAkun[] = [];
  let berubah = false;
  for (const kunci of Object.keys(peta)) {
    const bersih = saringEntri(peta[kunci] ?? []);
    if (bersih.length !== (peta[kunci] ?? []).length) {
      peta[kunci] = bersih;
      berubah = true;
    }
    if (bersih.length === 0) continue;
    hasil.push({
      email: bersih[0].email,
      nama: bersih[0].nama,
      peran: bersih[0].peran,
      entri: bersih,
    });
  }
  if (berubah) simpanPeta(peta);
  // Akun dengan aktivitas terbaru tampil lebih dulu.
  hasil.sort(
    (a, b) => Date.parse(b.entri[0].pada) - Date.parse(a.entri[0].pada),
  );
  return hasil;
}

/** "Selasa, 8 Des 2026 · 22.15 WIB" — selalu zona Asia/Jakarta. */
export function formatWaktuWib(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  try {
    const fmt = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const bagian = new Map(
      fmt.formatToParts(d).map((p) => [p.type, p.value] as const),
    );
    const jam = (bagian.get("hour") ?? "").replace(/\D/g, "");
    const menit = bagian.get("minute") ?? "";
    return `${bagian.get("weekday") ?? ""}, ${bagian.get("day") ?? ""} ${bagian.get("month") ?? ""} ${bagian.get("year") ?? ""} · ${jam.padStart(2, "0")}.${menit} WIB`;
  } catch {
    return d.toLocaleString("id-ID");
  }
}
