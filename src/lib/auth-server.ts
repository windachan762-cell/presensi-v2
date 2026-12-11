/* AUTH SERVER Presensi V2 (Migrasi Tahap B) — hanya boleh diimpor
   route API. Semua kredensial hidup di Turso:
   - sandi: hash scrypt (node:crypto — KDF bawaan Node yang
     memory-hard; dipilih atas bcrypt karena TANPA dependensi baru:
     paket bcrypt native tidak aman di bundel serverless, bcryptjs
     murni-JS jauh lebih lambat per verifikasi, sedangkan scrypt
     tersedia di semua runtime Node yang menjalankan aplikasi ini).
     Format simpanan: scrypt$N$r$p$<salt base64>$<hash base64>.
     TIDAK ada sandi teks polos/diurai-balik di mana pun.
   - sesi: token acak 32 byte; server hanya menyimpan SHA-256-nya.
   - TOTP: secret per pengguna di server; verifikasi HMAC-SHA1
     jendela ±1 langkah (semantik sama dengan lib/totp klien lama).
   - kode pemulihan: server hanya menyimpan SHA-256 inti kode;
     kode polos hanya dikembalikan SEKALI saat dibuat. */

import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import type { Client } from "@libsql/client";
import { bacaKonfigCaptcha, verifikasiTokenTurnstile } from "./captcha-server";
import { konfigCaptchaPublikDari } from "./captcha";
import { DEFINISI_DOMAIN, bacaDomain, gantiDomain } from "./data-server";
import { naikkanVersiDomain } from "./versi-domain-server";
import { kirimPushNotifikasiBaru } from "./fcm-server";
import type { ItemNotif } from "./notifikasi-inti";

function scryptAsync(
  sandi: string,
  salt: Buffer,
  panjang: number,
  opsi: { N: number; r: number; p: number },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(sandi, salt, panjang, opsi, (err, turunan) => {
      if (err) reject(err);
      else resolve(turunan);
    });
  });
}

/* ---------- KDF sandi (scrypt) ---------- */

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const PANJANG_KUNCI = 64;

export async function hashSandi(sandi: string): Promise<string> {
  const salt = randomBytes(16);
  const turunan = (await scryptAsync(sandi, salt, PANJANG_KUNCI, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  })) as Buffer;
  return [
    "scrypt",
    String(SCRYPT_N),
    String(SCRYPT_R),
    String(SCRYPT_P),
    salt.toString("base64"),
    turunan.toString("base64"),
  ].join("$");
}

export async function verifikasiHashSandi(
  sandi: string,
  tersimpan: string,
): Promise<boolean> {
  try {
    const bagian = (tersimpan ?? "").split("$");
    if (bagian.length !== 6 || bagian[0] !== "scrypt") return false;
    const N = Number(bagian[1]);
    const r = Number(bagian[2]);
    const p = Number(bagian[3]);
    if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) {
      return false;
    }
    const salt = Buffer.from(bagian[4], "base64");
    const target = Buffer.from(bagian[5], "base64");
    if (salt.length === 0 || target.length === 0) return false;
    const turunan = (await scryptAsync(sandi, salt, target.length, {
      N,
      r,
      p,
    })) as Buffer;
    return turunan.length === target.length && timingSafeEqual(turunan, target);
  } catch {
    return false;
  }
}

/* ---------- Pembantu umum ---------- */

export function hashSha256Hex(teks: string): string {
  return createHash("sha256").update(teks, "utf8").digest("hex");
}

function tokenAcak(): string {
  return randomBytes(32).toString("base64url");
}

function sekarangIso(): string {
  return new Date().toISOString();
}

function tambahMs(iso: string, ms: number): string {
  return new Date(Date.parse(iso) + ms).toISOString();
}

/* ---------- TOTP (RFC 6238, HMAC-SHA1) ---------- */

const ALFABET_BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function kodekanBase32(bytes: Uint8Array): string {
  let bit = 0;
  let nilai = 0;
  let hasil = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    nilai = (nilai << 8) | b;
    bit += 8;
    while (bit >= 5) {
      hasil += ALFABET_BASE32[(nilai >>> (bit - 5)) & 31];
      bit -= 5;
    }
  }
  if (bit > 0) hasil += ALFABET_BASE32[(nilai << (5 - bit)) & 31];
  return hasil;
}

export function dekodeBase32(teks: string): Uint8Array {
  const bersih = teks.replace(/[^A-Za-z2-7]/g, "").toUpperCase();
  let bit = 0;
  let nilai = 0;
  const hasil: number[] = [];
  for (const c of bersih) {
    const idx = ALFABET_BASE32.indexOf(c);
    if (idx < 0) continue;
    nilai = (nilai << 5) | idx;
    bit += 5;
    if (bit >= 8) {
      hasil.push((nilai >>> (bit - 8)) & 0xff);
      bit -= 8;
    }
  }
  return new Uint8Array(hasil);
}

function kodePadaLangkah(secret: string, langkah: number): string {
  const kunci = dekodeBase32(secret);
  const pesan = new Uint8Array(8);
  let sisa = langkah;
  for (let i = 7; i >= 0; i--) {
    pesan[i] = sisa & 0xff;
    sisa = Math.floor(sisa / 256);
  }
  const hmac = createHmac("sha1", Buffer.from(kunci));
  hmac.update(Buffer.from(pesan));
  const ringkasan = hmac.digest();
  const offset = ringkasan[ringkasan.length - 1] & 0x0f;
  const biner =
    ((ringkasan[offset] & 0x7f) << 24) |
    ((ringkasan[offset + 1] & 0xff) << 16) |
    ((ringkasan[offset + 2] & 0xff) << 8) |
    (ringkasan[offset + 3] & 0xff);
  return String(biner % 1_000_000).padStart(6, "0");
}

/** Kode TOTP untuk satu waktu (dipakai uji vektor RFC & alur). */
export function hitungTotpServer(
  secret: string,
  waktuMs: number = Date.now(),
): string {
  return kodePadaLangkah(secret, Math.floor(waktuMs / 1000 / 30));
}

/** Verifikasi kode 6 digit dengan jendela ±1 langkah 30 detik. */
export function verifikasiTotpServer(
  secret: string,
  kode: string,
  waktuMs: number = Date.now(),
): boolean {
  const bersih = (kode ?? "").replace(/\D/g, "");
  if (!secret || bersih.length !== 6) return false;
  const langkah = Math.floor(waktuMs / 1000 / 30);
  for (const geser of [-1, 0, 1]) {
    if (kodePadaLangkah(secret, langkah + geser) === bersih) return true;
  }
  return false;
}

export function buatSecretTotpServer(): string {
  return kodekanBase32(randomBytes(20));
}

export function uriOtpauthServer(email: string, secret: string): string {
  const issuer = "Presensi YPP Iqomatur Risalah";
  return (
    `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}` +
    `?secret=${secret}&issuer=${encodeURIComponent(issuer)}&digits=6&period=30`
  );
}

/* ---------- Pengguna ---------- */

export interface Pengguna {
  id: string;
  email: string;
  nip: string;
  nama: string;
  peran: string;
  sandiHash: string;
  aktif: boolean;
  guruId: string;
  totpSecret: string;
  totpCalon: string;
  totpAktif: boolean;
  totpSejak: string;
  migrasiPada: string;
}

type Baris = Record<string, unknown>;

