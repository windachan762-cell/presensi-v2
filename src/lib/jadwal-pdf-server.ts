/* Pembantu SERVER berkas PDF jadwal (Kelola Jadwal) — hanya boleh
   diimpor route API. Migrasi Tahap A: blob PDF yang sebelumnya hidup
   di IndexedDB perangkat admin kini disimpan di Turso — metadata di
   tabel `jadwal_pdf`, isi base64 dipecah di `jadwal_pdf_chunk`.

   Pola yang sama persis dengan Pedoman (pedoman-server.ts), hanya
   kunci berkasnya id entri jadwal (banyak berkas), bukan peran:
   - Chunk urutan 0 MEMULAI unggahan baru: chunk lama berkas itu
     dihapus dan metadata ditulis ulang dengan jumlah_chunk 0.
   - Setiap chunk membawa id kesatuan unggahan; chunk dari unggahan
     lain ditolak diam-diam — unggahan bersilangan tidak pernah
     menuntaskan berkas campuran.
   - Berkas hanya TERSEDIA bila jumlah chunk tersimpan dengan
     unggahan_id yang sama mencapai jumlah_chunk metadata.
   Bentuk baca mengikuti pola terbukti basis data ini: SELECT * dari
   nama tabel berpetik, baris dipilih di kode. */

import type { Client, InStatement } from "@libsql/client";
import { rakitBase64 } from "./pedoman";

export interface MetaJadwalPdf {
  id: string;
  judul: string;
  namaBerkas: string;
  jenjang: string;
  diterbitkan: string;
  ukuran: number;
  diubahPada: string;
  jumlahChunk: number;
  unggahanId: string;
}

function metaDariBaris(baris: Record<string, unknown>): MetaJadwalPdf {
  return {
    id: String(baris.id),
    judul: String(baris.judul ?? ""),
    namaBerkas: String(baris.nama_berkas ?? ""),
    jenjang: String(baris.jenjang ?? ""),
    diterbitkan: String(baris.diterbitkan ?? ""),
    ukuran: Number(baris.ukuran ?? 0),
    diubahPada: String(baris.diubah_pada ?? ""),
    jumlahChunk: Number(baris.jumlah_chunk ?? 0),
    unggahanId: String(baris.unggahan_id ?? ""),
  };
}

async function bacaSemuaMeta(db: Client): Promise<MetaJadwalPdf[]> {
  const r = await db.execute('SELECT * FROM "jadwal_pdf"');
  return r.rows.map((x) => metaDariBaris(x as Record<string, unknown>));
}

async function bacaChunkBerkas(
  db: Client,
  id: string
): Promise<{ urutan: number; data: string; unggahanId: string }[]> {
  const r = await db.execute('SELECT * FROM "jadwal_pdf_chunk"');
  return r.rows
    .filter((x) => String(x.id_jadwal) === id)
    .map((x) => ({
      urutan: Number(x.urutan),
      data: String(x.data),
      unggahanId: String(x.unggahan_id ?? ""),
    }))
    .sort((a, b) => a.urutan - b.urutan);
}

/** Chunk sah milik unggahan yang ditunjuk metadata. */
function chunkUntukMeta(
  meta: MetaJadwalPdf,
  chunk: { urutan: number; data: string; unggahanId: string }[]
): { urutan: number; data: string }[] {
  const id = meta.unggahanId ?? "";
  const cocok = id ? chunk.filter((c) => c.unggahanId === id) : chunk;
  return cocok.map((c) => ({ urutan: c.urutan, data: c.data }));
}

/** Daftar metadata berkas yang TERSEDIA (unggahan tuntas saja). */
export async function daftarJadwalPdfTersedia(
  db: Client
): Promise<MetaJadwalPdf[]> {
  const semua = await bacaSemuaMeta(db);
  const tersedia: MetaJadwalPdf[] = [];
  for (const meta of semua) {
    if (meta.jumlahChunk <= 0) continue;
    const chunk = chunkUntukMeta(meta, await bacaChunkBerkas(db, meta.id));
    if (chunk.length >= meta.jumlahChunk) tersedia.push(meta);
  }
  return tersedia;
}

