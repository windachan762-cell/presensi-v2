import type { Metadata, Viewport } from "next";
import "./globals.css";
/* Kelanjutan globals.css (dibelah dua berkas 2026-12-10, Migrasi
   Tahap A, karena batas ukuran unggah deployment; konkatenasi kedua
   berkas identik dengan globals.css lama, urutan kaskade sama). */
import "./globals-lanjutan.css";
/* Sesudah globals.css: judul halaman tampil utuh (tanpa ellipsis). */
import "./judul-utuh.css";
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
    <html lang="id">
      <body>
        {/* CSS kritis sebaris + gerbang layar muat (perbaikan FOUC
            muat dingin): cat pertama sudah bergaya penuh walau
            globals.css belum tiba; gerbang bermerek menutupinya dan
            terangkat mulus sesudah window load / batas aman. */}
        <style dangerouslySetInnerHTML={{ __html: CSS_KRITIS }} />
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
