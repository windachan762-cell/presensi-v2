/* IDENTITAS GURU BERJALAN — sumber tunggal cakupan data sesi.
 *
 * Perbaikan F1 (uji pakai 2026-12-10): permukaan data sesi guru
 * (presensi, Jadwal Saya, piket, riwayat, honor, ringkasan beranda,
 * notifikasi) dulu menyelesaikan "guru saya" dari nama akun DUMMY —
 * guru dataset yang baru ditambahkan admin melihat jadwal, sesi,
 * dan honor guru dummy, sementara jadwal miliknya sendiri tidak
 * tampil sehingga presensi tidak bisa dikirim sama sekali.
 *
 * Kini identitas diturunkan dari AKUN SESI EFEKTIF (dummy ATAU
 * dataset) lewat profil akun (lib/profil-akun: nama dari record
 * dataset guru itu sendiri bila emailnya tercatat), dan semua
 * penyaringan sesi/jadwal memakai slug nama itu. Guru dummy tidak
 * berubah perilakunya: slug-nya memang slug miliknya.
 */

import { bacaProfilAkun, type ProfilAkun } from "./profil-akun";
import { slugGuru } from "./jadwal-guru";
import type { SesiPresensi } from "./sesi";

export interface IdentitasGuru {
  /** Nama resmi guru berjalan (dari record akun/dataset-nya). */
  nama: string;
  /** Slug nama — kunci pencocokan jadwal (guruSlug) & sesi (guruNama). */
  slug: string;
  email: string;
  /** true hanya untuk akun guru dummy bawaan. */
  guruDummy: boolean;
  profil: ProfilAkun;
}

/** Identitas guru dari sesi yang sedang masuk (sinkron, perangkat). */
export function identitasGuruBerjalan(): IdentitasGuru {
  const profil = bacaProfilAkun();
  return {
    nama: profil.nama,
    slug: slugGuru(profil.nama),
    email: profil.email,
    guruDummy: profil.guruDummy,
    profil,
  };
}

/** true bila record sesi ini MILIK guru beridentitas `slug`. */
export function sesiMilikSlug(sesi: SesiPresensi, slug: string): boolean {
  return slugGuru(sesi.guruNama) === slug;
}
