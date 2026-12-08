import { NextResponse } from "next/server";
import { ambilStatusTurso } from "../../../lib/turso-server";

/* Status database Turso (khusus pemantau admin).
   Hanya mengembalikan AGREGAT ringkas: status koneksi, ukuran, jumlah
   baris per tabel, versi skema — tanpa data pribadi dan tanpa kredensial.
   Kredensial dibaca dari env server di dalam lib/turso-server. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const status = await ambilStatusTurso();
  return NextResponse.json(status, {
    headers: { "Cache-Control": "no-store" },
  });
}
