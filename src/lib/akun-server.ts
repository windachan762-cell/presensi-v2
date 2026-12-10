/* Snapshot akun dari SERVER (pengerasan keamanan total 2026-12-10).

   Sebelumnya dummy.ts menyelesaikan "akun yang sedang masuk" dari
   daftar akun bawaan lokal — lengkap dengan sandi benih — dan
   halaman yang dibuka TANPA sesi jatuh ke akun pemilik/guru dummy
   (akar tembusnya halaman admin di jendela incognito). Kini
   identitas sesi hidup dari snapshot yang ditulis GerbangRute &
   alur masuk dari respons server (email/nama/peran/nip — TANPA
   rahasia apa pun): dummy.ts membaca snapshot ini, bukan daftar
   benih, dan halaman terproteksi tidak pernah dirender sebelum
   gerbang memvalidasi token ke server. */

export const KUNCI_AKUN_SERVER = "presensi-v2:akun-server";

export interface SnapshotAkunServer {
  email: string;
  nama: string;
  peran: string;
  nip: string;
}

export function simpanSnapshotAkunServer(akun: SnapshotAkunServer): void {
  try {
    window.localStorage.setItem(KUNCI_AKUN_SERVER, JSON.stringify(akun));
  } catch {
    /* mode privat dsb. — abaikan */
  }
}

export function bacaSnapshotAkunServer(): SnapshotAkunServer | null {
  try {
    const mentah =
      window.localStorage.getItem(KUNCI_AKUN_SERVER) ??
      window.sessionStorage.getItem(KUNCI_AKUN_SERVER);
    if (!mentah) return null;
    const p = JSON.parse(mentah) as Partial<SnapshotAkunServer>;
    if (typeof p.email !== "string" || !p.email) return null;
    return {
      email: p.email,
      nama: typeof p.nama === "string" ? p.nama : "",
      peran: typeof p.peran === "string" ? p.peran : "guru",
      nip: typeof p.nip === "string" ? p.nip : "",
    };
  } catch {
    return null;
  }
}

export function hapusSnapshotAkunServer(): void {
  try {
    window.localStorage.removeItem(KUNCI_AKUN_SERVER);
  } catch {
    /* abaikan */
  }
  try {
    window.sessionStorage.removeItem(KUNCI_AKUN_SERVER);
  } catch {
    /* abaikan */
  }
}

/** Peran sesi dari SNAPSHOT SERVER (ditulis GerbangRute/alur masuk
    dari respons validasi server) — sumber kebenaran gerbang UI
    peran (switch mode, menu pemilik, dsb.) untuk SEMUA akun,
    termasuk admin yang baru dibuat. Kunci lama "akun-aktif" hanya
    cadangan sebelum snapshot ada; jangan gerbangi UI peran dari
    daftar akun lokal. */
export function peranSesiServer(): string | null {
  const snap = bacaSnapshotAkunServer();
  if (snap?.peran?.trim()) return snap.peran.trim();
  try {
    const mentah = window.localStorage.getItem("presensi-v2:akun-aktif");
    if (!mentah) return null;
    const sesi = JSON.parse(mentah) as { peran?: string };
    return sesi.peran?.trim() ? sesi.peran.trim() : null;
  } catch {
    return null;
  }
}

/** Email sesi dari snapshot server (cadangan: kunci lama). */
export function emailSesiServer(): string | null {
  const snap = bacaSnapshotAkunServer();
  if (snap?.email?.trim()) return snap.email.trim();
  try {
    const mentah = window.localStorage.getItem("presensi-v2:akun-aktif");
    if (!mentah) return null;
    const sesi = JSON.parse(mentah) as { email?: string };
    return sesi.email?.trim() ? sesi.email.trim() : null;
  } catch {
    return null;
  }
}
