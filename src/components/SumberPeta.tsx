"use client";

/* Provider peta dari setelan (lib/sumber-peta) — dipakai KartuLokasi
   untuk memilih sematan Google Maps atau OpenStreetMap. Mengikuti
   perubahan setelan tanpa reload: render awal memakai cermin
   perangkat (atau bawaan), lalu segar mengikuti event siaran, event
   storage antar-tab, fokus jendela, dan satu tarikan dari server per
   sesi muatan halaman — pola yang sama dengan komponen NamaSekolah. */

import { useEffect, useState } from "react";
import {
  EVT_SUMBER_PETA_BERUBAH,
  PROVIDER_PETA_BAWAAN,
  ambilSumberPetaPublik,
  bacaSumberPetaCermin,
  type ProviderPeta,
} from "../lib/sumber-peta";

let sudahTarikServer = false;

export function useProviderPeta(): ProviderPeta {
  const [provider, setProvider] = useState<ProviderPeta>(PROVIDER_PETA_BAWAAN);

  useEffect(() => {
    const segarkan = () => setProvider(bacaSumberPetaCermin());
    segarkan();
    if (!sudahTarikServer) {
      sudahTarikServer = true;
      void ambilSumberPetaPublik().then(segarkan);
    }
    window.addEventListener(EVT_SUMBER_PETA_BERUBAH, segarkan);
    window.addEventListener("storage", segarkan);
    window.addEventListener("focus", segarkan);
    return () => {
      window.removeEventListener(EVT_SUMBER_PETA_BERUBAH, segarkan);
      window.removeEventListener("storage", segarkan);
      window.removeEventListener("focus", segarkan);
    };
  }, []);

  return provider;
}
