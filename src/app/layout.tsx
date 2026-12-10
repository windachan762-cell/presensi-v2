import type { Metadata, Viewport } from "next";
import "./globals.css";
/* Sesudah globals.css: judul halaman tampil utuh (tanpa ellipsis). */
import "./judul-utuh.css";
import { CSS_KRITIS } from "./css-kritis";
import GerbangMuat from "../components/GerbangMuat";
import NavProgress from "../components/NavProgress";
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
        <GerbangMuat />
        <NavProgress />
        <PenjagaSesi />
        <PopupHasilGlobal />
        {children}
      </body>
    </html>
  );
}
