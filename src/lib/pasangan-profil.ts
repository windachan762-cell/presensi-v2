/* Pasangan wajah email SATU ORANG yang sama untuk foto profil —
   SATU-SATUNYA sumber pemetaan ini (audit 2026-12-09, butir S4).

   Akun guru utama (AKUN_DUMMY) dan akun pemilik (AKUN_ADMIN) di
   lib/dummy.ts adalah dua wajah orang yang sama — aplikasi sendiri
   memetakannya dua arah lewat profilGuruLogin()/profilAdminLogin()
   (sesi pemilik disajikan persona guru di mode guru, dan sebaliknya).
   Foto profil mengikuti ORANGNYA, bukan mode tampilannya: foto yang
   dipasang dari mode guru terbaca juga saat diminta dengan email
   wajah admin, dan sebaliknya.

   Pemetaan DITURUNKAN dari definisi akun dummy.ts — bukan literal
   email yang diketik ulang — agar saat akun dummy diganti akun asli
   nanti, penyelarasan foto mengikuti definisi akun yang baru tanpa
   ada tempat kedua yang harus diingat untuk diubah. Akun lain
   (mis. staf) tidak punya pasangan dan tidak dipetakan. */

import { AKUN_ADMIN, AKUN_DUMMY } from "./dummy";

const emailGuruUtama = AKUN_DUMMY.email.trim().toLowerCase();
const emailPemilik = AKUN_ADMIN.email.trim().toLowerCase();

/** Peta dua arah email wajah ↔ email wajah pasangannya. */
export const PASANGAN_EMAIL_PROFIL: Record<string, string> = {
  [emailGuruUtama]: emailPemilik,
  [emailPemilik]: emailGuruUtama,
};

/** Email wajah pasangan dari sebuah email; null bila tak berpasangan. */
export function emailPasanganProfil(email: string): string | null {
  return PASANGAN_EMAIL_PROFIL[email.trim().toLowerCase()] ?? null;
}
