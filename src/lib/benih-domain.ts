/* Daftar item BENIH (contoh bawaan tahap frontend) per domain data
   server — audit 2026-12-09, butir K2.

   Masalah yang ditutup: baca lokal domain jadwal & libur mengembalikan
   benih contoh bila perangkat belum punya simpanan, dan jalur migrasi
   perdana sinkron-server mengunggah isi lokal apa adanya — benih ikut
   terunggah ke Turso dan menjadi "data nyata" bersama (jadwal guru
   contoh; libur contoh 22 Des 2026–3 Jan 2027 yang bahkan menahan
   presensi). Id benih bersifat khas (awalan tetap, BUKAN pola id
   buatan pengguna `jg-<waktu>-…` / id libur buatan admin), jadi
   penyaringan berdasarkan id di sini aman dan tidak menyentuh data
   buatan pengguna.

   Modul ini MURNI (tanpa impor lib domain) agar bisa dipakai
   sinkron-server tanpa siklus impor. */

import type { DomainData } from "./sinkron-server";

/** Id entri JADWAL_AWAL di lib/jadwal-guru.ts. */
export const ID_BENIH_JADWAL: ReadonlySet<string> = new Set([
  "jg-b1",
  "jg-b2",
  "jg-b3",
  "jg-b4",
  "jg-b5",
  "jg-b6",
  "jg-b7",
  "jg-b8",
]);

/** Id entri LIBUR_BENIH di lib/admin-lain.ts. */
export const ID_BENIH_LIBUR: ReadonlySet<string> = new Set(["libur-benih-1"]);

/** Id record GURU_AWAL di lib/admin-data.ts — guru bawaan hidup
    sebagai konstanta kode, BUKAN simpanan; bila versi lama pernah
    menuliskannya ke kunci tambahan, jangan unggah sebagai data nyata. */
export const ID_BENIH_GURU: ReadonlySet<string> = new Set([
  "guru-nw",
  "guru-af",
  "guru-sn",
  "guru-rk",
  "guru-ds",
  "guru-hw",
  "guru-nh",
]);

/** Id JABATAN_AWAL di lib/jabatan.ts (katalog contoh bawaan). */
export const ID_BENIH_JABATAN: ReadonlySet<string> = new Set([
  "jabatan-kepala-sekolah",
  "jabatan-wakil-kepala-sekolah",
  "jabatan-tu",
  "jabatan-guru-mapel",
]);

/** Id jenis bawaan katalog penyesuaian (lib/pengaturan-honor.ts) —
    selalu diturunkan dari kode, tidak pernah disimpan/diunggah. */
export const ID_BENIH_JENIS_PENYESUAIAN: ReadonlySet<string> = new Set([
  "builtin-bonus",
  "builtin-potongan",
  "builtin-tunjangan",
]);

/** Kode sesi contoh formulir banding (KUNCI_BAWAAN BandingForm). */
export const ID_BENIH_BANDING: ReadonlySet<string> = new Set(["PRS-20261216"]);

const PETA_BENIH: Partial<Record<DomainData, ReadonlySet<string>>> = {
  jadwal: ID_BENIH_JADWAL,
  libur: ID_BENIH_LIBUR,
  guru: ID_BENIH_GURU,
  /* jabatan SENGAJA tidak disaring (2026-12-10): katalog jabatan
     bawaan (Kepala Sekolah, dst.) adalah katalog nyata sekolah,
     bukan data contoh orang. Menyaringnya membuat server tidak
     pernah punya katalog itu, sehingga perangkat lain menarik
     katalog kosong dan nama jabatan penugasan tidak teresolusi
     (pil jabatan profil hilang lintas perangkat). */
  "katalog-penyesuaian": ID_BENIH_JENIS_PENYESUAIAN,
  banding: ID_BENIH_BANDING,
};

/** true bila item adalah benih contoh domain itu. */
export function itemBenih(domain: DomainData, item: unknown): boolean {
  const set = PETA_BENIH[domain];
  if (!set || !item || typeof item !== "object") return false;
  const id = (item as { id?: unknown }).id;
  return typeof id === "string" && set.has(id);
}

/** Salinan daftar TANPA item benih domain itu. */
export function saringBenihDomain<T>(domain: DomainData, items: T[]): T[] {
  if (!PETA_BENIH[domain]) return items;
  return items.filter((it) => !itemBenih(domain, it));
}
