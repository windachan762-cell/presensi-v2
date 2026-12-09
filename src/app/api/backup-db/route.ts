import { NextResponse } from "next/server";
import { buatKlienTurso, pastikanSkema, tursoTerkonfigurasi } from "../../../lib/turso-server";
import { bacaBackupDb } from "../../../lib/backup-db-server";

/* Unduh Backup DATABASE Turso: semua tabel aplikasi (termasuk
   foto_bukti & foto_profil dengan data base64) dalam satu berkas JSON
   terstruktur. Berkas ini SENSITIF (berisi data & foto) — UI memberi
   peringatan simpan aman. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { ok: false, pesan: "Database belum terhubung di server." },
      { status: 503 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const berkas = await bacaBackupDb(db);
    const namaBerkas = `backup-db-presensi-v2-${berkas.dibuatPada.slice(0, 10)}.json`;
    return new NextResponse(JSON.stringify(berkas), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${namaBerkas}"`,
        "Cache-Control": "no-store",
        "X-Nama-Berkas": namaBerkas,
        "X-Jumlah-Tabel": String(Object.keys(berkas.tabel).length),
      },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Backup database gagal." },
      { status: 500 }
    );
  }
}
