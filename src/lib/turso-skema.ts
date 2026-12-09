/* Skema awal database Turso Presensi V2 (tahap 1 menuju production).
   Semua pernyataan IDEMPOTEN (CREATE ... IF NOT EXISTS) — aman dijalankan
   berulang dan tidak pernah menghapus/mengubah data yang sudah ada.
   Model: kolom inti untuk saring/urut + kolom `payload` JSON untuk
   keluwesan tahap frontend; rincian kolom dirapikan pada tahap migrasi. */

export const VERSI_SKEMA = "4";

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
  /* Foto bukti presensi/piket: data base64 foto terkompresi (tanpa
     awalan data URL). Baris tabel ini OTOMATIS DIHAPUS setelah 60 hari
     oleh cron /api/db/cron — lihat lib/foto-retensi.ts. */
  `CREATE TABLE IF NOT EXISTS foto_bukti (
    id TEXT PRIMARY KEY,
    sesi_id TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL DEFAULT '',
    mime TEXT NOT NULL DEFAULT 'image/jpeg',
    ukuran INTEGER NOT NULL DEFAULT 0,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_foto_bukti_dibuat ON foto_bukti (dibuat_pada)`,
  `CREATE INDEX IF NOT EXISTS idx_foto_bukti_sesi ON foto_bukti (sesi_id)`,
  /* Foto profil guru & admin: TIDAK PERNAH dihapus otomatis — tidak
     ada kolom kedaluwarsa dan logika pembersihan tidak menyentuh
     tabel ini. Baris hanya berubah bila pemiliknya mengganti foto. */
  `CREATE TABLE IF NOT EXISTS foto_profil (
    email TEXT PRIMARY KEY,
    data TEXT NOT NULL DEFAULT '',
    mime TEXT NOT NULL DEFAULT 'image/jpeg',
    diperbarui_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  /* Pedoman penggunaan (fitur Bantuan): satu berkas PDF per peran
     ('guru' | 'admin'), diunggah Admin Sekolah. Metadata di tabel
     pedoman; isi berkas dipecah menjadi potongan base64 di
     pedoman_chunk karena satu nilai/permintaan besar tidak aman.
     jumlah_chunk = 0 berarti unggahan sedang berjalan/belum tuntas;
     berkas hanya dianggap tersedia bila jumlah chunk tersimpan
     sama dengan jumlah_chunk. TIDAK ada penghapusan otomatis. */
  `CREATE TABLE IF NOT EXISTS pedoman (
    peran TEXT PRIMARY KEY,
    nama_file TEXT NOT NULL DEFAULT '',
    ukuran INTEGER NOT NULL DEFAULT 0,
    diubah_pada TEXT NOT NULL DEFAULT '',
    jumlah_chunk INTEGER NOT NULL DEFAULT 0,
    unggahan_id TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS pedoman_chunk (
    peran TEXT NOT NULL,
    urutan INTEGER NOT NULL,
    data TEXT NOT NULL DEFAULT '',
    unggahan_id TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (peran, urutan)
  )`,
];

/* Kolom tambahan skema v4 (audit 2026-12-09, butir S3): penanda
   kesatuan unggahan pedoman. Basis data lama (v1–v3) belum punya
   kolom ini dan SQLite tidak mendukung ADD COLUMN IF NOT EXISTS,
   jadi penegakannya dilakukan berkode di lib/turso-server
   (tegakkanKolomV4): periksa PRAGMA table_info, ALTER hanya bila
   kolom belum ada — idempoten dan tidak menyentuh data. */
export const KOLOM_V4: { tabel: string; kolom: string; ddl: string }[] = [
  {
    tabel: "pedoman",
    kolom: "unggahan_id",
    ddl: "ALTER TABLE pedoman ADD COLUMN unggahan_id TEXT NOT NULL DEFAULT ''",
  },
  {
    tabel: "pedoman_chunk",
    kolom: "unggahan_id",
    ddl: "ALTER TABLE pedoman_chunk ADD COLUMN unggahan_id TEXT NOT NULL DEFAULT ''",
  },
];

/** Daftar versi skema yang dikenal route Pulihkan DB. */
export const VERSI_SKEMA_DIKENAL = ["1", "2", "3", "4"];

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
  "foto_bukti",
  "foto_profil",
  "pedoman",
  "pedoman_chunk",
];
