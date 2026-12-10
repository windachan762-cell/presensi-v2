/* Endpoint cron EKSTERNAL (cron-job.org, Every minute):
   GET /api/cron/selesaikan-sesi?kunci=<kunci-cron admin>
   Kunci dibandingkan dengan setelan server "kunci-cron" yang diatur
   Admin Sekolah di Pengaturan → Cron Eksternal. Kunci salah/kosong
   ditolak 401 rapi; kunci tidak pernah ditulis ke log/respons.
   Satu panggilan menjalankan semua tugas berkala (lihat
   lib/cron-server): selesai-otomatis sesi, notifikasi macet,
   pengingat antrean, ringkasan pagi, bersih notifikasi & foto. */

import { NextResponse } from "next/server";
import {
  buatKlienTurso,
  pastikanSkema,
  tursoTerkonfigurasi,
} from "../../../../lib/turso-server";
import { bacaSetelanServer } from "../../../../lib/setelan-server";
import { jalankanCronServer, kunciCronCocok } from "../../../../lib/cron-server";

export const dynamic = "force-dynamic";

async function tangani(req: Request) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { ok: false, pesan: "Database belum terhubung di server." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  const url = new URL(req.url);
  const kunciMasuk =
    url.searchParams.get("kunci") ?? req.headers.get("x-kunci-cron");
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const kunciTersimpan = await bacaSetelanServer(db, "kunci-cron");
    if (!kunciCronCocok(kunciTersimpan, kunciMasuk)) {
      return NextResponse.json(
        { ok: false, pesan: "Kunci cron tidak sah." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    const ringkasan = await jalankanCronServer(db);
    return NextResponse.json(ringkasan, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Cron gagal dijalankan." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function GET(req: Request) {
  return tangani(req);
}

export async function POST(req: Request) {
  return tangani(req);
}
