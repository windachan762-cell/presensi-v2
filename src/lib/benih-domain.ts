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

const PETA_BENIH: Partial<Record<DomainData, ReadonlySet<string>>> = {
  jadwal: ID_BENIH_JADWAL,
  libur: ID_BENIH_LIBUR,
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