function penggunaDariBaris(r: Baris): Pengguna {
  return {
    id: String(r.id ?? ""),
    email: String(r.email ?? ""),
    nip: String(r.nip ?? ""),
    nama: String(r.nama ?? ""),
    peran: String(r.peran ?? "guru"),
    sandiHash: String(r.sandi_hash ?? ""),
    aktif: Number(r.aktif ?? 1) !== 0,
    guruId: String(r.guru_id ?? ""),
    totpSecret: String(r.totp_secret ?? ""),
    totpCalon: String(r.totp_calon ?? ""),
    totpAktif: Number(r.totp_aktif ?? 0) !== 0,
    totpSejak: String(r.totp_sejak ?? ""),
    migrasiPada: String(r.migrasi_pada ?? ""),
  };
}

const KOLOM_PENGGUNA =
  "id, email, nip, nama, peran, sandi_hash, aktif, guru_id, totp_secret, totp_calon, totp_aktif, totp_sejak, migrasi_pada";

async function ambilPengguna(db: Client, where: string, args: unknown[]): Promise<Pengguna | null> {
  const r = await db.execute({
    sql: `SELECT ${KOLOM_PENGGUNA} FROM pengguna WHERE ${where} LIMIT 1`,
    args: args as never[],
  });
  return r.rows.length > 0 ? penggunaDariBaris(r.rows[0] as Baris) : null;
}

export async function penggunaDariId(db: Client, id: string): Promise<Pengguna | null> {
  return ambilPengguna(db, "id = ?", [id]);
}

export async function penggunaDariEmail(db: Client, email: string): Promise<Pengguna | null> {
  return ambilPengguna(db, "email = ?", [email.trim().toLowerCase()]);
}

/** Cari pengguna dari identitas masuk: email ATAU NIP (NIP kosong
    tidak pernah cocok — NIP memang boleh kosong pada dataset). */
export async function cariPengguna(db: Client, identitas: string): Promise<Pengguna | null> {
  const id = identitas.trim();
  if (!id) return null;
  const viaEmail = await penggunaDariEmail(db, id);
  if (viaEmail) return viaEmail;
  return ambilPengguna(db, "nip = ? AND nip <> ''", [id]);
}

/* Pasangan dua wajah satu orang (model lama lib/dummy): akun guru
   bawaan dan akun pemilik adalah orang yang sama — keadaan TOTP
   mereka BERSAMA. Pasangan hanya untuk dua email benih ini. */
export const EMAIL_BENIH_GURU = "nabila@ypp.sch.id";
export const EMAIL_BENIH_PEMILIK = "admin@ypp.sch.id";
export const EMAIL_BENIH_STAF = "staf@ypp.sch.id";

export function emailPasangan(email: string): string | null {
  const e = email.trim().toLowerCase();
  if (e === EMAIL_BENIH_GURU) return EMAIL_BENIH_PEMILIK;
  if (e === EMAIL_BENIH_PEMILIK) return EMAIL_BENIH_GURU;
  return null;
}

/** Terapkan perubahan keadaan TOTP ke pengguna + wajah pasangannya. */
async function tulisKeadaanTotp(
  db: Client,
  pengguna: Pengguna,
  keadaan: { secret: string; calon: string; aktif: boolean; sejak: string },
): Promise<void> {
  const sasaran = [pengguna.email];
  const pasangan = emailPasangan(pengguna.email);
  if (pasangan) sasaran.push(pasangan);
  for (const email of sasaran) {
    await db.execute({
      sql: "UPDATE pengguna SET totp_secret = ?, totp_calon = ?, totp_aktif = ?, totp_sejak = ?, diubah_pada = datetime('now') WHERE email = ?",
      args: [keadaan.secret, keadaan.calon, keadaan.aktif ? 1 : 0, keadaan.sejak, email],
    });
  }
}

/* ---------- Penaburan awal pengguna ---------- */

const BENIH_PENGGUNA: {
  email: string;
  nip: string;
  nama: string;
  peran: string;
  sandi: string;
}[] = [
  { email: EMAIL_BENIH_GURU, nip: "198504122010011002", nama: "Nabila Windasari, S.Pd.", peran: "guru", sandi: "dummy123" },
  { email: EMAIL_BENIH_PEMILIK, nip: "", nama: "Admin Utama", peran: "pemilik", sandi: "admin123" },
  { email: EMAIL_BENIH_STAF, nip: "", nama: "Staf Admin", peran: "admin", sandi: "staf123" },
];

