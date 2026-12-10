/* Laporan error klien (error boundary) — SERVER saja.
   Exception persis dari HP pengguna tertangkap untuk diagnosis:
   pesan, stack terpotong, halaman, waktu, digest. TANPA token,
   sandi, atau data pribadi — teks disaring (email & token panjang
   diredaksi) dan dipotong sebelum disimpan. Simpanan terbatas:
   50 laporan terakhir di tabel pengaturan kunci
   "laporan-error-klien", hanya terbaca admin/pemilik lewat
   gateway. Penahan per IP mencegah endpoint publik ini disalah-
   gunakan membanjiri simpanan. */

import type { Client } from "@libsql/client";

export const KUNCI_LAPORAN_ERROR = "laporan-error-klien";
const MAKS_LAPORAN = 50;
const MAKS_PER_IP_15_MENIT = 20;

export interface LaporanErrorKlien {
  pada: string;
  halaman: string;
  pesan: string;
  stack: string;
  digest: string;
  ua: string;
  jumlah: number;
}

/** Redaksi pola sensitif dari teks bebas (pesan/stack): email,
    Bearer token, JWT, dan rangkaian heksadesimal/base64 panjang. */
export function redaksiTeksError(teks: string): string {
  return teks
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [token]")
    .replace(
      /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/g,
      "[jwt]",
    )
    .replace(/\b[A-Fa-f0-9]{32,}\b/g, "[hex]")
    .replace(/\b[A-Za-z0-9+/=_-]{64,}\b/g, "[token]");
}

function teksBatas(v: unknown, maks: number): string {
  return typeof v === "string" ? redaksiTeksError(v).slice(0, maks) : "";
}

/** Halaman hanya jalur internal tanpa query (query bisa memuat
    data pribadi); selain itu dikosongkan. */
function halamanBersih(v: unknown): string {
  if (typeof v !== "string") return "";
  const jalur = v.split(/[?#]/)[0].slice(0, 200);
  return jalur.startsWith("/") ? jalur : "";
}

async function bacaDaftar(db: Client): Promise<LaporanErrorKlien[]> {
  try {
    const r = await db.execute('SELECT * FROM "pengaturan"');
    const baris = r.rows.find((x) => String(x.kunci) === KUNCI_LAPORAN_ERROR);
    if (!baris) return [];
    const data = JSON.parse(String(baris.nilai)) as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter(
      (x): x is LaporanErrorKlien =>
        !!x && typeof x === "object" && !Array.isArray(x),
    );
  } catch {
    return [];
  }
}

/** Penahan per IP memakai tabel login_gagal yang sudah ada
    (daftar cap waktu ms dalam jendela 15 menit). */
async function lewatiPenahanIp(
  db: Client,
  ip: string | null,
): Promise<boolean> {
  if (!ip) return true;
  const kunci = `ip-laporan-error:${ip}`;
  const batas = Date.now() - 15 * 60_000;
  try {
    const r = await db.execute({
      sql: "SELECT data FROM login_gagal WHERE kunci = ? LIMIT 1",
      args: [kunci],
    });
    let daftar: number[] = [];
    if (r.rows.length > 0) {
      try {
        const parsed = JSON.parse(String(r.rows[0].data)) as unknown;
        if (Array.isArray(parsed)) {
          daftar = parsed.filter(
            (x): x is number => typeof x === "number" && x > batas,
          );
        }
      } catch {
        daftar = [];
      }
    }
    if (daftar.length >= MAKS_PER_IP_15_MENIT) return false;
    daftar.push(Date.now());
    await db.execute({
      sql: `INSERT INTO login_gagal (kunci, data, diubah_pada)
            VALUES (?, ?, datetime('now'))
            ON CONFLICT(kunci) DO UPDATE SET data = excluded.data,
              diubah_pada = datetime('now')`,
      args: [kunci, JSON.stringify(daftar)],
    });
    return true;
  } catch {
    // Penahan gagal tidak boleh menggagalkan laporan yang sah.
    return true;
  }
}

/** Simpan satu laporan error klien. Mengembalikan false bila
    ditahan penahan IP / isi kosong. Tidak pernah melempar. */
export async function simpanLaporanErrorKlien(
  db: Client,
  masukan: Record<string, unknown>,
  ip: string | null,
  ua: string,
): Promise<boolean> {
  try {
    const pesan = teksBatas(masukan.pesan, 500);
    if (!pesan) return false;
    if (!(await lewatiPenahanIp(db, ip))) return false;
    const laporan: LaporanErrorKlien = {
      pada: new Date().toISOString(),
      halaman: halamanBersih(masukan.halaman),
      pesan,
      stack: teksBatas(masukan.stack, 2000),
      digest: teksBatas(masukan.digest, 100),
      ua: redaksiTeksError(ua ?? "").slice(0, 200),
      jumlah: 1,
    };
    const daftar = await bacaDaftar(db);
    const teratas = daftar[0];
    if (
      teratas &&
      teratas.pesan === laporan.pesan &&
      teratas.halaman === laporan.halaman &&
      Date.now() - Date.parse(teratas.pada) < 10 * 60_000
    ) {
      teratas.jumlah = (Number(teratas.jumlah) || 1) + 1;
      teratas.pada = laporan.pada;
    } else {
      daftar.unshift(laporan);
    }
    await db.execute({
      sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
            ON CONFLICT(kunci) DO UPDATE SET nilai = excluded.nilai,
              diubah_pada = datetime('now')`,
      args: [KUNCI_LAPORAN_ERROR, JSON.stringify(daftar.slice(0, MAKS_LAPORAN))],
    });
    return true;
  } catch {
    return false;
  }
}

/** Daftar laporan untuk admin/pemilik (terbaru dulu). */
export async function bacaLaporanErrorKlien(
  db: Client,
): Promise<LaporanErrorKlien[]> {
  return (await bacaDaftar(db)).slice(0, MAKS_LAPORAN);
}
