import { NextResponse } from "next/server";
import {
  buatKlienTurso,
  pastikanSkema,
  tursoTerkonfigurasi,
} from "../../../../lib/turso-server";
import {
  DEFINISI_DOMAIN,
  bacaDomain,
  gantiDomain,
  validasiIsiDomain,
  type DefinisiDomain,
} from "../../../../lib/data-server";

/* Sinkronisasi domain data inti (TAHAP MIGRASI 1): jadwal, sesi,
   izin, libur. Pola sinkronisasi penuh per domain:
   - GET  → seluruh isi domain dari Turso (array objek klien, direka
     dari kolom payload) — bentuknya sama persis dengan lib klien.
   - POST → ganti seluruh isi domain secara transaksional dengan
     array yang dikirim; bentuk dasar divalidasi dulu dan isi yang
     rusak ditolak TANPA mengubah database.
   Kredensial hanya dibaca dari env server (lib/turso-server) dan
   tidak pernah muncul di respons. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function definisi(domain: string): DefinisiDomain | null {
  return DEFINISI_DOMAIN[domain] ?? null;
}

function belumTerhubung() {
  return NextResponse.json(
    { ok: false, pesan: "Database belum terhubung di server." },
    { status: 503 }
  );
}

export async function GET(
  _req: Request,
  { params }: { params: { domain: string } }
) {
  const def = definisi(params.domain);
  if (!def) {
    return NextResponse.json(
      { ok: false, pesan: "Domain data tidak dikenal." },
      { status: 404 }
    );
  }
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const data = await bacaDomain(db, def);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca data." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: { domain: string } }
) {
  const def = definisi(params.domain);
  if (!def) {
    return NextResponse.json(
      { ok: false, pesan: "Domain data tidak dikenal." },
      { status: 404 }
    );
  }
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let data: unknown;
  try {
    data = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  if (!validasiIsiDomain(data)) {
    return NextResponse.json(
      {
        ok: false,
        pesan:
          "Isi domain tidak sah: harus berupa daftar objek dan setiap objek wajib memiliki id string tidak kosong.",
      },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await gantiDomain(db, def, data);
    return NextResponse.json({ ok: true, jumlah: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan data." },
      { status: 500 }
    );
  }
}
