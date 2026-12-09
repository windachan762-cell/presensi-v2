import type { Metadata, Viewport } from "next";
import "./globals.css";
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
        <NavProgress />
        <PenjagaSesi />
        <PopupHasilGlobal />
        {children}
      </body>
    </html>
  );
}
