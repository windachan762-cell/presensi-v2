/* Pembantu SERVER Backup & Pulihkan DATABASE Turso — hanya route API.
   Format berkas: { aplikasi:"presensi-v2", jenis:"backup-db",
   versiSkema, dibuatPada, tabel: { nama: [baris...] } }.
   Foto ikut sebagai base64 di kolom data (foto_bukti & foto_profil),
   termasuk tanggal aslinya — aturan 60 hari foto bukti tetap berlaku
   dari tanggal foto dibuat, bukan dari tanggal pemulihan. */

import type { Client, InStatement } from "@libsql/client";
import { TABEL_V2, VERSI_SKEMA, VERSI_SKEMA_DIKENAL } from "./turso-skema";

export interface BerkasBackupDb {
  aplikasi: string;
  jenis: string;
  versiSkema: string;
  dibuatPada: string;
  tabel: Record<string, Record<string, unknown>[]>;
}

type NilaiSel = string | number | null;

/** Ubah nilai sel libsql menjadi nilai JSON yang aman. */
function nilaiAman(v: unknown): NilaiSel {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "number") return v;
  if (typeof v === "bigint") return Number(v);
  if (v instanceof Uint8Array) return Buffer.from(v).toString("base64");
  if (v instanceof ArrayBuffer) return Buffer.from(v).toString("base64");
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

/**
 * Enumerasi tabel database secara DINAMIS (perintah user 2026-12-10:
 * import/export DB mengikuti tabel yang BENAR-BENAR ada, bukan daftar
 * tetap di kode). Kandidat = gabungan katalog sqlite_master (di luar
 * tabel internal sqlite/libsql) dan daftar tabel aplikasi yang
 * dikenal kode (TABEL_V2) — katalog pada basis data ini terbukti bisa
 * menyajikan potret basi, jadi setiap kandidat DIBACA LANGSUNG dan
 * hanya yang benar-benar terbaca yang masuk daftar. Tabel baru di
 * masa depan otomatis ikut tanpa perubahan kode.
 */
export async function daftarTabelDb(db: Client): Promise<string[]> {
  const kandidat = new Set<string>(TABEL_V2);
  try {
    const r = await db.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_libsql%' ESCAPE '\\' ORDER BY name"
    );
    for (const baris of r.rows) {
      const nama = String(baris.name ?? "");
      if (nama) kandidat.add(nama);
    }
  } catch {
    /* katalog tak terbaca — daftar dikenal kode tetap dipakai */
  }
  const ada: string[] = [];
  for (const nama of Array.from(kandidat).sort()) {
    try {
      await db.execute(`SELECT 1 FROM "${nama}" LIMIT 1`);
      ada.push(nama);
    } catch {
      /* tabel tidak benar-benar ada pada potret ini — lewati */
    }
  }
  return ada;
}

/** Tabel SEMENTARA yang TIDAK PERNAH masuk berkas backup (Migrasi
    Tahap B): sesi server & tantangan login adalah keadaan hidup —
    memulihkannya akan menghidupkan sesi lama. Backup mencakup
    pengguna (hash sandi, secret TOTP, hash kode pemulihan di
    kode_pemulihan_server) tetapi BUKAN sesi: karena tabel-tabel ini
    absen dari berkas, pemulihan mengosongkannya (fase pemulihan
    mengosongkan tabel yang absen) — semua sesi tercabut dan semua
    pengguna masuk lagi, persis aturan pemulihan Tahap B. */
export const TABEL_TANPA_BACKUP = [
  "sesi_server",
  "tantangan_login",
  "login_gagal",
  // Token FCM perangkat: keadaan hidup per perangkat — perangkat
  // mendaftar ulang sendiri saat aplikasi dibuka; memulihkan token
  // lama hanya menghidupkan perangkat yang mungkin sudah berganti.
  "token_fcm",
  // Antrean kirim Telegram: keadaan hidup; pesan yang belum terkirim
  // tidak dihidupkan lagi sesudah pemulihan.
  "telegram_antrean",
];

