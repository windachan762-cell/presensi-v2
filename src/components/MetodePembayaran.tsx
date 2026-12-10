"use client";

/* Metode pembayaran honor dari setelan server (lib/metode-pembayaran)
   — dipakai kartu total Honor guru untuk menulis pil & subteks
   metode. Mengikuti perubahan setelan tanpa reload: render awal
   memakai cermin perangkat (atau bawaan "tunai"), lalu segar
   mengikuti event siaran, event storage antar-tab, fokus jendela,
   dan satu tarikan dari server per sesi muatan halaman — pola yang
   sama dengan komponen SumberPeta. */

import { useEffect, useState } from "react";
import {
  EVT_METODE_PEMBAYARAN_BERUBAH,
  METODE_PEMBAYARAN_BAWAAN,
  ambilMetodePembayaranPublik,
  bacaMetodePembayaranCermin,
  type MetodePembayaran,
} from "../lib/metode-pembayaran";

let sudahTarikServer = false;

export function useMetodePembayaran(): MetodePembayaran {
  const [metode, setMetode] = useState<MetodePembayaran>(
    METODE_PEMBAYARAN_BAWAAN,
  );

  useEffect(() => {
    const segarkan = () => setMetode(bacaMetodePembayaranCermin());
    segarkan();
    if (!sudahTarikServer) {
      sudahTarikServer = true;
      void ambilMetodePembayaranPublik().then(segarkan);
    }
    window.addEventListener(EVT_METODE_PEMBAYARAN_BERUBAH, segarkan);
    window.addEventListener("storage", segarkan);
    window.addEventListener("focus", segarkan);
    return () => {
      window.removeEventListener(EVT_METODE_PEMBAYARAN_BERUBAH, segarkan);
      window.removeEventListener("storage", segarkan);
      window.removeEventListener("focus", segarkan);
    };
  }, []);

  return metode;
}