async function sisipPengguna(
  db: Client,
  data: {
    email: string;
    nip?: string;
    nama: string;
    peran: string;
    sandiHash: string;
    aktif?: boolean;
    guruId?: string;
  },
): Promise<Pengguna> {
  const id = randomUUID();
  await db.execute({
    sql: `INSERT INTO pengguna (id, email, nip, nama, peran, sandi_hash, aktif, guru_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      data.email.trim().toLowerCase(),
      (data.nip ?? "").trim(),
      data.nama,
      data.peran,
      data.sandiHash,
      data.aktif === false ? 0 : 1,
      data.guruId ?? "",
    ],
  });
  return (await penggunaDariId(db, id)) as Pengguna;
}

/**
 * Tabur pengguna awal HANYA bila tabel pengguna masih kosong:
 * 3 akun bawaan (sandi bawaan dummy.ts, ter-hash) + akun dari
 * dataset guru server (payload tabel guru: email + sandiAwal →
 * ter-hash; record guru bawaan yang emailnya sama dengan akun guru
 * benih menjadi kaitan guru_id akun itu, bukan akun ganda).
 */
export async function pastikanPenggunaBenih(db: Client): Promise<void> {
  const hitung = await db.execute("SELECT COUNT(*) AS n FROM pengguna");
  if (Number(hitung.rows[0]?.n ?? 0) > 0) return;

  const idPerEmail = new Map<string, string>();
  for (const b of BENIH_PENGGUNA) {
    const p = await sisipPengguna(db, {
      email: b.email,
      nip: b.nip,
      nama: b.nama,
      peran: b.peran,
      sandiHash: await hashSandi(b.sandi),
    });
    idPerEmail.set(p.email, p.id);
  }

  // Dataset guru server (payload = record GuruAdmin klien).
  try {
    const r = await db.execute("SELECT payload FROM guru");
    for (const baris of r.rows) {
      let g: Record<string, unknown> = {};
      try {
        g = JSON.parse(String(baris.payload ?? "{}")) as Record<string, unknown>;
      } catch {
        continue;
      }
      const email = String(g.email ?? "").trim().toLowerCase();
      const sandiAwal = String(g.sandiAwal ?? "");
      if (!email || !sandiAwal.trim()) continue;
      const guruId = String(g.id ?? "");
      const yangAda = idPerEmail.get(email);
      if (yangAda) {
        // Orang yang sama dengan akun benih: kaitkan datasetnya.
        if (guruId) {
          await db.execute({
            sql: "UPDATE pengguna SET guru_id = ? WHERE id = ?",
            args: [guruId, yangAda],
          });
        }
        continue;
      }
      const p = await sisipPengguna(db, {
        email,
        nip: String(g.nip ?? ""),
        nama: String(g.nama ?? email),
        peran: peranDariDataset(g),
        sandiHash: await hashSandi(sandiAwal),
        aktif: g.aktif !== false,
        guruId,
      });
      idPerEmail.set(p.email, p.id);
    }
  } catch {
    /* tabel guru belum ada — benih akun bawaan tetap berlaku */
  }
}

/** Peran akun dari record dataset guru: "admin" pada Peran Akun
    dataset berarti akun admin sungguhan (switch mode + akses Admin
    Sekolah). "pemilik" pada dataset DIBATASI menjadi admin —
    pemilik hanya lahir dari benih/Kelola Admin pemilik, tidak
    pernah dari record dataset. */
function peranDariDataset(g: Record<string, unknown>): string {
  const p = String(g.peranAkun ?? "").trim().toLowerCase();
  return p === "admin" || p === "pemilik" ? "admin" : "guru";
}

/**
 * Penyediaan otomatis saat login: pengguna belum ada di tabel
 * pengguna tetapi dataset guru server mengenal email/NIP ini dengan
 * sandiAwal → buat pengguna dari dataset (menjaga alur Data Guru:
 * guru yang ditambahkan admin kapan pun bisa langsung masuk).
 */
async function sediakanDariDataset(
  db: Client,
  identitas: string,
): Promise<Pengguna | null> {
  const target = identitas.trim().toLowerCase();
  try {
    const r = await db.execute("SELECT payload FROM guru");
    for (const baris of r.rows) {
      let g: Record<string, unknown> = {};
      try {
        g = JSON.parse(String(baris.payload ?? "{}")) as Record<string, unknown>;
      } catch {
        continue;
      }
      const email = String(g.email ?? "").trim().toLowerCase();
      const nip = String(g.nip ?? "").trim();
      const cocok = email === target || (nip !== "" && nip === identitas.trim());
      if (!cocok) continue;
      const sandiAwal = String(g.sandiAwal ?? "");
      if (!email || !sandiAwal.trim() || g.aktif === false) return null;
      const sudahAda = await penggunaDariEmail(db, email);
      if (sudahAda) {
        /* Dataset kini menandai Peran Akun admin tetapi akun server
           masih guru (dibuat sebelum penandaan / sebelum perbaikan
           ini): naikkan ke admin agar switch mode & akses Admin
           Sekolah berlaku. Penurunan TIDAK dilakukan di sini —
           admin dari Kelola Admin yang record datasetnya guru
           tidak boleh kehilangan akses; pencabutan lewat Kelola
           Admin + Peran Akun dataset dikembalikan ke guru. */
        if (sudahAda.peran === "guru" && peranDariDataset(g) === "admin") {
          await db.execute({
            sql: "UPDATE pengguna SET peran = 'admin', diubah_pada = datetime('now') WHERE id = ?",
            args: [sudahAda.id],
          });
          return (await penggunaDariId(db, sudahAda.id)) as Pengguna;
        }
        return sudahAda;
      }
      return sisipPengguna(db, {
        email,
        nip,
        nama: String(g.nama ?? email),
        peran: peranDariDataset(g),
        sandiHash: await hashSandi(sandiAwal),
        aktif: true,
        guruId: String(g.id ?? ""),
      });
    }
  } catch {
    /* abaikan — login dinilai dari tabel pengguna saja */
  }
  return null;
}

/* ---------- Penghitung gagal & CAPTCHA server ---------- */

const JENDELA_GAGAL_MS = 15 * 60 * 1000;
export const AMBANG_GAGAL_CAPTCHA_SERVER = 3;

async function bacaGagal(db: Client, kunci: string): Promise<number[]> {
  try {
    const r = await db.execute({
      sql: "SELECT data FROM login_gagal WHERE kunci = ?",
      args: [kunci],
    });
    if (r.rows.length === 0) return [];
    const data = JSON.parse(String(r.rows[0].data ?? "[]")) as unknown;
    if (!Array.isArray(data)) return [];
    const batas = Date.now() - JENDELA_GAGAL_MS;
    return data.filter(
      (x): x is number => typeof x === "number" && x > batas,
    );
  } catch {
    return [];
  }
}

async function tulisGagal(db: Client, kunci: string, daftar: number[]): Promise<void> {
  await db.execute({
    sql: "INSERT OR REPLACE INTO login_gagal (kunci, data, diubah_pada) VALUES (?, ?, datetime('now'))",
    args: [kunci, JSON.stringify(daftar.slice(-50))],
  });
}

async function catatGagalServer(db: Client, kunci: string): Promise<number> {
  const daftar = await bacaGagal(db, kunci);
  daftar.push(Date.now());
  await tulisGagal(db, kunci, daftar);
  return daftar.length;
}

async function kosongkanGagalServer(db: Client, kunci: string): Promise<void> {
  await db.execute({ sql: "DELETE FROM login_gagal WHERE kunci = ?", args: [kunci] });
}

/* ---------- Penahan per IP & hash boneka anti-timing
   (pengerasan keamanan total 2026-12-10) ----------
   Kegagalan login kini juga dihitung per alamat IP (kunci
   "ip:<ip>" pada tabel yang sama): IP yang gagal >= ambang ikut
   memicu kewajiban CAPTCHA, dan IP yang gagal >= batas keras
   ditahan total selama jendela berjalan — kecuali CAPTCHA yang
   sah sudah lolos pada percobaan itu (manusia terbukti tidak
   ditahan oleh alamat bersama). Keberhasilan TIDAK membersihkan
   penghitung IP (meluruh sendiri oleh jendela 15 menit) agar
   penyerang tidak bisa mengatur ulang hitungan dengan satu login
   sah miliknya. */
export const AMBANG_GAGAL_IP_CAPTCHA = 3;
export const BATAS_GAGAL_IP_KERAS = 20;

/* Hash boneka: login dengan identitas tak dikenal / akun tanpa
   hash tetap membayar SATU verifikasi scrypt penuh terhadap hash
   ini, sehingga waktu respons tidak membocorkan keberadaan akun
   (anti user-enumeration lewat timing). */
let janjiHashBoneka: Promise<string> | null = null;
function hashBoneka(): Promise<string> {
  if (!janjiHashBoneka) {
    janjiHashBoneka = hashSandi("bukan-sandi-siapa-pun-presensi-v2");
  }
  return janjiHashBoneka;
}

async function verifikasiBoneka(sandi: string): Promise<void> {
  await verifikasiHashSandi(sandi, await hashBoneka());
}

/* ---------- Riwayat login dicatat SERVER ---------- */

export interface InfoPerangkatLogin {
  ua?: string;
  modelPetunjuk?: string | null;
  versiPlatformPetunjuk?: string | null;
  infoApk?: Record<string, unknown> | null;
  sumberPerangkat?: string;
  lokasi?: Record<string, unknown> | null;
}

async function catatRiwayatLoginServer(
  db: Client,
  pengguna: Pengguna,
  sesiId: string,
  ip: string | null,
  info: InfoPerangkatLogin,
): Promise<void> {
  const entri: Record<string, unknown> = {
    idSesi: sesiId,
    email: pengguna.email,
    nama: pengguna.nama,
    peran: pengguna.peran,
    pada: sekarangIso(),
    ip,
    ua: typeof info.ua === "string" ? info.ua.slice(0, 600) : "",
  };
  if (info.modelPetunjuk) entri.modelPetunjuk = String(info.modelPetunjuk).slice(0, 200);
  if (info.versiPlatformPetunjuk) {
    entri.versiPlatformPetunjuk = String(info.versiPlatformPetunjuk).slice(0, 60);
  }
  if (info.lokasi && typeof info.lokasi === "object") entri.lokasi = info.lokasi;
  else entri.lokasi = null;
  if (info.sumberPerangkat === "apk" || info.sumberPerangkat === "web") {
    entri.sumberPerangkat = info.sumberPerangkat;
  }
  if (info.infoApk && typeof info.infoApk === "object") entri.infoApk = info.infoApk;

  // Domain riwayat-login: satu baris per email, payload {id, entri}.
  const kunci = pengguna.email;
  let daftar: Record<string, unknown>[] = [];
  try {
    const r = await db.execute({
      sql: "SELECT payload FROM riwayat_login WHERE id = ?",
      args: [kunci],
    });
    if (r.rows.length > 0) {
      const payload = JSON.parse(String(r.rows[0].payload ?? "{}")) as {
        entri?: unknown;
      };
      if (Array.isArray(payload.entri)) {
        daftar = payload.entri as Record<string, unknown>[];
      }
    }
  } catch {
    daftar = [];
  }
  const batas = Date.now() - 60 * 24 * 60 * 60 * 1000;
  daftar = [entri, ...daftar]
    .filter((e) => {
      const pada = Date.parse(String(e.pada ?? ""));
      return Number.isFinite(pada) && pada >= batas;
    })
    .slice(0, 50);
  await db.execute({
    sql: `INSERT INTO riwayat_login (id, payload, diubah_pada) VALUES (?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, diubah_pada = datetime('now')`,
    args: [kunci, JSON.stringify({ id: kunci, entri: daftar })],
  });
}

/* ---------- Sesi server ---------- */

export interface SesiServer {
  id: string;
  penggunaId: string;
  email: string;
  kedaluwarsa: string;
}

export const LAMA_SESI_INGAT_MS = 60 * 24 * 60 * 60 * 1000;
export const LAMA_SESI_BIASA_MS = 24 * 60 * 60 * 1000;

async function terbitkanSesi(
  db: Client,
  pengguna: Pengguna,
  ingatSaya: boolean,
  info: InfoPerangkatLogin,
  ip: string | null,
): Promise<{ token: string; sesi: SesiServer }> {
  // Aturan satu perangkat (kini lintas perangkat sungguhan): login
  // baru mencabut semua sesi lain pengguna yang sama.
  await db.execute({
    sql: "UPDATE sesi_server SET dicabut = 1 WHERE pengguna_id = ? AND dicabut = 0",
    args: [pengguna.id],
  });
  const token = tokenAcak();
  const id = randomUUID();
  const kini = sekarangIso();
  const kedaluwarsa = tambahMs(
    kini,
    ingatSaya ? LAMA_SESI_INGAT_MS : LAMA_SESI_BIASA_MS,
  );
  await db.execute({
    sql: `INSERT INTO sesi_server (id, token_hash, pengguna_id, email, perangkat, ingat, kedaluwarsa, terakhir)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      hashSha256Hex(token),
      pengguna.id,
      pengguna.email,
      JSON.stringify(info ?? {}),
      ingatSaya ? 1 : 0,
      kedaluwarsa,
      kini,
    ],
  });
  await catatRiwayatLoginServer(db, pengguna, id, ip, info);
  return {
    token,
    sesi: { id, penggunaId: pengguna.id, email: pengguna.email, kedaluwarsa },
  };
}

