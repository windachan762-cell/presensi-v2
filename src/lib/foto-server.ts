/* Pembantu SERVER foto — hanya boleh diimpor route API.
   Foto bukti presensi/piket disimpan di tabel foto_bukti dan otomatis
   dihapus setelah 60 hari (cron). Foto profil disimpan di tabel
   foto_profil dan TIDAK PERNAH dihapus otomatis.
   Data foto disimpan sebagai base64 (tanpa awalan data URL). */

import type { Client } from "@libsql/client";
import { batasIsoFotoBukti } from "./foto-retensi";
import { PASANGAN_EMAIL_PROFIL } from "./pasangan-profil";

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
  /** Sesi pemilik foto bukti (kosong untuk foto profil). */
  sesiId?: string;
}

/* CATATAN BENTUK BACA (terbukti di produksi basis data ini, sama
   seperti catatan di turso-server.ts): kueri titik
   `SELECT ... WHERE id = ?` pada lapisan sqld bisa menyajikan potret
   BASI — foto yang barisnya sudah dihapus (mis. lewat Pulihkan DB)
   tetap terbaca ada, padahal baca per tabel penuh membuktikan tabel
   sudah kosong. Karena itu pengambilan foto di bawah memakai bentuk
   baca yang terbukti mutakhir: baca baris tabel TANPA WHERE (pola
   yang sama dengan Backup DB & ambilStatusTurso), lalu baris yang
   dicari dipilih di kode. Konsekuensinya seluruh baris tabel ikut
   terbawa ke memori — dapat diterima pada skala sekolah ini dan
   merupakan harga kesegaran data yang sudah terbukti.
   Bentuknya disamakan PERSIS dengan bacaBackupDb (SELECT * dengan
   nama tabel berpetik): pada uji produksi, bentuk
   `SELECT id, data, mime FROM foto_bukti` (daftar kolom, tanpa
   petik) TERBUKTI masih menyajikan baris yang sudah dihapus pada
   saat yang sama ketika `SELECT * FROM "foto_bukti"` milik Backup
   DB membuktikan tabel kosong — jadi bukan sekadar "tanpa WHERE",
   bentuk kuerinya harus identik dengan yang terbukti mutakhir. */

