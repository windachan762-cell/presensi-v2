/* Pembantu SERVER pedoman (fitur Bantuan) — hanya boleh diimpor
   route API. Satu berkas PDF per peran ('guru' | 'admin'): metadata
   di tabel `pedoman`, isi base64 dipecah di `pedoman_chunk`.
   Berkas hanya dianggap TERSEDIA bila metadata menunjuk jumlah_chunk
   > 0 dan jumlah chunk tersimpan mencukupinya — unggahan yang gagal
   di tengah tidak pernah menyajikan berkas setengah jadi.
   Bentuk baca mengikuti pola yang terbukti mutakhir di basis data
   ini (sama seperti foto-server & Backup DB): SELECT * dari nama
   tabel berpetik, baris dipilih di kode — bukan kueri titik WHERE. */

import type { Client, InStatement } from "@libsql/client";
import {
  rakitBase64,
  type MetaPedoman,
  type PeranPedoman,
} from "./pedoman";

function metaDariBaris(baris: Record<string, unknown>): MetaPedoman {
  return {
    peran: String(baris.peran) as PeranPedoman,
    namaFile: String(baris.nama_file ?? ""),
    ukuran: Number(baris.ukuran ?? 0),
    diubahPada: String(baris.diubah_pada ?? ""),
    jumlahChunk: Number(baris.jumlah_chunk ?? 0),
  };
}

/** Semua baris chunk satu peran, terurut menaik menurut urutan. */
async function bacaChunkPeran(
  db: Client,
  peran: PeranPedoman
): Promise<{ urutan: number; data: string }[]> {
  const r = await db.execute('SELECT * FROM "pedoman_chunk"');
  return r.rows
    .filter((x) => String(x.peran) === peran)
    .map((x) => ({ urutan: Number(x.urutan), data: String(x.data) }))
    .sort((a, b) => a.urutan - b.urutan);
}

/**
 * Metadata pedoman yang TERSEDIA untuk satu peran; null bila belum
 * ada unggahan yang tuntas (termasuk unggahan terputus di tengah).
 */
export async function ambilMetaPedoman(
  db: Client,
  peran: PeranPedoman
): Promise<MetaPedoman | null> {
  const r = await db.execute('SELECT * FROM "pedoman"');
  const baris = r.rows.find((x) => String(x.peran) === peran);
  if (!baris) return null;
  const meta = metaDariBaris(baris as Record<string, unknown>);
  if (meta.jumlahChunk <= 0) return null;
  const chunk = await bacaChunkPeran(db, peran);
  if (chunk.length < meta.jumlahChunk) return null;
  return meta;
}

/** Isi berkas pedoman utuh (base64 terakit); null bila tidak tersedia. */
export async function ambilFilePedoman(
  db: Client,
  peran: PeranPedoman
): Promise<{ namaFile: string; dataBase64: string } | null> {
  const meta = await ambilMetaPedoman(db, peran);
  if (!meta) return null;
  const chunk = await bacaChunkPeran(db, peran);
  const potongan = chunk.slice(0, meta.jumlahChunk).map((c) => c.data);
  if (potongan.length < meta.jumlahChunk) return null;
  return { namaFile: meta.namaFile, dataBase64: rakitBase64(potongan) };
}

export interface ChunkPedomanMasuk {
  peran: PeranPedoman;
  urutan: number;
  total: number;
  /** Wajib pada chunk urutan 0. */
  namaFile?: string;
  /** Wajib pada chunk urutan 0 (byte berkas asli). */
  ukuran?: number;
  data: string;
}

/**
 * Simpan satu chunk unggahan pedoman.
 * Chunk urutan 0 MEMULAI penggantian: chunk lama peran itu dihapus
 * dan metadata ditulis ulang dengan jumlah_chunk 0 (belum tuntas) —
 * sejak saat itu pedoman lama tidak lagi tersedia. Chunk terakhir
 * menuntaskan metadata (jumlah_chunk & diubah_pada). Mengembalikan
 * true bila chunk ini adalah penuntas unggahan.
 */
export async function simpanChunkPedoman(
  db: Client,
  masuk: ChunkPedomanMasuk
): Promise<boolean> {
  const { peran, urutan, total, data } = masuk;
  const pernyataan: InStatement[] = [];
  if (urutan === 0) {
    pernyataan.push({
      sql: "DELETE FROM pedoman_chunk WHERE peran = ?",
      args: [peran],
    });
    pernyataan.push({
      sql: `INSERT INTO pedoman (peran, nama_file, ukuran, diubah_pada, jumlah_chunk)
            VALUES (?, ?, ?, '', 0)
            ON CONFLICT(peran) DO UPDATE SET
              nama_file = excluded.nama_file,
              ukuran = excluded.ukuran,
              diubah_pada = '',
              jumlah_chunk = 0`,
      args: [peran, masuk.namaFile ?? "", masuk.ukuran ?? 0],
    });
  }
  pernyataan.push({
    sql: `INSERT INTO pedoman_chunk (peran, urutan, data) VALUES (?, ?, ?)
          ON CONFLICT(peran, urutan) DO UPDATE SET data = excluded.data`,
    args: [peran, urutan, data],
  });
  await db.batch(pernyataan, "write");

  const penuntas = urutan === total - 1;
  if (penuntas) {
    await db.execute({
      sql: "UPDATE pedoman SET jumlah_chunk = ?, diubah_pada = ? WHERE peran = ?",
      args: [total, new Date().toISOString(), peran],
    });
  }
  return penuntas;
}

/** Hapus pedoman satu peran (metadata + semua chunk-nya). */
export async function hapusPedoman(db: Client, peran: PeranPedoman): Promise<void> {
  await db.batch(
    [
      { sql: "DELETE FROM pedoman_chunk WHERE peran = ?", args: [peran] },
      { sql: "DELETE FROM pedoman WHERE peran = ?", args: [peran] },
    ],
    "write"
  );
}