/** Validasi token sesi (polos) → sesi + pengguna; null bila gugur. */
export async function validasiTokenSesi(
  db: Client,
  token: string,
): Promise<{ sesi: SesiServer; pengguna: Pengguna } | null> {
  if (!token || token.length < 20 || token.length > 200) return null;
  const r = await db.execute({
    sql: "SELECT id, pengguna_id, email, kedaluwarsa, terakhir FROM sesi_server WHERE token_hash = ? AND dicabut = 0 LIMIT 1",
    args: [hashSha256Hex(token)],
  });
  if (r.rows.length === 0) return null;
  const baris = r.rows[0];
  const kedaluwarsa = String(baris.kedaluwarsa ?? "");
  if (!kedaluwarsa || Date.now() > Date.parse(kedaluwarsa)) return null;
  const pengguna = await penggunaDariId(db, String(baris.pengguna_id ?? ""));
  if (!pengguna || !pengguna.aktif) return null;
  // Jejak "terakhir terlihat" — ditulis hemat (maks sekali per menit).
  const terakhir = String(baris.terakhir ?? "");
  if (!terakhir || Date.now() - Date.parse(terakhir) > 60_000) {
    await db.execute({
      sql: "UPDATE sesi_server SET terakhir = ? WHERE id = ?",
      args: [sekarangIso(), String(baris.id)],
    });
  }
  return {
    sesi: {
      id: String(baris.id),
      penggunaId: pengguna.id,
      email: pengguna.email,
      kedaluwarsa,
    },
    pengguna,
  };
}

export async function cabutTokenSesi(db: Client, token: string): Promise<void> {
  if (!token) return;
  await db.execute({
    sql: "UPDATE sesi_server SET dicabut = 1 WHERE token_hash = ?",
    args: [hashSha256Hex(token)],
  });
}

export async function cabutSesiPengguna(
  db: Client,
  penggunaId: string,
  kecualiSesiId?: string,
): Promise<void> {
  if (kecualiSesiId) {
    await db.execute({
      sql: "UPDATE sesi_server SET dicabut = 1 WHERE pengguna_id = ? AND id <> ?",
      args: [penggunaId, kecualiSesiId],
    });
  } else {
    await db.execute({
      sql: "UPDATE sesi_server SET dicabut = 1 WHERE pengguna_id = ?",
      args: [penggunaId],
    });
  }
}

/* ---------- Kode pemulihan server ---------- */

const JUMLAH_KODE_PEMULIHAN = 8;

function buatKodePemulihanMentah(): string {
  // 8 digit angka, ditampilkan ####-#### (pola kode lama aplikasi).
  const buf = randomBytes(4);
  const angka = (buf.readUInt32BE(0) % 90_000_000) + 10_000_000;
  const inti = String(angka);
  return `${inti.slice(0, 4)}-${inti.slice(4)}`;
}

function intiKodePemulihan(kode: string): string {
  return kode.replace(/[^a-z0-9]/gi, "").toUpperCase();
}

/** Buat ulang seluruh kode pemulihan pengguna; kembalikan kode POLOS
    sekali ini saja (server hanya menyimpan hashnya). */
export async function buatUlangKodePemulihan(
  db: Client,
  penggunaId: string,
): Promise<string[]> {
  const daftar: string[] = [];
  await db.execute({
    sql: "DELETE FROM kode_pemulihan_server WHERE pengguna_id = ?",
    args: [penggunaId],
  });
  for (let i = 0; i < JUMLAH_KODE_PEMULIHAN; i++) {
    const kode = buatKodePemulihanMentah();
    daftar.push(kode);
    await db.execute({
      sql: "INSERT INTO kode_pemulihan_server (id, pengguna_id, kode_hash) VALUES (?, ?, ?)",
      args: [randomUUID(), penggunaId, hashSha256Hex(intiKodePemulihan(kode))],
    });
  }
  return daftar;
}

export async function sisaKodePemulihanServer(
  db: Client,
  penggunaId: string,
): Promise<number | null> {
  const total = await db.execute({
    sql: "SELECT COUNT(*) AS n FROM kode_pemulihan_server WHERE pengguna_id = ?",
    args: [penggunaId],
  });
  if (Number(total.rows[0]?.n ?? 0) === 0) return null;
  const sisa = await db.execute({
    sql: "SELECT COUNT(*) AS n FROM kode_pemulihan_server WHERE pengguna_id = ? AND terpakai = 0",
    args: [penggunaId],
  });
  return Number(sisa.rows[0]?.n ?? 0);
}

