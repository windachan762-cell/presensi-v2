import { NextResponse } from "next/server";
import { buatKlienTurso, pastikanSkema, tursoTerkonfigurasi } from "../../../../lib/turso-server";
import { simpanFotoBukti, uraiDataUrlFoto } from "../../../../lib/foto-server";

/* Unggah foto bukti presensi/piket ke Turso (tabel foto_bukti).
   Foto di tabel ini otomatis dihapus setelah 60 hari oleh cron.
   Kredensial hanya dibaca dari env server; respons hanya berisi id. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { ok: false, pesan: "Database belum terhubung di server." },
      { status: 503 }
    );
  }
  let isi: { sesiId?: unknown; dataUrl?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json({ ok: false, pesan: "Isi permintaan bukan JSON." }, { status: 400 });
  }
  const sesiId = typeof isi.sesiId === "string" ? isi.sesiId.trim() : "";
  if (!sesiId) {
    return NextResponse.json({ ok: false, pesan: "sesiId wajib diisi." }, { status: 400 });
  }
  const foto = uraiDataUrlFoto(isi.dataUrl);
  if (!foto) {
    return NextResponse.json(
      { ok: false, pesan: "Foto tidak sah (format data URL gambar, maks 400 KB)." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const id = await simpanFotoBukti(db, sesiId, foto);
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Unggah foto gagal." },
      { status: 500 }
    );
  }
}
