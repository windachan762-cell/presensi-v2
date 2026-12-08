/* Pembantu SERVER untuk Turso — hanya boleh diimpor route API.
   Kredensial dibaca dari env server (TURSO_DATABASE_URL &
   TURSO_AUTH_TOKEN, TANPA awalan NEXT_PUBLIC_) dan tidak pernah
   dikirim ke klien; route hanya mengembalikan agregat ringkas. */

import { createClient, type Client } from "@libsql/client";
import { SKEMA_DDL, VERSI_SKEMA } from "./turso-skema";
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

/** Pastikan skema awal ada (idempoten) — hanya menulis bila _meta belum ada. */
export async function pastikanSkema(db: Client): Promise<void> {
  const ada = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='_meta'"
  );
  if (ada.rows.length > 0) return;
  await db.batch(
    [
      ...SKEMA_DDL,
      {
        sql: "INSERT OR IGNORE INTO _meta (kunci, nilai) VALUES ('versi_skema', ?)",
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

/** Pemeriksaan status lengkap: koneksi, ukuran, skema, jumlah baris per tabel. */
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

    const daftar = await db.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_libsql%' ESCAPE '\\' ORDER BY name"
    );
    const tabel: StatusTabel[] = [];
    let totalBaris = 0;
    for (const r of daftar.rows) {
      const namaTabel = String(r.name);
      const hitung = await db.execute(`SELECT COUNT(*) AS n FROM "${namaTabel.replace(/"/g, '""')}"`);
      const n = Number(hitung.rows[0]?.n ?? 0);
      tabel.push({ nama: namaTabel, baris: n });
      totalBaris += n;
    }

    let versiSkema: string | null = null;
    try {
      const meta = await db.execute("SELECT nilai FROM _meta WHERE kunci='versi_skema'");
      if (meta.rows.length > 0) versiSkema = String(meta.rows[0].nilai);
    } catch {
      versiSkema = null;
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