/** Pakai satu kode pemulihan (sekali pakai): true bila cocok. */
export async function pakaiKodePemulihanServer(
  db: Client,
  penggunaId: string,
  kode: string,
): Promise<boolean> {
  const inti = intiKodePemulihan(kode ?? "");
  if (!inti) return false;
  const r = await db.execute({
    sql: "SELECT id FROM kode_pemulihan_server WHERE pengguna_id = ? AND kode_hash = ? AND terpakai = 0 LIMIT 1",
    args: [penggunaId, hashSha256Hex(inti)],
  });
  if (r.rows.length === 0) return false;
  await db.execute({
    sql: "UPDATE kode_pemulihan_server SET terpakai = 1 WHERE id = ?",
    args: [String(r.rows[0].id)],
  });
  return true;
}

/** Ganti seluruh kode pemulihan dari daftar kode polos (migrasi). */
export async function pasangKodePemulihanDariDaftar(
  db: Client,
  penggunaId: string,
  daftarKode: { kode: string; terpakai: boolean }[],
): Promise<void> {
  await db.execute({
    sql: "DELETE FROM kode_pemulihan_server WHERE pengguna_id = ?",
    args: [penggunaId],
  });
  for (const entri of daftarKode.slice(0, 32)) {
    const inti = intiKodePemulihan(entri.kode ?? "");
    if (!inti) continue;
    await db.execute({
      sql: "INSERT INTO kode_pemulihan_server (id, pengguna_id, kode_hash, terpakai) VALUES (?, ?, ?, ?)",
      args: [randomUUID(), penggunaId, hashSha256Hex(inti), entri.terpakai ? 1 : 0],
    });
  }
}

/* ---------- Alur login server ---------- */

export interface HasilLoginSandi {
  ok: boolean;
  pesan?: string;
  jumlahGagal?: number;
  perluCaptcha?: boolean;
  perluKode?: boolean;
  tokenPending?: string;
  sisaKodePemulihan?: number | null;
  akun?: { email: string; nama: string; peran: string; nip: string };
  token?: string;
  idSesi?: string;
  kedaluwarsa?: string;
}

function akunPublik(p: Pengguna) {
  return { email: p.email, nama: p.nama, peran: p.peran, nip: p.nip };
}

const PESAN_SANDI_SALAH = "NIP/Email atau kata sandi salah.";

export async function prosesLoginSandi(
  db: Client,
  masukan: {
    identitas: string;
    sandi: string;
    ingatSaya: boolean;
    tokenCaptcha?: string;
    ip: string | null;
    info: InfoPerangkatLogin;
  },
): Promise<HasilLoginSandi> {
  await pastikanPenggunaBenih(db);
  const identitas = (masukan.identitas ?? "").trim();
  const kunciGagal = identitas.toLowerCase();
  const kunciIp = masukan.ip ? `ip:${masukan.ip}` : "";

  // CAPTCHA dihormati server: config dari setelan server; hitungan
  // gagal per akun kini di server (bukan peramban lagi). Kegagalan
  // per IP ikut menimbang: alamat yang sering gagal memicu CAPTCHA
  // lebih dini walau berganti-ganti akun.
  const konfig = konfigCaptchaPublikDari(await bacaKonfigCaptcha(db));
  const gagal = await bacaGagal(db, kunciGagal);
  const gagalIp = kunciIp ? await bacaGagal(db, kunciIp) : [];
  const captchaWajib =
    konfig.aktif &&
    (konfig.mode === "selalu" ||
      gagal.length >= AMBANG_GAGAL_CAPTCHA_SERVER ||
      gagalIp.length >= AMBANG_GAGAL_IP_CAPTCHA);
  let captchaLolos = false;
  if (captchaWajib) {
    if (!masukan.tokenCaptcha) {
      return {
        ok: false,
        perluCaptcha: true,
        jumlahGagal: gagal.length,
        pesan: "Selesaikan verifikasi CAPTCHA dulu.",
      };
    }
    const hasil = await verifikasiTokenTurnstile(
      db,
      masukan.tokenCaptcha,
      masukan.ip ?? undefined,
    );
    if (!hasil.sukses) {
      return {
        ok: false,
        perluCaptcha: true,
        jumlahGagal: gagal.length,
        pesan: "Verifikasi CAPTCHA gagal, coba lagi.",
      };
    }
    captchaLolos = true;
  }

  /* Penahan keras per IP: alamat dengan kegagalan >= batas dalam
     jendela berjalan ditolak TANPA memeriksa sandi — kecuali
     CAPTCHA yang sah baru saja lolos pada percobaan ini. Verifikasi
     boneka tetap dijalankan agar waktu respons seragam. */
  if (gagalIp.length >= BATAS_GAGAL_IP_KERAS && !captchaLolos) {
    await verifikasiBoneka(masukan.sandi ?? "");
    return {
      ok: false,
      pesan: PESAN_SANDI_SALAH,
      jumlahGagal: gagal.length,
      perluCaptcha: konfig.aktif ? true : undefined,
    };
  }

  let pengguna = await cariPengguna(db, identitas);
  if (!pengguna) pengguna = await sediakanDariDataset(db, identitas);
  if (!pengguna || !pengguna.aktif || !pengguna.sandiHash) {
    // Anti-timing: identitas tak dikenal membayar verifikasi
    // scrypt penuh yang sama seperti sandi salah pada akun nyata.
    await verifikasiBoneka(masukan.sandi ?? "");
    const jumlah = kunciGagal ? await catatGagalServer(db, kunciGagal) : 0;
    if (kunciIp) await catatGagalServer(db, kunciIp);
    return { ok: false, pesan: PESAN_SANDI_SALAH, jumlahGagal: jumlah };
  }
  const cocok = await verifikasiHashSandi(masukan.sandi ?? "", pengguna.sandiHash);
  if (!cocok) {
    const jumlah = await catatGagalServer(db, kunciGagal);
    const jumlahIp = kunciIp ? await catatGagalServer(db, kunciIp) : 0;
    return {
      ok: false,
      pesan: PESAN_SANDI_SALAH,
      jumlahGagal: jumlah,
      perluCaptcha:
        konfig.aktif &&
        (jumlah >= AMBANG_GAGAL_CAPTCHA_SERVER ||
          jumlahIp >= AMBANG_GAGAL_IP_CAPTCHA)
          ? true
          : undefined,
    };
  }
  if (kunciGagal) await kosongkanGagalServer(db, kunciGagal);

  /* Sinkron Peran Akun dataset sesudah sandi terbukti: akun server
     yang masih guru tetapi record datasetnya kini Peran Akun admin
     dinaikkan menjadi admin (switch mode + akses Admin Sekolah).
     Hanya naik, tidak pernah turun di jalur ini. */
  if (pengguna.peran === "guru") {
    const tersinkron = await sediakanDariDataset(db, pengguna.email);
    if (tersinkron) pengguna = tersinkron;
  }

  // Aturan final user: langkah kode HANYA bila TOTP aktif sungguhan
  // (secret terkonfirmasi). Selain itu langsung terbitkan sesi.
  if (pengguna.totpAktif && pengguna.totpSecret) {
    const tokenPending = tokenAcak();
    const kini = sekarangIso();
    await db.execute({
      sql: `INSERT INTO tantangan_login (id, token_hash, pengguna_id, payload, percobaan, kedaluwarsa)
            VALUES (?, ?, ?, ?, 0, ?)`,
      args: [
        randomUUID(),
        hashSha256Hex(tokenPending),
        pengguna.id,
        JSON.stringify({ ingatSaya: masukan.ingatSaya, info: masukan.info ?? {} }),
        tambahMs(kini, 5 * 60 * 1000),
      ],
    });
    return {
      ok: true,
      perluKode: true,
      tokenPending,
      sisaKodePemulihan: await sisaKodePemulihanServer(db, pengguna.id),
      akun: akunPublik(pengguna),
    };
  }

  const { token, sesi } = await terbitkanSesi(
    db,
    pengguna,
    masukan.ingatSaya,
    masukan.info,
    masukan.ip,
  );
  return {
    ok: true,
    akun: akunPublik(pengguna),
    token,
    idSesi: sesi.id,
    kedaluwarsa: sesi.kedaluwarsa,
  };
}

