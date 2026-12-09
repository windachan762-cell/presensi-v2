import { NextResponse } from "next/server";
import { buatKlienTurso, pastikanSkema, tursoTerkonfigurasi } from "../../../../../lib/turso-server";
import { ambilFotoBukti, responsGambar } from "../../../../../lib/foto-server";

/* Sajikan foto bukti dari Turso. 404 bila tidak ada — termasuk foto
   yang sudah otomatis terhapus setelah 60 hari. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json({ ok: false, pesan: "Database belum terhubung." }, { status: 404 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const foto = await ambilFotoBukti(db, decodeURIComponent(params.id));
    if (!foto) {
      return NextResponse.json(
        { ok: false, pesan: "Foto bukti tidak ditemukan (mungkin sudah terhapus setelah 60 hari)." },
        { status: 404 }
      );
    }
    return responsGambar(foto);
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengambil foto." },
      { status: 500 }
    );
  }
}