/** Ambil foto bukti; null bila tidak ada (termasuk sudah terhapus cron). */
export async function ambilFotoBukti(db: Client, id: string): Promise<FotoTersimpan | null> {
  const r = await db.execute('SELECT * FROM "foto_bukti"');
  const baris = r.rows.find((x) => String(x.id) === id);
  if (!baris) return null;
  return {
    base64: String(baris.data),
    mime: String(baris.mime),
    sesiId: String(baris.sesi_id ?? ""),
  };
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

/* Pasangan wajah email SATU ORANG yang sama kini tinggal di
   lib/pasangan-profil.ts dan DITURUNKAN dari definisi akun di
   lib/dummy.ts (audit S4) — lihat penjelasan di modul itu. Diekspor
   ulang di sini agar pemakai lama tidak berubah. */
export { PASANGAN_EMAIL_PROFIL } from "./pasangan-profil";

/** Hapus foto profil satu email (termasuk wajah pasangannya bila
    diminta pemanggil lewat daftar email). */
export async function hapusFotoProfil(
  db: Client,
  email: string
): Promise<void> {
  await db.execute({
    sql: "DELETE FROM foto_profil WHERE email = ?",
    args: [email],
  });
}

/** Ambil foto profil per email; null bila pemiliknya belum pernah ganti foto.
    Bentuk baca sama dengan ambilFotoBukti di atas (baca tabel penuh,
    pilih di kode) — lihat catatan bentuk baca di sana.
    Bila email yang diminta belum punya foto, dicoba email wajah
    pasangannya (lihat PASANGAN_EMAIL_PROFIL) sebelum menyerah. */
export async function ambilFotoProfil(db: Client, email: string): Promise<FotoTersimpan | null> {
  const r = await db.execute('SELECT * FROM "foto_profil"');
  const baris = r.rows.find((x) => String(x.email) === email);
  if (baris) return { base64: String(baris.data), mime: String(baris.mime) };
  const pasangan = PASANGAN_EMAIL_PROFIL[email];
  if (pasangan) {
    const barisPasangan = r.rows.find((x) => String(x.email) === pasangan);
    if (barisPasangan) {
      return { base64: String(barisPasangan.data), mime: String(barisPasangan.mime) };
    }
  }
  return null;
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

/**
 * Respons HTTP gambar dari foto tersimpan.
 * Audit R3: foto BUKTI memakai "private, no-cache" — bukti yang
 * sudah dihapus cron/pemulihan tidak boleh tetap tampil dari cache
 * peramban sampai 24 jam. Foto PROFIL tidak kedaluwarsa dan jarang
 * berubah, jadi cache sehariannya dipertahankan.
 */
export function responsGambar(
  foto: FotoTersimpan,
  jenis: "bukti" | "profil" = "profil"
): Response {
  const buf = Buffer.from(foto.base64, "base64");
  return new Response(buf, {
    headers: {
      "Content-Type": foto.mime,
      "Content-Length": String(buf.byteLength),
      "Cache-Control":
        jenis === "bukti" ? "private, no-cache" : "private, max-age=86400",
    },
  });
}

/* ---------- Lampiran bukti izin & banding ----------
   Isi berkas bukti yang diunggah guru (gambar terkompresi klien
   atau PDF), berkunci "izin:<id>" / "banding:<kodeSesi>".
   TIDAK dihapus otomatis — cron retensi hanya menyentuh foto_bukti. */

/** Batas lampiran PDF (gambar mengikuti MAKS_UKURAN_FOTO_BYTES). */
export const MAKS_UKURAN_LAMPIRAN_PDF_BYTES = 1536 * 1024;

const POLA_DATA_URL_LAMPIRAN =
  /^data:(image\/(?:jpeg|jpg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=\s]+)$/;

/** Urai & validasi data URL lampiran; null bila format/ukuran tidak sah. */
export function uraiDataUrlLampiran(dataUrl: unknown): FotoTerurai | null {
  if (typeof dataUrl !== "string") return null;
  const cocok = POLA_DATA_URL_LAMPIRAN.exec(dataUrl.trim());
  if (!cocok) return null;
  const base64 = cocok[2].replace(/\s+/g, "");
  const ukuranBytes = Math.floor((base64.length * 3) / 4);
  const batas =
    cocok[1] === "application/pdf"
      ? MAKS_UKURAN_LAMPIRAN_PDF_BYTES
      : MAKS_UKURAN_FOTO_BYTES;
  if (ukuranBytes <= 0 || ukuranBytes > batas) return null;
  const mime = cocok[1] === "image/jpg" ? "image/jpeg" : cocok[1];
  return { mime, base64, ukuranBytes };
}

/** Simpan/ganti lampiran bukti satu kunci (upsert). */
export async function simpanFotoLampiran(
  db: Client,
  kunci: string,
  berkas: FotoTerurai,
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO foto_lampiran (kunci, data, mime, ukuran, dibuat_pada)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(kunci) DO UPDATE SET data = excluded.data,
            mime = excluded.mime, ukuran = excluded.ukuran,
            dibuat_pada = excluded.dibuat_pada`,
    args: [kunci, berkas.base64, berkas.mime, berkas.ukuranBytes, new Date().toISOString()],
  });
}

/** Ambil lampiran bukti; null bila belum ada. Bentuk baca tabel
    penuh yang sama dengan ambilFotoBukti (lihat catatan di sana). */
export async function ambilFotoLampiran(
  db: Client,
  kunci: string,
): Promise<FotoTersimpan | null> {
  const r = await db.execute('SELECT * FROM "foto_lampiran"');
  const baris = r.rows.find((x) => String(x.kunci) === kunci);
  if (!baris) return null;
  return { base64: String(baris.data), mime: String(baris.mime) };
}
