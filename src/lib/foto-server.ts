/* Pembantu SERVER foto — hanya boleh diimpor route API.
   Foto bukti presensi/piket disimpan di tabel foto_bukti dan otomatis
   dihapus setelah 60 hari (cron). Foto profil disimpan di tabel
   foto_profil dan TIDAK PERNAH dihapus otomatis.
   Data foto disimpan sebagai base64 (tanpa awalan data URL). */

import type { Client } from "@libsql/client";
import { batasIsoFotoBukti } from "./foto-retensi";

/** Batas ukuran foto yang diterima server (hasil kompresi klien ±150 KB). */
export const MAKS_UKURAN_FOTO_BYTES = 400 * 1024;

export interface FotoTerurai {
  mime: string;
  base64: string;
  ukuranBytes: number;
}

const POLA_DATA_URL = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/;

/** Urai & validasi data URL gambar; null bila format/ukuran tidak sah. */
export function uraiDataUrlFoto(dataUrl: unknown): FotoTerurai | null {
  if (typeof dataUrl !== "string") return null;
  const cocok = POLA_DATA_URL.exec(dataUrl.trim());
  if (!cocok) return null;
  const base64 = cocok[2].replace(/\s+/g, "");
  const ukuranBytes = Math.floor((base64.length * 3) / 4);
  if (ukuranBytes <= 0 || ukuranBytes > MAKS_UKURAN_FOTO_BYTES) return null;
  const mime = cocok[1] === "image/jpg" ? "image/jpeg" : cocok[1];
  return { mime, base64, ukuranBytes };
}

function buatIdFoto(): string {
  return `foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Simpan foto bukti untuk satu sesi; mengembalikan id foto. */
export async function simpanFotoBukti(
  db: Client,
  sesiId: string,
  foto: FotoTerurai
): Promise<string> {
  const id = buatIdFoto();
  await db.execute({
    sql: "INSERT INTO foto_bukti (id, sesi_id, data, mime, ukuran, dibuat_pada) VALUES (?, ?, ?, ?, ?, ?)",
    args: [id, sesiId, foto.base64, foto.mime, foto.ukuranBytes, new Date().toISOString()],
  });
  return id;
}

export interface FotoTersimpan {
  base64: string;
  mime: string;
}

/** Ambil foto bukti; null bila tidak ada (termasuk sudah terhapus cron). */
export async function ambilFotoBukti(db: Client, id: string): Promise<FotoTersimpan | null> {
  const r = await db.execute({
    sql: "SELECT data, mime FROM foto_bukti WHERE id = ?",
    args: [id],
  });
  if (r.rows.length === 0) return null;
  return { base64: String(r.rows[0].data), mime: String(r.rows[0].mime) };
}

/** Simpan/ganti foto profil per email (upsert). Profil tidak kedaluwarsa. */
export async function simpanFotoProfil(
  db: Client,
  email: string,
  foto: FotoTerurai
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO foto_profil (email, data, mime, diperbarui_pada) VALUES (?, ?, ?, ?)
          ON CONFLICT(email) DO UPDATE SET data = excluded.data, mime = excluded.mime, diperbarui_pada = excluded.diperbarui_pada`,
    args: [email, foto.base64, foto.mime, new Date().toISOString()],
  });
}

/** Ambil foto profil per email; null bila pemiliknya belum pernah ganti foto. */
export async function ambilFotoProfil(db: Client, email: string): Promise<FotoTersimpan | null> {
  const r = await db.execute({
    sql: "SELECT data, mime FROM foto_profil WHERE email = ?",
    args: [email],
  });
  if (r.rows.length === 0) return null;
  return { base64: String(r.rows[0].data), mime: String(r.rows[0].mime) };
}

/**
 * Hapus foto bukti yang dibuat LEBIH dari 60 hari lalu.
 * Hanya menyentuh tabel foto_bukti — foto_profil tidak pernah dihapus.
 * Mengembalikan jumlah baris terhapus + batas ISO yang dipakai.
 */
export async function hapusFotoBuktiKedaluwarsa(
  db: Client,
  sekarang: Date = new Date()
): Promise<{ terhapus: number; batasIso: string }> {
  const batasIso = batasIsoFotoBukti(sekarang);
  const r = await db.execute({
    sql: "DELETE FROM foto_bukti WHERE dibuat_pada < ?",
    args: [batasIso],
  });
  return { terhapus: r.rowsAffected, batasIso };
}

/** Respons HTTP gambar dari foto tersimpan. */
export function responsGambar(foto: FotoTersimpan): Response {
  const buf = Buffer.from(foto.base64, "base64");
  return new Response(buf, {
    headers: {
      "Content-Type": foto.mime,
      "Content-Length": String(buf.byteLength),
      "Cache-Control": "private, max-age=86400",
    },
  });
}
