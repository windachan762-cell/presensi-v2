"use client";

/* Nama sekolah/yayasan dari setelan (lib/nama-sekolah) — dirender
   sebagai teks biasa di judul/subjudul kepala halaman, menggantikan
   teks tertanam lama. Mengikuti perubahan setelan tanpa reload:
   render awal memakai cermin perangkat (atau bawaan), lalu segar
   mengikuti event siaran, event storage antar-tab, fokus jendela,
   dan satu tarikan dari server per sesi muatan halaman. */

import { useEffect, useState } from "react";
import {
  EVT_NAMA_SEKOLAH_BERUBAH,
  NAMA_SEKOLAH_BAWAAN,
  ambilNamaSekolahPublik,
  bacaNamaSekolahCermin,
} from "../lib/nama-sekolah";

let sudahTarikServer = false;

export function useNamaSekolah(): string {
  const [nama, setNama] = useState<string>(NAMA_SEKOLAH_BAWAAN);

  useEffect(() => {
    const segarkan = () => setNama(bacaNamaSekolahCermin());
    segarkan();
    if (!sudahTarikServer) {
      sudahTarikServer = true;
      void ambilNamaSekolahPublik().then(segarkan);
    }
    window.addEventListener(EVT_NAMA_SEKOLAH_BERUBAH, segarkan);
    window.addEventListener("storage", segarkan);
    window.addEventListener("focus", segarkan);
    return () => {
      window.removeEventListener(EVT_NAMA_SEKOLAH_BERUBAH, segarkan);
      window.removeEventListener("storage", segarkan);
      window.removeEventListener("focus", segarkan);
    };
  }, []);

  return nama;
}

export default function NamaSekolah() {
  const nama = useNamaSekolah();
  return <>{nama}</>;
}
