/* Pembantu SERVER penanda "data sudah dikosongkan" — hanya boleh
   diimpor route API. Nilai disimpan sebagai satu baris JSON di
   tabel `pengaturan` (kunci "data-dikosongkan", bentuk {pada: ISO}).
   Diatur oleh endpoint reset gateway saat cakupan "total"; dibaca
   publik lewat GET /api/db/data-dikosongkan agar semua perangkat
   tahu data bawaan tidak boleh ditampilkan lagi. Pola baca/tulis
   mengikuti nama-sekolah-server (SELECT * lalu pilih baris di kode —
   pola yang terbukti mutakhir di basis data ini). */

import type { Client } from "@libsql/client";
import {
  KUNCI_PENANDA_DIKOSONGKAN,
  uraiPenandaDikosongkan,
} from "./data-dikosongkan";

/** Baca stempel penanda dari tabel pengaturan (null bila belum ada). */
export async function bacaPenandaDikosongkanServer(
  db: Client,
): Promise<string | null> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find(
    (x) => String(x.kunci) === KUNCI_PENANDA_DIKOSONGKAN,
  );
  if (!baris) return null;
  return uraiPenandaDikosongkan(String(baris.nilai ?? ""));
}

/** Atur penanda dengan stempel waktu ISO yang diberikan. */
export async function simpanPenandaDikosongkanServer(
  db: Client,
  pada: string,
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET
            nilai = excluded.nilai,
            diubah_pada = datetime('now')`,
    args: [KUNCI_PENANDA_DIKOSONGKAN, JSON.stringify({ pada })],
  });
}
