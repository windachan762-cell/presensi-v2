import { NextResponse } from "next/server";
import { buatKlienTurso, pastikanSkema, tursoTerkonfigurasi } from "../../../../lib/turso-server";
import { simpanFotoProfil, uraiDataUrlFoto } from "../../../../lib/foto-server";

/* Simpan/ganti foto profil guru & admin ke Turso (tabel foto_profil,
   upsert per email). Foto profil TIDAK PERNAH dihapus otomatis —
   hanya berubah bila pemiliknya mengganti foto. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { ok: false, pesan: "Database belum terhubung di server." },
      { status: 503 }
    );
  }
  let isi: { email?: unknown; dataUrl?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json({ ok: false, pesan: "Isi permintaan bukan JSON." }, { status: 400 });
  }
  const email = typeof isi.email === "string" ? isi.email.trim().toLowerCase() : "";
  if (!email || !email.includes("@")) {
    return NextResponse.json({ ok: false, pesan: "Email akun wajib diisi dengan benar." }, { status: 400 });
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
    await simpanFotoProfil(db, email, foto);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Simpan foto profil gagal." },
      { status: 500 }
    );
  }
}
