/* Pembantu SERVER nama sekolah/yayasan — hanya boleh diimpor route
   API. Nilai disimpan sebagai satu baris JSON di tabel `pengaturan`
   (kunci "nama-sekolah"). Bentuk baca mengikuti pola yang terbukti
   mutakhir di basis data ini: SELECT * dari nama tabel berpetik,
   baris dipilih di kode (sama seperti captcha-server). */

import type { Client } from "@libsql/client";
import { NAMA_SEKOLAH_BAWAAN, uraiNamaSekolah } from "./nama-sekolah";

export const KUNCI_NAMA_SEKOLAH = "nama-sekolah";

/** Baca nama sekolah/yayasan dari tabel pengaturan
    (nilai bawaan bila belum pernah disimpan). */
export async function bacaNamaSekolahServer(db: Client): Promise<string> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find((x) => String(x.kunci) === KUNCI_NAMA_SEKOLAH);
  if (!baris) return NAMA_SEKOLAH_BAWAAN;
  return uraiNamaSekolah(String(baris.nilai ?? ""));
}

/** Simpan nama sekolah/yayasan menggantikan nilai yang lama. */
export async function simpanNamaSekolahServer(
  db: Client,
  nama: string
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET
            nilai = excluded.nilai,
            diubah_pada = datetime('now')`,
    args: [KUNCI_NAMA_SEKOLAH, JSON.stringify({ nama })],
  });
}
