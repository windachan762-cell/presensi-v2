/* Pembantu SERVER sumber peta kartu lokasi — hanya boleh diimpor
   route API. Nilai disimpan sebagai satu baris JSON di tabel
   `pengaturan` (kunci "sumber-peta"). Bentuk baca mengikuti pola
   yang terbukti mutakhir di basis data ini: SELECT * dari nama tabel
   berpetik, baris dipilih di kode (sama seperti nama-sekolah-server
   & captcha-server). */

import type { Client } from "@libsql/client";
import {
  PROVIDER_PETA_BAWAAN,
  uraiProviderPeta,
  type ProviderPeta,
} from "./sumber-peta";

export const KUNCI_SUMBER_PETA = "sumber-peta";

/** Baca provider peta dari tabel pengaturan
    (nilai bawaan "google" bila belum pernah disimpan). */
export async function bacaSumberPetaServer(
  db: Client
): Promise<ProviderPeta> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find((x) => String(x.kunci) === KUNCI_SUMBER_PETA);
  if (!baris) return PROVIDER_PETA_BAWAAN;
  return uraiProviderPeta(String(baris.nilai ?? ""));
}

/** Simpan provider peta menggantikan nilai yang lama. */
export async function simpanSumberPetaServer(
  db: Client,
  provider: ProviderPeta
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET
            nilai = excluded.nilai,
            diubah_pada = datetime('now')`,
    args: [KUNCI_SUMBER_PETA, JSON.stringify({ provider })],
  });
}
