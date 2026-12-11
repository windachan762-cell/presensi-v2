/* MODE TAMPILAN (Guru/Admin) — SATU sumber kebenaran.

   Bug yang ditutup (laporan user 2026-12-11): pertama kali buka
   APK, switch menampilkan GURU tetapi halaman yang tampil Beranda
   Admin. Akarnya dua penentu yang tidak sepakat:
   - ModeSwitch membaca simpanan localStorage lebih dulu, pathname
     hanya cadangan;
   - pendaratan sesudah sesi dipulihkan/login selalu /admin untuk
     akun admin, mengabaikan simpanan itu.
   Akibatnya mode terakhir "guru" membuat switch hijau GURU di atas
   halaman Admin.

   Rancangan sekarang:
   - Mode yang SEDANG tampil ditentukan pathname halaman saat ini
     (modeDariPathname) — switch selalu mencerminkan halaman yang
     benar-benar terbuka, tidak pernah membaca simpanan.
   - Simpanan localStorage hanya mengingat mode terakhir untuk
     PENDARATAN berikutnya (buka aplikasi / login baru): admin yang
     terakhir di mode Guru mendarat Beranda Guru (switch GURU),
     terakhir Admin mendarat Beranda Admin (switch ADMIN). Tanpa
     simpanan, admin mendarat Admin (perilaku lama).
   - Simpanan ditulis dari satu pintu (simpanModeTampilan) oleh
     GerbangRute setiap halaman terproteksi admin/pemilik terbuka,
     oleh toggle switch, dan oleh ketuk notifikasi Admin — jadi
     simpanan selalu sama dengan halaman terakhir yang tampil. */

export type ModeTampilan = "guru" | "admin";

export const KUNCI_MODE_TAMPILAN = "presensi-v2:mode-tampilan";
export const EVENT_MODE_TAMPILAN = "presensi-v2:mode-tampilan-berubah";

/** Mode halaman yang sedang tampil, dari jalurnya. */
export function modeDariPathname(
  pathname: string | null | undefined,
): ModeTampilan {
  return pathname === "/admin" || (pathname ?? "").startsWith("/admin/")
    ? "admin"
    : "guru";
}

/** Mode terakhir yang dipilih/ditampilkan di perangkat ini. */
export function bacaModeTersimpan(): ModeTampilan | null {
  if (typeof window === "undefined") return null;
  try {
    const tersimpan = window.localStorage.getItem(KUNCI_MODE_TAMPILAN);
    if (tersimpan === "guru" || tersimpan === "admin") return tersimpan;
  } catch {
    /* abaikan */
  }
  return null;
}

/** Satu-satunya pintu menulis mode tersimpan. */
export function simpanModeTampilan(mode: ModeTampilan): void {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(KUNCI_MODE_TAMPILAN) === mode) return;
    window.localStorage.setItem(KUNCI_MODE_TAMPILAN, mode);
  } catch {
    /* abaikan */
  }
  try {
    window.dispatchEvent(
      new CustomEvent(EVENT_MODE_TAMPILAN, { detail: mode }),
    );
  } catch {
    /* abaikan */
  }
}

/** Tujuan pendaratan sesudah sesi dipulihkan / login berhasil:
    guru selalu Beranda Guru; admin/pemilik mengikuti mode terakhir
    di perangkat ini (bawaan Admin bila belum pernah memilih). */
export function tujuanPendaratan(peran: string): string {
  if (peran === "guru") return "/beranda";
  return bacaModeTersimpan() === "guru" ? "/beranda" : "/admin";
}
