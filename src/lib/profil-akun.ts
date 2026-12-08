"use client";

/* SUMBER TUNGGAL PROFIL AKUN LOGIN.
   Semua permukaan yang menampilkan "saya / akun ini" (avatar, nama,
   NIP, kontak) WAJIB membaca dari sini — bukan konstanta template.
   Lapisan baca (yang menang di atas):
     1. Hasil edit user yang tersimpan di perangkat
        (foto: "presensi-v2:foto-profil", kontak: "presensi-v2:kontak")
     2. Akun efektif sesi login (dummy + override kredensial)
   Perubahan profil disiarkan lewat event EVT_PROFIL_BERUBAH (dan
   event "storage" antar-tab) supaya permukaan yang sedang terbuka
   langsung ikut berubah tanpa reload paksa. */

import { useEffect, useState } from "react";
import {
  AKUN_DUMMY,
  akunLoginAktif,
  profilGuruLogin,
  type AkunDummy,
} from "./dummy";
import { inisialDariNama } from "./admin-data";
import {
  KUNCI_FOTO_PROFIL,
  bacaFotoProfil,
  bacaKontak,
} from "./pengaturan";

export const EVT_PROFIL_BERUBAH = "presensi-v2:profil-berubah";

export interface ProfilAkun {
  nama: string;
  email: string;
  nip: string | null;
  peran: string;
  /** Data URL foto hasil unggahan user; null bila belum pernah ganti foto. */
  foto: string | null;
  /** Inisial turunan dari nama TERBARU — cadangan avatar bila tak ada foto. */
  inisial: string;
  kontak: { wa: string; alamat: string };
}

function akunDasar(): AkunDummy {
  const aktif = akunLoginAktif();
  if (aktif) return aktif;
  return profilGuruLogin();
}

/** Baca profil akun login saat ini (sinkron, dari penyimpanan perangkat). */
export function bacaProfilAkun(): ProfilAkun {
  const akun = akunDasar();
  const nama = akun.nama?.trim() ? akun.nama : AKUN_DUMMY.nama;
  return {
    nama,
    email: akun.email,
    nip: akun.nip ?? null,
    peran: akun.peran,
    foto: bacaFotoProfil(),
    inisial: inisialDariNama(nama),
    kontak: bacaKontak(),
  };
}

/** Siarkan bahwa profil berubah (dipakai semua penulis kunci profil). */
export function siarkanProfilBerubah(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(EVT_PROFIL_BERUBAH));
  } catch {
    /* abaikan */
  }
}

/** Simpan/hapus foto profil akun (satu-satunya penulis kunci foto). */
export function simpanFotoProfil(dataUrl: string | null): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (dataUrl) {
      window.localStorage.setItem(KUNCI_FOTO_PROFIL, dataUrl);
    } else {
      window.localStorage.removeItem(KUNCI_FOTO_PROFIL);
    }
  } catch {
    return false;
  }
  siarkanProfilBerubah();
  return true;
}

/** Hook profil akun: baca saat mount, lalu hidup mengikuti perubahan
    profil (event siaran, event storage antar-tab, dan fokus jendela). */
export function useProfilAkun(): ProfilAkun {
  const [profil, setProfil] = useState<ProfilAkun | null>(null);

  useEffect(() => {
    const segarkan = () => setProfil(bacaProfilAkun());
    segarkan();
    window.addEventListener(EVT_PROFIL_BERUBAH, segarkan);
    window.addEventListener("storage", segarkan);
    window.addEventListener("focus", segarkan);
    return () => {
      window.removeEventListener(EVT_PROFIL_BERUBAH, segarkan);
      window.removeEventListener("storage", segarkan);
      window.removeEventListener("focus", segarkan);
    };
  }, []);

  // Render pertama (server + hidrasi) memakai nilai bawaan akun guru
  // TANPA membaca localStorage — sama seperti pola halaman lain — lalu
  // effect di atas menggantinya dengan profil tersimpan yang sebenarnya.
  if (profil) return profil;
  return {
    nama: AKUN_DUMMY.nama,
    email: AKUN_DUMMY.email,
    nip: AKUN_DUMMY.nip,
    peran: AKUN_DUMMY.peran,
    foto: null,
    inisial: inisialDariNama(AKUN_DUMMY.nama),
    kontak: bacaKontak(),
  };
}
