import type { Metadata, Viewport } from "next";
import "./globals.css";
/* Kelanjutan globals.css (dibelah dua berkas 2026-12-10, Migrasi
   Tahap A, karena batas ukuran unggah deployment; konkatenasi kedua
   berkas identik dengan globals.css lama, urutan kaskade sama). */
import "./globals-lanjutan.css";
/* Sesudah globals.css: judul halaman tampil utuh (tanpa ellipsis). */
import "./judul-utuh.css";
/* SEMUA CSS rute + komponen dimuat di layout akar (perbaikan kilatan
   tanpa gaya saat pindah navigasi, laporan user 2026-12-12): dulu
   CSS khusus rute (admin.css, data.css, gaji.css, dst.) baru dimuat
   sebagai chunk terpisah saat halaman tujuan dirender — terbukti
   kartu Data Guru sempat tampil display:block tanpa gaya lalu
   melompat jadi flex sesudah chunk CSS-nya tiba, terutama di
   jaringan lambat/APK. Dengan dimuat di sini, seluruh gaya sudah
   ada sejak muat pertama (render-blocking, tertutup gerbang muat)
   dan navigasi SPA tidak pernah melukis frame tanpa gaya.
   Impor CSS yang sama di tiap page tetap ada dan didedupe Next.
   Tidak ada selektor yang bentrok antar berkas rute (diaudit). */
import "./admin/admin.css";
import "./admin/lain.css";
import "./admin/beranda.css";
import "./admin/verifikasi.css";
import "./admin/data/data.css";
import "./admin/gaji/gaji.css";
import "./admin/honor/honor.css";
import "./admin/jadwal-guru/jadwal-guru.css";
import "./admin/keamanan/keamanan.css";
import "./admin/kelola-admin/kelola.css";
import "./admin/pengajuan-sandi/pengajuan-sandi.css";
import "./admin/riwayat/riwayat.css";
import "./beranda/beranda-sesi.css";
import "./izin/izin-pengganti.css";
import "./presensi/presensi-sesi.css";
import "../components/kartu-ditunjuk.css";
import "../components/kartu-lokasi.css";
import "../components/loading-screen.css";
import "../components/logo-sekolah.css";
import "../components/mode-switch.css";
import "../components/nav-progress.css";
import "../components/notif.css";
import "../components/pdf-viewer.css";
import "../components/peninjau-rekap.css";
import "../components/potong-foto.css";
import "../components/preferensi-notifikasi.css";
import "../components/riwayat-login.css";
import "../components/turnstile.css";
import { CSS_KRITIS } from "./css-kritis";
import GerbangMuat from "../components/GerbangMuat";
import GerbangRute from "../components/GerbangRute";
import { FaviconLogoSekolah } from "../components/LogoSekolah";
import NavProgress from "../components/NavProgress";
import PenjagaChunk from "../components/PenjagaChunk";
import PenjagaChunkSebaris from "../components/PenjagaChunkSebaris";
import PenjagaSesi from "../components/PenjagaSesi";
import PopupHasilGlobal from "../components/PopupHasilGlobal";

export const metadata: Metadata = {
  title: "Presensi & Gaji Guru — YPP Iqomatur Risalah",
  description: "Sistem Informasi Presensi & Gaji Guru YPP Iqomatur Risalah",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a5f45",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" style={{ background: "#f4f8f6" }}>
      <head>
        {/* CSS kritis sebaris di <head> (bukan <body>): gaya dasar
            sudah berlaku sebelum body dilukis pertama kali, jadi
            tidak ada frame polos walau berkas CSS utama belum tiba. */}
        <style dangerouslySetInnerHTML={{ __html: CSS_KRITIS }} />
      </head>
      <body
        style={{
          background:
            "radial-gradient(120% 55% at 88% 0%, rgba(206,238,226,.85) 0%, rgba(206,238,226,0) 55%), radial-gradient(75% 45% at 0% 100%, rgba(247,240,224,.8) 0%, rgba(247,240,224,0) 55%), linear-gradient(180deg,#f4f8f6 0%,#f7f8f6 100%)",
        }}
      >
        {/* Gerbang layar muat bermerek menutupi muat dingin dan
            terangkat begitu CSS siap (lihat GerbangMuat). */}
        {/* Penjaga chunk basi lapis awal: skrip sebaris sebelum
            chunk mana pun — sesi terbuka saat deploy pulih sendiri. */}
        <PenjagaChunkSebaris />
        <GerbangMuat />
        {/* Favicon situs mengikuti logo sekolah yang diatur admin. */}
        <FaviconLogoSekolah />
        <NavProgress />
        <PenjagaChunk />
        <PenjagaSesi />
        <PopupHasilGlobal />
        {/* Gerbang rute: halaman terproteksi tidak dirender sebelum
            sesi divalidasi server (pengerasan total 2026-12-10). */}
        <GerbangRute>{children}</GerbangRute>
      </body>
    </html>
  );
}
