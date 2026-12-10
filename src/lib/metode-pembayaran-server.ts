/* Pembantu SERVER metode pembayaran honor — hanya boleh diimpor
   route API. Nilai disimpan sebagai satu baris JSON di tabel
   `pengaturan` (kunci "metode-pembayaran"). Bentuk baca mengikuti
   pola yang terbukti mutakhir di basis data ini: SELECT * dari nama
   tabel berpetik, baris dipilih di kode (sama seperti
   sumber-peta-server & nama-sekolah-server). */

import type { Client } from "@libsql/client";
import {
  METODE_PEMBAYARAN_BAWAAN,
  uraiMetodePembayaran,
  type MetodePembayaran,
} from "./metode-pembayaran";

export const KUNCI_METODE_PEMBAYARAN = "metode-pembayaran";

/** Baca metode pembayaran dari tabel pengaturan
    (nilai bawaan "tunai" bila belum pernah disimpan). */
export async function bacaMetodePembayaranServer(
  db: Client,
): Promise<MetodePembayaran> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find(
    (x) => String(x.kunci) === KUNCI_METODE_PEMBAYARAN,
  );
  if (!baris) return METODE_PEMBAYARAN_BAWAAN;
  return uraiMetodePembayaran(String(baris.nilai ?? ""));
}

/** Simpan metode pembayaran menggantikan nilai yang lama. */
export async function simpanMetodePembayaranServer(
  db: Client,
  metode: MetodePembayaran,
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET
            nilai = excluded.nilai,
            diubah_pada = datetime('now')`,
    args: [KUNCI_METODE_PEMBAYARAN, JSON.stringify({ metode })],
  });
}
