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
  slugDariNama,
  validasiIsiDomain,
  type DefinisiDomain,
} from "../../../../lib/data-server";
import {
  simpanFotoBukti,
  simpanFotoProfil,
  ambilFotoBukti,
  ambilFotoProfil,
  uraiDataUrlFoto,
  uraiDataUrlLampiran,
  simpanFotoLampiran,
  ambilFotoLampiran,
  responsGambar,
  hapusFotoProfil,
} from "../../../../lib/foto-server";
import {
  bacaVersiDomain,
  naikkanVersiDomain,
} from "../../../../lib/versi-domain-server";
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
  bacaKopSekolahServer,
  simpanKopSekolahServer,
} from "../../../../lib/nama-sekolah-server";
import {
  ALAMAT_KOP_BAWAAN,
  NAMA_SEKOLAH_BAWAAN,
  NAMA_YAYASAN_BAWAAN,
  validasiAlamatKop,
  validasiNamaSekolah,
  validasiNamaYayasan,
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
import { jalankanCronServer } from "../../../../lib/cron-server";
import {
  catatRiwayatAdmin,
  hapusTokenTelegram,
  idTelegramSah,
  kirimPesanUjiTelegram,
  prosesPerubahanDomainTelegram,
  sapaAdminBaruTelegram,
  simpanKonfigTelegram,
  simpanTokenTelegram,
  statusTelegram,
} from "../../../../lib/telegram-server";
import {
  DAFTAR_KELOMPOK_RIWAYAT,
  DAFTAR_TOPIK_TELEGRAM,
  MAKS_ADMIN_BOT,
  normalisasiKonfigTelegram,
} from "../../../../lib/telegram-inti";
import {
  catatRiwayatDomain,
  catatRiwayatSetelan,
  type AktorRiwayat,
} from "../../../../lib/riwayat-admin-server";
import {
  bacaStatusFirebaseServer,
  hapusFirebaseServer,
  simpanFirebaseServer,
  validasiServiceAccount,
} from "../../../../lib/firebase-server";
import {
  bacaLaporanErrorKlien,
  simpanLaporanErrorKlien,
} from "../../../../lib/laporan-error-server";
import {
  daftarkanTokenFcm,
  hapusTokenFcm,
  hitungPerangkatFcm,
  kirimPushNotifikasiBaru,
  kirimPushUji,
} from "../../../../lib/fcm-server";
import { itemNotifBaru, tokenFcmSah } from "../../../../lib/fcm-inti";
import type { ItemNotif } from "../../../../lib/notifikasi-inti";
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
import {
  buatNotifPenggantiServer,
  kirimNotifikasiServer,
  muatKeadaanPenggantiServer,
  notifikasiPerubahanPengganti,
} from "../../../../lib/pengganti-server";
import {
  alasanTidakTersedia,
  daftarPenunjukan,
  jamTumpangTindih,
  normalisasiPetaPengganti,
  sesiIzinBerlakuPada,
  slugPengganti,
  targetDariSesiIzin,
  validasiPenunjukanIzin,
  type IzinLike,
} from "../../../../lib/pengganti-inti";
import {
  DOMAIN_GABUNG_GURU,
  gabungDomainGuru,
  kodeSesiDariItem,
  saringDomainGuru,
  slugAkses,
  type IdentitasAkses,
} from "../../../../lib/kebijakan-akses-server";
import {
  aturSandiPengguna,
  bacaGenerasiData,
  batalkanPenyiapanTotp,
  bersihkanAuthUntukResetTotal,
  buatAtauPerbaruiPengguna,
  buatUlangKodePemulihan,
  cabutTokenSesi,
  cariPengguna,
  emailPasangan,
  konfirmasiPenyiapanTotp,
  migrasikanKredensial,
  mulaiPenyiapanTotp,
  naikkanGenerasiData,
  nonaktifkanTotpServer,
  pakaiKodePemulihanServer,
  pasangKodePemulihanDariDaftar,
  penggunaDariEmail,
  prosesLoginSandi,
  prosesLupaSandiPublik,
  prosesVerifikasiKode,
  sesudahPulihkanDb,
  sisaKodePemulihanServer,
  validasiTokenSesi,
  verifikasiSandiAksiKeamanan,
  verifikasiSandiPengguna,
  verifikasiTotpServer,
  type Pengguna,
  type SesiServer,
} from "../../../../lib/auth-server";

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
     GET  /api/db/logo-sekolah        → logo sekolah (publik, untuk
                                        halaman masuk & kepala halaman;
                                        nilai dari setelan "logo-sekolah",
                                        simpanan penulisnya tetap jalur
                                        setelan dari Pengaturan Admin)
     GET  /api/db/logo-sekolah/img    → BYTES gambar logo (publik;
                                        jalur utama layar muat —
                                        <img> server-render memuatnya
                                        sejak cat pertama tanpa JS)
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

/* ---------- Sesi server (Migrasi Tahap B) ----------
   Semua jalur gateway (kecuali daftar publik di PENJAGA di bawah)
   mensyaratkan sesi server yang sah. Token dibaca dari header
   "Authorization: Bearer <token>" (permintaan fetch klien) ATAU
   cookie httpOnly "presensi-v2-sesi" ber-Path /api/db (ditanam
   saat login; cookie inilah yang mengizinkan <img> foto bukti/profil
   yang tidak bisa membawa header). Tulis administratif mensyaratkan
   peran admin/pemilik. */

const NAMA_COOKIE_SESI = "presensi-v2-sesi";

interface KonteksSesi {
  sesi: SesiServer;
  pengguna: Pengguna;
}

function tokenDariPermintaan(req: Request): string {
  const auth = req.headers.get("authorization") ?? "";
  if (auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  const cookie = req.headers.get("cookie") ?? "";
  for (const bagian of cookie.split(";")) {
    const [k, ...sisa] = bagian.split("=");
    if (k?.trim() === NAMA_COOKIE_SESI) {
      return decodeURIComponent(sisa.join("=").trim());
    }
  }
  return "";
}

function cookieSesi(token: string, ingat: boolean): string {
  const dasar = `${NAMA_COOKIE_SESI}=${encodeURIComponent(token)}; Path=/api/db; HttpOnly; SameSite=Lax; Secure`;
  return ingat ? `${dasar}; Max-Age=${60 * 24 * 60 * 60}` : dasar;
}

function cookieSesiHapus(): string {
  return `${NAMA_COOKIE_SESI}=; Path=/api/db; HttpOnly; SameSite=Lax; Secure; Max-Age=0`;
}

function tidakBerwenang(pesan = "Sesi tidak sah atau sudah berakhir. Silakan masuk kembali.") {
  return NextResponse.json({ ok: false, pesan }, { status: 401 });
}

function aktorRiwayatDari(konteks: KonteksSesi): AktorRiwayat {
  return {
    nama: konteks.pengguna.nama || "Admin Sekolah",
    peran: konteks.pengguna.peran,
    email: konteks.pengguna.email,
  };
}

function peranDitolak() {
  return NextResponse.json(
    { ok: false, pesan: "Anda tidak memiliki izin untuk tindakan ini." },
    { status: 403 }
  );
}

type HasilGerbang =
  | { konteks: KonteksSesi }
  | { respons: NextResponse };

/** Gerbang sesi: kembalikan konteks sesi atau respons galat siap
    kirim. `peran` = daftar peran yang diizinkan (kosong = peran apa
    pun). Database belum terkonfigurasi → 503 seperti jalur lain. */
async function gerbangSesi(
  req: Request,
  peran: string[] = [],
): Promise<HasilGerbang> {
  if (!tursoTerkonfigurasi()) return { respons: belumTerhubung() };
  const token = tokenDariPermintaan(req);
  if (!token) return { respons: tidakBerwenang() };
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await validasiTokenSesi(db, token);
    if (!hasil) return { respons: tidakBerwenang() };
    if (peran.length > 0 && !peran.includes(hasil.pengguna.peran)) {
      return { respons: peranDitolak() };
    }
    return { konteks: hasil };
  } catch (e) {
    return {
      respons: NextResponse.json(
        { ok: false, pesan: e instanceof Error ? e.message : "Pemeriksaan sesi gagal." },
        { status: 500 },
      ),
    };
  }
}

const PERAN_ADMIN = ["admin", "pemilik"];
const PERAN_PEMILIK = ["pemilik"];

/* ---------- Peta kebijakan domain (pengerasan keamanan total
   2026-12-10) ----------
   Sesudah Tahap B semua jalur data mensyaratkan sesi, tetapi peran
   tidak dibedakan per domain — sesi guru bisa membaca MENULIS
   domain administratif dan membaca kredensial dataset. Kini:
   - DOMAIN_GET_ADMIN: bacaan khusus admin/pemilik.
   - DOMAIN_POST_ADMIN: tulisan khusus admin/pemilik (domain yang
     memang hanya ditulis alur admin). lupa-sandi ikut di sini:
     sesudah endpoint publik auth/lupa-sandi ada, satu-satunya
     penulis sah domain ini adalah keputusan admin.
   - Domain gabungan (kontak, riwayat-login): sesi non-admin hanya
     menyentuh item MILIKNYA (GET tersaring; POST gabung-upsert item
     sendiri — replace-all tidak lagi bisa menghapus item akun
     lain). Admin tetap membaca & mengganti utuh.
   - mapel-guru: KHUSUS admin/pemilik (perbaikan celah 2026-12-11:
     guru tidak lagi bisa menambah/mengganti mapelnya sendiri dari
     profil; penugasan mapel hanya diatur Admin Sekolah).
     jabatan/jabatan-guru juga admin-saja penuh.
   - Domain guru (sesi, izin, banding, notifikasi, pengajuan-sandi,
     piket-klaim): tulisan sesi guru digabungkan ke isi server lewat
     lib/kebijakan-akses-server — item orang lain tidak pernah
     berubah/terhapus, field keputusan Admin Sekolah versi server
     menang, item baru hanya atas nama sendiri. Bacaan sesi guru
     tersaring ke miliknya (izin Di-ACC guru lain tetap tampil tanpa
     alasan untuk alur piket; penyesuaian & gaji-cair hanya milik
     sendiri; data guru lain tanpa email/NIP/tunjangan/peran).
   - GET guru/guru-edit untuk non-admin membuang sandiAwal semua
     item KECUALI item email sendiri (kredensial akun lain tidak
     pernah keluar ke sesi guru); GET pengajuan-sandi non-admin
     hanya record email sendiri dan sandiBaru selalu dibuang. */
const DOMAIN_GET_ADMIN = new Set([
  "admin",
  "lupa-sandi",
  "riwayat-keamanan",
  "pengajuan-contoh",
  "verifikasi-contoh",
]);
const DOMAIN_POST_ADMIN = new Set([
  "guru",
  "guru-edit",
  "guru-hapus",
  "admin",
  "mapel",
  "mapel-guru",
  "jabatan",
  "jabatan-guru",
  "jadwal",
  "libur",
  "katalog-penyesuaian",
  "penyesuaian",
  "gaji-cair",
  "reset-sandi",
  "riwayat-keamanan",
  "pengajuan-contoh",
  "verifikasi-contoh",
  "lupa-sandi",
]);
const DOMAIN_GABUNG_MILIK = new Set(["kontak", "riwayat-login"]);
type ItemDomain = Record<string, unknown>;

/** Himpunan id item yang "milik" sesi ini pada domain gabungan:
    email akun sendiri + email wajah pasangannya (pasangan benih
    pemilik↔guru adalah satu orang — item kontak/riwayat mereka
    memang disimpan atas kedua email itu). */
function idMilikSesi(pengguna: Pengguna): Set<string> {
  const milik = new Set<string>([pengguna.email.trim().toLowerCase()]);
  const pasangan = emailPasangan(pengguna.email);
  if (pasangan) milik.add(pasangan.trim().toLowerCase());
  return milik;
}

/** Identitas akses sesi guru untuk kebijakan domain: email (+ wajah
    pasangan), nama/slug, dan id record dataset miliknya — diselesaikan
    dari dataset guru di server, bukan klaim klien. */
async function identitasAksesSesi(
  db: ReturnType<typeof buatKlienTurso>,
  pengguna: Pengguna,
): Promise<IdentitasAkses> {
  const emails = Array.from(idMilikSesi(pengguna));
  const nama = new Set<string>();
  const slug = new Set<string>();
  const ids = new Set<string>();
  if (pengguna.nama) {
    nama.add(pengguna.nama);
    slug.add(slugAkses(pengguna.nama));
  }
  if (pengguna.guruId) ids.add(pengguna.guruId);
  const terhapus = new Set<string>();
  const record = new Map<string, ItemDomain>();
  for (const domain of ["guru", "guru-edit", "guru-hapus"] as const) {
    const def = definisiDomain(domain);
    if (!def) continue;
    const items = (await bacaDomain(db, def)) as ItemDomain[];
    for (const it of items) {
      if (!it || typeof it.id !== "string" || !it.id) continue;
      if (domain === "guru-hapus") terhapus.add(it.id);
      else record.set(it.id, it);
    }
  }
  for (const [id, it] of Array.from(record.entries())) {
    if (terhapus.has(id)) continue;
    const emailItem =
      typeof it.email === "string" ? it.email.trim().toLowerCase() : "";
    if (emailItem && emails.includes(emailItem)) {
      ids.add(id);
      if (typeof it.nama === "string" && it.nama) {
        nama.add(it.nama);
        slug.add(slugAkses(it.nama));
      }
    }
  }
  slug.delete("");
  return { emails, nama: Array.from(nama), slug: Array.from(slug), ids: Array.from(ids) };
}

/** TTD guru per akun: nama setelan "ttd-guru:<email>" hanya boleh
    disentuh pemilik email itu (atau admin). Setelan "ttd-guru"
    global lama kini khusus admin — satu kunci global membuat semua
    guru saling menimpa TTD. Setelan lain administratif. */
function emailSetelanTtdGuru(nama: string): string | null {
  if (!nama.startsWith("ttd-guru:")) return null;
  const email = nama.slice("ttd-guru:".length).trim().toLowerCase();
  return email.includes("@") ? email : null;
}

function emailSetelanNotifPref(nama: string): string | null {
  if (!nama.startsWith("notif-pref:")) return null;
  const email = nama.slice("notif-pref:".length).trim().toLowerCase();
  return email.includes("@") ? email : null;
}

function bolehSetelan(
  nama: string,
  konteks: KonteksSesi,
): boolean {
  // Preferensi notifikasi HANYA pemiliknya — admin pun tidak boleh
  // mengubah preferensi akun lain.
  const emailPref = emailSetelanNotifPref(nama);
  if (emailPref) return idMilikSesi(konteks.pengguna).has(emailPref);
  if (PERAN_ADMIN.includes(konteks.pengguna.peran)) return true;
  const emailTtd = emailSetelanTtdGuru(nama);
  if (!emailTtd) return false;
  return idMilikSesi(konteks.pengguna).has(emailTtd);
}

/** IP pemanggil dari header (semantik yang sama dengan /api/db/ip). */
function ipDariPermintaan(req: Request): string | null {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const pertama = xff.split(",")[0]?.trim();
    if (pertama) return pertama;
  }
  return req.headers.get("x-real-ip")?.trim() || null;
}