/* ---------- Pengajuan lupa sandi PUBLIK (halaman masuk) ----------
   Endpoint publik POST /api/db/auth/lupa-sandi: record DITAMBAH ke
   domain lupa-sandi di server (bukan replace-all — jalur domain
   biasa mensyaratkan sesi dan sejak pengerasan ini GET/POST domain
   lupa-sandi khusus admin). Pemanggil TIDAK pernah tahu hasilnya:
   route selalu menjawab generik ok:true — keberadaan akun, status
   antrean, dedupe, dan penahanan tidak bocor. Dedupe: satu
   pengajuan "menunggu" per email. Penahan: maks BATAS_LUPA_PER_IP
   pengajuan per IP per jendela gagal (15 menit) dicatat pada tabel
   login_gagal dengan kunci "ip-lupa:<ip>"; kelebihan pengajuan
   dibuang diam-diam dengan jawaban yang sama. */
export const BATAS_LUPA_PER_IP = 5;

export async function prosesLupaSandiPublik(
  db: Client,
  emailMentah: string,
  ip: string | null,
): Promise<{ ok: true }> {
  const email = (emailMentah ?? "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: true };
  const kunciIp = ip ? `ip-lupa:${ip}` : "";
  if (kunciIp) {
    const sudah = await bacaGagal(db, kunciIp);
    if (sudah.length >= BATAS_LUPA_PER_IP) return { ok: true };
    await catatGagalServer(db, kunciIp);
  }
  // Email karangan tidak membuat antrean/notifikasi/push; jawaban
  // publik tetap generik. Akun sah = pengguna server atau dataset guru.
  try {
    const adaPengguna = await db.execute({
      sql: "SELECT 1 FROM pengguna WHERE lower(email) = ? LIMIT 1",
      args: [email],
    });
    if (adaPengguna.rows.length === 0) {
      const defGuru = DEFINISI_DOMAIN["guru"];
      const guruItems = (await bacaDomain(db, defGuru)) as Record<string, unknown>[];
      const adaDataset = guruItems.some(
        (it) => typeof it.email === "string" && it.email.toLowerCase() === email,
      );
      if (!adaDataset) return { ok: true };
    }
  } catch {
    return { ok: true };
  }
  const def = DEFINISI_DOMAIN["lupa-sandi"];
  const items = (await bacaDomain(db, def)) as Record<string, unknown>[];
  const sudahMenunggu = items.some(
    (p) =>
      typeof p.email === "string" &&
      p.email.toLowerCase() === email &&
      p.status === "menunggu",
  );
  if (!sudahMenunggu) {
    const pada = new Date().toISOString();
    items.push({ id: `${email}|${pada}`, email, pada, status: "menunggu" });
    await gantiDomain(db, def, items);
    // Beri tahu Admin Sekolah (saluran Admin) — sekali per antrean
    // menunggu email ini; respons publik tetap generik.
    try {
      const defNotif = DEFINISI_DOMAIN["notifikasi"];
      const notif = (await bacaDomain(db, defNotif)) as Record<string, unknown>[];
      const kunciEntitas = `lupa-sandi:${email}`;
      const sudahAda = notif.some(
        (n) => n.kunciEntitas === kunciEntitas && !n.selesaiPada,
      );
      if (!sudahAda) {
        notif.unshift({
          id: `notif-lupa-sandi-${Date.parse(pada)}`,
          target: { tipe: "peran", peran: "admin" },
          jenis: "sandi",
          judul: "Pengajuan lupa kata sandi",
          isi: `${email} mengajukan lupa kata sandi dan menunggu keputusan Admin Sekolah.`,
          pada,
          dibacaOleh: [],
          saluran: "admin",
          kategori: "sandi-data",
          peristiwa: "lupa-sandi",
          tautan: "/admin/pengajuan-sandi",
          kunciEntitas,
        });
        await gantiDomain(db, defNotif, notif.slice(0, 200));
        // Push FCM ke perangkat Admin Sekolah (diam bila Service
        // Account belum diunggah — tidak pernah melempar).
        await kirimPushNotifikasiBaru(db, [
          notif[0] as unknown as ItemNotif,
        ]);
      }
    } catch {
      /* notifikasi gagal tidak mengubah jawaban generik publik */
    }
    await naikkanVersiDomain(db, "lupa-sandi", "notifikasi");
  }
  return { ok: true };
}

export interface HasilVerifikasiKode {
  ok: boolean;
  pesan?: string;
  sisaPercobaan?: number;
  akun?: { email: string; nama: string; peran: string; nip: string };
  token?: string;
  idSesi?: string;
  kedaluwarsa?: string;
  /** Sisa kode pemulihan sesudah pemakaian (bila jalur pemulihan). */
  sisaKodePemulihan?: number | null;
}

const MAKS_PERCOBAAN_TANTANGAN = 5;

export async function prosesVerifikasiKode(
  db: Client,
  masukan: {
    tokenPending: string;
    kode?: string;
    kodePemulihan?: string;
    ip: string | null;
  },
): Promise<HasilVerifikasiKode> {
  if (!masukan.tokenPending) {
    return { ok: false, pesan: "Sesi verifikasi tidak ditemukan. Masukkan kata sandi lagi." };
  }
  const r = await db.execute({
    sql: "SELECT id, pengguna_id, payload, percobaan, kedaluwarsa FROM tantangan_login WHERE token_hash = ? LIMIT 1",
    args: [hashSha256Hex(masukan.tokenPending)],
  });
  if (r.rows.length === 0) {
    return { ok: false, pesan: "Sesi verifikasi tidak ditemukan. Masukkan kata sandi lagi." };
  }
  const baris = r.rows[0];
  const idTantangan = String(baris.id);
  const kedaluwarsa = String(baris.kedaluwarsa ?? "");
  if (!kedaluwarsa || Date.now() > Date.parse(kedaluwarsa)) {
    await db.execute({ sql: "DELETE FROM tantangan_login WHERE id = ?", args: [idTantangan] });
    return { ok: false, pesan: "Sesi verifikasi kedaluwarsa. Masukkan kata sandi lagi." };
  }
  const pengguna = await penggunaDariId(db, String(baris.pengguna_id ?? ""));
  if (!pengguna || !pengguna.aktif) {
    await db.execute({ sql: "DELETE FROM tantangan_login WHERE id = ?", args: [idTantangan] });
    return { ok: false, pesan: "Akun tidak ditemukan. Masukkan kata sandi lagi." };
  }

  let lolos = false;
  let lewatPemulihan = false;
  if (masukan.kodePemulihan) {
    lolos = await pakaiKodePemulihanServer(db, pengguna.id, masukan.kodePemulihan);
    lewatPemulihan = lolos;
  } else if (masukan.kode) {
    lolos =
      pengguna.totpAktif &&
      !!pengguna.totpSecret &&
      verifikasiTotpServer(pengguna.totpSecret, masukan.kode);
  }

  if (!lolos) {
    const percobaan = Number(baris.percobaan ?? 0) + 1;
    if (percobaan >= MAKS_PERCOBAAN_TANTANGAN) {
      await db.execute({ sql: "DELETE FROM tantangan_login WHERE id = ?", args: [idTantangan] });
      return {
        ok: false,
        sisaPercobaan: 0,
        pesan: "Terlalu banyak kode verifikasi yang salah. Masukkan kata sandi lagi untuk meminta kode baru.",
      };
    }
    await db.execute({
      sql: "UPDATE tantangan_login SET percobaan = ? WHERE id = ?",
      args: [percobaan, idTantangan],
    });
    return {
      ok: false,
      sisaPercobaan: MAKS_PERCOBAAN_TANTANGAN - percobaan,
      pesan: lewatPemulihan
        ? "Kode pemulihan salah, coba lagi."
        : "Kode autentikator salah, coba lagi.",
    };
  }

  await db.execute({ sql: "DELETE FROM tantangan_login WHERE id = ?", args: [idTantangan] });
  let payload: { ingatSaya?: boolean; info?: InfoPerangkatLogin } = {};
  try {
    payload = JSON.parse(String(baris.payload ?? "{}")) as typeof payload;
  } catch {
    payload = {};
  }
  const { token, sesi } = await terbitkanSesi(
    db,
    pengguna,
    payload.ingatSaya === true,
    payload.info ?? {},
    masukan.ip,
  );
  return {
    ok: true,
    akun: akunPublik(pengguna),
    token,
    idSesi: sesi.id,
    kedaluwarsa: sesi.kedaluwarsa,
    sisaKodePemulihan: lewatPemulihan
      ? await sisaKodePemulihanServer(db, pengguna.id)
      : undefined,
  };
}

/* ---------- Sandi: ubah / atur / verifikasi ---------- */

/** Ubah hash sandi pengguna + cabut sesi-sesinya (kecuali yang diberi). */
export async function aturSandiPengguna(
  db: Client,
  pengguna: Pengguna,
  sandiBaru: string,
  kecualiSesiId?: string,
): Promise<void> {
  await db.execute({
    sql: "UPDATE pengguna SET sandi_hash = ?, diubah_pada = datetime('now') WHERE id = ?",
    args: [await hashSandi(sandiBaru), pengguna.id],
  });
  await cabutSesiPengguna(db, pengguna.id, kecualiSesiId);
  // Tantangan login yang menggantung untuk akun ini ikut gugur.
  await db.execute({
    sql: "DELETE FROM tantangan_login WHERE pengguna_id = ?",
    args: [pengguna.id],
  });
}

export async function verifikasiSandiPengguna(
  db: Client,
  pengguna: Pengguna,
  sandi: string,
): Promise<boolean> {
  if (!pengguna.sandiHash) return false;
  return verifikasiHashSandi(sandi ?? "", pengguna.sandiHash);
}

/** Verifikasi sandi aksi keamanan: sandi akun sendiri ATAU wajah
    pasangannya (keadaan bersama satu orang — semantik lama
    verifikasiSandiBerjalan(terimaPasangan)). */
export async function verifikasiSandiAksiKeamanan(
  db: Client,
  pengguna: Pengguna,
  sandi: string,
): Promise<boolean> {
  if (await verifikasiSandiPengguna(db, pengguna, sandi)) return true;
  const pasangan = emailPasangan(pengguna.email);
  if (pasangan) {
    const akunPasangan = await penggunaDariEmail(db, pasangan);
    if (akunPasangan && (await verifikasiSandiPengguna(db, akunPasangan, sandi))) {
      return true;
    }
  }
  return false;
}

/* ---------- TOTP: penyiapan / nonaktif (server) ---------- */

export async function mulaiPenyiapanTotp(
  db: Client,
  pengguna: Pengguna,
): Promise<{ secret: string; uri: string }> {
  const secret = buatSecretTotpServer();
  const sasaran = [pengguna];
  const pasanganEmail = emailPasangan(pengguna.email);
  if (pasanganEmail) {
    const p = await penggunaDariEmail(db, pasanganEmail);
    if (p) sasaran.push(p);
  }
  for (const t of sasaran) {
    await db.execute({
      sql: "UPDATE pengguna SET totp_calon = ?, diubah_pada = datetime('now') WHERE id = ?",
      args: [secret, t.id],
    });
  }
  return { secret, uri: uriOtpauthServer(pengguna.email, secret) };
}

/** Konfirmasi kode pertama → TOTP aktif; kembalikan kode pemulihan
    polos (dibuat server) sekali tampil. */
export async function konfirmasiPenyiapanTotp(
  db: Client,
  pengguna: Pengguna,
  kode: string,
): Promise<{ ok: boolean; pesan?: string; kodePemulihan?: string[] }> {
  const segar = (await penggunaDariId(db, pengguna.id)) ?? pengguna;
  if (!segar.totpCalon) {
    return { ok: false, pesan: "Belum ada penyiapan yang berjalan. Mulai penyiapan dulu." };
  }
  if (!verifikasiTotpServer(segar.totpCalon, kode)) {
    return { ok: false, pesan: "Kode autentikator salah, coba lagi." };
  }
  await tulisKeadaanTotp(db, segar, {
    secret: segar.totpCalon,
    calon: "",
    aktif: true,
    sejak: sekarangIso(),
  });
  const kodePemulihan = await buatUlangKodePemulihan(db, segar.id);
  // Wajah pasangan berbagi keadaan TOTP — kode pemulihannya adalah
  // himpunan yang sama; cerminkan hash ke baris pasangan.
  const pasanganEmail = emailPasangan(segar.email);
  if (pasanganEmail) {
    const p = await penggunaDariEmail(db, pasanganEmail);
    if (p) {
      await db.execute({
        sql: "DELETE FROM kode_pemulihan_server WHERE pengguna_id = ?",
        args: [p.id],
      });
      for (const kode of kodePemulihan) {
        await db.execute({
          sql: "INSERT INTO kode_pemulihan_server (id, pengguna_id, kode_hash) VALUES (?, ?, ?)",
          args: [randomUUID(), p.id, hashSha256Hex(intiKodePemulihan(kode))],
        });
      }
    }
  }
  return { ok: true, kodePemulihan };
}

export async function batalkanPenyiapanTotp(db: Client, pengguna: Pengguna): Promise<void> {
  const sasaran = [pengguna.email];
  const pasangan = emailPasangan(pengguna.email);
  if (pasangan) sasaran.push(pasangan);
  for (const email of sasaran) {
    await db.execute({
      sql: "UPDATE pengguna SET totp_calon = '', diubah_pada = datetime('now') WHERE email = ?",
      args: [email],
    });
  }
}

export async function nonaktifkanTotpServer(
  db: Client,
  pengguna: Pengguna,
): Promise<void> {
  await tulisKeadaanTotp(db, pengguna, {
    secret: "",
    calon: "",
    aktif: false,
    sejak: "",
  });
  await db.execute({
    sql: "DELETE FROM kode_pemulihan_server WHERE pengguna_id = ?",
    args: [pengguna.id],
  });
  const pasanganEmail = emailPasangan(pengguna.email);
  if (pasanganEmail) {
    const p = await penggunaDariEmail(db, pasanganEmail);
    if (p) {
      await db.execute({
        sql: "DELETE FROM kode_pemulihan_server WHERE pengguna_id = ?",
        args: [p.id],
      });
    }
  }
}

/* ---------- Migrasi kredensial lokal → server ---------- */

export interface MasukanMigrasi {
  email: string;
  sandiBukti: string;
  sandiBaru?: string;
  emailBaru?: string;
  totp?: { secret: string; aktif: boolean; sejak: string } | null;
  kodePemulihan?: { kode: string; terpakai: boolean }[];
}

export interface HasilMigrasi {
  ok: boolean;
  pesan?: string;
  diterapkan?: { sandi: boolean; email: boolean; totp: boolean; kode: boolean };
}

/**
 * Unggahan migrasi TERBUKTI-AMAN: perubahan hanya diterapkan bila
 * `sandiBukti` cocok dengan sandi yang dikenal server saat ini
 * (benih/dataset) — persis pembuktian alur ubah sandi biasa. Tanpa
 * sesi: bukti sandi adalah gerbangnya.
 */
export async function migrasikanKredensial(
  db: Client,
  masukan: MasukanMigrasi,
): Promise<HasilMigrasi> {
  await pastikanPenggunaBenih(db);
  let pengguna = await penggunaDariEmail(db, masukan.email ?? "");
  if (!pengguna) pengguna = await sediakanDariDataset(db, masukan.email ?? "");
  if (!pengguna || !pengguna.aktif) {
    return { ok: false, pesan: "Akun tidak ditemukan." };
  }
  const buktiCocok = await verifikasiSandiPengguna(db, pengguna, masukan.sandiBukti ?? "");
  if (!buktiCocok) {
    return { ok: false, pesan: "Pembuktian sandi saat ini tidak cocok." };
  }
  /* Migrasi hanya SEKALI per akun. Tanpa gerbang ini, siapa pun yang
     tahu sandi (tanpa kode TOTP) bisa memanggil endpoint ini untuk
     menonaktifkan TOTP, mengganti kode pemulihan, sandi, dan email
     — membatalkan 2FA sepenuhnya. Akun yang sudah termigrasi atau
     sudah ber-TOTP aktif di server tidak pernah diubah jalur ini. */
  if (pengguna.migrasiPada) {
    return { ok: false, pesan: "Migrasi kredensial akun ini sudah selesai." };
  }
  const diterapkan = { sandi: false, email: false, totp: false, kode: false };

  if (
    masukan.totp &&
    typeof masukan.totp.secret === "string" &&
    masukan.totp.secret &&
    !pengguna.totpAktif
  ) {
    await tulisKeadaanTotp(db, pengguna, {
      secret: masukan.totp.secret,
      calon: "",
      aktif: masukan.totp.aktif === true,
      sejak: typeof masukan.totp.sejak === "string" ? masukan.totp.sejak : "",
    });
    diterapkan.totp = true;
  }
  if (
    Array.isArray(masukan.kodePemulihan) &&
    masukan.kodePemulihan.length > 0 &&
    (await sisaKodePemulihanServer(db, pengguna.id)) === 0
  ) {
    await pasangKodePemulihanDariDaftar(db, pengguna.id, masukan.kodePemulihan);
    const pasanganEmail = emailPasangan(pengguna.email);
    if (pasanganEmail) {
      const p = await penggunaDariEmail(db, pasanganEmail);
      if (p) await pasangKodePemulihanDariDaftar(db, p.id, masukan.kodePemulihan);
    }
    diterapkan.kode = true;
  }
  if (typeof masukan.sandiBaru === "string" && masukan.sandiBaru) {
    await aturSandiPengguna(db, pengguna, masukan.sandiBaru);
    diterapkan.sandi = true;
  }
  if (
    typeof masukan.emailBaru === "string" &&
    masukan.emailBaru.trim() &&
    masukan.emailBaru.trim().toLowerCase() !== pengguna.email
  ) {
    const emailBaru = masukan.emailBaru.trim().toLowerCase();
    const tabrakan = await penggunaDariEmail(db, emailBaru);
    if (!tabrakan) {
      await db.execute({
        sql: "UPDATE pengguna SET email = ?, diubah_pada = datetime('now') WHERE id = ?",
        args: [emailBaru, pengguna.id],
      });
      diterapkan.email = true;
    }
  }
  await db.execute({
    sql: "UPDATE pengguna SET migrasi_pada = ?, diubah_pada = datetime('now') WHERE id = ?",
    args: [sekarangIso(), pengguna.id],
  });
  return { ok: true, diterapkan };
}

/* ---------- Pengguna oleh admin (Kelola Admin / atur sandi) ---------- */

/** Buat pengguna baru atau perbarui peran pengguna yang ada
    (dipakai Kelola Admin). Sandi hanya dipasang saat pembuatan /
    bila diberikan eksplisit. */
export async function buatAtauPerbaruiPengguna(
  db: Client,
  data: { email: string; nama: string; peran: string; sandi?: string },
): Promise<Pengguna> {
  await pastikanPenggunaBenih(db);
  const ada = await penggunaDariEmail(db, data.email);
  if (ada) {
    await db.execute({
      sql: "UPDATE pengguna SET nama = ?, peran = ?, aktif = 1, diubah_pada = datetime('now') WHERE id = ?",
      args: [data.nama || ada.nama, data.peran, ada.id],
    });
    if (data.sandi) await aturSandiPengguna(db, ada, data.sandi);
    return (await penggunaDariId(db, ada.id)) as Pengguna;
  }
  return sisipPengguna(db, {
    email: data.email,
    nama: data.nama || data.email,
    peran: data.peran,
    sandiHash: await hashSandi(data.sandi ?? ""),
  });
}

/* ---------- Generasi data (invalidasi penanda tarik klien) ---------- */

export async function bacaGenerasiData(db: Client): Promise<number> {
  try {
    const r = await db.execute("SELECT nilai FROM _meta WHERE kunci = 'generasi_data'");
    const n = Number(r.rows[0]?.nilai ?? 1);
    return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
  } catch {
    return 1;
  }
}

export async function naikkanGenerasiData(db: Client): Promise<number> {
  const berikut = (await bacaGenerasiData(db)) + 1;
  await db.execute({
    sql: "INSERT OR REPLACE INTO _meta (kunci, nilai) VALUES ('generasi_data', ?)",
    args: [String(berikut)],
  });
  return berikut;
}

/** Sesudah pulihkan: semua sesi tercabut + generasi naik. */
export async function sesudahPulihkanDb(db: Client): Promise<void> {
  await db.execute("DELETE FROM sesi_server");
  await db.execute("DELETE FROM tantangan_login");
  await naikkanGenerasiData(db);
}

/** Reset Total Tahap B: pertahankan HANYA pengguna pemilik yang
    bertindak + sesinya; pengguna & sesi lain terhapus. */
export async function bersihkanAuthUntukResetTotal(
  db: Client,
  penggunaJagaId: string,
  sesiJagaId: string,
): Promise<void> {
  await db.execute({
    sql: "DELETE FROM kode_pemulihan_server WHERE pengguna_id <> ?",
    args: [penggunaJagaId],
  });
  await db.execute({
    sql: "DELETE FROM pengguna WHERE id <> ?",
    args: [penggunaJagaId],
  });
  await db.execute({
    sql: "DELETE FROM sesi_server WHERE id <> ?",
    args: [sesiJagaId],
  });
  await db.execute("DELETE FROM tantangan_login");
  await db.execute("DELETE FROM login_gagal");
  await naikkanGenerasiData(db);
}
