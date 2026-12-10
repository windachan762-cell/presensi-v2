/* Logo sekolah/yayasan sebagai SETELAN aplikasi — sumber tunggal.
   Berkas ini memisahkan TEGAS logo sekolah dari foto profil akun:
   logo hidup di setelan server "logo-sekolah" (tabel pengaturan,
   kunci "setelan:logo-sekolah") dengan cermin localStorage
   "presensi-v2:logo-sekolah"; foto profil hidup di tabel foto_profil
   per akun + kunci "presensi-v2:foto-profil:<email>". Tidak ada
   fungsi di sini yang menyentuh kunci/tabel foto profil, dan
   lib/profil-akun tidak pernah membaca kunci logo.

   Pembaca (termasuk halaman masuk TANPA sesi) mengambil logo lewat
   GET publik /api/db/logo-sekolah (pola yang sama dengan
   nama-sekolah): jawaban JSON berheader Cache-Control: no-store dan
   klien mengambilnya dengan cache "no-store", jadi logo adalah data
   URL sebaris — tidak ada berkas gambar ber-URL yang bisa tertahan
   cache peramban; logo baru selalu tampil pada muatan berikutnya.
   Penulis satu-satunya adalah kartu Logo admin (lewat
   simpanLogoSekolah di sini): tulis cermin + siarkan event +
   dorong setelan server lewat mesin setelan-klien yang sudah ada. */

import { dorongSetelan } from "./setelan-klien";

export const KUNCI_LOGO_SEKOLAH = "presensi-v2:logo-sekolah";
export const EVT_LOGO_SEKOLAH_BERUBAH = "presensi-v2:logo-sekolah-berubah";

function logoSah(v: unknown): v is string {
  return typeof v === "string" && v.startsWith("data:image/") && v.length <= 300_000;
}

/** Baca cermin perangkat secara sinkron; null bila admin belum
    pernah mengatur logo (pemanggil menampilkan ikon bawaan). */
export function bacaLogoSekolahCermin(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(KUNCI_LOGO_SEKOLAH);
    return logoSah(mentah) ? mentah : null;
  } catch {
    return null;
  }
}

/** Tulis cermin perangkat + siarkan perubahan ke permukaan terbuka. */
export function tulisLogoSekolahCermin(logo: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (logo) window.localStorage.setItem(KUNCI_LOGO_SEKOLAH, logo);
    else window.localStorage.removeItem(KUNCI_LOGO_SEKOLAH);
  } catch {
    /* abaikan */
  }
  try {
    window.dispatchEvent(new Event(EVT_LOGO_SEKOLAH_BERUBAH));
  } catch {
    /* abaikan */
  }
}

interface BalasanLogo {
  logo?: unknown;
  ok?: unknown;
}

/** Ambil logo dari server lewat jalur PUBLIK (tanpa sesi — dipakai
    halaman masuk & semua kepala halaman). Bila server punya logo
    yang berbeda dari cermin, cermin diperbarui & disiarkan. Server
    menjawab null (belum diatur) → cermin dibiarkan apa adanya
    (perangkat bisa menyimpan logo yang dorongannya masih tertahan;
    jangan dihapus dari jalur baca). Mengembalikan logo terbaik yang
    diketahui. */
export async function ambilLogoSekolahPublik(): Promise<string | null> {
  try {
    const r = await fetch("/api/db/logo-sekolah", { cache: "no-store" });
    if (r.ok) {
      const data = (await r.json()) as BalasanLogo;
      if (logoSah(data.logo) && data.logo !== bacaLogoSekolahCermin()) {
        tulisLogoSekolahCermin(data.logo);
      }
      if (logoSah(data.logo)) return data.logo;
    }
  } catch {
    /* abaikan — cermin tetap sumber cepat */
  }
  return bacaLogoSekolahCermin();
}

/** Simpan logo baru (jalur tulis admin satu-satunya): cermin +
    siaran + dorong ke setelan server "logo-sekolah". Dorongan
    memakai mesin setelan-klien (ditahan sampai tarikan perdana
    setelan ini sukses — kartu Logo selalu memicu tarikan itu saat
    terpasang, jadi pada praktiknya langsung terkirim). */
export function simpanLogoSekolah(dataUrl: string): void {
  if (!logoSah(dataUrl)) return;
  tulisLogoSekolahCermin(dataUrl);
  dorongSetelan("logo-sekolah", dataUrl);
}
