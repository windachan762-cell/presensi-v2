import { NextResponse } from "next/server";
import {
  buatKlienTurso,
  pastikanSkema,
  tursoTerkonfigurasi,
  ambilStatusTurso,
} from "../../../../lib/turso-server";
import {
  DEFINISI_DOMAIN,
  bacaDomain,
  gantiDomain,
  validasiIsiDomain,
  type DefinisiDomain,
} from "../../../../lib/data-server";
import {
  simpanFotoBukti,
  simpanFotoProfil,
  ambilFotoBukti,
  ambilFotoProfil,
  uraiDataUrlFoto,
  responsGambar,
  hapusFotoBuktiKedaluwarsa,
} from "../../../../lib/foto-server";
import { bacaBackupDb, pulihkanBackupDb, validasiBackupDb } from "../../../../lib/backup-db-server";

/* GATEWAY TUNGGAL akses database Turso — SEMUA endpoint DB aplikasi
   dieksekusi oleh berkas route ini (satu fungsi serverless):
     GET  /api/db/status              → status agregat Turso (pemantau admin)
     GET  /api/db/data/<domain>       → baca satu domain (jadwal|sesi|izin|libur)
     POST /api/db/data/<domain>       → ganti isi satu domain (transaksional)
     POST /api/db/foto/bukti          → unggah foto bukti (tabel foto_bukti)
     GET  /api/db/foto/bukti/<id>     → sajikan foto bukti
     POST /api/db/foto/profil         → simpan/ganti foto profil (foto_profil)
     GET  /api/db/foto/profil/<email> → sajikan foto profil
     GET  /api/db/backup              → unduh backup database (JSON)
     POST /api/db/pulihkan            → pulihkan database dari berkas backup
     GET|POST /api/db/cron            → cron hapus foto bukti > 60 hari
                                        (wajib Authorization: Bearer CRON_SECRET)
   Alasan arsitektur (terbukti di produksi): konsistensi baca Turso
   mengikuti fungsi yang melayani — route yang menulis membaca
   tulisannya sendiri seketika, route lain bisa menyajikan potret
   lama. Menyatukan semua akses ke satu fungsi menghilangkan jalur
   lintas-fungsi itu. Logika tiap endpoint TIDAK berubah dari route
   lamanya masing-masing; yang berubah hanya tempat eksekusinya.
   Kredensial hanya dibaca dari env server (lib/turso-server) dan
   tidak pernah muncul di respons. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ---------- status ---------- */

async function tanganiStatus() {
  const status = await ambilStatusTurso();
  return NextResponse.json(status, {
    headers: { "Cache-Control": "no-store" },
  });
}

/* ---------- data domain ---------- */

function definisiDomain(domain: string): DefinisiDomain | null {
  return DEFINISI_DOMAIN[domain] ?? null;
}

function belumTerhubung() {
  return NextResponse.json(
    { ok: false, pesan: "Database belum terhubung di server." },
    { status: 503 }
  );
}

async function tanganiDataGet(domain: string) {
  const def = definisiDomain(domain);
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

async function tanganiDataPost(req: Request, domain: string) {
  const def = definisiDomain(domain);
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

/* ---------- foto bukti ---------- */

async function tanganiFotoBuktiPost(req: Request) {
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

async function tanganiFotoBuktiGet(id: string) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json({ ok: false, pesan: "Database belum terhubung." }, { status: 404 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const foto = await ambilFotoBukti(db, decodeURIComponent(id));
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

/* ---------- foto profil ---------- */

async function tanganiFotoProfilPost(req: Request) {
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

async function tanganiFotoProfilGet(emailMentah: string) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json({ ok: false, pesan: "Database belum terhubung." }, { status: 404 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const email = decodeURIComponent(emailMentah).trim().toLowerCase();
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

/* ---------- backup & pulihkan ---------- */

async function tanganiBackupGet() {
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

async function tanganiPulihkanPost(req: Request) {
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

/* ---------- cron ---------- */

async function tanganiCron(req: Request) {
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

/* ---------- dispatch catch-all ---------- */

function jalurTidakDikenal() {
  return NextResponse.json(
    { ok: false, pesan: "Jalur API tidak dikenal." },
    { status: 404 }
  );
}

type Konteks = { params: { jalur?: string[] } };

export async function GET(req: Request, { params }: Konteks) {
  const j = params.jalur ?? [];
  if (j.length === 1 && j[0] === "status") return tanganiStatus();
  if (j.length === 2 && j[0] === "data") return tanganiDataGet(j[1]);
  if (j.length === 3 && j[0] === "foto" && j[1] === "bukti") return tanganiFotoBuktiGet(j[2]);
  if (j.length === 3 && j[0] === "foto" && j[1] === "profil") return tanganiFotoProfilGet(j[2]);
  if (j.length === 1 && j[0] === "backup") return tanganiBackupGet();
  if (j.length === 1 && j[0] === "cron") return tanganiCron(req);
  return jalurTidakDikenal();
}

export async function POST(req: Request, { params }: Konteks) {
  const j = params.jalur ?? [];
  if (j.length === 2 && j[0] === "data") return tanganiDataPost(req, j[1]);
  if (j.length === 2 && j[0] === "foto" && j[1] === "bukti") return tanganiFotoBuktiPost(req);
  if (j.length === 2 && j[0] === "foto" && j[1] === "profil") return tanganiFotoProfilPost(req);
  if (j.length === 1 && j[0] === "pulihkan") return tanganiPulihkanPost(req);
  if (j.length === 1 && j[0] === "cron") return tanganiCron(req);
  return jalurTidakDikenal();
}
