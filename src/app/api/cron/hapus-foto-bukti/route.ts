import { NextResponse } from "next/server";
import { buatKlienTurso, pastikanSkema, tursoTerkonfigurasi } from "../../../../lib/turso-server";
import { hapusFotoBuktiKedaluwarsa } from "../../../../lib/foto-server";

/* CRON server: hapus foto bukti (tabel foto_bukti) yang dibuat lebih
   dari 60 hari lalu. Foto profil (tabel foto_profil) TIDAK disentuh.
   Dilindungi header Authorization: Bearer <CRON_SECRET> — Vercel Cron
   mengirim header ini otomatis bila env CRON_SECRET terpasang;
   penjadwal eksternal (cron-job.org dsb.) memakai header yang sama.
   Tanpa rahasia / rahasia salah → 401. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function jalankan(req: Request) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia) {
    return NextResponse.json(
      { ok: false, pesan: "CRON_SECRET belum terpasang di server." },
      { status: 503 }
    );
  }
  const auth = req.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${rahasia}`) {
    return NextResponse.json({ ok: false, pesan: "Tidak berwenang." }, { status: 401 });
  }
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { ok: false, pesan: "Database belum terhubung di server." },
      { status: 503 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await hapusFotoBuktiKedaluwarsa(db);
    return NextResponse.json({
      ok: true,
      terhapus: hasil.terhapus,
      batasIso: hasil.batasIso,
      aturan: "Foto bukti lebih tua dari 60 hari dihapus; foto profil tidak dihapus.",
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Pembersihan gagal." },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  return jalankan(req);
}

export async function POST(req: Request) {
  return jalankan(req);
}
