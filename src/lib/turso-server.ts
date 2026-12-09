/* Pembantu SERVER untuk Turso — hanya boleh diimpor route API.
   Kredensial dibaca dari env server (TURSO_DATABASE_URL &
   TURSO_AUTH_TOKEN, TANPA awalan NEXT_PUBLIC_) dan tidak pernah
   dikirim ke klien; route hanya mengembalikan agregat ringkas. */

import { createClient, type Client } from "@libsql/client";
import { KOLOM_V4, SKEMA_DDL, TABEL_V2, VERSI_SKEMA } from "./turso-skema";
import type { StatusTabel, StatusTurso } from "./turso-paket";

export function tursoTerkonfigurasi(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN);
}

export function buatKlienTurso(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    throw new Error("Env TURSO_DATABASE_URL / TURSO_AUTH_TOKEN belum terpasang di server.");
  }
  return createClient({ url, authToken });
}

/** Urai host libsql://<nama>.<wilayah>.turso.io menjadi nama + wilayah. */
export function uraiUrlTurso(url: string): { nama: string; wilayah: string; host: string } {
  try {
    const host = new URL(url).hostname;
    const bagian = host.split(".");
    return {
      nama: bagian[0] ?? host,
      wilayah: bagian.length > 1 ? bagian[1] : "—",
      host,
    };
  } catch {
    return { nama: "—", wilayah: "—", host: "—" };
  }
}

/** Jalankan DDL skema (idempoten) + catat versi skema di _meta.
    CREATE ... IF NOT EXISTS tidak menyentuh tabel/data yang sudah ada. */
export async function jalankanDDL(db: Client): Promise<void> {
  await db.batch(
    [
      ...SKEMA_DDL,
      {
        sql: "INSERT OR REPLACE INTO _meta (kunci, nilai) VALUES ('versi_skema', ?)",
        args: [VERSI_SKEMA],
      },
      {
        sql: "INSERT OR IGNORE INTO _meta (kunci, nilai) VALUES ('skema_dibuat_pada', datetime('now'))",
        args: [],
      },
    ],
    "write"
  );
}

/** Tegakkan kolom tambahan skema v4 pada basis data lama: periksa
    PRAGMA table_info per tabel sasaran dan ALTER hanya bila kolom
    belum ada. Idempoten; tidak mengubah data yang sudah ada. */
export async function tegakkanKolomV4(db: Client): Promise<void> {
  for (const k of KOLOM_V4) {
    const r = await db.execute(`PRAGMA table_info("${k.tabel}")`);
    if (r.rows.length === 0) continue; // tabel belum terbentuk
    const ada = r.rows.some((x) => String(x.name) === k.kolom);
    if (!ada) await db.execute(k.ddl);
  }
  // Penanda versi skema di _meta disegarkan agar pemantau admin
  // melaporkan versi yang benar-benar ditegakkan.
  await db.execute({
    sql: "INSERT OR REPLACE INTO _meta (kunci, nilai) VALUES ('versi_skema', ?)",
    args: [VERSI_SKEMA],
  });
}

/** Pastikan skema ada (idempoten): DDL dijalankan hanya bila ada
    tabel aplikasi yang belum terbentuk — aman dipanggil berulang dan
    tidak pernah mengubah data yang sudah ada. Kolom v4 ditegakkan
    pada setiap panggilan (murah: dua PRAGMA) agar basis data lama
    yang tabelnya sudah lengkap tetap bermigrasi. */
export async function pastikanSkema(db: Client): Promise<void> {
  const ada = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table'"
  );
  const namaAda = new Set(ada.rows.map((r) => String(r.name)));
  if (!TABEL_V2.every((t) => namaAda.has(t))) {
    await jalankanDDL(db);
  }
  await tegakkanKolomV4(db);
}

const SQL_DAFTAR_TABEL =
  "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_libsql%' ESCAPE '\\' ORDER BY name";

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function periodeBerjalan(): StatusTurso["periode"] {
  // Periode kalender berjalan dalam WIB (zona waktu sekolah).
  const kini = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const bulan = kini.getMonth();
  const tahun = kini.getFullYear();
  const bulanBerikut = bulan === 11 ? 0 : bulan + 1;
  const tahunBerikut = bulan === 11 ? tahun + 1 : tahun;
  return {
    label: `${NAMA_BULAN[bulan]} ${tahun}`,
    perkiraanReset: `1 ${NAMA_BULAN[bulanBerikut]} ${tahunBerikut}`,
  };
}

/** Pemeriksaan status lengkap: koneksi, ukuran, skema, jumlah baris per tabel.
    SELURUH isi respons dibaca LIVE dari database pada saat permintaan —
    tidak ada daftar tabel/versi dari konstanta kode.

    CATATAN BENTUK BACA (terbukti di produksi basis data ini): kueri
    katalog sqlite_master dan kueri _meta per kunci (WHERE kunci=...)
    bisa menyajikan potret SEBELUM migrasi skema (10 tabel, versi "1")
    pada saat yang sama ketika baca langsung per tabel (SELECT dari
    nama tabel, seperti yang dilakukan Backup DB) menyajikan keadaan
    mutakhir (12 tabel, versi "2") — terbukti berulang di beberapa
    deployment. Karena itu status di sini memakai bentuk baca langsung
    per tabel untuk keberadaan/jumlah baris tiap tabel aplikasi dan
    membaca SELURUH baris _meta lalu memilih versi_skema di kode;
    katalog sqlite_master hanya dipakai menemukan tabel tambahan di
    luar daftar aplikasi. Bila ada tabel aplikasi yang belum terbaca
    langsung, DDL idempoten dijalankan sekali lalu tabel itu dibaca
    ulang, agar basis data yang belum bermigrasi tetap ditegakkan. */
