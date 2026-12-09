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
    unggahanId: String(baris.unggahan_id ?? ""),
  };
}

/** Semua baris chunk satu peran, terurut menaik menurut urutan. */
async function bacaChunkPeran(
  db: Client,
  peran: PeranPedoman
): Promise<{ urutan: number; data: string; unggahanId: string }[]> {
  const r = await db.execute('SELECT * FROM "pedoman_chunk"');
  return r.rows
    .filter((x) => String(x.peran) === peran)
    .map((x) => ({
      urutan: Number(x.urutan),
      data: String(x.data),
      unggahanId: String(x.unggahan_id ?? ""),
    }))
    .sort((a, b) => a.urutan - b.urutan);
}

/**
 * Chunk yang SAH membentuk berkas menurut metadata (audit S3):
 * hanya chunk yang unggahan_id-nya sama dengan unggahan_id metadata
 * yang dihitung/diambil. Chunk nyasar dari unggahan lain (atau sisa
 * unggahan yang bersilangan) tidak pernah ikut tersaji. Berkas
 * warisan sebelum v4 (unggahan_id metadata kosong) dihitung apa
 * adanya — seluruh chunk peran itu.
 */
function chunkUntukMeta(
  meta: MetaPedoman,
  chunk: { urutan: number; data: string; unggahanId: string }[]
): { urutan: number; data: string }[] {
  const id = meta.unggahanId ?? "";
  const cocok = id
    ? chunk.filter((c) => c.unggahanId === id)
    : chunk;
  return cocok.map((c) => ({ urutan: c.urutan, data: c.data }));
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
  const chunk = chunkUntukMeta(meta, await bacaChunkPeran(db, peran));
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
  const chunk = chunkUntukMeta(meta, await bacaChunkPeran(db, peran));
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
  /** Id kesatuan unggahan (skema v4, audit S3) — dibuat klien sekali
      per proses unggah dan dibawa SETIAP chunk unggahan itu. */
  unggahanId: string;
}

/**
 * Simpan satu chunk unggahan pedoman.
 * Chunk urutan 0 MEMULAI penggantian: chunk lama peran itu dihapus
 * dan metadata ditulis ulang dengan jumlah_chunk 0 (belum tuntas) —
 * sejak saat itu pedoman lama tidak lagi tersedia.
 *
 * Kesatuan unggahan (audit S3): metadata menyimpan unggahan_id dari
 * chunk 0 yang memulai unggahan berjalan. Chunk berikutnya yang
 * unggahan_id-nya TIDAK sama ditolak diam-diam (tidak disimpan,
 * tidak menuntaskan) — dua unggahan yang bersilangan tidak bisa
 * saling menuntaskan menjadi berkas campuran. Penuntasan terjadi
 * hanya bila chunk penuntas (urutan = total−1) berasal dari unggahan
 * berjalan DAN jumlah chunk tersimpan DENGAN unggahan_id yang sama
 * sudah mencapai total.
 * Mengembalikan true bila chunk ini menuntaskan unggahan.
 */
export async function simpanChunkPedoman(
  db: Client,
  masuk: ChunkPedomanMasuk
): Promise<boolean> {
  const { peran, urutan, total, data, unggahanId } = masuk;

  if (urutan !== 0) {
    // Pastikan chunk ini milik unggahan yang sedang berjalan.
    const r = await db.execute('SELECT * FROM "pedoman"');
    const baris = r.rows.find((x) => String(x.peran) === peran);
    const berjalan = baris ? String(baris.unggahan_id ?? "") : "";
    if (!baris || berjalan !== unggahanId) {
      // Bukan unggahan berjalan (nyasar / sudah digantikan unggahan
      // yang lebih baru) — jangan simpan, jangan tuntaskan.
      return false;
    }
  }

  const pernyataan: InStatement[] = [];
  if (urutan === 0) {
    pernyataan.push({
      sql: "DELETE FROM pedoman_chunk WHERE peran = ?",
      args: [peran],
    });
    pernyataan.push({
      sql: `INSERT INTO pedoman (peran, nama_file, ukuran, diubah_pada, jumlah_chunk, unggahan_id)
            VALUES (?, ?, ?, '', 0, ?)
            ON CONFLICT(peran) DO UPDATE SET
              nama_file = excluded.nama_file,
              ukuran = excluded.ukuran,
              diubah_pada = '',
              jumlah_chunk = 0,
              unggahan_id = excluded.unggahan_id`,
      args: [peran, masuk.namaFile ?? "", masuk.ukuran ?? 0, unggahanId],
    });
  }
  pernyataan.push({
    sql: `INSERT INTO pedoman_chunk (peran, urutan, data, unggahan_id) VALUES (?, ?, ?, ?)
          ON CONFLICT(peran, urutan) DO UPDATE SET data = excluded.data, unggahan_id = excluded.unggahan_id`,
    args: [peran, urutan, data, unggahanId],
  });
  await db.batch(pernyataan, "write");

  if (urutan !== total - 1) return false;

  // Penuntas: hitung HANYA chunk milik unggahan ini.
  const tersimpan = await bacaChunkPeran(db, peran);
  const milikUnggahan = tersimpan.filter((c) => c.unggahanId === unggahanId);
  if (milikUnggahan.length < total) return false;
  await db.execute({
    sql: "UPDATE pedoman SET jumlah_chunk = ?, diubah_pada = ? WHERE peran = ?",
    args: [total, new Date().toISOString(), peran],
  });
  return true;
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
