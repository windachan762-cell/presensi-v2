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
import {
  bacaBackupDb,
  bersihkanDbUntukReset,
  pulihkanBackupDb,
  validasiBackupDb,
  type CakupanResetDb,
} from "../../../../lib/backup-db-server";
import {
  bacaKonfigCaptcha,
  simpanKonfigCaptcha,
  verifikasiTokenTurnstile,
} from "../../../../lib/captcha-server";
import {
  konfigCaptchaAdminDari,
  konfigCaptchaPublikDari,
  type KonfigCaptchaPenuh,
} from "../../../../lib/captcha";
import {
  ambilFilePedoman,
  ambilMetaPedoman,
  hapusPedoman,
  simpanChunkPedoman,
} from "../../../../lib/pedoman-server";
import {
  BATAS_PEDOMAN_BYTES,
  UKURAN_CHUNK_PEDOMAN,
  peranPedomanSah,
} from "../../../../lib/pedoman";
import {
  bacaNamaSekolahServer,
  simpanNamaSekolahServer,
} from "../../../../lib/nama-sekolah-server";
import {
  NAMA_SEKOLAH_BAWAAN,
  validasiNamaSekolah,
} from "../../../../lib/nama-sekolah";
import {
  bacaSumberPetaServer,
  simpanSumberPetaServer,
} from "../../../../lib/sumber-peta-server";
import {
  PROVIDER_PETA_BAWAAN,
  providerPetaSah,
} from "../../../../lib/sumber-peta";
import {
  bacaKontakBantuanServer,
  simpanKontakBantuanServer,
} from "../../../../lib/kontak-bantuan-server";
import {
  bacaMetodePembayaranServer,
  simpanMetodePembayaranServer,
} from "../../../../lib/metode-pembayaran-server";
import {
  METODE_PEMBAYARAN_BAWAAN,
  metodePembayaranSah,
} from "../../../../lib/metode-pembayaran";
import { validasiKontakBantuan } from "../../../../lib/kontak-bantuan";
import {
  bacaSetelanServer,
  hapusSetelanServer,
  namaSetelanSah,
  nilaiSetelanSah,
  simpanSetelanServer,
} from "../../../../lib/setelan-server";
import {
  bacaStatusFirebaseServer,
  hapusFirebaseServer,
  simpanFirebaseServer,
  validasiServiceAccount,
} from "../../../../lib/firebase-server";
import {
  ambilFileJadwalPdf,
  daftarJadwalPdfTersedia,
  hapusJadwalPdf,
  simpanChunkJadwalPdf,
} from "../../../../lib/jadwal-pdf-server";
import {
  bacaPenandaDikosongkanServer,
  simpanPenandaDikosongkanServer,
} from "../../../../lib/data-dikosongkan-server";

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
     GET  /api/db/captcha/config-publik → config CAPTCHA untuk login
                                        (TANPA secret; aktif dipaksa
                                        false bila kredensial tak lengkap)
     GET  /api/db/captcha/config-admin  → config untuk panel admin
                                        (secret hanya penanda terdaftar)
     POST /api/db/captcha/config      → simpan config CAPTCHA (secret
                                        kosong = pertahankan yang lama)
     POST /api/db/captcha/verify      → verifikasi token Turnstile ke
                                        Cloudflare memakai secret server
     GET  /api/db/pedoman?peran=      → metadata pedoman (guru|admin)
     GET  /api/db/pedoman/file?peran= → isi pedoman utuh {namaFile, dataBase64}
     POST /api/db/pedoman/chunk       → simpan satu chunk unggahan pedoman
     DELETE /api/db/pedoman?peran=    → hapus pedoman satu peran
     GET  /api/db/nama-sekolah        → nama sekolah/yayasan (publik,
                                        untuk judul aplikasi)
     POST /api/db/nama-sekolah        → simpan nama sekolah/yayasan
                                        (dari Pengaturan Admin)
     GET  /api/db/sumber-peta         → provider peta kartu lokasi
                                        (publik: { provider })
     POST /api/db/sumber-peta         → simpan provider peta
                                        ("google"|"osm", dari
                                        Pengaturan Admin)
     GET  /api/db/metode-pembayaran   → metode pembayaran honor
                                        (publik: { metode })
     POST /api/db/metode-pembayaran   → simpan metode pembayaran
                                        ("tunai"|"transfer", dari
                                        Honor & Penyesuaian admin)
     GET  /api/db/setelan/<nama>      → satu setelan aplikasi generik
                                        (Migrasi Tahap A; nama tertutup
                                        allowlist + validator per nama)
     POST /api/db/setelan/<nama>      → simpan setelan { nilai }
     DELETE /api/db/setelan/<nama>    → hapus setelan (kembali bawaan)
     GET  /api/db/firebase            → status Firebase TEREDAKSI
                                        ({terhubung, projectId,
                                        clientEmail} — private_key
                                        tidak pernah keluar server)
     POST /api/db/firebase            → simpan Service Account utuh
                                        { serviceAccount }
     DELETE /api/db/firebase          → putuskan Firebase
     GET  /api/db/jadwal-pdf          → daftar metadata berkas PDF
                                        jadwal yang unggahannya tuntas
     GET  /api/db/jadwal-pdf/file?id= → isi utuh satu berkas jadwal
     POST /api/db/jadwal-pdf/chunk    → simpan satu chunk unggahan
                                        berkas jadwal (id unggahan utuh)
     DELETE /api/db/jadwal-pdf?id=    → hapus satu berkas jadwal
     GET  /api/db/data-dikosongkan    → penanda Reset Total {pada}
                                        (publik; null bila belum
                                        pernah dikosongkan) — pembaca
                                        lokal memakainya untuk TIDAK
                                        menampilkan data bawaan lagi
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

