import { NextResponse } from "next/server";
import { buatKlienTurso, pastikanSkema, tursoTerkonfigurasi } from "../../../lib/turso-server";
import { pulihkanBackupDb, validasiBackupDb } from "../../../lib/backup-db-server";

/* Pulihkan DATABASE Turso dari berkas Backup DB (POST isi berkas JSON).
   Berkas divalidasi (penanda aplikasi/jenis + versi skema dikenal);
   pemulihan per tabel transaksional: tabel dikosongkan lalu diisi
   baris backup — foto_bukti & foto_profil ikut apa adanya termasuk
   tanggal aslinya, jadi aturan 60 hari tetap berlaku dari tanggal
   foto dibuat. Konfirmasi berlapis (sandi admin) ditegakkan di UI. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { ok: false, pesan: "Database belum terhubung di server." },
      { status: 503 }
    );
  }
  let data: unknown;
  try {
    data = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Berkas bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const hasil = validasiBackupDb(data);
  if (!hasil.ok || !hasil.berkas) {
    return NextResponse.json(
      { ok: false, pesan: hasil.pesan ?? "Berkas backup tidak sah." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const ringkasan = await pulihkanBackupDb(db, hasil.berkas);
    return NextResponse.json({ ok: true, ringkasan });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Pemulihan database gagal." },
      { status: 500 }
    );
  }
}