/** Baca SEMUA tabel yang ada menjadi satu berkas backup terstruktur. */
export async function bacaBackupDb(db: Client): Promise<BerkasBackupDb> {
  const tabel: BerkasBackupDb["tabel"] = {};
  for (const nama of await daftarTabelDb(db)) {
    if (TABEL_TANPA_BACKUP.includes(nama)) continue;
    const r = await db.execute(`SELECT * FROM "${nama}"`);
    tabel[nama] = r.rows
      // Token bot Telegram tidak pernah ikut berkas backup yang bisa
      // dibagikan — sesudah pulihkan, tempel token lagi di menu.
      .filter(
        (baris) =>
          !(nama === "pengaturan" && String(baris.kunci) === "telegram-bot"),
      )
      .map((baris) => {
        const o: Record<string, unknown> = {};
        for (const k of Object.keys(baris)) o[k] = nilaiAman(baris[k]);
        return o;
      });
  }
  return {
    aplikasi: "presensi-v2",
    jenis: "backup-db",
    versiSkema: VERSI_SKEMA,
    dibuatPada: new Date().toISOString(),
    tabel,
  };
}

export interface HasilValidasiBackup {
  ok: boolean;
  pesan?: string;
  berkas?: BerkasBackupDb;
}

/** Validasi bentuk berkas backup DB; pesan jelas bila ditolak. */
export function validasiBackupDb(data: unknown): HasilValidasiBackup {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, pesan: "Berkas bukan JSON backup database yang sah (isi bukan objek)." };
  }
  const b = data as Partial<BerkasBackupDb>;
  if (b.aplikasi !== "presensi-v2" || b.jenis !== "backup-db") {
    return {
      ok: false,
      pesan: "Berkas ini bukan Backup Database Presensi V2 (penanda aplikasi/jenis tidak cocok). Gunakan berkas hasil \"Unduh Backup DB\".",
    };
  }
  if (typeof b.versiSkema !== "string" || !VERSI_SKEMA_DIKENAL.includes(b.versiSkema)) {
    return {
      ok: false,
      pesan: `Versi skema backup (${String(b.versiSkema ?? "—")}) tidak dikenal aplikasi ini (dikenal: ${VERSI_SKEMA_DIKENAL.join(", ")}).`,
    };
  }
  if (!b.tabel || typeof b.tabel !== "object" || Array.isArray(b.tabel)) {
    return { ok: false, pesan: "Berkas backup tidak memuat daftar tabel." };
  }
  for (const [nama, baris] of Object.entries(b.tabel)) {
    // Enumerasi dinamis: nama tabel diterima selama berbentuk
    // pengenal SQL yang aman dan bukan tabel internal — tabel yang
    // tidak ada di database tujuan dilewati saat pemulihan (skema
    // ditegakkan kode), bukan menggagalkan seluruh berkas.
    if (
      !/^[A-Za-z_][A-Za-z0-9_]*$/.test(nama) ||
      nama.startsWith("sqlite_") ||
      nama.startsWith("_libsql")
    ) {
      return { ok: false, pesan: `Berkas memuat nama tabel yang tidak sah: ${nama}.` };
    }
    if (!Array.isArray(baris)) {
      return { ok: false, pesan: `Isi tabel ${nama} bukan daftar baris.` };
    }
    // Validasi bentuk baris dasar (audit T4): setiap baris wajib
    // objek polos — baris tak berbentuk ditolak di sini, sebelum
    // satu pun penulisan terjadi.
    for (let i = 0; i < baris.length; i++) {
      const r = baris[i];
      if (!r || typeof r !== "object" || Array.isArray(r)) {
        return {
          ok: false,
          pesan: `Baris ke-${i + 1} pada tabel ${nama} bukan objek baris yang sah.`,
        };
      }
    }
  }
  return { ok: true, berkas: b as BerkasBackupDb };
}

/** Kolom nyata satu tabel di database tujuan. */
async function kolomTabel(db: Client, nama: string): Promise<string[]> {
  const r = await db.execute(`PRAGMA table_info("${nama}")`);
  return r.rows.map((x) => String(x.name));
}