export async function ambilStatusTurso(): Promise<StatusTurso> {
  const diperiksaPada = new Date().toISOString();
  const periode = periodeBerjalan();
  if (!tursoTerkonfigurasi()) {
    return {
      terhubung: false,
      belumDikonfigurasi: true,
      pesan: "Env TURSO_DATABASE_URL / TURSO_AUTH_TOKEN belum terpasang di server Vercel.",
      diperiksaPada,
      platformApiTersedia: false,
      periode,
    };
  }

  const url = process.env.TURSO_DATABASE_URL as string;
  const { nama, wilayah, host } = uraiUrlTurso(url);
  const db = buatKlienTurso();
  try {
    await pastikanSkema(db);

    const [pc, ps] = await Promise.all([
      db.execute("PRAGMA page_count"),
      db.execute("PRAGMA page_size"),
    ]);
    const pageCount = Number(pc.rows[0]?.[Object.keys(pc.rows[0])[0]] ?? 0);
    const pageSize = Number(ps.rows[0]?.[Object.keys(ps.rows[0])[0]] ?? 0);
    const ukuranBytes = pageCount * pageSize;

    /* Baca langsung per tabel aplikasi: kembalikan jumlah baris, atau
       null bila tabelnya belum ada di basis data. */
    const hitungTabel = async (namaTabel: string): Promise<number | null> => {
      try {
        const hitung = await db.execute(
          `SELECT COUNT(*) AS n FROM "${namaTabel.replace(/"/g, '""')}"`
        );
        return Number(hitung.rows[0]?.n ?? 0);
      } catch {
        return null;
      }
    };

    const hitungan = new Map<string, number | null>();
    for (const t of TABEL_V2) hitungan.set(t, await hitungTabel(t));
    if (TABEL_V2.some((t) => hitungan.get(t) === null)) {
      // Ada tabel aplikasi yang belum ada — tegakkan skema, baca ulang.
      await jalankanDDL(db);
      for (const t of TABEL_V2) {
        if (hitungan.get(t) === null) hitungan.set(t, await hitungTabel(t));
      }
    }

    /* Katalog sqlite_master hanya untuk menemukan tabel TAMBAHAN di
       luar daftar aplikasi (bila suatu saat ada) — keberadaan & jumlah
       tabel aplikasi sudah dibaca langsung di atas. */
    try {
      const katalog = await db.execute(SQL_DAFTAR_TABEL);
      for (const r of katalog.rows) {
        const namaTabel = String(r.name);
        if (!hitungan.has(namaTabel)) {
          hitungan.set(namaTabel, await hitungTabel(namaTabel));
        }
      }
    } catch {
      // Katalog gagal dibaca — daftar dari baca langsung tetap dipakai.
    }

    const tabel: StatusTabel[] = [];
    let totalBaris = 0;
    for (const namaTabel of Array.from(hitungan.keys()).sort()) {
      const n = hitungan.get(namaTabel);
      if (n === null || n === undefined) continue;
      tabel.push({ nama: namaTabel, baris: n });
      totalBaris += n;
    }

    /* Versi skema dari baris _meta saat ini juga: baca seluruh baris
       _meta (bentuk baca yang sama dengan Backup DB), pilih baris
       versi_skema di kode. */
    let versiSkema: string | null = null;
    try {
      const meta = await db.execute("SELECT kunci, nilai FROM _meta");
      const barisVersi = meta.rows.find((r) => String(r.kunci) === "versi_skema");
      if (barisVersi) versiSkema = String(barisVersi.nilai);
    } catch {
      versiSkema = null;
    }

    /* Agregat foto (jumlah & ukuran saja, tanpa isi foto): foto bukti
       berumur >60 hari dihapus cron; foto profil tidak pernah dihapus. */
    let foto: StatusTurso["foto"];
    try {
      const [fb, fp] = await Promise.all([
        db.execute(
          "SELECT COUNT(*) AS n, COALESCE(SUM(ukuran), 0) AS total, MIN(dibuat_pada) AS tertua FROM foto_bukti"
        ),
        db.execute(
          "SELECT COUNT(*) AS n, COALESCE(SUM(LENGTH(data) * 3 / 4), 0) AS total FROM foto_profil"
        ),
      ]);
      foto = {
        buktiJumlah: Number(fb.rows[0]?.n ?? 0),
        buktiUkuranBytes: Number(fb.rows[0]?.total ?? 0),
        buktiTertua: fb.rows[0]?.tertua ? String(fb.rows[0].tertua) : null,
        profilJumlah: Number(fp.rows[0]?.n ?? 0),
        profilUkuranBytes: Number(fp.rows[0]?.total ?? 0),
      };
    } catch {
      foto = undefined;
    }

    return {
      terhubung: true,
      namaDatabase: nama,
      wilayah,
      host,
      diperiksaPada,
      ukuranBytes,
      versiSkema,
      tabel,
      totalBaris,
      foto,
      platformApiTersedia: false,
      periode,
    };
  } catch (e) {
    return {
      terhubung: false,
      pesan: e instanceof Error ? e.message : "Pemeriksaan database gagal.",
      namaDatabase: nama,
      wilayah,
      host,
      diperiksaPada,
      platformApiTersedia: false,
      periode,
    };
  }
}