/**
 * IP pemanggil untuk catatan riwayat login (semantik V1: entri
 * pertama x-forwarded-for, cadangan x-real-ip). Tanpa layanan pihak
 * ketiga; header dibaca dari permintaan yang masuk ke fungsi ini.
 * Tidak tersedia → ip null (klien menampilkan '—', tidak mengarang).
 */
function tanganiIpGet(req: Request) {
  const xff = req.headers.get("x-forwarded-for");
  let ip: string | null = null;
  if (xff) {
    const pertama = xff.split(",")[0]?.trim();
    if (pertama) ip = pertama;
  }
  if (!ip) {
    const real = req.headers.get("x-real-ip")?.trim();
    if (real) ip = real;
  }
  return NextResponse.json(
    { ok: true, ip },
    { headers: { "Cache-Control": "no-store" } }
  );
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
    return responsGambar(foto, "bukti");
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
      /* Bukan 404: "akun ini memang belum punya foto" adalah keadaan
         normal yang ditanyakan klien setiap sinkronisasi — menjawab 404
         membuat konsol peramban berisik dengan "Failed to load resource"
         berulang. Balas 200 JSON { ada: false }; klien memeriksa tipe
         konten sebelum memperlakukan respons sebagai gambar. */
      return NextResponse.json({ ok: true, ada: false });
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

/* ---------- reset data (panel admin — audit K1) ---------- */

async function tanganiResetPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { cakupan?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  if (isi.cakupan !== "presensi" && isi.cakupan !== "total") {
    return NextResponse.json(
      { ok: false, pesan: "Cakupan reset wajib 'presensi' atau 'total'." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const terhapus = await bersihkanDbUntukReset(
      db,
      isi.cakupan as CakupanResetDb
    );
    /* Reset Total juga MENGATUR penanda "data sudah dikosongkan"
       (2026-12-10): tanpa penanda ini, pembaca lokal yang store-nya
       kosong mengembalikan konstanta bawaan (jadwal/libur/guru/
       antrean contoh) sehingga data bawaan tampil lagi seolah tidak
       terhapus. Cakupan "presensi" TIDAK mengatur penanda — cakupan
       itu hanya menghapus sesi, bukan seluruh data aplikasi. */
    let penandaDikosongkan: string | null = null;
    if (isi.cakupan === "total") {
      penandaDikosongkan = new Date().toISOString();
      await simpanPenandaDikosongkanServer(db, penandaDikosongkan);
    }
    return NextResponse.json({
      ok: true,
      cakupan: isi.cakupan,
      terhapus,
      penandaDikosongkan,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Reset data server gagal." },
      { status: 500 }
    );
  }
}

/* ---------- penanda data dikosongkan (Reset Total) ---------- */

async function tanganiDataDikosongkanGet() {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { pada: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const pada = await bacaPenandaDikosongkanServer(db);
    return NextResponse.json(
      { pada },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca penanda data dikosongkan." },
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

/* ---------- pedoman (Bantuan) ---------- */

function peranDariQuery(req: Request) {
  const peran = new URL(req.url).searchParams.get("peran");
  return peranPedomanSah(peran) ? peran : null;
}

function peranTidakSah() {
  return NextResponse.json(
    { ok: false, pesan: "Parameter peran wajib 'guru' atau 'admin'." },
    { status: 400 }
  );
}

async function tanganiPedomanMetaGet(req: Request) {
  const peran = peranDariQuery(req);
  if (!peran) return peranTidakSah();
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const meta = await ambilMetaPedoman(db, peran);
    if (!meta) {
      return NextResponse.json(
        { ok: false, pesan: "Pedoman belum tersedia.", meta: null },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { ok: true, meta },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca pedoman." },
      { status: 500 }
    );
  }
}

async function tanganiPedomanFileGet(req: Request) {
  const peran = peranDariQuery(req);
  if (!peran) return peranTidakSah();
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const berkas = await ambilFilePedoman(db, peran);
    if (!berkas) {
      return NextResponse.json(
        { ok: false, pesan: "Pedoman belum tersedia." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { ok: true, namaFile: berkas.namaFile, dataBase64: berkas.dataBase64 },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengambil pedoman." },
      { status: 500 }
    );
  }
}

async function tanganiPedomanChunkPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: {
    peran?: unknown;
    urutan?: unknown;
    total?: unknown;
    namaFile?: unknown;
    ukuran?: unknown;
    data?: unknown;
    unggahanId?: unknown;
  };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const tidakSah = (pesan: string) =>
    NextResponse.json({ ok: false, pesan }, { status: 400 });

  if (!peranPedomanSah(isi.peran)) {
    return tidakSah("Peran wajib 'guru' atau 'admin'.");
  }
  const urutan = isi.urutan;
  const total = isi.total;
  if (
    !Number.isInteger(urutan) ||
    !Number.isInteger(total) ||
    (total as number) < 1 ||
    (total as number) > 512 ||
    (urutan as number) < 0 ||
    (urutan as number) >= (total as number)
  ) {
    return tidakSah("Nomor urutan/total chunk tidak sah.");
  }
  if (
    typeof isi.data !== "string" ||
    isi.data.length === 0 ||
    isi.data.length > UKURAN_CHUNK_PEDOMAN ||
    !/^[A-Za-z0-9+/=]+$/.test(isi.data)
  ) {
    return tidakSah("Isi chunk bukan base64 yang sah atau melebihi ukuran potongan.");
  }
  /* Penanda kesatuan unggahan (audit S3): setiap chunk wajib membawa
     id unggahan yang sama; tanpa itu penuntasan tidak bisa memeriksa
     bahwa chunk yang terhitung berasal dari satu unggahan utuh. */
  if (
    typeof isi.unggahanId !== "string" ||
    !isi.unggahanId.trim() ||
    isi.unggahanId.length > 64
  ) {
    return tidakSah("Chunk wajib membawa unggahanId yang sah.");
  }
  let namaFile: string | undefined;
  let ukuran: number | undefined;
  if (urutan === 0) {
    if (
      typeof isi.namaFile !== "string" ||
      !isi.namaFile.trim() ||
      isi.namaFile.length > 255 ||
      !isi.namaFile.toLowerCase().endsWith(".pdf")
    ) {
      return tidakSah("Chunk pertama wajib membawa nama berkas PDF.");
    }
    if (
      !Number.isInteger(isi.ukuran) ||
      (isi.ukuran as number) <= 0 ||
      (isi.ukuran as number) > BATAS_PEDOMAN_BYTES
    ) {
      return tidakSah("Ukuran berkas wajib antara 1 byte dan 15 MB.");
    }
    namaFile = isi.namaFile.trim();
    ukuran = isi.ukuran as number;
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const tuntas = await simpanChunkPedoman(db, {
      peran: isi.peran,
      urutan: urutan as number,
      total: total as number,
      namaFile,
      ukuran,
      data: isi.data,
      unggahanId: (isi.unggahanId as string).trim(),
    });
    return NextResponse.json({ ok: true, urutan, total, tuntas });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan chunk pedoman." },
      { status: 500 }
    );
  }
}

async function tanganiPedomanDelete(req: Request) {
  const peran = peranDariQuery(req);
  if (!peran) return peranTidakSah();
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await hapusPedoman(db, peran);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menghapus pedoman." },
      { status: 500 }
    );
  }
}

/* ---------- captcha (Turnstile di halaman login) ---------- */

async function tanganiCaptchaPublikGet() {
  if (!tursoTerkonfigurasi()) {
    /* Server DB belum terhubung: captcha dianggap mati agar halaman
       login tetap bisa dipakai (perilaku sama seperti config kosong). */
    return NextResponse.json(
      { aktif: false, mode: "adaptif", siteKey: "" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const konfig = await bacaKonfigCaptcha(db);
    return NextResponse.json(konfigCaptchaPublikDari(konfig), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca pengaturan CAPTCHA." },
      { status: 500 }
    );
  }
}

async function tanganiCaptchaAdminGet() {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const konfig = await bacaKonfigCaptcha(db);
    return NextResponse.json(konfigCaptchaAdminDari(konfig), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca pengaturan CAPTCHA." },
      { status: 500 }
    );
  }
}

async function tanganiCaptchaConfigPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: {
    aktif?: unknown;
    mode?: unknown;
    siteKey?: unknown;
    secretKey?: unknown;
  };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  if (isi.aktif !== undefined && typeof isi.aktif !== "boolean") {
    return NextResponse.json(
      { ok: false, pesan: "Kolom aktif wajib boolean." },
      { status: 400 }
    );
  }
  if (isi.mode !== undefined && isi.mode !== "adaptif" && isi.mode !== "selalu") {
    return NextResponse.json(
      { ok: false, pesan: "Mode wajib 'adaptif' atau 'selalu'." },
      { status: 400 }
    );
  }
  if (
    isi.siteKey !== undefined &&
    (typeof isi.siteKey !== "string" || isi.siteKey.length > 200)
  ) {
    return NextResponse.json(
      { ok: false, pesan: "Site Key tidak sah." },
      { status: 400 }
    );
  }
  if (
    isi.secretKey !== undefined &&
    isi.secretKey !== null &&
    (typeof isi.secretKey !== "string" || isi.secretKey.length > 300)
  ) {
    return NextResponse.json(
      { ok: false, pesan: "Secret Key tidak sah." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const lama = await bacaKonfigCaptcha(db);
    const secretBaru =
      typeof isi.secretKey === "string" ? isi.secretKey.trim() : "";
    const baru: KonfigCaptchaPenuh = {
      aktif: typeof isi.aktif === "boolean" ? isi.aktif : lama.aktif,
      mode:
        isi.mode === "selalu" || isi.mode === "adaptif"
          ? isi.mode
          : lama.mode,
      siteKey:
        typeof isi.siteKey === "string" ? isi.siteKey.trim() : lama.siteKey,
      /* Secret kosong/tidak dikirim = pertahankan yang tersimpan. */
      secretKey: secretBaru !== "" ? secretBaru : lama.secretKey,
    };
    await simpanKonfigCaptcha(db, baru);
    return NextResponse.json({ ok: true, konfig: konfigCaptchaAdminDari(baru) });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan pengaturan CAPTCHA." },
      { status: 500 }
    );
  }
}

async function tanganiCaptchaVerifyPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { token?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, sukses: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const remoteip =
    (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    (req.headers.get("x-real-ip") ?? "").trim() ||
    undefined;
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await verifikasiTokenTurnstile(db, isi.token, remoteip);
    return NextResponse.json(
      { ok: true, sukses: hasil.sukses },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, sukses: false, pesan: e instanceof Error ? e.message : "Verifikasi CAPTCHA gagal." },
      { status: 500 }
    );
  }
}

/* ---------- nama sekolah/yayasan (setelan identitas aplikasi) ---------- */

async function tanganiNamaSekolahGet() {
  if (!tursoTerkonfigurasi()) {
    /* Server DB belum terhubung: sajikan nilai bawaan agar judul
       aplikasi tetap tampil benar. */
    return NextResponse.json(
      { nama: NAMA_SEKOLAH_BAWAAN },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const nama = await bacaNamaSekolahServer(db);
    return NextResponse.json(
      { nama },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca nama sekolah." },
      { status: 500 }
    );
  }
}

async function tanganiNamaSekolahPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { nama?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const galat = validasiNamaSekolah(isi.nama);
  if (galat) {
    return NextResponse.json({ ok: false, pesan: galat }, { status: 400 });
  }
  const nama = (isi.nama as string).trim();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await simpanNamaSekolahServer(db, nama);
    return NextResponse.json({ ok: true, nama });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan nama sekolah." },
      { status: 500 }
    );
  }
}

/* ---------- sumber peta kartu lokasi (setelan admin) ---------- */

async function tanganiSumberPetaGet() {
  if (!tursoTerkonfigurasi()) {
    /* Server DB belum terhubung: sajikan nilai bawaan agar kartu
       lokasi tetap tampil dengan provider bawaan. */
    return NextResponse.json(
      { provider: PROVIDER_PETA_BAWAAN },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const provider = await bacaSumberPetaServer(db);
    return NextResponse.json(
      { provider },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca sumber peta." },
      { status: 500 }
    );
  }
}

async function tanganiSumberPetaPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { provider?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  if (!providerPetaSah(isi.provider)) {
    return NextResponse.json(
      { ok: false, pesan: "Provider wajib 'google' atau 'osm'." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await simpanSumberPetaServer(db, isi.provider);
    return NextResponse.json({ ok: true, provider: isi.provider });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan sumber peta." },
      { status: 500 }
    );
  }
}

/* ---------- metode pembayaran honor (setelan admin) ---------- */

async function tanganiMetodePembayaranGet() {
  if (!tursoTerkonfigurasi()) {
    /* Server DB belum terhubung: sajikan nilai bawaan agar kartu
       total Honor tetap tampil dengan metode bawaan. */
    return NextResponse.json(
      { metode: METODE_PEMBAYARAN_BAWAAN },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const metode = await bacaMetodePembayaranServer(db);
    return NextResponse.json(
      { metode },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca metode pembayaran." },
      { status: 500 }
    );
  }
}

async function tanganiMetodePembayaranPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { metode?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  if (!metodePembayaranSah(isi.metode)) {
    return NextResponse.json(
      { ok: false, pesan: "Metode pembayaran wajib 'tunai' atau 'transfer'." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await simpanMetodePembayaranServer(db, isi.metode);
    return NextResponse.json({ ok: true, metode: isi.metode });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan metode pembayaran." },
      { status: 500 }
    );
  }
}

/* ---------- kontak bantuan WhatsApp (setelan admin — audit R15) ---------- */

async function tanganiKontakBantuanGet() {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { nomor: "" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const nomor = await bacaKontakBantuanServer(db);
    return NextResponse.json(
      { nomor },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca kontak bantuan." },
      { status: 500 }
    );
  }
}

async function tanganiKontakBantuanPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { nomor?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const hasil = validasiKontakBantuan(isi.nomor);
  if (!hasil.ok) {
    return NextResponse.json({ ok: false, pesan: hasil.pesan }, { status: 400 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await simpanKontakBantuanServer(db, hasil.nomor);
    return NextResponse.json({ ok: true, nomor: hasil.nomor });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan kontak bantuan." },
      { status: 500 }
    );
  }
}

/* ---------- setelan aplikasi generik (Migrasi Tahap A) ---------- */

async function tanganiSetelanGet(nama: string) {
  if (!namaSetelanSah(nama)) {
    return NextResponse.json(
      { ok: false, pesan: "Nama setelan tidak dikenal." },
      { status: 400 }
    );
  }
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const nilai = await bacaSetelanServer(db, nama);
    return NextResponse.json(
      { ok: true, nilai },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca setelan." },
      { status: 500 }
    );
  }
}

async function tanganiSetelanPost(req: Request, nama: string) {
  if (!namaSetelanSah(nama)) {
    return NextResponse.json(
      { ok: false, pesan: "Nama setelan tidak dikenal." },
      { status: 400 }
    );
  }
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { nilai?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  if (!("nilai" in isi) || !nilaiSetelanSah(nama, isi.nilai)) {
    return NextResponse.json(
      { ok: false, pesan: "Nilai setelan tidak sah untuk setelan ini." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await simpanSetelanServer(db, nama, isi.nilai);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan setelan." },
      { status: 500 }
    );
  }
}

async function tanganiSetelanDelete(nama: string) {
  if (!namaSetelanSah(nama)) {
    return NextResponse.json(
      { ok: false, pesan: "Nama setelan tidak dikenal." },
      { status: 400 }
    );
  }
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await hapusSetelanServer(db, nama);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menghapus setelan." },
      { status: 500 }
    );
  }
}

/* ---------- konfigurasi Firebase (Migrasi Tahap A) ---------- */

async function tanganiFirebaseGet() {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const status = await bacaStatusFirebaseServer(db);
    return NextResponse.json(
      { ok: true, ...status },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca status Firebase." },
      { status: 500 }
    );
  }
}

async function tanganiFirebasePost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { serviceAccount?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const hasil = validasiServiceAccount(isi.serviceAccount);
  if (!hasil.ok) {
    return NextResponse.json({ ok: false, pesan: hasil.pesan }, { status: 400 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const status = await simpanFirebaseServer(db, hasil.obj);
    return NextResponse.json({ ok: true, ...status });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan konfigurasi Firebase." },
      { status: 500 }
    );
  }
}

async function tanganiFirebaseDelete() {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await hapusFirebaseServer(db);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal memutuskan Firebase." },
      { status: 500 }
    );
  }
}

/* ---------- berkas PDF jadwal (Migrasi Tahap A, pola Pedoman) ---------- */

async function tanganiJadwalPdfDaftarGet() {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const daftar = await daftarJadwalPdfTersedia(db);
    return NextResponse.json(
      {
        ok: true,
        berkas: daftar.map((m) => ({
          id: m.id,
          judul: m.judul,
          namaBerkas: m.namaBerkas,
          jenjang: m.jenjang,
          diterbitkan: m.diterbitkan,
          ukuran: m.ukuran,
          diubahPada: m.diubahPada,
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca daftar berkas jadwal." },
      { status: 500 }
    );
  }
}

async function tanganiJadwalPdfFileGet(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!id || id.length > 200) {
    return NextResponse.json(
      { ok: false, pesan: "Parameter id berkas jadwal tidak sah." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const file = await ambilFileJadwalPdf(db, id);
    if (!file) {
      return NextResponse.json(
        { ok: false, pesan: "Berkas jadwal tidak ditemukan di server." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { ok: true, namaBerkas: file.namaBerkas, dataBase64: file.dataBase64 },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengambil berkas jadwal." },
      { status: 500 }
    );
  }
}

async function tanganiJadwalPdfChunkPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: {
    id?: unknown;
    urutan?: unknown;
    total?: unknown;
    judul?: unknown;
    namaBerkas?: unknown;
    jenjang?: unknown;
    diterbitkan?: unknown;
    ukuran?: unknown;
    data?: unknown;
    unggahanId?: unknown;
  };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const tidakSah = (pesan: string) =>
    NextResponse.json({ ok: false, pesan }, { status: 400 });

  if (typeof isi.id !== "string" || !isi.id.trim() || isi.id.length > 200) {
    return tidakSah("Id berkas jadwal tidak sah.");
  }
  const urutan = isi.urutan;
  const total = isi.total;
  if (
    !Number.isInteger(urutan) ||
    !Number.isInteger(total) ||
    (total as number) < 1 ||
    (total as number) > 512 ||
    (urutan as number) < 0 ||
    (urutan as number) >= (total as number)
  ) {
    return tidakSah("Nomor urutan/total chunk tidak sah.");
  }
  if (
    typeof isi.data !== "string" ||
    isi.data.length === 0 ||
    isi.data.length > UKURAN_CHUNK_PEDOMAN ||
    !/^[A-Za-z0-9+/=]+$/.test(isi.data)
  ) {
    return tidakSah("Isi chunk bukan base64 yang sah atau melebihi ukuran potongan.");
  }
  if (
    typeof isi.unggahanId !== "string" ||
    !isi.unggahanId.trim() ||
    isi.unggahanId.length > 64
  ) {
    return tidakSah("Chunk wajib membawa unggahanId yang sah.");
  }
  let judul: string | undefined;
  let namaBerkas: string | undefined;
  let jenjang: string | undefined;
  let diterbitkan: string | undefined;
  let ukuran: number | undefined;
  if (urutan === 0) {
    if (
      typeof isi.namaBerkas !== "string" ||
      !isi.namaBerkas.trim() ||
      isi.namaBerkas.length > 255 ||
      !isi.namaBerkas.toLowerCase().endsWith(".pdf")
    ) {
      return tidakSah("Chunk pertama wajib membawa nama berkas PDF.");
    }
    if (
      !Number.isInteger(isi.ukuran) ||
      (isi.ukuran as number) <= 0 ||
      (isi.ukuran as number) > BATAS_PEDOMAN_BYTES
    ) {
      return tidakSah("Ukuran berkas wajib antara 1 byte dan 15 MB.");
    }
    if (typeof isi.judul !== "string" || isi.judul.length > 300) {
      return tidakSah("Judul berkas jadwal tidak sah.");
    }
    if (typeof isi.jenjang !== "string" || isi.jenjang.length > 60) {
      return tidakSah("Jenjang berkas jadwal tidak sah.");
    }
    if (typeof isi.diterbitkan !== "string" || isi.diterbitkan.length > 120) {
      return tidakSah("Label terbit berkas jadwal tidak sah.");
    }
    judul = isi.judul;
    namaBerkas = isi.namaBerkas.trim();
    jenjang = isi.jenjang;
    diterbitkan = isi.diterbitkan;
    ukuran = isi.ukuran as number;
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const tuntas = await simpanChunkJadwalPdf(db, {
      id: isi.id.trim(),
      urutan: urutan as number,
      total: total as number,
      judul,
      namaBerkas,
      jenjang,
      diterbitkan,
      ukuran,
      data: isi.data,
      unggahanId: (isi.unggahanId as string).trim(),
    });
    return NextResponse.json({ ok: true, urutan, total, tuntas });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan chunk berkas jadwal." },
      { status: 500 }
    );
  }
}

async function tanganiJadwalPdfDelete(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!id || id.length > 200) {
    return NextResponse.json(
      { ok: false, pesan: "Parameter id berkas jadwal tidak sah." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await hapusJadwalPdf(db, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menghapus berkas jadwal." },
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
  if (j.length === 1 && j[0] === "ip") return tanganiIpGet(req);
  if (j.length === 2 && j[0] === "data") return tanganiDataGet(j[1]);
  if (j.length === 3 && j[0] === "foto" && j[1] === "bukti") return tanganiFotoBuktiGet(j[2]);
  if (j.length === 3 && j[0] === "foto" && j[1] === "profil") return tanganiFotoProfilGet(j[2]);
  if (j.length === 1 && j[0] === "backup") return tanganiBackupGet();
  if (j.length === 1 && j[0] === "cron") return tanganiCron(req);
  if (j.length === 2 && j[0] === "captcha" && j[1] === "config-publik") return tanganiCaptchaPublikGet();
  if (j.length === 2 && j[0] === "captcha" && j[1] === "config-admin") return tanganiCaptchaAdminGet();
  if (j.length === 1 && j[0] === "pedoman") return tanganiPedomanMetaGet(req);
  if (j.length === 2 && j[0] === "pedoman" && j[1] === "file") return tanganiPedomanFileGet(req);
  if (j.length === 1 && j[0] === "nama-sekolah") return tanganiNamaSekolahGet();
  if (j.length === 1 && j[0] === "sumber-peta") return tanganiSumberPetaGet();
  if (j.length === 1 && j[0] === "metode-pembayaran") return tanganiMetodePembayaranGet();
  if (j.length === 1 && j[0] === "kontak-bantuan") return tanganiKontakBantuanGet();
  if (j.length === 1 && j[0] === "data-dikosongkan") return tanganiDataDikosongkanGet();
  if (j.length === 2 && j[0] === "setelan") return tanganiSetelanGet(j[1]);
  if (j.length === 1 && j[0] === "firebase") return tanganiFirebaseGet();
  if (j.length === 1 && j[0] === "jadwal-pdf") return tanganiJadwalPdfDaftarGet();
  if (j.length === 2 && j[0] === "jadwal-pdf" && j[1] === "file") return tanganiJadwalPdfFileGet(req);
  return jalurTidakDikenal();
}

export async function POST(req: Request, { params }: Konteks) {
  const j = params.jalur ?? [];
  if (j.length === 2 && j[0] === "data") return tanganiDataPost(req, j[1]);
  if (j.length === 2 && j[0] === "foto" && j[1] === "bukti") return tanganiFotoBuktiPost(req);
  if (j.length === 2 && j[0] === "foto" && j[1] === "profil") return tanganiFotoProfilPost(req);
  if (j.length === 1 && j[0] === "pulihkan") return tanganiPulihkanPost(req);
  if (j.length === 1 && j[0] === "cron") return tanganiCron(req);
  if (j.length === 2 && j[0] === "captcha" && j[1] === "config") return tanganiCaptchaConfigPost(req);
  if (j.length === 2 && j[0] === "captcha" && j[1] === "verify") return tanganiCaptchaVerifyPost(req);
  if (j.length === 2 && j[0] === "pedoman" && j[1] === "chunk") return tanganiPedomanChunkPost(req);
  if (j.length === 1 && j[0] === "nama-sekolah") return tanganiNamaSekolahPost(req);
  if (j.length === 1 && j[0] === "sumber-peta") return tanganiSumberPetaPost(req);
  if (j.length === 1 && j[0] === "metode-pembayaran") return tanganiMetodePembayaranPost(req);
  if (j.length === 1 && j[0] === "kontak-bantuan") return tanganiKontakBantuanPost(req);
  if (j.length === 1 && j[0] === "reset") return tanganiResetPost(req);
  if (j.length === 2 && j[0] === "setelan") return tanganiSetelanPost(req, j[1]);
  if (j.length === 1 && j[0] === "firebase") return tanganiFirebasePost(req);
  if (j.length === 2 && j[0] === "jadwal-pdf" && j[1] === "chunk") return tanganiJadwalPdfChunkPost(req);
  return jalurTidakDikenal();
}

export async function DELETE(req: Request, { params }: Konteks) {
  const j = params.jalur ?? [];
  if (j.length === 1 && j[0] === "pedoman") return tanganiPedomanDelete(req);
  if (j.length === 2 && j[0] === "setelan") return tanganiSetelanDelete(j[1]);
  if (j.length === 1 && j[0] === "firebase") return tanganiFirebaseDelete();
  if (j.length === 1 && j[0] === "jadwal-pdf") return tanganiJadwalPdfDelete(req);
  return jalurTidakDikenal();
}