/* ---------- Reset data di server (audit K1) ----------
   Reset dari panel admin dulu HANYA menghapus localStorage — data
   server (jadwal, sesi, izin, libur, foto) bangkit lagi pada muatan
   berikutnya karena tarikan sinkron mengembalikan isi Turso. Fungsi
   ini membersihkan tabel server sesuai cakupan reset, dalam satu
   batch tulis. Tabel `pengaturan` (nama sekolah, CAPTCHA, sumber
   peta, kontak bantuan) dan `_meta` SENGAJA dipertahankan pada
   kedua cakupan: itu setelan aplikasi, bukan data contoh — sama
   seperti Reset Total lokal yang mempertahankan akun masuk. */

export type CakupanResetDb = "presensi" | "total";

/** Tabel yang dibersihkan per cakupan reset. */
export const TABEL_RESET_DB: Record<CakupanResetDb, string[]> = {
  // "Hapus Semua Presensi": sesi, izin, foto bukti presensi, banding,
  // klaim piket (pembersihan lokal cakupan ini memang sudah
  // menghapus kunci piket-klaim & banding selama ini).
  presensi: ["sesi_presensi", "izin", "foto_bukti", "banding", "piket_klaim"],
  // "Reset Total": seluruh data operasional & berkas (Migrasi Tahap A
  // menambah semua tabel domain baru). `admin_akun` SENGAJA tidak
  // dibersihkan — daftar admin dipertahankan Reset Total, persis
  // kunci lokalnya di perangkat (lihat KUNCI_DIPERTAHANKAN_RESET).
  total: [
    "jadwal_guru",
    "sesi_presensi",
    "izin",
    "libur",
    "penyesuaian",
    "notifikasi",
    "foto_bukti",
    "foto_profil",
    "pedoman",
    "pedoman_chunk",
    "guru",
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
    "telegram_antrean",
    "telegram_pesan",
    "telegram_audit",
  ],
};

/**
 * Kunci tabel `pengaturan` milik setelan yang bermigrasi Tahap A
 * (awalan "setelan:" dari lib/setelan-server + konfigurasi Firebase).
 * Reset Total menghapusnya di server karena cermin lokal setelan itu
 * ikut dihapus di perangkat — tanpa ini nilainya bangkit lagi dari
 * tarikan server sesudah reset. Setelan aplikasi yang memang
 * dipertahankan Reset Total (nama sekolah, CAPTCHA, sumber peta,
 * kontak bantuan, metode pembayaran, penanda dikosongkan) TIDAK
 * memakai awalan ini dan tidak disentuh.
 */
export const AWALAN_SETELAN_RESET = "setelan:";
export const KUNCI_PENGATURAN_RESET: string[] = ["firebase-sa", "telegram-bot", "telegram-konfig"];

/** Kosongkan tabel-tabel cakupan reset; kembalikan jumlah baris
    terhapus per tabel. */
export async function bersihkanDbUntukReset(
  db: Client,
  cakupan: CakupanResetDb
): Promise<Record<string, number>> {
  const ada = new Set(await daftarTabelDb(db));
  const tabel = TABEL_RESET_DB[cakupan].filter((t) => ada.has(t));
  const sebelum: Record<string, number> = {};
  for (const nama of tabel) {
    const r = await db.execute(`SELECT COUNT(*) AS n FROM "${nama}"`);
    sebelum[nama] = Number(r.rows[0]?.n ?? 0);
  }
  await db.batch(
    tabel.map((nama) => `DELETE FROM "${nama}"`),
    "write"
  );
  if (cakupan === "total" && ada.has("pengaturan")) {
    // Setelan bermigrasi Tahap A ikut dikosongkan (lihat catatan
    // AWALAN_SETELAN_RESET di atas); baris pengaturan lain dibiarkan.
    const pernyataan: InStatement[] = [
      {
        sql: "DELETE FROM pengaturan WHERE kunci LIKE ? ESCAPE '\\'",
        args: [`${AWALAN_SETELAN_RESET.replace(/%/g, "\\%")}%`],
      },
    ];
    for (const kunci of KUNCI_PENGATURAN_RESET) {
      pernyataan.push({
        sql: "DELETE FROM pengaturan WHERE kunci = ?",
        args: [kunci],
      });
    }
    await db.batch(pernyataan, "write");
  }
  return sebelum;
}

