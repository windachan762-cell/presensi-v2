"use client";

/* Penjaga chunk basi sesudah deploy: aplikasi yang terbuka saat
   deployment berganti bisa gagal memuat chunk lama (ChunkLoadError)
   dan tersangkut layar error. Di sini kegagalan itu dideteksi dari
   error global / promise tak tertangani, dilaporkan ke server,
   lalu halaman dimuat ulang SEKALI (penanda anti-loop di
   lib/laporan-error-klien) agar chunk segar yang terambil. */

import { useEffect } from "react";
import {
  apakahGalatChunk,
  laporkanErrorKlien,
  muatUlangSekaliUntukChunk,
} from "../lib/laporan-error-klien";

export default function PenjagaChunk() {
  useEffect(() => {
    const tangani = (error: unknown) => {
      if (!apakahGalatChunk(error)) return;
      laporkanErrorKlien(error);
      muatUlangSekaliUntukChunk();
    };
    const padaError = (ev: ErrorEvent) => tangani(ev.error ?? ev.message);
    const padaPenolakan = (ev: PromiseRejectionEvent) => tangani(ev.reason);
    window.addEventListener("error", padaError);
    window.addEventListener("unhandledrejection", padaPenolakan);
    return () => {
      window.removeEventListener("error", padaError);
      window.removeEventListener("unhandledrejection", padaPenolakan);
    };
  }, []);
  return null;
}
