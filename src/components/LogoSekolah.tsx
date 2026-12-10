"use client";

/* Logo sekolah dari setelan server (lib/logo-sekolah) untuk semua
   permukaan bermerek: kotak logo halaman masuk, kotak merek kepala
   halaman guru (b-brand-box), kotak logo kepala admin (a-logo), dan
   ikon judul halaman presensi/jadwal. Bila admin belum pernah
   mengatur logo, komponen menampilkan anaknya (ikon topi wisuda
   bawaan) — ikon itu cadangan, BUKAN logo yang tertanam permanen.
   Render awal memakai cermin perangkat, lalu satu ambilan publik
   (tanpa sesi) per muatan halaman menyegarkannya dari server;
   perubahan mengikuti event siaran, event storage antar-tab, dan
   fokus jendela — pola yang sama dengan komponen NamaSekolah. */

import { useEffect, useState, type ReactNode } from "react";
import {
  EVT_LOGO_SEKOLAH_BERUBAH,
  ambilLogoSekolahPublik,
  bacaLogoSekolahCermin,
} from "../lib/logo-sekolah";
import "./logo-sekolah.css";

let sudahAmbilServer = false;

export function useLogoSekolah(): string | null {
  const [logo, setLogo] = useState<string | null>(null);

  useEffect(() => {
    const segarkan = () => setLogo(bacaLogoSekolahCermin());
    segarkan();
    if (!sudahAmbilServer) {
      sudahAmbilServer = true;
      void ambilLogoSekolahPublik().then(segarkan);
    }
    window.addEventListener(EVT_LOGO_SEKOLAH_BERUBAH, segarkan);
    window.addEventListener("storage", segarkan);
    window.addEventListener("focus", segarkan);
    return () => {
      window.removeEventListener(EVT_LOGO_SEKOLAH_BERUBAH, segarkan);
      window.removeEventListener("storage", segarkan);
      window.removeEventListener("focus", segarkan);
    };
  }, []);

  return logo;
}

interface PropsLogoSekolah {
  /** Kelas gambar logo (bawaan: memenuhi kotak induk). */
  kelasImg?: string;
  /** Cadangan ikon bawaan selama logo belum diatur. */
  children: ReactNode;
}

export default function LogoSekolah({ kelasImg, children }: PropsLogoSekolah) {
  const logo = useLogoSekolah();
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={kelasImg ?? "logo-sekolah-img"}
        src={logo}
        alt="Logo sekolah"
      />
    );
  }
  return <>{children}</>;
}