async function bacaJsonIsi(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const data = (await req.json()) as unknown;
    return data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function teksIsi(isi: Record<string, unknown>, kunci: string): string {
  const v = isi[kunci];
  return typeof v === "string" ? v : "";
}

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

async function tanganiDataGet(domain: string, konteks: KonteksSesi) {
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
    let data = await bacaDomain(db, def);
    // Sesi guru menerima potret tersaring miliknya (kebijakan di
    // lib/kebijakan-akses-server). Sesi admin/pemilik — termasuk
    // admin yang sedang memakai mode guru — membaca utuh, jadi
    // cermin admin tidak rusak oleh penyaringan ini.
    if (!PERAN_ADMIN.includes(konteks.pengguna.peran)) {
      const idn = await identitasAksesSesi(db, konteks.pengguna);
      const tambahan: { sesi?: ItemDomain[]; jabatanKepalaIds?: string[] } = {};
      if (domain === "banding") {
        const defSesi = definisiDomain("sesi");
        tambahan.sesi = defSesi
          ? ((await bacaDomain(db, defSesi)) as ItemDomain[])
          : [];
      }
      if (domain === "jabatan-guru") {
        const defJabatan = definisiDomain("jabatan");
        const katalog = defJabatan
          ? ((await bacaDomain(db, defJabatan)) as ItemDomain[])
          : [];
        tambahan.jabatanKepalaIds = katalog
          .filter(
            (it) =>
              typeof it.nama === "string" &&
              it.nama.trim().toLowerCase() === "kepala sekolah" &&
              typeof it.id === "string",
          )
          .map((it) => it.id as string);
      }
      data = saringDomainGuru(domain, data as ItemDomain[], idn, tambahan);
    }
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

async function tanganiDataPostInti(
  req: Request,
  domain: string,
  konteks: KonteksSesi,
) {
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
    /* FCM: potret notifikasi lama sebelum tulisan — item yang
       benar-benar baru sesudah tulisan mendorong push. Perubahan
       dibacaOleh/selesaiPada tidak pernah mendorong ulang. */
    const notifLama =
      domain === "notifikasi"
        ? ((await bacaDomain(db, def)) as ItemNotif[])
        : null;
    /* Telegram: potret lama domain yang dipantau bot agar diff
       tulisan (pengajuan baru / keputusan web) menerbitkan atau
       memperbarui pesan topik yang benar. */
    const DOMAIN_TELEGRAM = new Set([
      "sesi",
      "izin",
      "banding",
      "pengajuan-sandi",
      "lupa-sandi",
    ]);
    /* Riwayat Admin (topik General): potret lama domain yang
       aksinya dicatat — hanya untuk aktor admin/pemilik. */
    const DOMAIN_RIWAYAT = new Set([
      "guru", "guru-edit", "guru-hapus", "admin", "mapel",
      "mapel-guru", "jabatan", "jabatan-guru", "jadwal", "libur",
      "katalog-penyesuaian", "penyesuaian", "gaji-cair",
      "pengajuan-sandi", "lupa-sandi", "notifikasi",
    ]);
    const aktorAdmin = PERAN_ADMIN.includes(konteks.pengguna.peran);
    const lamaPotret =
      DOMAIN_TELEGRAM.has(domain) || (aktorAdmin && DOMAIN_RIWAYAT.has(domain))
        ? ((await bacaDomain(db, def)) as ItemDomain[])
        : null;
    const lamaTelegram = DOMAIN_TELEGRAM.has(domain) ? lamaPotret : null;
    const sesudahTulisTelegram = async (hasilItems: unknown) => {
      if (lamaTelegram) {
        await prosesPerubahanDomainTelegram(
          db,
          domain,
          lamaTelegram,
          hasilItems as ItemDomain[],
          konteks.pengguna.nama || "Admin Sekolah",
          konteks.pengguna.peran,
        );
      }
      if (aktorAdmin && lamaPotret && DOMAIN_RIWAYAT.has(domain)) {
        await catatRiwayatDomain(
          db,
          domain,
          lamaPotret,
          hasilItems as ItemDomain[],
          aktorRiwayatDari(konteks),
        );
      }
    };
    const dorongPush = async (hasilItems: unknown) => {
      if (!notifLama) return;
      try {
        const baru = itemNotifBaru(notifLama, hasilItems as ItemNotif[]);
        if (baru.length) await kirimPushNotifikasiBaru(db, baru);
      } catch {
        /* push gagal tidak menggagalkan simpan notifikasi */
      }
    };
    /* Domain guru + sesi guru: gabungkan tulisan ke isi server
       lewat kebijakan akses — item orang lain utuh, keputusan
       Admin Sekolah versi server menang, item baru hanya atas
       nama sendiri. Admin tetap ganti-utuh di bawah. */
    if (
      DOMAIN_GABUNG_GURU.has(domain) &&
      !PERAN_ADMIN.includes(konteks.pengguna.peran)
    ) {
      const idn = await identitasAksesSesi(db, konteks.pengguna);
      const lama = (await bacaDomain(db, def)) as ItemDomain[];
      const tambahan: {
        sesi?: ItemDomain[];
        izin?: ItemDomain[];
        tarifJp?: number;
        pengganti?: Awaited<ReturnType<typeof muatKeadaanPenggantiServer>>;
      } = {};
      if (domain === "izin" || domain === "piket-klaim" || domain === "sesi") {
        tambahan.pengganti = await muatKeadaanPenggantiServer(db);
      }
      if (domain === "sesi" && tambahan.pengganti) {
        const keadaan = tambahan.pengganti;
        const idLamaSesi = new Set(lama.map((it) => String(it.id ?? "")));
        for (const inc of data as ItemDomain[]) {
          if (idLamaSesi.has(String(inc.id ?? ""))) continue;
          if (inc.jenis !== "piket") continue;
          const sudahDiambil = (keadaan.konteks.sesi ?? []).find(
            (x) =>
              x.jenis === "piket" &&
              x.statusVerifikasi !== "tolak" &&
              x.tanggal === String(inc.tanggal ?? "") &&
              slugPengganti(String((x as ItemDomain).menggantikan ?? "")) ===
                slugPengganti(String(inc.menggantikan ?? "")) &&
              slugPengganti(x.guruNama ?? "") !==
                slugPengganti(String(inc.guruNama ?? "")) &&
              jamTumpangTindih(
                String(inc.jamMulai ?? ""),
                String(inc.jamSelesai ?? ""),
                x.jamMulai ?? "",
                x.jamSelesai ?? "",
              ),
          );
          if (sudahDiambil) {
            return NextResponse.json(
              {
                ok: false,
                pesan: `Sesi piket ini sudah diambil ${sudahDiambil.guruNama ?? "guru lain"}. Pilih sesi lain yang masih bebas.`,
              },
              { status: 409 },
            );
          }
          if (keadaan.modePiket !== "ditunjuk") continue;
          for (const iz of keadaan.konteks.izin) {
            if (iz.status !== "Di-ACC") continue;
            if (
              slugPengganti(iz.guru) !==
              slugPengganti(String(inc.menggantikan ?? ""))
            ) {
              continue;
            }
            for (const sesiId of iz.sesiIds ?? []) {
              const target = targetDariSesiIzin(
                iz,
                sesiId,
                keadaan.konteks.jadwal,
              );
              if (
                !target ||
                !sesiIzinBerlakuPada(iz, target, String(inc.tanggal ?? "")) ||
                !jamTumpangTindih(
                  String(inc.jamMulai ?? ""),
                  String(inc.jamSelesai ?? ""),
                  target.jamMulai,
                  target.jamSelesai,
                )
              ) {
                continue;
              }
              const penunjukan =
                normalisasiPetaPengganti(iz.pengganti)[sesiId];
              if (
                penunjukan?.status === "ditunjuk" &&
                idn.slug.includes(penunjukan.slug)
              ) {
                const kandidatSaya = keadaan.kandidat.find((k) =>
                  idn.slug.includes(k.slug),
                );
                const alasan = kandidatSaya
                  ? alasanTidakTersedia(kandidatSaya, target, {
                      ...keadaan.konteks,
                      kecualiIzinId: iz.id,
                    })
                  : null;
                if (alasan) {
                  await kirimNotifikasiServer(db, [
                    buatNotifPenggantiServer(
                      { tipe: "peran", peran: "admin" },
                      "admin",
                      "Pengganti Tertunjuk Kini Bentrok",
                      `${penunjukan.nama} ditunjuk menggantikan ${iz.guru} — ${target.mapel} kelas ${target.kelas} pukul ${target.jamMulai}–${target.jamSelesai} — tetapi kini ${alasan}. Mohon tunjuk pengganti lain dari halaman Pengajuan.`,
                      `pengganti-bentrok:${iz.id}:${sesiId}:${Date.now()}`,
                    ),
                  ]);
                  return NextResponse.json(
                    {
                      ok: false,
                      pesan: `Anda kini bentrok untuk sesi ini: ${alasan}. Admin Sekolah sudah diberi tahu untuk menunjuk pengganti lain.`,
                    },
                    { status: 409 },
                  );
                }
                continue;
              }
              return NextResponse.json(
                {
                  ok: false,
                  pesan:
                    penunjukan?.status === "ditunjuk"
                      ? `Mode Ditunjuk aktif: sesi ${target.mapel} kelas ${target.kelas} pukul ${target.jamMulai}–${target.jamSelesai} hanya bisa diambil guru pengganti tertunjuk ${penunjukan.nama}.`
                      : "Mode Ditunjuk aktif: sesi ini belum punya guru pengganti tertunjuk. Menunggu Admin Sekolah menunjuk pengganti dari halaman Pengajuan.",
                },
                { status: 403 },
              );
            }
          }
        }
      }
      if (domain === "sesi") {
        try {
          const parsed = (await bacaSetelanServer(db, "pengaturan-honor")) as
            | { tarifJp?: unknown }
            | null;
          const tarif = parsed?.tarifJp;
          if (typeof tarif === "number" && tarif > 0) tambahan.tarifJp = tarif;
        } catch { /* tarif tidak terbaca: hasil beku tanpa tarif */ }
      }
      if (domain === "banding") {
        const defSesi = definisiDomain("sesi");
        tambahan.sesi = defSesi
          ? ((await bacaDomain(db, defSesi)) as ItemDomain[])
          : [];
      }
      if (domain === "piket-klaim") {
        const defIzin = definisiDomain("izin");
        tambahan.izin = defIzin
          ? ((await bacaDomain(db, defIzin)) as ItemDomain[])
          : [];
      }
      const hasil = gabungDomainGuru(
        domain,
        lama,
        data as ItemDomain[],
        idn,
        tambahan,
      );
      if (!hasil.ok) {
        return NextResponse.json(
          { ok: false, pesan: hasil.pesan },
          { status: hasil.status },
        );
      }
      await gantiDomain(db, def, hasil.items);
      await dorongPush(hasil.items);
      await sesudahTulisTelegram(hasil.items);
      if (domain === "izin" && tambahan.pengganti) {
        await notifikasiPerubahanPengganti(
          db,
          lama,
          hasil.items,
          tambahan.pengganti.konteks.jadwal,
          tambahan.pengganti.modePiket,
        );
      }
      return NextResponse.json({ ok: true, jumlah: hasil.items.length });
    }
    /* Domain gabungan + sesi non-admin: GABUNG item milik sendiri
       saja ke isi server — potongan milik pemanggil diganti oleh
       isi yang dikirim (item asing di isi dibuang), item akun lain
       di server TIDAK tersentuh. Replace-all penuh hanya untuk
       admin/pemilik. */
    if (
      DOMAIN_GABUNG_MILIK.has(domain) &&
      !PERAN_ADMIN.includes(konteks.pengguna.peran)
    ) {
      const milik = idMilikSesi(konteks.pengguna);
      const idTeks = (it: { id?: unknown }): string | null =>
        typeof it.id === "string" ? it.id.toLowerCase() : null;
      const lama = (await bacaDomain(db, def)) as { id?: unknown }[];
      const masuk = (data as { id?: unknown }[]).filter((it) => {
        const id = idTeks(it);
        return id !== null && milik.has(id);
      });
      const gabungan = [
        ...lama.filter((it) => {
          const id = idTeks(it);
          return id === null || !milik.has(id);
        }),
        ...masuk,
      ];
      await gantiDomain(db, def, gabungan as ItemDomain[]);
      await dorongPush(gabungan);
      await sesudahTulisTelegram(gabungan);
      return NextResponse.json({ ok: true, jumlah: gabungan.length });
    }
    /* Gerbang eskalasi Peran Akun dataset: record guru dengan
       peranAkun admin kini benar-benar menjadi akun admin saat
       login. Hanya PEMILIK yang boleh memberikan hak admin baru
       (aturan pemilik tunggal); admin biasa yang mengedit data
       lain tetap lolos selama tidak menambah pemberian admin
       baru. Pemberian lama yang sudah tersimpan tidak diganggu. */
    if (
      (domain === "guru" || domain === "guru-edit") &&
      konteks.pengguna.peran !== "pemilik"
    ) {
      const kunciAdmin = (it: Record<string, unknown>): string[] => {
        const p = String(it.peranAkun ?? "").trim().toLowerCase();
        if (p !== "admin" && p !== "pemilik") return [];
        const kunci: string[] = [];
        if (typeof it.id === "string" && it.id) kunci.push("id:" + it.id);
        const email = String(it.email ?? "").trim().toLowerCase();
        if (email) kunci.push("email:" + email);
        return kunci;
      };
      const lama = (await bacaDomain(db, def)) as Record<string, unknown>[];
      const pemberianLama = new Set(lama.flatMap(kunciAdmin));
      const adaBaru = (data as Record<string, unknown>[]).some((it) =>
        kunciAdmin(it).some((k) => !pemberianLama.has(k)),
      );
      if (adaBaru) {
        return NextResponse.json(
          {
            ok: false,
            pesan:
              "Hanya pemilik akun yang dapat memberikan Peran Akun Admin kepada guru. Perubahan tidak disimpan.",
          },
          { status: 403 }
        );
      }
    }
    let izinLamaAdmin: ItemDomain[] | null = null;
    let jadwalAdmin: Awaited<
      ReturnType<typeof muatKeadaanPenggantiServer>
    >["konteks"]["jadwal"] = [];
    let modePiketAdmin: "bebas" | "ditunjuk" = "bebas";
    if (domain === "izin") {
      const keadaan = await muatKeadaanPenggantiServer(db);
      izinLamaAdmin = keadaan.izinLama;
      jadwalAdmin = keadaan.konteks.jadwal;
      modePiketAdmin = keadaan.modePiket;
      const lamaPeta = new Map(
        izinLamaAdmin.map((it) => [String(it.id ?? ""), it]),
      );
      for (const it of data as ItemDomain[]) {
        const peta = (it.pengganti ?? {}) as Record<string, unknown>;
        const adaDitunjuk = Object.values(peta).some(
          (v) =>
            v &&
            typeof v === "object" &&
            (v as ItemDomain).status === "ditunjuk",
        );
        if (!adaDitunjuk || it.status === "Ditolak") continue;
        const sebelum = lamaPeta.get(String(it.id ?? ""));
        const berubah =
          !sebelum ||
          JSON.stringify(sebelum.pengganti ?? null) !==
            JSON.stringify(it.pengganti ?? null) ||
          sebelum.status !== it.status;
        if (!berubah) continue;
        if (keadaan.modePiket !== "ditunjuk") {
          return NextResponse.json(
            {
              ok: false,
              pesan:
                "Mode Bebas aktif: guru pengganti tidak ditunjuk lewat pengajuan izin. Aktifkan Mode Ditunjuk di Pengaturan Guru Piket bila penunjukan diperlukan.",
            },
            { status: 400 },
          );
        }
        const galat = validasiPenunjukanIzin(
          it as unknown as IzinLike,
          keadaan.kandidat,
          {
            ...keadaan.konteks,
            izin: data as unknown as IzinLike[],
          },
        );
        if (galat) {
          return NextResponse.json(
            { ok: false, pesan: galat },
            { status: 400 },
          );
        }
      }
    }
    await gantiDomain(db, def, data);
    await dorongPush(data);
    await sesudahTulisTelegram(data);
    if (domain === "izin" && izinLamaAdmin) {
      await notifikasiPerubahanPengganti(
        db,
        izinLamaAdmin,
        data as ItemDomain[],
        jadwalAdmin,
        modePiketAdmin,
      );
    }
    return NextResponse.json({ ok: true, jumlah: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan data." },
      { status: 500 }
    );
  }
}

/** Pembungkus POST domain: tulisan berhasil menaikkan versi domain
    agar perangkat lain menarik ulang domain ini (realtime praktis). */
async function tanganiDataPost(
  req: Request,
  domain: string,
  konteks: KonteksSesi,
) {
  const respons = await tanganiDataPostInti(req, domain, konteks);
  if (respons.status === 200 && tursoTerkonfigurasi()) {
    try {
      const db = buatKlienTurso();
      await naikkanVersiDomain(db, domain);
    } catch {
      /* abaikan */
    }
  }
  return respons;
}

/* ---------- foto bukti ---------- */

async function tanganiFotoBuktiPost(req: Request, konteks: KonteksSesi) {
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
    // Foto hanya untuk sesi milik sendiri. Sesi yang belum tercatat
    // di server diizinkan (unggah foto berjalan sejajar dengan
    // dorongan sesi dari form presensi) — foto yatim tidak terhubung
    // ke sesi siapa pun dan terhapus cron 60 hari.
    if (!PERAN_ADMIN.includes(konteks.pengguna.peran)) {
      const defSesi = definisiDomain("sesi");
      const sesi = defSesi
        ? ((await bacaDomain(db, defSesi)) as ItemDomain[]).find(
            (it) => it.id === sesiId,
          )
        : undefined;
      if (sesi) {
        const idn = await identitasAksesSesi(db, konteks.pengguna);
        const slugPemilik =
          typeof sesi.guruNama === "string" ? slugAkses(sesi.guruNama) : "";
        if (!idn.slug.includes(slugPemilik)) {
          return NextResponse.json(
            {
              ok: false,
              pesan: "Anda hanya dapat mengunggah foto bukti untuk sesi Anda sendiri.",
            },
            { status: 403 },
          );
        }
      }
    }
    const id = await simpanFotoBukti(db, sesiId, foto);
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Unggah foto gagal." },
      { status: 500 }
    );
  }
}

