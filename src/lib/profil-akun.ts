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
import { ambilFotoProfilServer, unggahFotoProfil } from "./foto-klien";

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

/** Tulis foto profil HANYA ke penyimpanan lokal + siarkan perubahan. */
function tulisFotoProfilLokal(dataUrl: string | null): boolean {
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

/** Simpan/hapus foto profil akun (satu-satunya penulis kunci foto).
    Selain lokal, foto juga diunggah ke server (Turso, tabel
    foto_profil) secara fire-and-forget — foto profil di server TIDAK
    PERNAH dihapus otomatis; kegagalan unggah tidak menghalangi
    penyimpanan lokal. */
export function simpanFotoProfil(dataUrl: string | null): boolean {
  const ok = tulisFotoProfilLokal(dataUrl);
  if (ok && dataUrl) {
    const email = akunDasar().email;
    if (email) void unggahFotoProfil(email, dataUrl);
  }
  return ok;
}

/** Sinkron turun foto profil dari server (sekali per pemasangan hook):
    bila server punya foto untuk email akun dan berbeda dari lokal,
    versi server dipakai & lokal diperbarui — agar ganti perangkat
    foto profil ikut tampil. Foto server tidak pernah terhapus
    otomatis, jadi aman dijadikan rujukan. */
async function sinkronFotoProfilDariServer(): Promise<void> {
  try {
    const email = akunDasar().email;
    if (!email) return;
    const dariServer = await ambilFotoProfilServer(email);
    if (!dariServer) return;
    if (dariServer !== bacaFotoProfil()) {
      tulisFotoProfilLokal(dariServer);
    }
  } catch {
    /* abaikan — lokal tetap sumber cepat */
  }
}

/** Hook profil akun: baca saat mount, lalu hidup mengikuti perubahan
    profil (event siaran, event storage antar-tab, dan fokus jendela). */
export function useProfilAkun(): ProfilAkun {
  const [profil, setProfil] = useState<ProfilAkun | null>(null);

  useEffect(() => {
    const segarkan = () => setProfil(bacaProfilAkun());
    segarkan();
    void sinkronFotoProfilDariServer();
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
