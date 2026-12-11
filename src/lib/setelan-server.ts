/* Pembantu SERVER setelan aplikasi generik (Migrasi Tahap A) —
   hanya boleh diimpor route API.

   Setelan bernilai tunggal yang sebelumnya hanya hidup di
   localStorage perangkat kini disimpan di tabel `pengaturan` Turso
   dengan kunci "setelan:<nama>", nilai = JSON dari nilai setelan.
   Pola yang sama dengan setelan server yang sudah ada (nama sekolah,
   sumber peta, metode pembayaran, kontak bantuan) — disamaratakan di
   sini agar belasan setelan kecil tidak memerlukan endpoint &
   berkas server sendiri-sendiri. Daftar nama bersifat TERTUTUP
   (allowlist) dengan validator per nama: klien tidak bisa menulis
   kunci pengaturan sembarangan lewat jalur ini. */

import type { Client } from "@libsql/client";

export const AWALAN_KUNCI_SETELAN = "setelan:";

const teks = (v: unknown): v is string => typeof v === "string";

function objekPolos(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function ukuranJson(v: unknown): number {
  try {
    return JSON.stringify(v)?.length ?? Infinity;
  } catch {
    return Infinity;
  }
}

/** Validator per nama setelan: menerima nilai JSON yang akan disimpan. */
const VALIDATOR_SETELAN: Record<string, (v: unknown) => boolean> = {
  // "bulan" | "2minggu" (string pendek bebas — pembaca memperlakukan
  // selain "bulan" sebagai 2 minggu, persis perilaku lokal lama).
  "mode-gajian": (v) => teks(v) && v.length <= 20,
  // Mode piket: "bebas" (klaim siapa pun yang tersedia) |
  // "ditunjuk" (hanya pengganti pilihan guru yang absen).
  "mode-piket": (v) => v === "bebas" || v === "ditunjuk",
  "jangkar-gajian": (v) => teks(v) && /^\d{4}-\d{2}-\d{2}$/.test(v),
  "pengaturan-honor": (v) =>
    objekPolos(v) &&
    ["tarifJp", "menitPerJp", "toleransiMenit"].every(
      (k) => typeof v[k] === "number" && Number.isFinite(v[k] as number)
    ),
  "logo-sekolah": (v) =>
    teks(v) && v.startsWith("data:image/") && v.length <= 300_000,
  "ttd-guru": (v) => teks(v) && v.length <= 500_000,
  "ttd-admin": (v) => teks(v) && v.length <= 500_000,
  "ttd-admin-nama": (v) => teks(v) && v.length <= 120,
  "notif-setelan": (v) => objekPolos(v) && ukuranJson(v) <= 2_000,
  // Saklar global per jenis notifikasi (Admin Sekolah, semua akun).
  "notif-jenis-global": (v) => objekPolos(v) && ukuranJson(v) <= 4_000,
  "notif-terkirim": (v) => Array.isArray(v) && v.length <= 10 && ukuranJson(v) <= 8_000,
  "kunci-cron": (v) => teks(v) && v.length <= 200,
  // Hasil jalan cron eksternal terakhir (ditulis endpoint cron,
  // dibaca kartu Cron Eksternal admin).
  "cron-terakhir": (v) => objekPolos(v) && ukuranJson(v) <= 2_000,
  // Peta versi per domain (sinkron realtime); hanya ditulis server.
  "versi-domain": (v) => objekPolos(v) && ukuranJson(v) <= 4_000,
  "paket-turso": (v) => objekPolos(v) && ukuranJson(v) <= 500,
  "kalender-rekap": (v) => objekPolos(v) && ukuranJson(v) <= 20_000,
};

export type NamaSetelan = keyof typeof VALIDATOR_SETELAN;

export const DAFTAR_SETELAN: string[] = Object.keys(VALIDATOR_SETELAN);

/** TTD guru per akun: "ttd-guru:<email>" (satu kunci global lama
    membuat semua guru saling menimpa TTD). Kepemilikan email
    ditegakkan gateway, di sini hanya bentuk namanya. */
const POLA_TTD_GURU_AKUN =
  /^ttd-guru:[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

/** Preferensi notifikasi per akun: "notif-pref:<email>".
    Kepemilikan email ditegakkan gateway. */
const POLA_NOTIF_PREF_AKUN =
  /^notif-pref:[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export function namaSetelanSah(nama: unknown): nama is NamaSetelan {
  return (
    typeof nama === "string" &&
    (nama in VALIDATOR_SETELAN ||
      POLA_TTD_GURU_AKUN.test(nama) ||
      POLA_NOTIF_PREF_AKUN.test(nama))
  );
}

export function nilaiSetelanSah(nama: string, nilai: unknown): boolean {
  if (POLA_TTD_GURU_AKUN.test(nama)) {
    return teks(nilai) && nilai.length <= 500_000;
  }
  if (POLA_NOTIF_PREF_AKUN.test(nama)) {
    return objekPolos(nilai) && ukuranJson(nilai) <= 4_000;
  }
  const fn = VALIDATOR_SETELAN[nama];
  return fn ? fn(nilai) : false;
}

function kunciDari(nama: string): string {
  return `${AWALAN_KUNCI_SETELAN}${nama}`;
}

/** Baca satu setelan dari tabel pengaturan; null bila belum diatur.
    Nilai yang tersimpan tetapi tidak lolos validator dibaca sebagai
    null (pembaca memakai nilai bawaannya) — data rusak tidak pernah
    disajikan sebagai setelan yang sah. */
export async function bacaSetelanServer(
  db: Client,
  nama: string
): Promise<unknown> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find((x) => String(x.kunci) === kunciDari(nama));
  if (!baris) return null;
  try {
    const nilai = JSON.parse(String(baris.nilai));
    return nilaiSetelanSah(nama, nilai) ? nilai : null;
  } catch {
    return null;
  }
}

/** Simpan satu setelan (nilai sudah divalidasi pemanggil). */
export async function simpanSetelanServer(
  db: Client,
  nama: string,
  nilai: unknown
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET nilai = excluded.nilai, diubah_pada = datetime('now')`,
    args: [kunciDari(nama), JSON.stringify(nilai)],
  });
}

/** Hapus satu setelan (kembali ke nilai bawaan aplikasi). */
export async function hapusSetelanServer(
  db: Client,
  nama: string
): Promise<void> {
  await db.execute({
    sql: "DELETE FROM pengaturan WHERE kunci = ?",
    args: [kunciDari(nama)],
  });
}
