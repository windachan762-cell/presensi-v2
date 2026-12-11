/* Pembantu SERVER nama sekolah/yayasan + identitas kop dokumen —
   hanya boleh diimpor route API. Nilai disimpan sebagai satu baris
   JSON di tabel `pengaturan` (kunci "nama-sekolah", bentuk
   {nama, yayasan, alamat}; nilai lama {nama} tetap terbaca dan
   dilengkapi bawaan kop). Bentuk baca mengikuti pola yang terbukti
   mutakhir di basis data ini: SELECT * dari nama tabel berpetik,
   baris dipilih di kode (sama seperti captcha-server). */

import type { Client } from "@libsql/client";
import {
  NAMA_SEKOLAH_BAWAAN,
  uraiKopSekolah,
  uraiNamaSekolah,
  type IdentitasKopSekolah,
} from "./nama-sekolah";

export const KUNCI_NAMA_SEKOLAH = "nama-sekolah";

async function bacaBarisKop(db: Client): Promise<IdentitasKopSekolah> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find((x) => String(x.kunci) === KUNCI_NAMA_SEKOLAH);
  if (!baris) {
    return uraiKopSekolah({ nama: NAMA_SEKOLAH_BAWAAN });
  }
  return uraiKopSekolah(String(baris.nilai ?? ""));
}

/** Baca nama sekolah/yayasan dari tabel pengaturan
    (nilai bawaan bila belum pernah disimpan). */
export async function bacaNamaSekolahServer(db: Client): Promise<string> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find((x) => String(x.kunci) === KUNCI_NAMA_SEKOLAH);
  if (!baris) return NAMA_SEKOLAH_BAWAAN;
  return uraiNamaSekolah(String(baris.nilai ?? ""));
}

/** Baca identitas kop lengkap (nama + yayasan + alamat). */
export async function bacaKopSekolahServer(
  db: Client
): Promise<IdentitasKopSekolah> {
  return bacaBarisKop(db);
}

/** Simpan identitas kop menggantikan nilai yang lama. Medan yang
    tidak dikirim (undefined) mempertahankan nilai tersimpan, agar
    klien lama yang hanya mengirim {nama} tidak menghapus kop. */
export async function simpanKopSekolahServer(
  db: Client,
  kop: Partial<IdentitasKopSekolah> & { nama: string }
): Promise<IdentitasKopSekolah> {
  const lama = await bacaBarisKop(db);
  const baru: IdentitasKopSekolah = {
    nama: kop.nama,
    yayasan: kop.yayasan ?? lama.yayasan,
    alamat: kop.alamat ?? lama.alamat,
  };
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET
            nilai = excluded.nilai,
            diubah_pada = datetime('now')`,
    args: [KUNCI_NAMA_SEKOLAH, JSON.stringify(baru)],
  });
  return baru;
}

/** Simpan nama sekolah/yayasan menggantikan nilai yang lama
    (yayasan & alamat kop dipertahankan). */
export async function simpanNamaSekolahServer(
  db: Client,
  nama: string
): Promise<void> {
  await simpanKopSekolahServer(db, { nama });
}