async function tanganiFotoBuktiGet(id: string, konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json({ ok: false, pesan: "Database belum terhubung." }, { status: 404 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const foto = await ambilFotoBukti(db, decodeURIComponent(id));
    if (foto && !PERAN_ADMIN.includes(konteks.pengguna.peran)) {
      const defSesi = definisiDomain("sesi");
      const sesi = defSesi
        ? ((await bacaDomain(db, defSesi)) as ItemDomain[]).find(
            (it) => it.id === foto.sesiId,
          )
        : undefined;
      const idn = await identitasAksesSesi(db, konteks.pengguna);
      const slugPemilik =
        sesi && typeof sesi.guruNama === "string"
          ? slugAkses(sesi.guruNama)
          : "";
      if (!sesi || !idn.slug.includes(slugPemilik)) {
        return NextResponse.json(
          { ok: false, pesan: "Foto bukti tidak ditemukan." },
          { status: 404 },
        );
      }
    }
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

async function tanganiFotoProfilPost(req: Request, konteks: KonteksSesi) {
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
  if (
    !PERAN_ADMIN.includes(konteks.pengguna.peran) &&
    !idMilikSesi(konteks.pengguna).has(email)
  ) {
    return NextResponse.json(
      {
        ok: false,
        pesan: "Anda hanya dapat mengganti foto profil akun Anda sendiri.",
      },
      { status: 403 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await simpanFotoProfil(db, email, foto);
    await naikkanVersiDomain(db, "foto-profil");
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

/** Foto profil per SLUG nama guru: sesi guru tidak menerima email
    guru lain (saringDomainGuru membuangnya demi privasi), sehingga
    daftar guru digantikan piket/pemilih pengganti tidak punya kunci
    email untuk avatar. Server memetakan slug -> email dataset guru
    lalu menyajikan fotonya; email tidak pernah dikirim ke klien. */
async function tanganiFotoProfilSlugGet(slugMentah: string) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json({ ok: false, pesan: "Database belum terhubung." }, { status: 404 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const slug = decodeURIComponent(slugMentah).trim().toLowerCase();
    let email = "";
    for (const domain of ["guru-edit", "guru"]) {
      const def = DEFINISI_DOMAIN[domain];
      if (!def) continue;
      const items = (await bacaDomain(db, def)) as ItemDomain[];
      const cocok = items.find(
        (it) =>
          slugDariNama(typeof it.nama === "string" ? it.nama : "") === slug &&
          typeof it.email === "string" &&
          it.email.includes("@"),
      );
      if (cocok) {
        email = String(cocok.email).trim().toLowerCase();
        break;
      }
    }
    if (!email) return NextResponse.json({ ok: true, ada: false });
    const foto = await ambilFotoProfil(db, email);
    if (!foto) return NextResponse.json({ ok: true, ada: false });
    return responsGambar(foto);
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengambil foto profil." },
      { status: 500 }
    );
  }
}

/** Hapus foto profil: hanya email milik sesi (termasuk wajah
    pasangan) atau admin — foto yang dihapus tidak hidup lagi
    lewat sinkronisasi perangkat lain. */
async function tanganiFotoProfilDelete(
  emailMentah: string,
  konteks: KonteksSesi,
) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const email = decodeURIComponent(emailMentah).trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { ok: false, pesan: "Email akun wajib diisi dengan benar." },
      { status: 400 },
    );
  }
  if (
    !PERAN_ADMIN.includes(konteks.pengguna.peran) &&
    !idMilikSesi(konteks.pengguna).has(email)
  ) {
    return NextResponse.json(
      {
        ok: false,
        pesan: "Anda hanya dapat menghapus foto profil akun Anda sendiri.",
      },
      { status: 403 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await hapusFotoProfil(db, email);
    await naikkanVersiDomain(db, "foto-profil");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Hapus foto profil gagal." },
      { status: 500 },
    );
  }
}


/* ---------- lampiran bukti izin & banding ----------
   Isi berkas bukti unggahan guru (gambar/PDF), berkunci
   "izin:<idPengajuan>" / "banding:<kodeSesi>". Dulu hanya nama
   berkas yang disimpan, jadi foto bukti izin/banding tidak pernah
   bisa tampil di sisi guru maupun Admin Sekolah. Baca: admin semua;
   guru hanya lampiran pengajuan/sesi miliknya. Tulis: guru hanya
   untuk pengajuan/sesinya sendiri (item yang belum tercatat di
   server diizinkan — unggahan berjalan sejajar dorongan domain,
   pola yang sama dengan foto bukti; lampiran yatim tidak terhubung
   ke pengajuan siapa pun). */


/** true = milik sesi ini; false = milik orang lain; null = item
    pemilik belum tercatat di server. */
async function kepemilikanLampiran(
  db: ReturnType<typeof buatKlienTurso>,
  kunci: string,
  konteks: KonteksSesi,
): Promise<boolean | null> {
  const [jenis, ...sisa] = kunci.split(":");
  const ref = sisa.join(":");
  if (jenis !== "izin" && jenis !== "banding") return false;
  if (!ref) return false;
  const idn = await identitasAksesSesi(db, konteks.pengguna);
  if (jenis === "izin") {
    const def = definisiDomain("izin");
    if (!def) return null;
    const item = ((await bacaDomain(db, def)) as ItemDomain[]).find(
      (it) => it.id === ref,
    );
    if (!item) return null;
    const slugPemilik =
      typeof item.guru === "string" ? slugAkses(item.guru) : "";
    return idn.slug.includes(slugPemilik);
  }
  const def = definisiDomain("sesi");
  if (!def) return null;
  const item = ((await bacaDomain(db, def)) as ItemDomain[]).find(
    (it) => kodeSesiDariItem(it) === ref,
  );
  if (!item) return null;
  const slugPemilik =
    typeof item.guruNama === "string" ? slugAkses(item.guruNama) : "";
  return idn.slug.includes(slugPemilik);
}

async function tanganiFotoLampiranPost(req: Request, konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { kunci?: unknown; dataUrl?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json({ ok: false, pesan: "Isi permintaan bukan JSON." }, { status: 400 });
  }
  const kunci = typeof isi.kunci === "string" ? isi.kunci.trim() : "";
  if (!/^(izin|banding):[A-Za-z0-9._-]+$/.test(kunci)) {
    return NextResponse.json({ ok: false, pesan: "Kunci lampiran tidak sah." }, { status: 400 });
  }
  const berkas = uraiDataUrlLampiran(isi.dataUrl);
  if (!berkas) {
    return NextResponse.json(
      { ok: false, pesan: "Lampiran tidak sah (gambar maks 400 KB terkompresi, PDF maks 1,5 MB)." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    if (!PERAN_ADMIN.includes(konteks.pengguna.peran)) {
      const milik = await kepemilikanLampiran(db, kunci, konteks);
      if (milik === false) {
        return NextResponse.json(
          { ok: false, pesan: "Anda hanya dapat mengunggah bukti untuk pengajuan Anda sendiri." },
          { status: 403 },
        );
      }
    }
    await simpanFotoLampiran(db, kunci, berkas);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Unggah lampiran gagal." },
      { status: 500 },
    );
  }
}

async function tanganiFotoLampiranGet(kunciMentah: string, konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const kunci = decodeURIComponent(kunciMentah).trim();
  if (!/^(izin|banding):[A-Za-z0-9._-]+$/.test(kunci)) {
    return NextResponse.json({ ok: false, pesan: "Lampiran tidak ditemukan." }, { status: 404 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    if (!PERAN_ADMIN.includes(konteks.pengguna.peran)) {
      const milik = await kepemilikanLampiran(db, kunci, konteks);
      if (milik !== true) {
        return NextResponse.json({ ok: false, pesan: "Lampiran tidak ditemukan." }, { status: 404 });
      }
    }
    const berkas = await ambilFotoLampiran(db, kunci);
    if (!berkas) {
      return NextResponse.json({ ok: false, pesan: "Lampiran tidak ditemukan." }, { status: 404 });
    }
    return responsGambar(berkas, "bukti");
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengambil lampiran." },
      { status: 500 },
    );
  }
}

/* ---------- backup & pulihkan ---------- */

async function tanganiBackupGet(konteks: KonteksSesi) {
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
    await catatRiwayatAdmin(db, {
      kelompok: "keamanan",
      simbol: "[!]",
      admin: konteks.pengguna.nama || "Admin Sekolah",
      aksi: "Mengunduh backup database",
      baris: [
        ["Akun", konteks.pengguna.email],
        ["Tabel", `${Object.keys(berkas.tabel).length} tabel`],
        ["Catatan", "Berkas backup tidak dikirim ke Telegram"],
      ],
      ringkas: "Backup database diunduh",
    });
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

async function tanganiPulihkanPost(req: Request, konteks: KonteksSesi) {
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
    await catatRiwayatAdmin(db, {
      kelompok: "keamanan",
      simbol: "[!]",
      admin: konteks.pengguna.nama || "Admin Sekolah",
      aksi: "Memulihkan database dari backup",
      baris: [
        ["Akun", konteks.pengguna.email],
        ["Backup Dibuat", hasil.berkas.dibuatPada?.slice(0, 10) ?? ""],
        ["Catatan", "Semua sesi tercabut; token bot perlu ditempel ulang"],
      ],
      ringkas: "Database dipulihkan dari backup",
    });
    const ringkasan = await pulihkanBackupDb(db, hasil.berkas);
    /* Tahap B: backup TIDAK memuat sesi — pemulihan mencabut SEMUA
       sesi server (semua pengguna masuk lagi) dan menaikkan
       generasi data agar klien membatalkan penanda sudah-tarik. */
    await sesudahPulihkanDb(db);
    return NextResponse.json({
      ok: true,
      ringkasan,
      generasi: await bacaGenerasiData(db),
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Pemulihan database gagal." },
      { status: 500 }
    );
  }
}

/* ---------- reset data (panel admin — audit K1) ---------- */

async function tanganiResetPost(req: Request, konteks?: KonteksSesi) {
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
    if (konteks) {
      await catatRiwayatAdmin(db, {
        kelompok: "keamanan",
        simbol: "[!]",
        admin: konteks.pengguna.nama || "Admin Sekolah",
        aksi:
          isi.cakupan === "total"
            ? "RESET TOTAL data aplikasi"
            : "Menghapus semua data presensi",
        baris: [
          ["Akun", konteks.pengguna.email],
          [
            "Cakupan",
            isi.cakupan === "total"
              ? "Seluruh data (akun pemilik dipertahankan)"
              : "Sesi presensi saja",
          ],
        ],
        ringkas:
          isi.cakupan === "total" ? "RESET TOTAL" : "Hapus semua presensi",
      });
    }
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
      /* Tahap B: Reset Total mempertahankan HANYA pengguna pemilik
         yang bertindak + sesinya; pengguna & sesi lain terhapus
         (fungsi ini juga menaikkan generasi data). */
      if (konteks) {
        await bersihkanAuthUntukResetTotal(
          db,
          konteks.pengguna.id,
          konteks.sesi.id,
        );
      }
    } else {
      // Pulihkan/reset menaikkan generasi data (aturan Tahap B).
      await naikkanGenerasiData(db);
    }
    return NextResponse.json({
      ok: true,
      cakupan: isi.cakupan,
      terhapus,
      penandaDikosongkan,
      generasi: await bacaGenerasiData(db),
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
  /* Cadangan manual cron eksternal: Bearer CRON_SECRET menjalankan
     logika yang SAMA persis dengan endpoint cron-job.org
     (/api/cron/selesaikan-sesi?kunci=…). Tidak ada cron Vercel. */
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
    const ringkasan = await jalankanCronServer(db);
    return NextResponse.json(ringkasan, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Cron gagal dijalankan." },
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

async function tanganiPedomanChunkPost(req: Request, konteks: KonteksSesi) {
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
    if (tuntas) {
      const meta = await ambilMetaPedoman(db, isi.peran).catch(() => null);
      await catatRiwayatAdmin(db, {
        kelompok: "pengaturan",
        admin: konteks.pengguna.nama || "Admin Sekolah",
        aksi:
          isi.peran === "admin"
            ? "Menerbitkan Pedoman Admin Sekolah"
            : "Menerbitkan Pedoman Guru",
        baris: [["Berkas", meta?.namaFile ?? namaFile ?? ""]],
        ringkas: `Pedoman ${isi.peran === "admin" ? "Admin Sekolah" : "Guru"} diterbitkan`,
      });
    }
    return NextResponse.json({ ok: true, urutan, total, tuntas });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan chunk pedoman." },
      { status: 500 }
    );
  }
}

async function tanganiPedomanDelete(req: Request, konteks: KonteksSesi) {
  const peran = peranDariQuery(req);
  if (!peran) return peranTidakSah();
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await hapusPedoman(db, peran);
    await catatRiwayatAdmin(db, {
      kelompok: "pengaturan",
      admin: konteks.pengguna.nama || "Admin Sekolah",
      aksi:
        peran === "admin"
          ? "Menghapus Pedoman Admin Sekolah"
          : "Menghapus Pedoman Guru",
      baris: [["Pedoman", peran === "admin" ? "Admin Sekolah" : "Guru"]],
      ringkas: `Pedoman ${peran === "admin" ? "Admin Sekolah" : "Guru"} dihapus`,
    });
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

async function tanganiCaptchaConfigPost(req: Request, konteks: KonteksSesi) {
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
    const perubahanCaptcha: string[] = [];
    if (lama.aktif !== baru.aktif) {
      perubahanCaptcha.push(`CAPTCHA ${baru.aktif ? "diaktifkan" : "dimatikan"}`);
    }
    if (lama.mode !== baru.mode) perubahanCaptcha.push(`Mode: ${baru.mode}`);
    if (lama.siteKey !== baru.siteKey) perubahanCaptcha.push("Site Key diganti");
    if (secretBaru !== "") perubahanCaptcha.push("Secret Key diganti (nilai tidak dicatat)");
    if (perubahanCaptcha.length) {
      await catatRiwayatAdmin(db, {
        kelompok: "pengaturan",
        simbol: lama.aktif && !baru.aktif ? "[!]" : "»",
        admin: konteks.pengguna.nama || "Admin Sekolah",
        aksi: "Mengubah pengaturan CAPTCHA",
        baris: [["Perubahan", perubahanCaptcha.join(", ")]],
        ringkas: `CAPTCHA: ${perubahanCaptcha.join(", ")}`,
      });
    }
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
      {
        nama: NAMA_SEKOLAH_BAWAAN,
        yayasan: NAMA_YAYASAN_BAWAAN,
        alamat: ALAMAT_KOP_BAWAAN,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const kop = await bacaKopSekolahServer(db);
    return NextResponse.json(
      { nama: kop.nama, yayasan: kop.yayasan, alamat: kop.alamat },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca nama sekolah." },
      { status: 500 }
    );
  }
}

async function tanganiNamaSekolahPost(req: Request, konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { nama?: unknown; yayasan?: unknown; alamat?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const galat =
    validasiNamaSekolah(isi.nama) ??
    validasiNamaYayasan(isi.yayasan) ??
    validasiAlamatKop(isi.alamat);
  if (galat) {
    return NextResponse.json({ ok: false, pesan: galat }, { status: 400 });
  }
  const nama = (isi.nama as string).trim();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const kopLama = await bacaKopSekolahServer(db).catch(() => null);
    const kop = await simpanKopSekolahServer(db, {
      nama,
      yayasan:
        typeof isi.yayasan === "string" ? isi.yayasan.trim() : undefined,
      alamat: typeof isi.alamat === "string" ? isi.alamat.trim() : undefined,
    });
    if (
      !kopLama ||
      kopLama.nama !== kop.nama ||
      kopLama.yayasan !== kop.yayasan ||
      kopLama.alamat !== kop.alamat
    ) {
      await catatRiwayatAdmin(db, {
        kelompok: "pengaturan",
        admin: konteks.pengguna.nama || "Admin Sekolah",
        aksi: "Mengubah nama sekolah / kop slip gaji",
        baris: [
          ["Sekolah", kop.nama],
          ["Yayasan", kop.yayasan],
          ["Alamat Kop", kop.alamat],
        ],
        ringkas: `Kop: ${kop.nama}`,
      });
    }
    return NextResponse.json({
      ok: true,
      nama: kop.nama,
      yayasan: kop.yayasan,
      alamat: kop.alamat,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan nama sekolah." },
      { status: 500 }
    );
  }
}

/* ---------- logo sekolah (bacaan publik dari setelan) ---------- */

/* Logo dibaca publik (tanpa sesi) agar halaman masuk dapat
   menampilkannya — pola yang sama dengan nama-sekolah. Nilainya
   hidup sebagai setelan "logo-sekolah" (penulisnya jalur setelan
   dari kartu Logo admin); endpoint ini hanya menyajikan bacaan
   { logo } dengan Cache-Control: no-store. Logo adalah data URL
   sebaris di dalam JSON — tidak ada berkas gambar ber-URL yang
   bisa tertahan cache peramban, jadi logo baru selalu tampil pada
   muatan berikutnya. */
async function tanganiLogoSekolahGet() {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json(
      { logo: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const nilai = await bacaSetelanServer(db, "logo-sekolah");
    return NextResponse.json(
      { logo: typeof nilai === "string" ? nilai : null },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca logo sekolah." },
      { status: 500 }
    );
  }
}

/* Endpoint GAMBAR logo: GET /api/db/logo-sekolah/img menyajikan
   BYTES gambar logo sesungguhnya (dekode dari data URL tersimpan),
   publik tanpa sesi, Cache-Control: no-store. Inilah jalur utama
   layar muat (GerbangMuat & LoadingScreen): elemen <img> yang
   dirender server memuatnya paralel sejak cat pertama — TANPA
   menunggu JS/fetch JSON seperti jalur { logo } di atas — jadi
   pada muat dingin APK (cache & cermin lokal kosong) foto logo
   tetap tampil di layar muat sebelum gerbang terangkat. Logo
   belum diatur / nilai tak sah → 404 (pemanggil menyembunyikan
   <img> dan membiarkan penahan netral tampil). */
async function tanganiLogoSekolahImgGet() {
  const tidakAda = () =>
    new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!tursoTerkonfigurasi()) return tidakAda();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const nilai = await bacaSetelanServer(db, "logo-sekolah");
    if (typeof nilai !== "string") return tidakAda();
    const cocok = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/.exec(nilai);
    if (!cocok) return tidakAda();
    const bytes = Buffer.from(cocok[2], "base64");
    if (bytes.length === 0) return tidakAda();
    const tipe = cocok[1] === "image/jpg" ? "image/jpeg" : cocok[1];
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": tipe,
        "Content-Length": String(bytes.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca logo sekolah." },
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

async function tanganiSumberPetaPost(req: Request, konteks: KonteksSesi) {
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
    const providerLama = await bacaSumberPetaServer(db).catch(() => null);
    await simpanSumberPetaServer(db, isi.provider);
    if (providerLama !== isi.provider) {
      await catatRiwayatAdmin(db, {
        kelompok: "pengaturan",
        admin: konteks.pengguna.nama || "Admin Sekolah",
        aksi: "Mengubah penyedia peta lokasi",
        baris: [["Penyedia", isi.provider === "osm" ? "OpenStreetMap" : "Google Maps"]],
        ringkas: `Peta: ${isi.provider === "osm" ? "OpenStreetMap" : "Google Maps"}`,
      });
    }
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

async function tanganiMetodePembayaranPost(req: Request, konteks: KonteksSesi) {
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
    const metodeLama = await bacaMetodePembayaranServer(db).catch(() => null);
    await simpanMetodePembayaranServer(db, isi.metode);
    if (metodeLama !== isi.metode) {
      await catatRiwayatAdmin(db, {
        kelompok: "keuangan",
        admin: konteks.pengguna.nama || "Admin Sekolah",
        aksi: "Mengubah metode pembayaran honor",
        baris: [["Metode", isi.metode === "transfer" ? "Transfer Bank" : "Tunai"]],
        ringkas: `Metode pembayaran: ${isi.metode === "transfer" ? "Transfer Bank" : "Tunai"}`,
      });
    }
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

async function tanganiKontakBantuanPost(req: Request, konteks: KonteksSesi) {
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
    const nomorLama = await bacaKontakBantuanServer(db).catch(() => "");
    await simpanKontakBantuanServer(db, hasil.nomor);
    if (nomorLama !== hasil.nomor) {
      await catatRiwayatAdmin(db, {
        kelompok: "pengaturan",
        admin: konteks.pengguna.nama || "Admin Sekolah",
        aksi: "Mengubah kontak bantuan WhatsApp",
        baris: [
          [
            "Nomor",
            hasil.nomor
              ? `••••${hasil.nomor.slice(-4)}`
              : "Dikosongkan",
          ],
        ],
        ringkas: "Kontak bantuan WhatsApp diperbarui",
      });
    }
    return NextResponse.json({ ok: true, nomor: hasil.nomor });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan kontak bantuan." },
      { status: 500 }
    );
  }
}

/* ---------- setelan aplikasi generik (Migrasi Tahap A) ---------- */

async function tanganiSetelanGet(nama: string, konteks: KonteksSesi) {
  if (emailSetelanNotifPref(nama) !== null && !bolehSetelan(nama, konteks)) {
    return peranDitolak();
  }
  if (
    !PERAN_ADMIN.includes(konteks.pengguna.peran) &&
    (nama === "kunci-cron" ||
      nama === "cron-terakhir" ||
      nama === "ttd-guru" ||
      (emailSetelanTtdGuru(nama) !== null && !bolehSetelan(nama, konteks)))
  ) {
    return peranDitolak();
  }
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

async function tanganiSetelanPost(req: Request, nama: string, konteks: KonteksSesi) {
  if (!bolehSetelan(nama, konteks)) return peranDitolak();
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
    const nilaiLama = await bacaSetelanServer(db, nama).catch(() => null);
    await simpanSetelanServer(db, nama, isi.nilai);
    await catatRiwayatSetelan(
      db,
      nama,
      nilaiLama,
      isi.nilai,
      aktorRiwayatDari(konteks),
    );
    if (nama !== "versi-domain") {
      await naikkanVersiDomain(db, `setelan:${nama}`);
    }
    if (nama === "mode-piket" && nilaiLama !== isi.nilai) {
      try {
        const keadaan = await muatKeadaanPenggantiServer(db);
        const hariIniWib = new Date(Date.now() + 7 * 3600_000)
          .toISOString()
          .slice(0, 10);
        if (isi.nilai === "bebas") {
          const items = daftarPenunjukan(
            keadaan.konteks.izin,
            keadaan.konteks.jadwal,
          )
            .filter((r) => r.tanggal >= hariIniWib)
            .map((r) =>
              buatNotifPenggantiServer(
                { tipe: "nama", nama: r.penggantiNama },
                "guru",
                "Mode Piket Kini Bebas",
                `Penunjukanmu menggantikan ${r.guruIzinNama} — ${r.mapel} kelas ${r.kelas}, ${r.tanggal} pukul ${r.jamMulai}–${r.jamSelesai} — tidak lagi mengikat. Sesi kini bebas diklaim guru piket mana pun yang tersedia.`,
                `mode-piket-bebas:${r.izinId}:${r.sesiId}:${Date.now()}`,
              ),
            );
          await kirimNotifikasiServer(db, items);
        } else {
          const tanpaPengganti = keadaan.konteks.izin.filter(
            (iz) =>
              iz.status === "Di-ACC" &&
              (iz.sesiIds ?? []).some(
                (sesiId) =>
                  normalisasiPetaPengganti(iz.pengganti)[sesiId]?.status !==
                  "ditunjuk",
              ),
          ).length;
          if (tanpaPengganti > 0) {
            await kirimNotifikasiServer(db, [
              buatNotifPenggantiServer(
                { tipe: "peran", peran: "admin" },
                "admin",
                "Mode Ditunjuk Aktif",
                `Ada ${tanpaPengganti} pengajuan izin disetujui tanpa guru pengganti tertunjuk. Sesi itu tidak bisa diklaim bebas lagi; tunjuk pengganti manual dari halaman Pengajuan bila perlu.`,
                `mode-piket-ditunjuk:${Date.now()}`,
              ),
            ]);
          }
        }
      } catch {
        /* notifikasi peralihan gagal tidak menggagalkan simpan */
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan setelan." },
      { status: 500 }
    );
  }
}

async function tanganiSetelanDelete(nama: string, konteks: KonteksSesi) {
  if (!bolehSetelan(nama, konteks)) return peranDitolak();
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
    const nilaiLamaHapus = await bacaSetelanServer(db, nama).catch(() => null);
    await hapusSetelanServer(db, nama);
    await catatRiwayatSetelan(
      db,
      nama,
      nilaiLamaHapus,
      null,
      aktorRiwayatDari(konteks),
    );
    if (nama !== "versi-domain") {
      await naikkanVersiDomain(db, `setelan:${nama}`);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menghapus setelan." },
      { status: 500 }
    );
  }
}

/* ---------- konfigurasi Firebase (Migrasi Tahap A) ---------- */

/* ---------- laporan error klien (error boundary) ----------
   POST publik terbatas: error bisa terjadi sebelum sesi sah, jadi
   laporan diterima tanpa sesi — isi dipotong & disaring server,
   penahan per IP, simpanan 50 terakhir. GET hanya admin/pemilik. */

async function tanganiLaporanErrorPost(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await simpanLaporanErrorKlien(
      db,
      isi,
      ipDariPermintaan(req),
      req.headers.get("user-agent") ?? "",
    );
  } catch {
    /* laporan gagal simpan tidak mengubah jawaban */
  }
  return NextResponse.json({ ok: true });
}

async function tanganiLaporanErrorGet() {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const laporan = await bacaLaporanErrorKlien(db);
    return NextResponse.json(
      { ok: true, laporan },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca laporan error." },
      { status: 500 },
    );
  }
}

async function tanganiFirebaseGet() {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const status = await bacaStatusFirebaseServer(db);
    const perangkat = await hitungPerangkatFcm(db);
    return NextResponse.json(
      { ok: true, ...status, perangkat },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca status Firebase." },
      { status: 500 }
    );
  }
}


/* ---------- Bot Telegram (Admin Sekolah) ---------- */

async function tanganiTelegramGet() {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const status = await statusTelegram(db);
    return NextResponse.json(
      { ok: true, ...status },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Status Telegram gagal dibaca." },
      { status: 500 }
    );
  }
}

async function tanganiTelegramTokenPost(req: Request, konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { token?: unknown; asalWeb?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await simpanTokenTelegram(
      db,
      typeof isi.token === "string" ? isi.token : "",
      typeof isi.asalWeb === "string" ? isi.asalWeb : new URL(req.url).origin,
    );
    if (!hasil.ok) {
      return NextResponse.json(
        { ok: false, pesan: hasil.pesan },
        { status: 400 }
      );
    }
    await catatRiwayatAdmin(db, {
      kelompok: "keamanan",
      admin: konteks.pengguna.nama || "Admin Sekolah",
      aksi: "Menghubungkan bot Telegram",
      baris: [
        ["Bot", hasil.status.botUsername ? `@${hasil.status.botUsername}` : hasil.status.botNama],
        ["Catatan", "Token tidak dicatat"],
      ],
      ringkas: `Bot Telegram terhubung${hasil.status.botUsername ? ` @${hasil.status.botUsername}` : ""}`,
    });
    return NextResponse.json(
      { ok: true, ...hasil.status },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Token Telegram gagal disimpan." },
      { status: 500 }
    );
  }
}

async function tanganiTelegramKonfigPost(req: Request, konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { konfig?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  const mentah = (isi.konfig ?? {}) as Record<string, unknown>;
  // Admin bot: cukup ID Telegram angka, maksimal 5, tanpa kembar.
  if (Array.isArray(mentah.admins)) {
    if (mentah.admins.length > MAKS_ADMIN_BOT) {
      return NextResponse.json(
        { ok: false, pesan: `Admin bot maksimal ${MAKS_ADMIN_BOT} orang.` },
        { status: 400 }
      );
    }
    const terlihat = new Set<number>();
    for (const a of mentah.admins as Record<string, unknown>[]) {
      const id = idTelegramSah(a?.id);
      if (!id) {
        return NextResponse.json(
          { ok: false, pesan: "ID Telegram admin harus berupa angka. Periksa lagi ID yang dimasukkan." },
          { status: 400 }
        );
      }
      if (terlihat.has(id)) {
        return NextResponse.json(
          { ok: false, pesan: `ID Telegram ${id} sudah terdaftar.` },
          { status: 400 }
        );
      }
      terlihat.add(id);
    }
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const sebelum = await statusTelegram(db);
    const konfig = normalisasiKonfigTelegram(mentah);
    // Nama/username bot hanya ditulis server dari getMe.
    konfig.botUsername = sebelum.konfig.botUsername;
    konfig.botNama = sebelum.konfig.botNama;
    // Keadaan General terdeteksi server, bukan dari klien.
    konfig.generalStatus = sebelum.konfig.generalStatus;
    await simpanKonfigTelegram(db, konfig);
    {
      const lamaK = sebelum.konfig;
      const perubahan: string[] = [];
      const idBaru = new Set(konfig.admins.map((a) => a.id));
      const idLamaSet = new Set(lamaK.admins.map((a) => a.id));
      for (const a of konfig.admins) {
        if (!idLamaSet.has(a.id)) {
          perubahan.push(`Admin bot ditambah: ${a.nama || "Admin"} (ID ${a.id})`);
        }
      }
      for (const a of lamaK.admins) {
        if (!idBaru.has(a.id)) {
          perubahan.push(`Admin bot dihapus: ${a.nama || "Admin"} (ID ${a.id})`);
        }
      }
      if (lamaK.grupId !== konfig.grupId) {
        perubahan.push(
          konfig.grupId
            ? `Grup tertaut: ${konfig.grupNama || konfig.grupId}`
            : "Grup dilepas",
        );
      }
      for (const t of DAFTAR_TOPIK_TELEGRAM) {
        const a = lamaK.topik[t.kunci];
        const b = konfig.topik[t.kunci];
        if (a.threadId !== b.threadId) {
          perubahan.push(`Topik ${t.label}: ${b.threadId ? `#${b.threadId}` : "belum diikat"}`);
        }
        if (a.aktif !== b.aktif) {
          perubahan.push(`Topik ${t.label}: ${b.aktif ? "ON" : "OFF"}`);
        }
      }
      for (const k of DAFTAR_KELOMPOK_RIWAYAT) {
        if (lamaK.riwayat[k.kunci] !== konfig.riwayat[k.kunci]) {
          perubahan.push(
            `Riwayat ${k.label}: ${konfig.riwayat[k.kunci] ? "ON" : "OFF"}`,
          );
        }
      }
      if (lamaK.kirimFoto !== konfig.kirimFoto) {
        perubahan.push(`Kirim foto bukti: ${konfig.kirimFoto ? "ON" : "OFF"}`);
      }
      if (lamaK.kirimMaps !== konfig.kirimMaps) {
        perubahan.push(`Kirim tautan maps: ${konfig.kirimMaps ? "ON" : "OFF"}`);
      }
      if (lamaK.ambangAlpaMenit !== konfig.ambangAlpaMenit) {
        perubahan.push(`Ambang alpa: ${konfig.ambangAlpaMenit} menit`);
      }
      if (lamaK.pengingatAntreanJam !== konfig.pengingatAntreanJam) {
        perubahan.push(`Pengingat antrean: ${konfig.pengingatAntreanJam} jam`);
      }
      if (perubahan.length) {
        await catatRiwayatAdmin(db, {
          kelompok: "pengaturan",
          simbol: perubahan.some((x) => x.includes("dihapus")) ? "[!]" : "»",
          admin: konteks.pengguna.nama || "Admin Sekolah",
          aksi: "Mengubah setelan Bot Telegram",
          baris: [["Perubahan", perubahan.join(", ")]],
          ringkas: `Telegram: ${perubahan.join(", ")}`,
        });
      }
    }
    // Sapaan uji ke admin yang baru ditambah (gagal diam bila
    // admin belum pernah /start ke bot — batas Telegram).
    const idLama = new Set(sebelum.konfig.admins.map((a) => a.id));
    const sapaan: Record<string, boolean> = {};
    for (const a of konfig.admins) {
      if (!idLama.has(a.id)) {
        sapaan[String(a.id)] = await sapaAdminBaruTelegram(db, a).catch(() => false);
      }
    }
    const status = await statusTelegram(db);
    return NextResponse.json(
      { ok: true, ...status, sapaan },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Konfigurasi Telegram gagal disimpan." },
      { status: 500 }
    );
  }
}

async function tanganiTelegramUjiPost() {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await kirimPesanUjiTelegram(db);
    const status = await statusTelegram(db);
    return NextResponse.json(
      { ok: hasil.ok, pesan: hasil.pesan, terkirim: hasil.terkirim, ...status },
      { status: hasil.ok ? 200 : 400, headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Pesan uji Telegram gagal." },
      { status: 500 }
    );
  }
}

async function tanganiTelegramDelete(konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const statusSebelum = await statusTelegram(db).catch(() => null);
    await catatRiwayatAdmin(db, {
      kelompok: "keamanan",
      simbol: "[!]",
      admin: konteks.pengguna.nama || "Admin Sekolah",
      aksi: "Memutuskan bot Telegram",
      baris: [
        [
          "Bot",
          statusSebelum?.botUsername
            ? `@${statusSebelum.botUsername}`
            : "Bot Presensi",
        ],
      ],
      ringkas: "Bot Telegram diputuskan",
    });
    await hapusTokenTelegram(db);
    const status = await statusTelegram(db);
    return NextResponse.json(
      { ok: true, ...status },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Token Telegram gagal dihapus." },
      { status: 500 }
    );
  }
}

async function tanganiFirebasePost(req: Request, konteks: KonteksSesi) {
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
    await catatRiwayatAdmin(db, {
      kelompok: "pengaturan",
      admin: konteks.pengguna.nama || "Admin Sekolah",
      aksi: "Menghubungkan Firebase (push FCM)",
      baris: [
        ["Project", status.projectId],
        ["Catatan", "Kunci Service Account tidak dicatat"],
      ],
      ringkas: `Firebase terhubung (${status.projectId})`,
    });
    return NextResponse.json({ ok: true, ...status });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan konfigurasi Firebase." },
      { status: 500 }
    );
  }
}

async function tanganiFirebaseDelete(konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await hapusFirebaseServer(db);
    await catatRiwayatAdmin(db, {
      kelompok: "pengaturan",
      simbol: "[!]",
      admin: konteks.pengguna.nama || "Admin Sekolah",
      aksi: "Memutuskan Firebase (push FCM)",
      baris: [["Firebase", "Service Account dihapus dari server"]],
      ringkas: "Firebase diputuskan",
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal memutuskan Firebase." },
      { status: 500 }
    );
  }
}

/* ---------- token FCM perangkat + kirim uji ---------- */

/** Daftarkan token FCM perangkat ini untuk akun sesi. Email selalu
    dari sesi server — klien tidak bisa mendaftarkan token atas
    nama akun lain. */
async function tanganiFcmTokenPost(req: Request, konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { token?: unknown; perangkat?: unknown };
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 }
    );
  }
  if (!tokenFcmSah(isi.token)) {
    return NextResponse.json(
      { ok: false, pesan: "Token FCM tidak sah." },
      { status: 400 }
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await daftarkanTokenFcm(db, {
      token: isi.token,
      email: konteks.pengguna.email,
      penggunaId: konteks.pengguna.id,
      perangkat: typeof isi.perangkat === "string" ? isi.perangkat : "",
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mendaftarkan perangkat." },
      { status: 500 }
    );
  }
}

/** Hapus token FCM perangkat ini (keluar akun) — hanya token milik
    akun sesi / wajah pasangannya. */
async function tanganiFcmTokenDelete(req: Request, konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  let isi: { token?: unknown } = {};
  try {
    isi = (await req.json()) as typeof isi;
  } catch {
    /* badan kosong — tidak ada yang dihapus */
  }
  if (!tokenFcmSah(isi.token)) return NextResponse.json({ ok: true });
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await hapusTokenFcm(db, isi.token, Array.from(idMilikSesi(konteks.pengguna)));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}

/** Kirim push uji ke perangkat akun admin yang menekan. */
async function tanganiFirebaseUjiPost(konteks: KonteksSesi) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await kirimPushUji(db, konteks.pengguna.email);
    return NextResponse.json(
      { ok: hasil.ok, pesan: hasil.pesan, terkirim: hasil.terkirim },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Push uji gagal." },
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

async function tanganiJadwalPdfChunkPost(req: Request, konteks: KonteksSesi) {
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
    if (tuntas) {
      const daftar = await daftarJadwalPdfTersedia(db).catch(() => []);
      const berkas = daftar.find((m) => m.id === isi.id);
      await catatRiwayatAdmin(db, {
        kelompok: "data",
        admin: konteks.pengguna.nama || "Admin Sekolah",
        aksi: "Menerbitkan dokumen jadwal PDF",
        baris: [
          ["Judul", berkas?.judul ?? judul ?? ""],
          ["Jenjang", berkas?.jenjang ?? jenjang ?? ""],
          ["Berkas", berkas?.namaBerkas ?? namaBerkas ?? ""],
        ],
        ringkas: `Jadwal PDF diterbitkan: ${berkas?.judul ?? judul ?? ""}`,
      });
    }
    return NextResponse.json({ ok: true, urutan, total, tuntas });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan chunk berkas jadwal." },
      { status: 500 }
    );
  }
}

async function tanganiJadwalPdfDelete(req: Request, konteks: KonteksSesi) {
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
    const daftarSebelum = await daftarJadwalPdfTersedia(db).catch(() => []);
    const berkasSebelum = daftarSebelum.find((m) => m.id === id);
    await hapusJadwalPdf(db, id);
    await catatRiwayatAdmin(db, {
      kelompok: "data",
      admin: konteks.pengguna.nama || "Admin Sekolah",
      aksi: "Menghapus dokumen jadwal PDF",
      baris: [
        ["Judul", berkasSebelum?.judul ?? id],
        ["Jenjang", berkasSebelum?.jenjang ?? ""],
      ],
      ringkas: `Jadwal PDF dihapus: ${berkasSebelum?.judul ?? id}`,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menghapus berkas jadwal." },
      { status: 500 }
    );
  }
}

/* ---------- auth server (Migrasi Tahap B) ---------- */

function infoPerangkatDari(isi: Record<string, unknown>) {
  const info = (isi.info ?? {}) as Record<string, unknown>;
  return {
    ua: typeof info.ua === "string" ? info.ua : "",
    modelPetunjuk:
      typeof info.modelPetunjuk === "string" ? info.modelPetunjuk : null,
    versiPlatformPetunjuk:
      typeof info.versiPlatformPetunjuk === "string"
        ? info.versiPlatformPetunjuk
        : null,
    infoApk:
      info.infoApk && typeof info.infoApk === "object"
        ? (info.infoApk as Record<string, unknown>)
        : null,
    sumberPerangkat:
      typeof info.sumberPerangkat === "string" ? info.sumberPerangkat : "",
    lokasi:
      info.lokasi && typeof info.lokasi === "object"
        ? (info.lokasi as Record<string, unknown>)
        : null,
  };
}

function labelPerangkatRiwayat(isi: Record<string, unknown>): string {
  const info = infoPerangkatDari(isi);
  const apk = info.infoApk as Record<string, unknown> | null;
  if (apk && (apk.model || apk.merek || apk.brand)) {
    return `Aplikasi Android ${String(apk.merek ?? apk.brand ?? "")} ${String(apk.model ?? "")}`.trim();
  }
  const ua = info.ua;
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad/i.test(ua)) return "iPhone/iPad";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Macintosh/i.test(ua)) return "Mac";
  if (/Linux/i.test(ua)) return "Linux";
  return "";
}

async function catatLoginAdmin(
  db: ReturnType<typeof buatKlienTurso>,
  akun: { email: string; nama: string; peran: string },
  isi: Record<string, unknown>,
  ip: string | null,
  lewat2fa: boolean,
): Promise<void> {
  if (!PERAN_ADMIN.includes(akun.peran)) return;
  await catatRiwayatAdmin(db, {
    kelompok: "keamanan",
    simbol: "✓",
    admin: akun.nama || "Admin Sekolah",
    aksi: lewat2fa
      ? "Login Admin Sekolah berhasil (2FA)"
      : "Login Admin Sekolah berhasil",
    baris: [
      ["Akun", akun.email],
      ["Peran", akun.peran === "pemilik" ? "Pemilik" : "Admin Sekolah"],
      ["Perangkat", labelPerangkatRiwayat(isi)],
      ["IP", ip ?? ""],
    ],
    ringkas: `Login ${akun.nama || akun.email}`,
  });
}

function responsSesiBerhasil(hasil: {
  akun?: unknown;
  token?: string;
  idSesi?: string;
  kedaluwarsa?: string;
  sisaKodePemulihan?: number | null;
}, ingat: boolean) {
  const respons = NextResponse.json(
    {
      ok: true,
      akun: hasil.akun,
      token: hasil.token,
      idSesi: hasil.idSesi,
      kedaluwarsa: hasil.kedaluwarsa,
      ...(hasil.sisaKodePemulihan !== undefined
        ? { sisaKodePemulihan: hasil.sisaKodePemulihan }
        : {}),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
  if (hasil.token) {
    respons.headers.append("Set-Cookie", cookieSesi(hasil.token, ingat));
  }
  return respons;
}

async function tanganiAuthLogin(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  const identitas = teksIsi(isi, "identitas");
  const sandi = teksIsi(isi, "sandi");
  if (!identitas || !sandi) {
    return NextResponse.json(
      { ok: false, pesan: "NIP/Email dan kata sandi wajib diisi." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await prosesLoginSandi(db, {
      identitas,
      sandi,
      ingatSaya: isi.ingatSaya === true,
      tokenCaptcha:
        typeof isi.tokenCaptcha === "string" ? isi.tokenCaptcha : undefined,
      ip: ipDariPermintaan(req),
      info: infoPerangkatDari(isi),
    });
    if (!hasil.ok) {
      // Login gagal akun admin dicatat TANPA sandi; pengiriman ke
      // General mengikuti switch Login Gagal (bawaan OFF).
      try {
        const sasaran = await cariPengguna(db, identitas);
        if (sasaran && PERAN_ADMIN.includes(sasaran.peran)) {
          await catatRiwayatAdmin(db, {
            kelompok: "login-gagal",
            simbol: "[!]",
            admin: sasaran.nama || "Admin Sekolah",
            aksi: "Login Admin Sekolah gagal",
            baris: [
              ["Akun", sasaran.email],
              ["Perangkat", labelPerangkatRiwayat(isi)],
              ["IP", ipDariPermintaan(req) ?? ""],
              ["Keterangan", hasil.pesan ?? "Kredensial ditolak"],
            ],
            ringkas: `Login gagal ${sasaran.nama || sasaran.email}`,
          });
        }
      } catch {
        /* abaikan */
      }
      return NextResponse.json(
        {
          ok: false,
          pesan: hasil.pesan,
          jumlahGagal: hasil.jumlahGagal ?? 0,
          perluCaptcha: hasil.perluCaptcha === true,
        },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (hasil.perluKode) {
      return NextResponse.json(
        {
          ok: true,
          perluKode: true,
          tokenPending: hasil.tokenPending,
          sisaKodePemulihan: hasil.sisaKodePemulihan ?? null,
          akun: hasil.akun,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (hasil.akun) {
      await catatLoginAdmin(db, hasil.akun, isi, ipDariPermintaan(req), false);
    }
    return responsSesiBerhasil(hasil, isi.ingatSaya === true);
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Login server gagal." },
      { status: 500 },
    );
  }
}

/* Pengajuan lupa sandi dari halaman masuk (PUBLIK, tanpa sesi):
   record ditambah di server oleh prosesLupaSandiPublik; jawaban
   SELALU generik { ok: true } — keberadaan akun, dedupe, dan
   penahan per IP tidak pernah bocor ke pemanggil. Inilah perbaikan
   alur lupa sandi halaman login yang sejak Tahap B diam-diam
   gagal (dorongan domain biasa kini mensyaratkan sesi). */
async function tanganiAuthLupaSandiPublik(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const isi = await bacaJsonIsi(req);
  const email = isi ? teksIsi(isi, "email") : "";
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await prosesLupaSandiPublik(db, email, ipDariPermintaan(req));
  } catch {
    /* tetap generik — kegagalan server tidak dibedakan untuk publik */
  }
  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}

async function tanganiAuthVerifikasi(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await prosesVerifikasiKode(db, {
      tokenPending: teksIsi(isi, "tokenPending"),
      kode: teksIsi(isi, "kode") || undefined,
      kodePemulihan: teksIsi(isi, "kodePemulihan") || undefined,
      ip: ipDariPermintaan(req),
    });
    if (!hasil.ok) {
      return NextResponse.json(
        {
          ok: false,
          pesan: hasil.pesan,
          sisaPercobaan: hasil.sisaPercobaan ?? 0,
        },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (hasil.akun) {
      await catatLoginAdmin(db, hasil.akun, isi, ipDariPermintaan(req), true);
    }
    return responsSesiBerhasil(hasil, isi.ingatSaya === true);
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Verifikasi server gagal." },
      { status: 500 },
    );
  }
}

async function tanganiAuthValidasi(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  const { pengguna, sesi } = gerbang.konteks;
  return NextResponse.json(
    {
      ok: true,
      akun: {
        email: pengguna.email,
        nama: pengguna.nama,
        peran: pengguna.peran,
        nip: pengguna.nip,
      },
      idSesi: sesi.id,
      kedaluwarsa: sesi.kedaluwarsa,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

async function tanganiAuthKeluar(req: Request) {
  const token = tokenDariPermintaan(req);
  let tokenFcm: unknown = null;
  try {
    const isi = (await req.json()) as { tokenFcm?: unknown };
    tokenFcm = isi?.tokenFcm ?? null;
  } catch {
    /* badan kosong tetap sah */
  }
  if (tursoTerkonfigurasi() && token) {
    try {
      const db = buatKlienTurso();
      await pastikanSkema(db);
      // Perangkat berhenti menerima push akun ini sesudah keluar.
      if (tokenFcmSah(tokenFcm)) {
        try {
          const hasil = await validasiTokenSesi(db, token);
          if (hasil) {
            await hapusTokenFcm(
              db,
              tokenFcm,
              Array.from(idMilikSesi(hasil.pengguna)),
            );
          }
        } catch {
          /* abaikan */
        }
      }
      await cabutTokenSesi(db, token);
    } catch {
      /* keluar tetap dibersihkan di klien walau server gagal */
    }
  }
  const respons = NextResponse.json({ ok: true });
  respons.headers.append("Set-Cookie", cookieSesiHapus());
  return respons;
}

async function tanganiAuthSaya(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  const { pengguna } = gerbang.konteks;
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    // Keadaan TOTP pasangan adalah keadaan bersama: baca baris
    // segar pengguna ini (sudah dicerminkan antar-wajah di server).
    const segar = (await penggunaDariEmail(db, pengguna.email)) ?? pengguna;
    return NextResponse.json(
      {
        ok: true,
        akun: {
          email: segar.email,
          nama: segar.nama,
          peran: segar.peran,
          nip: segar.nip,
        },
        totp: { aktif: segar.totpAktif, sejak: segar.totpSejak || null },
        sisaKodePemulihan: await sisaKodePemulihanServer(db, segar.id),
        migrasi: {
          selesai: Boolean(segar.migrasiPada),
          pada: segar.migrasiPada || null,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca akun." },
      { status: 500 },
    );
  }
}

async function tanganiAuthVerifikasiSandi(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const cocok = await verifikasiSandiAksiKeamanan(
      db,
      gerbang.konteks.pengguna,
      teksIsi(isi, "sandi"),
    );
    return cocok
      ? NextResponse.json({ ok: true })
      : NextResponse.json(
          { ok: false, pesan: "Kata sandi salah." },
          { status: 401 },
        );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Verifikasi sandi gagal." },
      { status: 500 },
    );
  }
}

async function tanganiAuthSandi(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  const sandiLama = teksIsi(isi, "sandiLama");
  const sandiBaru = teksIsi(isi, "sandiBaru");
  if (sandiBaru.length < 8) {
    return NextResponse.json(
      { ok: false, pesan: "Kata sandi baru minimal 8 karakter." },
      { status: 400 },
    );
  }
  if (sandiBaru === sandiLama) {
    return NextResponse.json(
      { ok: false, pesan: "Kata sandi baru harus berbeda dari kata sandi lama." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const { pengguna, sesi } = gerbang.konteks;
    if (!(await verifikasiSandiPengguna(db, pengguna, sandiLama))) {
      return NextResponse.json(
        { ok: false, pesan: "Kata sandi lama salah." },
        { status: 401 },
      );
    }
    // Sesi perangkat ini dipertahankan; sesi lain pengguna tercabut.
    await aturSandiPengguna(db, pengguna, sandiBaru, sesi.id);
    if (PERAN_ADMIN.includes(pengguna.peran)) {
      await catatRiwayatAdmin(db, {
        kelompok: "keamanan",
        simbol: "[!]",
        admin: pengguna.nama || "Admin Sekolah",
        aksi: "Mengganti kata sandi sendiri",
        baris: [["Akun", pengguna.email]],
        ringkas: `Ganti sandi ${pengguna.nama || pengguna.email}`,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengubah kata sandi." },
      { status: 500 },
    );
  }
}

async function tanganiAuthAturSandi(req: Request) {
  const gerbang = await gerbangSesi(req, PERAN_ADMIN);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  const email = teksIsi(isi, "email").trim().toLowerCase();
  const sandiBaru = teksIsi(isi, "sandiBaru");
  if (!email || sandiBaru.length < 6) {
    return NextResponse.json(
      { ok: false, pesan: "Email wajib diisi dan kata sandi baru minimal 6 karakter." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const sasaran = await penggunaDariEmail(db, email);
    if (!sasaran) {
      return NextResponse.json(
        { ok: false, pesan: "Akun tidak ditemukan di server." },
        { status: 404 },
      );
    }
    // Aturan pemilik (diam-diam, semantik lama): hanya pemilik yang
    // boleh mengubah akun pemilik; admin lain tidak mengubahnya.
    if (
      sasaran.peran === "pemilik" &&
      gerbang.konteks.pengguna.peran !== "pemilik"
    ) {
      return peranDitolak();
    }
    await aturSandiPengguna(db, sasaran, sandiBaru);
    /* Bila ini penerapan ACC pengajuan ubah/lupa sandi, keputusan
       dicatat lewat diff domain pengajuan — jangan dobel. Di luar
       itu (atur sandi awal dari Data Guru / reset), catat di sini. */
    let adaPengajuanMenunggu = false;
    try {
      for (const domain of ["pengajuan-sandi", "lupa-sandi"]) {
        const def = DEFINISI_DOMAIN[domain];
        if (!def) continue;
        const items = (await bacaDomain(db, def)) as Record<string, unknown>[];
        if (
          items.some(
            (it) =>
              String(it.email ?? "").toLowerCase() === email &&
              String(it.status ?? "menunggu") === "menunggu",
          )
        ) {
          adaPengajuanMenunggu = true;
        }
      }
    } catch {
      /* abaikan */
    }
    if (!adaPengajuanMenunggu) {
      await catatRiwayatAdmin(db, {
        kelompok: "keamanan",
        simbol: "[!]",
        admin: gerbang.konteks.pengguna.nama || "Admin Sekolah",
        aksi: "Mengatur kata sandi akun",
        baris: [
          ["Akun", sasaran.nama ? `${sasaran.nama} (${sasaran.email})` : sasaran.email],
          ["Catatan", "Kata sandi tidak dicatat"],
        ],
        ringkas: `Atur sandi ${sasaran.nama || sasaran.email}`,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengatur kata sandi." },
      { status: 500 },
    );
  }
}

async function tanganiAuthAturEmail(req: Request) {
  const gerbang = await gerbangSesi(req, PERAN_PEMILIK);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  const emailBaru = teksIsi(isi, "emailBaru").trim().toLowerCase();
  if (!emailBaru || !emailBaru.includes("@")) {
    return NextResponse.json(
      { ok: false, pesan: "Email baru tidak sah." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const { pengguna } = gerbang.konteks;
    if (!(await verifikasiSandiPengguna(db, pengguna, teksIsi(isi, "sandi")))) {
      return NextResponse.json(
        { ok: false, pesan: "Kata sandi salah." },
        { status: 401 },
      );
    }
    const tabrakan = await penggunaDariEmail(db, emailBaru);
    if (tabrakan && tabrakan.id !== pengguna.id) {
      return NextResponse.json(
        { ok: false, pesan: "Email itu sudah dipakai akun lain." },
        { status: 409 },
      );
    }
    await db.execute({
      sql: "UPDATE pengguna SET email = ?, diubah_pada = datetime('now') WHERE id = ?",
      args: [emailBaru, pengguna.id],
    });
    await db.execute({
      sql: "UPDATE sesi_server SET email = ? WHERE pengguna_id = ?",
      args: [emailBaru, pengguna.id],
    });
    await catatRiwayatAdmin(db, {
      kelompok: "keamanan",
      simbol: "[!]",
      admin: pengguna.nama || "Pemilik",
      aksi: "Mengubah email akun pemilik",
      baris: [
        ["Email Lama", pengguna.email],
        ["Email Baru", emailBaru],
      ],
      ringkas: "Email pemilik diganti",
    });
    return NextResponse.json({ ok: true, email: emailBaru });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mengubah email." },
      { status: 500 },
    );
  }
}

async function tanganiAuthPengguna(req: Request) {
  const gerbang = await gerbangSesi(req, PERAN_PEMILIK);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  const email = teksIsi(isi, "email").trim().toLowerCase();
  const peran = teksIsi(isi, "peran");
  if (!email || !email.includes("@") || (peran !== "admin" && peran !== "pemilik" && peran !== "guru")) {
    return NextResponse.json(
      { ok: false, pesan: "Email/peran tidak sah." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const sebelumPengguna = await penggunaDariEmail(db, email).catch(() => null);
    const pengguna = await buatAtauPerbaruiPengguna(db, {
      email,
      nama: teksIsi(isi, "nama"),
      peran,
      sandi: teksIsi(isi, "sandi") || undefined,
    });
    await catatRiwayatAdmin(db, {
      kelompok: "keamanan",
      simbol: peran === "guru" ? "[!]" : "»",
      admin: gerbang.konteks.pengguna.nama || "Pemilik",
      aksi: sebelumPengguna
        ? "Mengubah akun pengguna"
        : "Menambah akun pengguna",
      baris: [
        ["Akun", pengguna.nama ? `${pengguna.nama} (${pengguna.email})` : pengguna.email],
        [
          "Peran",
          peran === "pemilik"
            ? "Pemilik"
            : peran === "admin"
              ? "Admin Sekolah"
              : "Guru",
        ],
      ],
      ringkas: `${sebelumPengguna ? "Ubah" : "Tambah"} akun ${pengguna.nama || pengguna.email} (${peran})`,
    });
    return NextResponse.json({
      ok: true,
      akun: { email: pengguna.email, nama: pengguna.nama, peran: pengguna.peran },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan pengguna." },
      { status: 500 },
    );
  }
}

async function tanganiAuthPenggunaCabut(req: Request) {
  const gerbang = await gerbangSesi(req, PERAN_PEMILIK);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  const email = teksIsi(isi, "email").trim().toLowerCase();
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const sasaran = await penggunaDariEmail(db, email);
    if (!sasaran) return NextResponse.json({ ok: true });
    if (sasaran.id === gerbang.konteks.pengguna.id) {
      return NextResponse.json(
        { ok: false, pesan: "Anda tidak dapat mencabut akses Anda sendiri." },
        { status: 400 },
      );
    }
    const namaSasaranCabut = sasaran.nama;
    const emailSasaranCabut = sasaran.email;
    // Cabut hak admin: pengguna yang juga guru dataset kembali
    // menjadi guru; pengguna khusus admin dinonaktifkan.
    if (sasaran.guruId) {
      await db.execute({
        sql: "UPDATE pengguna SET peran = 'guru', diubah_pada = datetime('now') WHERE id = ?",
        args: [sasaran.id],
      });
    } else {
      await db.execute({
        sql: "UPDATE pengguna SET aktif = 0, diubah_pada = datetime('now') WHERE id = ?",
        args: [sasaran.id],
      });
      await db.execute({
        sql: "UPDATE sesi_server SET dicabut = 1 WHERE pengguna_id = ?",
        args: [sasaran.id],
      });
    }
    await catatRiwayatAdmin(db, {
      kelompok: "keamanan",
      simbol: "[!]",
      admin: gerbang.konteks.pengguna.nama || "Pemilik",
      aksi: "Mencabut hak Admin Sekolah",
      baris: [
        [
          "Akun",
          namaSasaranCabut
            ? `${namaSasaranCabut} (${emailSasaranCabut})`
            : emailSasaranCabut,
        ],
      ],
      ringkas: `Cabut admin ${namaSasaranCabut || emailSasaranCabut}`,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal mencabut pengguna." },
      { status: 500 },
    );
  }
}

async function tanganiAuthMigrasi(req: Request) {
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  const totpMentah = isi.totp as Record<string, unknown> | null | undefined;
  const kodeMentah = Array.isArray(isi.kodePemulihan)
    ? (isi.kodePemulihan as Record<string, unknown>[]).map((k) => ({
        kode: typeof k.kode === "string" ? k.kode : "",
        terpakai: k.terpakai === true,
      }))
    : undefined;
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await migrasikanKredensial(db, {
      email: teksIsi(isi, "email"),
      sandiBukti: teksIsi(isi, "sandiBukti"),
      sandiBaru: teksIsi(isi, "sandiBaru") || undefined,
      emailBaru: teksIsi(isi, "emailBaru") || undefined,
      totp:
        totpMentah && typeof totpMentah === "object"
          ? {
              secret: typeof totpMentah.secret === "string" ? totpMentah.secret : "",
              aktif: totpMentah.aktif === true,
              sejak: typeof totpMentah.sejak === "string" ? totpMentah.sejak : "",
            }
          : null,
      kodePemulihan: kodeMentah,
    });
    if (!hasil.ok) {
      return NextResponse.json(
        { ok: false, pesan: hasil.pesan },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json({ ok: true, diterapkan: hasil.diterapkan });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Migrasi kredensial gagal." },
      { status: 500 },
    );
  }
}

async function tanganiAuthResetOperator(req: Request) {
  // Jalur pemulihan darurat operator — digerbang CRON_SECRET,
  // tidak ditampilkan di UI mana pun.
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia) {
    return NextResponse.json(
      { ok: false, pesan: "CRON_SECRET belum terpasang di server." },
      { status: 503 },
    );
  }
  if ((req.headers.get("authorization") ?? "") !== `Bearer ${rahasia}`) {
    return tidakBerwenang("Tidak berwenang.");
  }
  if (!tursoTerkonfigurasi()) return belumTerhubung();
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  const email = teksIsi(isi, "email").trim().toLowerCase();
  const sandiBaru = teksIsi(isi, "sandiBaru");
  if (!email || sandiBaru.length < 6) {
    return NextResponse.json(
      { ok: false, pesan: "Email wajib diisi dan kata sandi baru minimal 6 karakter." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const sasaran = await penggunaDariEmail(db, email);
    if (!sasaran) {
      return NextResponse.json(
        { ok: false, pesan: "Akun tidak ditemukan di server." },
        { status: 404 },
      );
    }
    await aturSandiPengguna(db, sasaran, sandiBaru);
    await catatRiwayatAdmin(db, {
      kelompok: "keamanan",
      simbol: "[!]",
      admin: "Operator",
      aksi: "Reset kata sandi lewat jalur operator",
      baris: [
        ["Akun", sasaran.nama ? `${sasaran.nama} (${sasaran.email})` : sasaran.email],
      ],
      ringkas: `Reset sandi operator ${sasaran.nama || sasaran.email}`,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Reset sandi operator gagal." },
      { status: 500 },
    );
  }
}

/* ---------- TOTP & kode pemulihan (sesi wajib) ---------- */

async function tanganiAuthTotpMulai(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const { pengguna } = gerbang.konteks;
    if (!(await verifikasiSandiAksiKeamanan(db, pengguna, teksIsi(isi, "sandi")))) {
      return NextResponse.json(
        { ok: false, pesan: "Kata sandi salah." },
        { status: 401 },
      );
    }
    // Atur ulang autentikator yang SUDAH aktif wajib membuktikan
    // kode berjalan dulu (semantik lama); secret lama tetap berlaku
    // sampai penyiapan baru dikonfirmasi.
    if (pengguna.totpAktif && pengguna.totpSecret) {
      const kodeLama = teksIsi(isi, "kodeLama");
      if (!kodeLama || !verifikasiTotpServer(pengguna.totpSecret, kodeLama)) {
        return NextResponse.json(
          { ok: false, pesan: "Kode autentikator saat ini salah." },
          { status: 401 },
        );
      }
    }
    const hasil = await mulaiPenyiapanTotp(db, pengguna);
    return NextResponse.json(
      { ok: true, secret: hasil.secret, uri: hasil.uri },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal memulai penyiapan 2FA." },
      { status: 500 },
    );
  }
}

async function tanganiAuthTotpKonfirmasi(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const hasil = await konfirmasiPenyiapanTotp(
      db,
      gerbang.konteks.pengguna,
      teksIsi(isi, "kode"),
    );
    if (!hasil.ok) {
      return NextResponse.json(
        { ok: false, pesan: hasil.pesan },
        { status: 401 },
      );
    }
    if (PERAN_ADMIN.includes(gerbang.konteks.pengguna.peran)) {
      await catatRiwayatAdmin(db, {
        kelompok: "keamanan",
        simbol: "✓",
        admin: gerbang.konteks.pengguna.nama || "Admin Sekolah",
        aksi: "Mengaktifkan 2FA (autentikator)",
        baris: [["Akun", gerbang.konteks.pengguna.email]],
        ringkas: `2FA aktif ${gerbang.konteks.pengguna.nama || gerbang.konteks.pengguna.email}`,
      });
    }
    return NextResponse.json(
      { ok: true, kodePemulihan: hasil.kodePemulihan ?? [] },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Konfirmasi 2FA gagal." },
      { status: 500 },
    );
  }
}

async function tanganiAuthTotpBatal(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    await batalkanPenyiapanTotp(db, gerbang.konteks.pengguna);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membatalkan penyiapan 2FA." },
      { status: 500 },
    );
  }
}

async function tanganiAuthTotpNonaktif(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const { pengguna } = gerbang.konteks;
    if (!(await verifikasiSandiAksiKeamanan(db, pengguna, teksIsi(isi, "sandi")))) {
      return NextResponse.json(
        { ok: false, pesan: "Kata sandi salah." },
        { status: 401 },
      );
    }
    // Bukti faktor kedua: kode autentikator berjalan ATAU satu kode
    // pemulihan (yang kemudian ikut terhapus bersama penonaktifan).
    const kode = teksIsi(isi, "kode");
    let lolos =
      !!kode &&
      pengguna.totpAktif &&
      !!pengguna.totpSecret &&
      verifikasiTotpServer(pengguna.totpSecret, kode);
    if (!lolos && kode) {
      lolos = await pakaiKodePemulihanServer(db, pengguna.id, kode);
    }
    if (!lolos) {
      return NextResponse.json(
        { ok: false, pesan: "Kode autentikator salah." },
        { status: 401 },
      );
    }
    await nonaktifkanTotpServer(db, pengguna);
    if (PERAN_ADMIN.includes(pengguna.peran)) {
      await catatRiwayatAdmin(db, {
        kelompok: "keamanan",
        simbol: "[!]",
        admin: pengguna.nama || "Admin Sekolah",
        aksi: "Menonaktifkan 2FA (autentikator)",
        baris: [["Akun", pengguna.email]],
        ringkas: `2FA nonaktif ${pengguna.nama || pengguna.email}`,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal menonaktifkan 2FA." },
      { status: 500 },
    );
  }
}

async function tanganiAuthKodePemulihanBuat(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  const isi = await bacaJsonIsi(req);
  if (!isi) {
    return NextResponse.json(
      { ok: false, pesan: "Isi permintaan bukan JSON yang sah." },
      { status: 400 },
    );
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const { pengguna } = gerbang.konteks;
    if (!(await verifikasiSandiAksiKeamanan(db, pengguna, teksIsi(isi, "sandi")))) {
      return NextResponse.json(
        { ok: false, pesan: "Kata sandi salah." },
        { status: 401 },
      );
    }
    const daftar = await buatUlangKodePemulihan(db, pengguna.id);
    // Cerminkan ke wajah pasangan (keadaan bersama satu orang).
    const pasanganEmail = emailPasangan(pengguna.email);
    if (pasanganEmail) {
      const p = await penggunaDariEmail(db, pasanganEmail);
      if (p) {
        await db.execute({
          sql: "DELETE FROM kode_pemulihan_server WHERE pengguna_id = ?",
          args: [p.id],
        });
        await pasangKodePemulihanDariDaftar(
          db,
          p.id,
          daftar.map((kode) => ({ kode, terpakai: false })),
        );
      }
    }
    if (PERAN_ADMIN.includes(pengguna.peran)) {
      await catatRiwayatAdmin(db, {
        kelompok: "keamanan",
        simbol: "[!]",
        admin: pengguna.nama || "Admin Sekolah",
        aksi: "Membuat ulang kode pemulihan 2FA",
        baris: [
          ["Akun", pengguna.email],
          ["Catatan", "Kode tidak dicatat"],
        ],
        ringkas: `Kode pemulihan dibuat ulang ${pengguna.nama || pengguna.email}`,
      });
    }
    return NextResponse.json(
      { ok: true, kodePemulihan: daftar },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membuat kode pemulihan." },
      { status: 500 },
    );
  }
}

/* ---------- generasi data ---------- */

async function tanganiGenerasiGet(req: Request) {
  const gerbang = await gerbangSesi(req);
  if ("respons" in gerbang) return gerbang.respons;
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    return NextResponse.json(
      {
        ok: true,
        generasi: await bacaGenerasiData(db),
        versi: await bacaVersiDomain(db),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, pesan: e instanceof Error ? e.message : "Gagal membaca generasi data." },
      { status: 500 },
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

/* Penegakan Tahap B + pengerasan total 2026-12-10: daftar publik
   TANPA sesi hanya ip, config-publik captcha, nama-sekolah (GET),
   logo-sekolah (GET JSON + GET img bytes), sumber-peta (GET), metode-pembayaran (GET), data-dikosongkan
   (GET) + endpoint masuk auth (login/verifikasi/migrasi/
   lupa-sandi — gerbangnya bukti kredensial / jawaban generik) dan
   cron/reset-operator (gerbang CRON_SECRET). Semua jalur lain
   mensyaratkan sesi sah; status kini sesi admin; backup/pulihkan/
   reset khusus PEMILIK; domain data dibedakan per peran lewat
   peta kebijakan DOMAIN_GET_ADMIN / DOMAIN_POST_ADMIN /
   DOMAIN_GABUNG_MILIK di atas. */

export async function GET(req: Request, { params }: Konteks) {
  const j = params.jalur ?? [];
  // Publik (tanpa sesi).
  if (j.length === 1 && j[0] === "ip") return tanganiIpGet(req);
  if (j.length === 2 && j[0] === "captcha" && j[1] === "config-publik") return tanganiCaptchaPublikGet();
  if (j.length === 1 && j[0] === "nama-sekolah") return tanganiNamaSekolahGet();
  if (j.length === 1 && j[0] === "logo-sekolah") return tanganiLogoSekolahGet();
  if (j.length === 2 && j[0] === "logo-sekolah" && j[1] === "img") return tanganiLogoSekolahImgGet();
  if (j.length === 1 && j[0] === "sumber-peta") return tanganiSumberPetaGet();
  if (j.length === 1 && j[0] === "metode-pembayaran") return tanganiMetodePembayaranGet();
  if (j.length === 1 && j[0] === "data-dikosongkan") return tanganiDataDikosongkanGet();
  if (j.length === 1 && j[0] === "cron") return tanganiCron(req);
  // Sesi peran apa pun.
  if (j.length === 2 && j[0] === "auth" && j[1] === "saya") return tanganiAuthSaya(req);
  if (j.length === 1 && j[0] === "generasi") return tanganiGenerasiGet(req);
  if (j.length === 2 && j[0] === "data") {
    const g = await gerbangSesi(
      req,
      DOMAIN_GET_ADMIN.has(j[1]) ? PERAN_ADMIN : [],
    );
    return "respons" in g ? g.respons : tanganiDataGet(j[1], g.konteks);
  }
  if (j.length === 3 && j[0] === "foto" && j[1] === "bukti") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFotoBuktiGet(j[2], g.konteks);
  }
  if (j.length === 3 && j[0] === "foto" && j[1] === "profil") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFotoProfilGet(j[2]);
  }
  if (j.length === 3 && j[0] === "foto" && j[1] === "profil-slug") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFotoProfilSlugGet(j[2]);
  }
  if (j.length === 3 && j[0] === "foto" && j[1] === "lampiran") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFotoLampiranGet(j[2], g.konteks);
  }
  if (j.length === 1 && j[0] === "pedoman") {
    const g = await gerbangSesi(req);
    if ("respons" in g) return g.respons;
    // Pedoman Admin Sekolah hanya untuk admin/pemilik.
    if (
      new URL(req.url).searchParams.get("peran") === "admin" &&
      !PERAN_ADMIN.includes(g.konteks.pengguna.peran)
    ) {
      return NextResponse.json(
        { ok: false, pesan: "Anda tidak memiliki izin untuk tindakan ini." },
        { status: 403 },
      );
    }
    return tanganiPedomanMetaGet(req);
  }
  if (j.length === 2 && j[0] === "pedoman" && j[1] === "file") {
    const g = await gerbangSesi(req);
    if ("respons" in g) return g.respons;
    // Pedoman Admin Sekolah hanya untuk admin/pemilik.
    if (
      new URL(req.url).searchParams.get("peran") === "admin" &&
      !PERAN_ADMIN.includes(g.konteks.pengguna.peran)
    ) {
      return NextResponse.json(
        { ok: false, pesan: "Anda tidak memiliki izin untuk tindakan ini." },
        { status: 403 },
      );
    }
    return tanganiPedomanFileGet(req);
  }
  if (j.length === 1 && j[0] === "kontak-bantuan") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiKontakBantuanGet();
  }
  if (j.length === 2 && j[0] === "setelan") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiSetelanGet(j[1], g.konteks);
  }
  if (j.length === 1 && j[0] === "jadwal-pdf") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiJadwalPdfDaftarGet();
  }
  if (j.length === 2 && j[0] === "jadwal-pdf" && j[1] === "file") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiJadwalPdfFileGet(req);
  }
  // Administratif (admin/pemilik).
  if (j.length === 1 && j[0] === "status") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiStatus();
  }
  // Pemilik saja: backup memuat hash sandi & secret TOTP.
  if (j.length === 1 && j[0] === "backup") {
    const g = await gerbangSesi(req, PERAN_PEMILIK);
    return "respons" in g ? g.respons : tanganiBackupGet(g.konteks);
  }
  if (j.length === 2 && j[0] === "captcha" && j[1] === "config-admin") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiCaptchaAdminGet();
  }
  if (j.length === 1 && j[0] === "firebase") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiFirebaseGet();
  }
  if (j.length === 1 && j[0] === "laporan-error") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiLaporanErrorGet();
  }
  if (j.length === 1 && j[0] === "telegram") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiTelegramGet();
  }
  return jalurTidakDikenal();
}

export async function POST(req: Request, { params }: Konteks) {
  const j = params.jalur ?? [];
  // Masuk & migrasi (gerbang bukti kredensial di dalam handler).
  if (j.length === 2 && j[0] === "auth" && j[1] === "login") return tanganiAuthLogin(req);
  if (j.length === 2 && j[0] === "auth" && j[1] === "verifikasi") return tanganiAuthVerifikasi(req);
  if (j.length === 2 && j[0] === "auth" && j[1] === "lupa-sandi") return tanganiAuthLupaSandiPublik(req);
  // Laporan error klien: publik terbatas (penahan IP + saringan server).
  if (j.length === 1 && j[0] === "laporan-error") return tanganiLaporanErrorPost(req);
  if (j.length === 2 && j[0] === "auth" && j[1] === "migrasi") return tanganiAuthMigrasi(req);
  if (j.length === 2 && j[0] === "auth" && j[1] === "reset-sandi-operator") return tanganiAuthResetOperator(req);
  if (j.length === 1 && j[0] === "cron") return tanganiCron(req);
  // Sesi peran apa pun.
  if (j.length === 2 && j[0] === "auth" && j[1] === "validasi") return tanganiAuthValidasi(req);
  if (j.length === 2 && j[0] === "auth" && j[1] === "keluar") return tanganiAuthKeluar(req);
  if (j.length === 2 && j[0] === "auth" && j[1] === "verifikasi-sandi") return tanganiAuthVerifikasiSandi(req);
  if (j.length === 2 && j[0] === "auth" && j[1] === "sandi") return tanganiAuthSandi(req);
  if (j.length === 3 && j[0] === "auth" && j[1] === "totp" && j[2] === "mulai") return tanganiAuthTotpMulai(req);
  if (j.length === 3 && j[0] === "auth" && j[1] === "totp" && j[2] === "konfirmasi") return tanganiAuthTotpKonfirmasi(req);
  if (j.length === 3 && j[0] === "auth" && j[1] === "totp" && j[2] === "batal") return tanganiAuthTotpBatal(req);
  if (j.length === 3 && j[0] === "auth" && j[1] === "totp" && j[2] === "nonaktif") return tanganiAuthTotpNonaktif(req);
  if (j.length === 3 && j[0] === "auth" && j[1] === "kode-pemulihan" && j[2] === "buat") return tanganiAuthKodePemulihanBuat(req);
  if (j.length === 2 && j[0] === "data") {
    const g = await gerbangSesi(
      req,
      DOMAIN_POST_ADMIN.has(j[1]) ? PERAN_ADMIN : [],
    );
    return "respons" in g ? g.respons : tanganiDataPost(req, j[1], g.konteks);
  }
  if (j.length === 2 && j[0] === "foto" && j[1] === "bukti") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFotoBuktiPost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "foto" && j[1] === "profil") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFotoProfilPost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "foto" && j[1] === "lampiran") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFotoLampiranPost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "fcm" && j[1] === "token") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFcmTokenPost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "captcha" && j[1] === "verify") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiCaptchaVerifyPost(req);
  }
  if (j.length === 2 && j[0] === "setelan") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiSetelanPost(req, j[1], g.konteks);
  }
  // Administratif (admin/pemilik).
  if (j.length === 2 && j[0] === "auth" && j[1] === "atur-sandi") return tanganiAuthAturSandi(req);
  if (j.length === 1 && j[0] === "pulihkan") {
    const g = await gerbangSesi(req, PERAN_PEMILIK);
    return "respons" in g ? g.respons : tanganiPulihkanPost(req, g.konteks);
  }
  if (j.length === 1 && j[0] === "reset") {
    const g = await gerbangSesi(req, PERAN_PEMILIK);
    return "respons" in g ? g.respons : tanganiResetPost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "captcha" && j[1] === "config") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiCaptchaConfigPost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "pedoman" && j[1] === "chunk") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiPedomanChunkPost(req, g.konteks);
  }
  if (j.length === 1 && j[0] === "nama-sekolah") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiNamaSekolahPost(req, g.konteks);
  }
  if (j.length === 1 && j[0] === "sumber-peta") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiSumberPetaPost(req, g.konteks);
  }
  if (j.length === 1 && j[0] === "metode-pembayaran") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiMetodePembayaranPost(req, g.konteks);
  }
  if (j.length === 1 && j[0] === "kontak-bantuan") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiKontakBantuanPost(req, g.konteks);
  }
  if (j.length === 1 && j[0] === "firebase") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiFirebasePost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "telegram" && j[1] === "token") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiTelegramTokenPost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "telegram" && j[1] === "konfig") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiTelegramKonfigPost(req, g.konteks);
  }
  if (j.length === 2 && j[0] === "telegram" && j[1] === "uji") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiTelegramUjiPost();
  }
  if (j.length === 2 && j[0] === "firebase" && j[1] === "uji") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiFirebaseUjiPost(g.konteks);
  }
  if (j.length === 2 && j[0] === "jadwal-pdf" && j[1] === "chunk") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiJadwalPdfChunkPost(req, g.konteks);
  }
  // Pemilik saja.
  if (j.length === 2 && j[0] === "auth" && j[1] === "atur-email") return tanganiAuthAturEmail(req);
  if (j.length === 2 && j[0] === "auth" && j[1] === "pengguna") return tanganiAuthPengguna(req);
  if (j.length === 3 && j[0] === "auth" && j[1] === "pengguna" && j[2] === "cabut") return tanganiAuthPenggunaCabut(req);
  return jalurTidakDikenal();
}

export async function DELETE(req: Request, { params }: Konteks) {
  const j = params.jalur ?? [];
  if (j.length === 1 && j[0] === "pedoman") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiPedomanDelete(req, g.konteks);
  }
  if (j.length === 3 && j[0] === "foto" && j[1] === "profil") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFotoProfilDelete(j[2], g.konteks);
  }
  if (j.length === 2 && j[0] === "setelan") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiSetelanDelete(j[1], g.konteks);
  }
  if (j.length === 1 && j[0] === "firebase") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiFirebaseDelete(g.konteks);
  }
  if (j.length === 1 && j[0] === "telegram") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiTelegramDelete(g.konteks);
  }
  if (j.length === 2 && j[0] === "fcm" && j[1] === "token") {
    const g = await gerbangSesi(req);
    return "respons" in g ? g.respons : tanganiFcmTokenDelete(req, g.konteks);
  }
  if (j.length === 1 && j[0] === "jadwal-pdf") {
    const g = await gerbangSesi(req, PERAN_ADMIN);
    return "respons" in g ? g.respons : tanganiJadwalPdfDelete(req, g.konteks);
  }
  return jalurTidakDikenal();
}
