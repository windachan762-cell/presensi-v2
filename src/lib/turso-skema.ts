/* Skema awal database Turso Presensi V2 (tahap 1 menuju production).
   Semua pernyataan IDEMPOTEN (CREATE ... IF NOT EXISTS) — aman dijalankan
   berulang dan tidak pernah menghapus/mengubah data yang sudah ada.
   Model: kolom inti untuk saring/urut + kolom `payload` JSON untuk
   keluwesan tahap frontend; rincian kolom dirapikan pada tahap migrasi. */

export const VERSI_SKEMA = "1";

export const SKEMA_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS _meta (
    kunci TEXT PRIMARY KEY,
    nilai TEXT NOT NULL,
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS guru (
    id TEXT PRIMARY KEY,
    nama TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    nip TEXT NOT NULL DEFAULT '',
    aktif INTEGER NOT NULL DEFAULT 1,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS admin_akun (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL DEFAULT '',
    nama TEXT NOT NULL DEFAULT '',
    peran TEXT NOT NULL DEFAULT 'admin',
    aktif INTEGER NOT NULL DEFAULT 1,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS jadwal_guru (
    id TEXT PRIMARY KEY,
    guru_id TEXT NOT NULL DEFAULT '',
    hari TEXT NOT NULL DEFAULT '',
    jam_mulai TEXT NOT NULL DEFAULT '',
    jam_selesai TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_jadwal_guru ON jadwal_guru (guru_id, hari)`,
  `CREATE TABLE IF NOT EXISTS sesi_presensi (
    id TEXT PRIMARY KEY,
    guru_id TEXT NOT NULL DEFAULT '',
    tanggal TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT '',
    status_verifikasi TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sesi_guru_tanggal ON sesi_presensi (guru_id, tanggal)`,
  `CREATE TABLE IF NOT EXISTS izin (
    id TEXT PRIMARY KEY,
    guru_id TEXT NOT NULL DEFAULT '',
    tanggal_mulai TEXT NOT NULL DEFAULT '',
    tanggal_selesai TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS penyesuaian (
    id TEXT PRIMARY KEY,
    guru_id TEXT NOT NULL DEFAULT '',
    tanggal TEXT NOT NULL DEFAULT '',
    jenis TEXT NOT NULL DEFAULT '',
    nominal INTEGER NOT NULL DEFAULT 0,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS libur (
    id TEXT PRIMARY KEY,
    tanggal_mulai TEXT NOT NULL DEFAULT '',
    tanggal_selesai TEXT NOT NULL DEFAULT '',
    keterangan TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS notifikasi (
    id TEXT PRIMARY KEY,
    penerima TEXT NOT NULL DEFAULT '',
    jenis TEXT NOT NULL DEFAULT '',
    dibaca INTEGER NOT NULL DEFAULT 0,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS pengaturan (
    kunci TEXT PRIMARY KEY,
    nilai TEXT NOT NULL DEFAULT '',
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
];

/** Nama tabel aplikasi V2 (di luar tabel internal sqlite/libsql). */
export const TABEL_V2 = [
  "_meta",
  "guru",
  "admin_akun",
  "jadwal_guru",
  "sesi_presensi",
  "izin",
  "penyesuaian",
  "libur",
  "notifikasi",
  "pengaturan",
];