/**
 * Pulihkan database dari berkas backup (audit T4 — menulis ulang
 * dari versi lama yang cacat):
 *
 * - SEMUA tabel yang dikenal ikut dipulihkan. Tabel yang ABSEN di
 *   berkas backup DIKOSONGKAN (dulu dilewati begitu saja — memulihkan
 *   backup skema v2 ke DB v3 meninggalkan pedoman lama tetap tayang
 *   sesudah "pemulihan penuh"). Satu-satunya pengecualian: `_meta`
 *   yang absen dibiarkan apa adanya, karena isinya penanda internal
 *   (versi skema dsb.) yang ditegakkan ulang oleh pastikanSkema.
 * - Urutan dibuat seaman mungkin dalam batas batch per tabel:
 *   FASE 1 menyusun & memvalidasi pernyataan untuk SEMUA tabel
 *   terlebih dahulu (baris tak berbentuk / tanpa kolom yang dikenal
 *   gagal di sini, sebelum satu pun penulisan terjadi); FASE 2 baru
 *   mengeksekusi batch per tabel (satu batch = satu transaksi).
 * - Ringkasan menghitung baris yang BENAR-BENAR ditulis per tabel —
 *   tabel yang dikosongkan karena absen tercatat 0, bukan dilewati
 *   dari ringkasan.
 */
export async function pulihkanBackupDb(
  db: Client,
  berkas: BerkasBackupDb
): Promise<Record<string, number>> {
  // FASE 1 — susun semua pernyataan dulu; jangan menulis apa pun
  // sebelum seluruh berkas terbukti bisa disusun. Himpunan tabel
  // bersifat DINAMIS: semua tabel yang benar-benar ada di database
  // tujuan (tabel pada berkas yang tidak ada di tujuan dilewati —
  // skema ditegakkan oleh kode aplikasi, bukan oleh berkas backup).
  const rencana: { nama: string; pernyataan: InStatement[]; tertulis: number }[] = [];
  for (const nama of await daftarTabelDb(db)) {
    const barisBackup = berkas.tabel[nama];
    if (barisBackup === undefined && nama === "_meta") continue;
    const kolom = await kolomTabel(db, nama);
    if (kolom.length === 0) continue;

    const pernyataan: InStatement[] = [];
    if (nama !== "_meta") {
      pernyataan.push(`DELETE FROM "${nama}"`);
    }
    let tertulis = 0;
    for (const baris of barisBackup ?? []) {
      if (!baris || typeof baris !== "object" || Array.isArray(baris)) {
        throw new Error(`Baris tak berbentuk pada tabel ${nama} — pemulihan dibatalkan sebelum menulis.`);
      }
      const pakai = kolom.filter((k) => k in baris);
      if (pakai.length === 0) continue;
      const kolomSql = pakai.map((k) => `"${k}"`).join(", ");
      const tanda = pakai.map(() => "?").join(", ");
      const kata = nama === "_meta" ? "INSERT OR REPLACE" : "INSERT";
      pernyataan.push({
        sql: `${kata} INTO "${nama}" (${kolomSql}) VALUES (${tanda})`,
        args: pakai.map((k) => {
          const v = baris[k];
          return typeof v === "string" || typeof v === "number" || v === null
            ? v
            : v === undefined
              ? null
              : String(v as unknown);
        }),
      });
      tertulis += 1;
    }
    rencana.push({ nama, pernyataan, tertulis });
  }

  // FASE 2 — eksekusi per tabel (batch = transaksional per tabel).
  const ringkasan: Record<string, number> = {};
  for (const r of rencana) {
    if (r.pernyataan.length > 0) {
      await db.batch(r.pernyataan, "write");
    }
    ringkasan[r.nama] = r.tertulis;
  }
  return ringkasan;
}
