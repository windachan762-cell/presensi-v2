/* Penghitung versi PER DOMAIN untuk sinkronisasi realtime praktis.
   Disimpan sebagai satu nilai JSON di tabel pengaturan yang sudah
   ada (setelan "versi-domain") — tanpa skema baru. Setiap tulisan
   berhasil (POST domain, setelan, foto profil, cron yang mengubah
   data) menaikkan versi domainnya; klien mengecek peta versi ini
   tiap ~10 detik dan hanya menarik ulang domain yang berubah. */

import type { Client } from "@libsql/client";
import { bacaSetelanServer, simpanSetelanServer } from "./setelan-server";

export type PetaVersiDomain = Record<string, number>;

export async function bacaVersiDomain(
  db: Client,
): Promise<PetaVersiDomain> {
  const nilai = await bacaSetelanServer(db, "versi-domain");
  if (!nilai || typeof nilai !== "object" || Array.isArray(nilai)) return {};
  const hasil: PetaVersiDomain = {};
  for (const [k, v] of Object.entries(nilai as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v)) hasil[k] = v;
  }
  return hasil;
}

/** Naikkan versi domain-domain ini (sekali baca + sekali tulis).
    Gagal-lembut: kegagalan menaikkan versi tidak menggagalkan
    tulisan utama yang sudah berhasil. */
export async function naikkanVersiDomain(
  db: Client,
  ...domain: string[]
): Promise<void> {
  if (domain.length === 0) return;
  try {
    const peta = await bacaVersiDomain(db);
    for (const d of domain) peta[d] = (peta[d] ?? 0) + 1;
    await simpanSetelanServer(db, "versi-domain", peta);
  } catch {
    /* abaikan — tarikan berkala berikutnya tetap menyusul */
  }
}
