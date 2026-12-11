/* Skema awal database Turso Presensi V2 (tahap 1 menuju production).
   Semua pernyataan IDEMPOTEN (CREATE ... IF NOT EXISTS) — aman dijalankan
   berulang dan tidak pernah menghapus/mengubah data yang sudah ada.
   Model: kolom inti untuk saring/urut + kolom `payload` JSON untuk
   keluwesan tahap frontend; rincian kolom dirapikan pada tahap migrasi. */

export const VERSI_SKEMA = "9";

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
  /* Lampiran bukti izin & banding: isi berkas gambar/PDF yang
     diunggah guru, berkunci "izin:<id>" / "banding:<kodeSesi>".
     Dulu hanya NAMA berkas yang disimpan sehingga foto bukti izin/
     banding tidak pernah bisa tampil di permukaan mana pun.
     TIDAK dihapus otomatis (mengikuti umur pengajuan/banding). */
  `CREATE TABLE IF NOT EXISTS foto_lampiran (
    kunci TEXT PRIMARY KEY,
    data TEXT NOT NULL DEFAULT '',
    mime TEXT NOT NULL DEFAULT 'image/jpeg',
    ukuran INTEGER NOT NULL DEFAULT 0,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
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
  /* ---- Skema v5 (Migrasi Tahap A — SEMUA domain data non-auth) ----
     Satu tabel per domain sinkronisasi penuh (pola Tahap 1): kolom
     `payload` JSON adalah sumber kebenaran bentuk data klien; kolom
     inti tambahan hanya untuk saring/indeks server. Tabel guru,
     admin_akun, penyesuaian & notifikasi sudah ada sejak v1. */
  `CREATE TABLE IF NOT EXISTS guru_edit (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS guru_hapus (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS mapel (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS mapel_guru (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS jabatan (
    id TEXT PRIMARY KEY,
    nama TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS jabatan_guru (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS katalog_penyesuaian (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS pengajuan_sandi (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS lupa_sandi (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS riwayat_keamanan (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS reset_sandi (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS pengajuan_contoh (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS verifikasi_contoh (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS gaji_cair (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS banding (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS kontak_akun (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS riwayat_login (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS piket_klaim (
    id TEXT PRIMARY KEY,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now')),
    payload TEXT NOT NULL DEFAULT '{}'
  )`,
  /* Berkas PDF jadwal (Kelola Jadwal): banyak berkas, satu baris
     metadata per berkas di jadwal_pdf; isi base64 dipecah di
     jadwal_pdf_chunk — pola Pedoman dengan id unggahan utuh:
     berkas hanya tersedia bila jumlah chunk tersimpan dengan
     unggahan_id yang sama mencapai jumlah_chunk metadata. */
  `CREATE TABLE IF NOT EXISTS jadwal_pdf (
    id TEXT PRIMARY KEY,
    judul TEXT NOT NULL DEFAULT '',
    nama_berkas TEXT NOT NULL DEFAULT '',
    jenjang TEXT NOT NULL DEFAULT '',
    diterbitkan TEXT NOT NULL DEFAULT '',
    ukuran INTEGER NOT NULL DEFAULT 0,
    diubah_pada TEXT NOT NULL DEFAULT '',
    jumlah_chunk INTEGER NOT NULL DEFAULT 0,
    unggahan_id TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS jadwal_pdf_chunk (
    id_jadwal TEXT NOT NULL,
    urutan INTEGER NOT NULL,
    data TEXT NOT NULL DEFAULT '',
    unggahan_id TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (id_jadwal, urutan)
  )`,
  /* ---- Skema v6 (Migrasi Tahap B — AUTH SERVER) ----
     Pengguna ternormalisasi: sandi HANYA sebagai hash scrypt
     (lib/auth-server), secret TOTP tersimpan di server, sesi adalah
     baris server dengan token ter-hash SHA-256 (token polos hanya
     hidup di perangkat pemilik sesi). Kode pemulihan tersimpan
     sebagai hash SHA-256 dari inti kode — kode polos hanya tampil
     sekali saat dibuat. */
  `CREATE TABLE IF NOT EXISTS pengguna (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL DEFAULT '',
    nip TEXT NOT NULL DEFAULT '',
    nama TEXT NOT NULL DEFAULT '',
    peran TEXT NOT NULL DEFAULT 'guru',
    sandi_hash TEXT NOT NULL DEFAULT '',
    aktif INTEGER NOT NULL DEFAULT 1,
    guru_id TEXT NOT NULL DEFAULT '',
    totp_secret TEXT NOT NULL DEFAULT '',
    totp_calon TEXT NOT NULL DEFAULT '',
    totp_aktif INTEGER NOT NULL DEFAULT 0,
    totp_sejak TEXT NOT NULL DEFAULT '',
    migrasi_pada TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_pengguna_email ON pengguna (email)`,
  `CREATE TABLE IF NOT EXISTS sesi_server (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL DEFAULT '',
    pengguna_id TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    perangkat TEXT NOT NULL DEFAULT '{}',
    ingat INTEGER NOT NULL DEFAULT 0,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    kedaluwarsa TEXT NOT NULL DEFAULT '',
    terakhir TEXT NOT NULL DEFAULT '',
    dicabut INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sesi_server_pengguna ON sesi_server (pengguna_id, dicabut)`,
  `CREATE TABLE IF NOT EXISTS tantangan_login (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL DEFAULT '',
    pengguna_id TEXT NOT NULL DEFAULT '',
    payload TEXT NOT NULL DEFAULT '{}',
    percobaan INTEGER NOT NULL DEFAULT 0,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    kedaluwarsa TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS kode_pemulihan_server (
    id TEXT PRIMARY KEY,
    pengguna_id TEXT NOT NULL DEFAULT '',
    kode_hash TEXT NOT NULL DEFAULT '',
    terpakai INTEGER NOT NULL DEFAULT 0,
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kode_pemulihan_pengguna ON kode_pemulihan_server (pengguna_id, terpakai)`,
  /* Penghitung gagal sandi per akun untuk CAPTCHA adaptif di server:
     data = JSON daftar cap waktu (ms) dalam jendela 15 menit. */
  `CREATE TABLE IF NOT EXISTS login_gagal (
    kunci TEXT PRIMARY KEY,
    data TEXT NOT NULL DEFAULT '[]',
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  /* Skema v7 (FCM push): token registrasi perangkat APK per akun.
     Satu baris per token perangkat; token yang sama berpindah akun
     mengikuti login terakhir di perangkat itu. Token mati
     (UNREGISTERED dsb.) dibersihkan pengirim server. */
  `CREATE TABLE IF NOT EXISTS token_fcm (
    token TEXT PRIMARY KEY,
    email TEXT NOT NULL DEFAULT '',
    pengguna_id TEXT NOT NULL DEFAULT '',
    perangkat TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_token_fcm_email ON token_fcm (email)`,
  /* Skema v8 (Bot Telegram): antrean kirim anti-duplikat per
     peristiwa (kunci), pelacakan pesan terkirim per entitas agar
     bisa diperbarui sesudah diputuskan, dan audit keputusan.
     Token bot + konfigurasi hidup di tabel pengaturan
     (kunci "telegram-bot" / "telegram-konfig"). */
  `CREATE TABLE IF NOT EXISTS telegram_antrean (
    kunci TEXT PRIMARY KEY,
    jenis TEXT NOT NULL DEFAULT '',
    payload TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'menunggu',
    percobaan INTEGER NOT NULL DEFAULT 0,
    coba_lagi_pada TEXT NOT NULL DEFAULT '',
    galat TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    terkirim_pada TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE INDEX IF NOT EXISTS idx_telegram_antrean_status ON telegram_antrean (status, coba_lagi_pada)`,
  `CREATE TABLE IF NOT EXISTS telegram_pesan (
    kunci TEXT PRIMARY KEY,
    kode TEXT NOT NULL DEFAULT '',
    jenis TEXT NOT NULL DEFAULT '',
    chat_id TEXT NOT NULL DEFAULT '',
    thread_id INTEGER NOT NULL DEFAULT 0,
    message_id INTEGER NOT NULL DEFAULT 0,
    berfoto INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'menunggu',
    konteks TEXT NOT NULL DEFAULT '{}',
    diputuskan_oleh TEXT NOT NULL DEFAULT '',
    diputuskan_pada TEXT NOT NULL DEFAULT '',
    via TEXT NOT NULL DEFAULT '',
    alasan TEXT NOT NULL DEFAULT '',
    dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
    diubah_pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_telegram_pesan_kode ON telegram_pesan (kode)`,
  /* Skema v9 (topik General): telegram_audit menjadi SATU sumber
     audit aksi admin — kolom kelompok/rincian/kunci_gabung/
     terkirim_general/pada_ms untuk Riwayat Admin. Basis lama
     dimigrasi lewat KOLOM_TAMBAHAN (ALTER idempoten). */
  `CREATE TABLE IF NOT EXISTS telegram_audit (
    id TEXT PRIMARY KEY,
    kunci TEXT NOT NULL DEFAULT '',
    aksi TEXT NOT NULL DEFAULT '',
    oleh TEXT NOT NULL DEFAULT '',
    telegram_id TEXT NOT NULL DEFAULT '',
    via TEXT NOT NULL DEFAULT '',
    alasan TEXT NOT NULL DEFAULT '',
    kelompok TEXT NOT NULL DEFAULT '',
    rincian TEXT NOT NULL DEFAULT '{}',
    kunci_gabung TEXT NOT NULL DEFAULT '',
    terkirim_general INTEGER NOT NULL DEFAULT 0,
    pada_ms INTEGER NOT NULL DEFAULT 0,
    pada TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_telegram_audit_gabung ON telegram_audit (kunci_gabung, pada_ms)`,
];

/* Kolom tambahan skema v4 (audit 2026-12-09, butir S3): penanda
   kesatuan unggahan pedoman. Basis data lama (v1–v3) belum punya
   kolom ini dan SQLite tidak mendukung ADD COLUMN IF NOT EXISTS,
   jadi penegakannya dilakukan berkode di lib/turso-server
   (tegakkanKolomV4): periksa PRAGMA table_info, ALTER hanya bila
   kolom belum ada — idempoten dan tidak menyentuh data. */
export const KOLOM_TAMBAHAN: { tabel: string; kolom: string; ddl: string }[] = [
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
  // Skema v9: kolom Riwayat Admin pada telegram_audit lama.
  { tabel: "telegram_audit", kolom: "kelompok", ddl: "ALTER TABLE telegram_audit ADD COLUMN kelompok TEXT NOT NULL DEFAULT ''" },
  { tabel: "telegram_audit", kolom: "rincian", ddl: "ALTER TABLE telegram_audit ADD COLUMN rincian TEXT NOT NULL DEFAULT '{}'" },
  { tabel: "telegram_audit", kolom: "kunci_gabung", ddl: "ALTER TABLE telegram_audit ADD COLUMN kunci_gabung TEXT NOT NULL DEFAULT ''" },
  { tabel: "telegram_audit", kolom: "terkirim_general", ddl: "ALTER TABLE telegram_audit ADD COLUMN terkirim_general INTEGER NOT NULL DEFAULT 0" },
  { tabel: "telegram_audit", kolom: "pada_ms", ddl: "ALTER TABLE telegram_audit ADD COLUMN pada_ms INTEGER NOT NULL DEFAULT 0" },
];

/** Nama lama dipertahankan untuk pemanggil yang sudah ada. */
export const KOLOM_V4 = KOLOM_TAMBAHAN;

/** Daftar versi skema yang dikenal route Pulihkan DB. */
export const VERSI_SKEMA_DIKENAL = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Nama tabel aplikasi V2 (di luar tabel internal sqlite/libsql).
    Dipakai sebagai daftar CADANGAN/pengetahuan aplikasi — enumerasi
    backup & status bersifat DINAMIS (katalog database + daftar ini),
    jadi tabel baru yang belum dikenal daftar ini tetap terbackup. */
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
  "foto_lampiran",
  "pedoman",
  "pedoman_chunk",
  "guru_edit",
  "guru_hapus",
  "mapel",
  "mapel_guru",
  "jabatan",
  "jabatan_guru",
  "katalog_penyesuaian",
  "pengajuan_sandi",
  "lupa_sandi",
  "riwayat_keamanan",
  "reset_sandi",
  "pengajuan_contoh",
  "verifikasi_contoh",
  "gaji_cair",
  "banding",
  "kontak_akun",
  "riwayat_login",
  "piket_klaim",
  "jadwal_pdf",
  "jadwal_pdf_chunk",
  "pengguna",
  "sesi_server",
  "tantangan_login",
  "kode_pemulihan_server",
  "login_gagal",
  "token_fcm",
  "telegram_antrean",
  "telegram_pesan",
  "telegram_audit",
];
