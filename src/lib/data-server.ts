/* Pembantu SERVER sinkronisasi domain data (TAHAP MIGRASI 1) —
   hanya boleh diimpor route API. Empat domain inti dipindahkan ke
   Turso dengan pola seragam SINKRONISASI PENUH per domain:
   - GET  membaca semua baris tabel domain → objek klien direkonstruksi
     dari kolom `payload` (JSON utuh item domain), sehingga bentuk data
     yang diterima klien sama persis dengan bentuk lib klien saat ini.
   - POST menerima SELURUH isi domain (array) dan mengganti isi tabel
     secara transaksional (satu batch tulis: DELETE + INSERT semua).
   Kolom inti tabel diisi dari field item yang sepadan hanya untuk
   keperluan saring/indeks di sisi server; `payload` adalah sumber
   kebenaran bentuk data. */

import type { Client, InStatement } from "@libsql/client";

type Item = Record<string, unknown>;

const teks = (v: unknown): string =>
  typeof v === "string" ? v : v === null || v === undefined ? "" : String(v);

/** Slug guru dari nama — algoritme yang sama dengan slugGuru() di
    lib/jadwal-guru (gelar depan & gelar belakang dibuang). Diduplikasi
    kecil di sini agar lib server tidak mengimpor lib klien. */
function slugDariNama(nama: string): string {
  const tanpaGelarDepan = nama.replace(/^(ustadzah|ustadz|ust\.?)\s+/i, "");
  const inti = tanpaGelarDepan.split(",")[0] ?? tanpaGelarDepan;
  return inti
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface DefinisiDomain {
  /** Nama tabel Turso domain ini. */
  tabel: string;
  /** Kolom inti (selain id & payload): [nama kolom, pengambil nilai]. */
  inti: [string, (item: Item) => string][];
}

export const DEFINISI_DOMAIN: Record<string, DefinisiDomain> = {
  jadwal: {
    tabel: "jadwal_guru",
    inti: [
      ["guru_id", (it) => teks(it.guruSlug)],
      ["hari", (it) => teks(it.hari)],
      ["jam_mulai", (it) => teks(it.jamMulai)],
      ["jam_selesai", (it) => teks(it.jamSelesai)],
    ],
  },
  sesi: {
    tabel: "sesi_presensi",
    inti: [
      ["guru_id", (it) => teks(it.guruId)],
      ["tanggal", (it) => teks(it.tanggal)],
      ["status", (it) => teks(it.statusSesi)],
      ["status_verifikasi", (it) => teks(it.statusVerifikasi)],
    ],
  },
  izin: {
    tabel: "izin",
    inti: [
      ["guru_id", (it) => slugDariNama(teks(it.guru))],
      ["tanggal_mulai", (it) => teks(it.mulai)],
      ["tanggal_selesai", (it) => teks(it.selesai)],
      ["status", (it) => teks(it.status)],
    ],
  },
  libur: {
    tabel: "libur",
    inti: [
      ["tanggal_mulai", (it) => teks(it.mulai)],
      ["tanggal_selesai", (it) => teks(it.selesai)],
      ["keterangan", (it) => teks(it.keterangan)],
    ],
  },
};

/** Baca seluruh isi satu domain: payload tiap baris diurai kembali
    menjadi objek klien, mengikuti urutan penyimpanan (rowid).
    Baris dengan payload rusak dilewati, bukan menggagalkan bacaan. */
export async function bacaDomain(db: Client, def: DefinisiDomain): Promise<unknown[]> {
  const r = await db.execute(
    `SELECT payload FROM "${def.tabel}" ORDER BY rowid`
  );
  const hasil: unknown[] = [];
  for (const baris of r.rows) {
    try {
      hasil.push(JSON.parse(String(baris.payload)));
    } catch {
      /* payload rusak — lewati baris ini */
    }
  }
  return hasil;
}

/** Validasi bentuk dasar isi domain: array, tiap item objek polos
    dengan id string tidak kosong. Selain itu ditolak TANPA mengubah
    database sama sekali. */
export function validasiIsiDomain(data: unknown): data is Item[] {
  if (!Array.isArray(data)) return false;
  return data.every(
    (it) =>
      it !== null &&
      typeof it === "object" &&
      !Array.isArray(it) &&
      typeof (it as Item).id === "string" &&
      ((it as Item).id as string).length > 0
  );
}

/** Ganti SELURUH isi tabel domain dengan isi baru, transaksional:
    satu batch tulis (DELETE semua + INSERT per item). Id kembar di
    dalam isi akan menggagalkan seluruh batch (kunci utama) sehingga
    database tetap pada keadaan sebelumnya. */
export async function gantiDomain(
  db: Client,
  def: DefinisiDomain,
  items: Item[]
): Promise<void> {
  const kolom = ["id", ...def.inti.map(([k]) => k), "payload"];
  const sql =
    `INSERT INTO "${def.tabel}" (${kolom.map((k) => `"${k}"`).join(", ")}) ` +
    `VALUES (${kolom.map(() => "?").join(", ")})`;
  const pernyataan: InStatement[] = [`DELETE FROM "${def.tabel}"`];
  for (const it of items) {
    pernyataan.push({
      sql,
      args: [
        it.id as string,
        ...def.inti.map(([, ambil]) => ambil(it)),
        JSON.stringify(it),
      ],
    });
  }
  await db.batch(pernyataan, "write");
}