/** Isi berkas utuh (base64 terakit); null bila tidak tersedia. */
export async function ambilFileJadwalPdf(
  db: Client,
  id: string
): Promise<{ namaBerkas: string; dataBase64: string } | null> {
  const semua = await bacaSemuaMeta(db);
  const meta = semua.find((m) => m.id === id);
  if (!meta || meta.jumlahChunk <= 0) return null;
  const chunk = chunkUntukMeta(meta, await bacaChunkBerkas(db, id));
  const potongan = chunk.slice(0, meta.jumlahChunk).map((c) => c.data);
  if (potongan.length < meta.jumlahChunk) return null;
  return { namaBerkas: meta.namaBerkas, dataBase64: rakitBase64(potongan) };
}

export interface ChunkJadwalPdfMasuk {
  id: string;
  urutan: number;
  total: number;
  /** Wajib pada chunk urutan 0. */
  judul?: string;
  /** Wajib pada chunk urutan 0. */
  namaBerkas?: string;
  /** Wajib pada chunk urutan 0. */
  jenjang?: string;
  /** Wajib pada chunk urutan 0 (label terbit, mis. "Baru saja"). */
  diterbitkan?: string;
  /** Wajib pada chunk urutan 0 (byte berkas asli). */
  ukuran?: number;
  data: string;
  /** Id kesatuan unggahan — dibuat klien sekali per proses unggah
      dan dibawa SETIAP chunk unggahan itu. */
  unggahanId: string;
}

/**
 * Simpan satu chunk unggahan berkas jadwal. Semantik identik
 * simpanChunkPedoman: chunk 0 memulai penggantian (metadata
 * jumlah_chunk 0 — berkas lama langsung tidak tersedia), chunk
 * unggahan lain ditolak diam-diam, penuntasan hanya oleh chunk
 * penuntas milik unggahan berjalan dengan jumlah chunk lengkap.
 * Mengembalikan true bila chunk ini menuntaskan unggahan.
 */
export async function simpanChunkJadwalPdf(
  db: Client,
  masuk: ChunkJadwalPdfMasuk
): Promise<boolean> {
  const { id, urutan, total, data, unggahanId } = masuk;

  if (urutan !== 0) {
    const semua = await bacaSemuaMeta(db);
    const meta = semua.find((m) => m.id === id);
    if (!meta || meta.unggahanId !== unggahanId) return false;
  }

  const pernyataan: InStatement[] = [];
  if (urutan === 0) {
    pernyataan.push({
      sql: "DELETE FROM jadwal_pdf_chunk WHERE id_jadwal = ?",
      args: [id],
    });
    pernyataan.push({
      sql: `INSERT INTO jadwal_pdf (id, judul, nama_berkas, jenjang, diterbitkan, ukuran, diubah_pada, jumlah_chunk, unggahan_id)
            VALUES (?, ?, ?, ?, ?, ?, '', 0, ?)
            ON CONFLICT(id) DO UPDATE SET
              judul = excluded.judul,
              nama_berkas = excluded.nama_berkas,
              jenjang = excluded.jenjang,
              diterbitkan = excluded.diterbitkan,
              ukuran = excluded.ukuran,
              diubah_pada = '',
              jumlah_chunk = 0,
              unggahan_id = excluded.unggahan_id`,
      args: [
        id,
        masuk.judul ?? "",
        masuk.namaBerkas ?? "",
        masuk.jenjang ?? "",
        masuk.diterbitkan ?? "",
        masuk.ukuran ?? 0,
        unggahanId,
      ],
    });
  }
  pernyataan.push({
    sql: `INSERT INTO jadwal_pdf_chunk (id_jadwal, urutan, data, unggahan_id) VALUES (?, ?, ?, ?)
          ON CONFLICT(id_jadwal, urutan) DO UPDATE SET data = excluded.data, unggahan_id = excluded.unggahan_id`,
    args: [id, urutan, data, unggahanId],
  });
  await db.batch(pernyataan, "write");

  if (urutan !== total - 1) return false;

  const tersimpan = await bacaChunkBerkas(db, id);
  const milikUnggahan = tersimpan.filter((c) => c.unggahanId === unggahanId);
  if (milikUnggahan.length < total) return false;
  await db.execute({
    sql: "UPDATE jadwal_pdf SET jumlah_chunk = ?, diubah_pada = ? WHERE id = ?",
    args: [total, new Date().toISOString(), id],
  });
  return true;
}

/** Hapus satu berkas jadwal (metadata + semua chunk-nya). */
export async function hapusJadwalPdf(db: Client, id: string): Promise<void> {
  await db.batch(
    [
      { sql: "DELETE FROM jadwal_pdf_chunk WHERE id_jadwal = ?", args: [id] },
      { sql: "DELETE FROM jadwal_pdf WHERE id = ?", args: [id] },
    ],
    "write"
  );
}
