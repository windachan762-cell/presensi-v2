/* Pembantu SERVER kontak bantuan WhatsApp (audit R15) — hanya boleh
   diimpor route API. Nilai disimpan sebagai satu baris JSON di tabel
   `pengaturan` (kunci "kontak-bantuan"). Bentuk baca mengikuti pola
   yang terbukti mutakhir di basis data ini: SELECT * dari nama tabel
   berpetik, baris dipilih di kode (sama seperti nama-sekolah-server). */

import type { Client } from "@libsql/client";
import { uraiKontakBantuan } from "./kontak-bantuan";

export const KUNCI_KONTAK_BANTUAN = "kontak-bantuan";

/** Baca nomor kontak bantuan dari tabel pengaturan
    (string kosong bila belum pernah disimpan). */
export async function bacaKontakBantuanServer(db: Client): Promise<string> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find((x) => String(x.kunci) === KUNCI_KONTAK_BANTUAN);
  if (!baris) return "";
  return uraiKontakBantuan(String(baris.nilai ?? ""));
}

/** Simpan nomor kontak bantuan menggantikan nilai yang lama
    (nomor sudah dinormalisasi pemanggil). */
export async function simpanKontakBantuanServer(
  db: Client,
  nomor: string
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET
            nilai = excluded.nilai,
            diubah_pada = datetime('now')`,
    args: [KUNCI_KONTAK_BANTUAN, JSON.stringify({ nomor })],
  });
}
