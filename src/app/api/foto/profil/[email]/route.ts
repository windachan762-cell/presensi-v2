import { NextResponse } from "next/server";
import { buatKlienTurso, pastikanSkema, tursoTerkonfigurasi } from "../../../../../lib/turso-server";
import { ambilFotoProfil, responsGambar } from "../../../../../lib/foto-server";

/* Sajikan foto profil dari Turso; 404 bila pemiliknya belum pernah
   mengganti foto (klien lalu memakai foto lokal / inisial). */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { email: string } }
) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json({ ok: false, pesan: "Database belum terhubung." }, { status: 404 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const email = decodeURIComponent(params.email).trim().toLowerCase();
    const foto = await ambilFotoProfil(db, email);
    if (!foto) {
      return NextResponse.json(
        { ok: false, pesan: "Foto profil belum ada di server." },
        { status: 404 }
      );
    }
    return responsGambar(foto);
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengambil foto profil." },
      { status: 500 }
    );
  }
}
