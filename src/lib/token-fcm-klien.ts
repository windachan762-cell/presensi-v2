/* Registrasi token FCM perangkat ini ke server — dipanggil
   PenjagaSesi saat aplikasi dibuka di APK dan sesi ada. Peramban
   biasa tanpa jembatan: diam saja. Token yang sama untuk akun yang
   sama tidak didaftarkan ulang (penanda lokal); token berubah
   (Firebase memperbarui) atau akun berganti → daftar ulang. */

import { headerOtorisasi } from "./auth-klien";
import {
  bacaTokenFcmApk,
  diDalamApkFcm,
  labelPerangkatApk,
} from "./jembatan-apk";
import { bacaSesiLogin } from "./sesi-login";

const KUNCI_TERDAFTAR = "presensi-v2:fcm-terdaftar";

let sedangMendaftar = false;

/** Coba daftarkan token FCM perangkat ini untuk akun sesi.
    Mengembalikan true bila sudah terdaftar (atau tidak perlu:
    bukan APK / belum masuk), false bila token belum siap/gagal
    dan layak dicoba lagi nanti. */
export async function daftarkanTokenFcmPerangkat(): Promise<boolean> {
  if (typeof window === "undefined") return true;
  if (!diDalamApkFcm()) return true;
  const sesi = bacaSesiLogin();
  if (!sesi?.token || !sesi.email) return true;
  const token = bacaTokenFcmApk();
  if (!token) return false;
  const penanda = `${sesi.email.trim().toLowerCase()}|${token}`;
  try {
    if (window.localStorage.getItem(KUNCI_TERDAFTAR) === penanda) {
      return true;
    }
  } catch {
    /* penanda tidak terbaca — daftar saja */
  }
  if (sedangMendaftar) return false;
  sedangMendaftar = true;
  try {
    const r = await fetch("/api/db/fcm/token", {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...headerOtorisasi(),
      },
      body: JSON.stringify({ token, perangkat: labelPerangkatApk() }),
    });
    if (!r.ok) return false;
    try {
      window.localStorage.setItem(KUNCI_TERDAFTAR, penanda);
    } catch {
      /* abaikan */
    }
    return true;
  } catch {
    return false;
  } finally {
    sedangMendaftar = false;
  }
}

/** Lupakan penanda terdaftar (sesudah keluar akun perangkat ini
    harus mendaftar ulang untuk akun berikutnya). */
export function lupakanTokenFcmTerdaftar(): void {
  try {
    window.localStorage.removeItem(KUNCI_TERDAFTAR);
  } catch {
    /* abaikan */
  }
}
