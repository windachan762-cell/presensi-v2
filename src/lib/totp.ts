/* TOTP SUNGGUHAN (RFC 6238) untuk 2FA Presensi V2.

   Sebelumnya "2FA" hanya saklar + kode contoh tetap 123456 — user
   melaporkan (2026-12-10) mengaktifkan 2FA langsung aktif tanpa
   kode QR/kunci penyiapan apa pun. Lib ini membangun pendaftaran
   autentikator yang sebenarnya:

   - Secret Base32 acak (≥20 byte, crypto.getRandomValues) per akun.
   - URI otpauth:// untuk kode QR + kunci manual.
   - Verifikasi kode 6 digit HMAC-SHA1 jendela ±1 langkah (30 dtk).

   SHA-1 + HMAC ditulis murni (tanpa dependensi & tanpa WebCrypto
   asinkron) agar seluruh logika sinkron dan bisa diuji langsung
   dengan Node memakai vektor uji resmi RFC 6238.

   PENYIMPANAN tahap ini: peta per akun di localStorage
   "presensi-v2:totp" (pola yang sama seperti lib/kode-pemulihan).
   Secret berpindah ke server pada tahap auth server nanti — selama
   tahap ini secret hanya hidup di peramban perangkat.

   KEADAAN 2FA KINI PER AKUN (perbaikan bug akun baru, 2026-12-10):
   dulu kewajiban kode saat login dibaca dari SAKLAR GLOBAL lama
   (lib/pengaturan KUNCI_2FA — satu kunci untuk semua akun, bawaan
   bahkan "aktif"), sehingga akun guru BARU yang belum pernah
   mengaktifkan 2FA ikut dituntut kode saat masuk. Sekarang keadaan
   {aktif, secret terkonfirmasi, sejak} hidup di catatan akun itu
   sendiri di peta ini, dikunci per ORANG seperti foto/kontak:
   pasangan pemilik↔guru bawaan berbagi satu catatan (satu orang),
   staf sendiri, setiap guru dataset sendiri.

   ATURAN FINAL LOGIN (perintah user 2026-12-10, menggantikan aturan
   tiga-keadaan sebelumnya): halaman kode verifikasi HANYA muncul
   bila akun berstatus AKTIF SUNGGUHAN = penyiapan autentikator
   selesai (secret TOTP terkonfirmasi). Semua keadaan lain — belum
   pernah mengaktifkan, sudah dinonaktifkan, maupun warisan "saklar
   lama menyala tetapi penyiapan tidak pernah selesai" — masuk
   LANGSUNG sesudah sandi tanpa halaman kode sama sekali. Jalur kode
   bawaan 123456 untuk akun tanpa secret PENSIUN: tidak ada lagi
   kode bawaan yang diterima di mana pun. Nilai saklar global lama
   kini hanya dibaca untuk MENGENALI keadaan warisan itu di kartu
   Keamanan (ditampilkan sebagai tidak aktif + tawaran penyiapan) —
   ia tidak pernah lagi memutuskan tuntutan kode. */

import { KUNCI_2FA } from "./pengaturan";
import {
  AKUN_ADMIN,
  AKUN_ADMIN_BIASA,
  AKUN_DUMMY,
  akunEfektif,
  akunPasangan,
  type AkunDummy,
} from "./dummy";

export const KUNCI_TOTP = "presensi-v2:totp";
export const ISSUER_TOTP = "Presensi YPP Iqomatur Risalah";
const LANGKAH_DETIK = 30;
const DIGIT_KODE = 6;
/** Jendela toleransi verifikasi: ±1 langkah dari langkah berjalan. */
export const JENDELA_TOTP = 1;

/** Status 2FA final per akun: "aktif" HANYA bila penyiapan
    autentikator selesai (secret terkonfirmasi); selain itu
    "nonaktif". Keadaan antara (saklar menyala / penyiapan dimulai
    tetapi belum selesai) BUKAN status tersendiri — ia dilaporkan
    terpisah oleh penyiapan2FABelumSelesai() untuk tampilan kartu
    Keamanan, dan tidak pernah menuntut kode saat login. */
export type Status2FAAkun = "aktif" | "nonaktif";

export interface CatatanTotp {
  /** Keadaan saklar 2FA akun ini sendiri (eksplisit). Tidak ada
      (undefined) = belum pernah diatur → bawaan migrasi berlaku
      (hanya akun dummy yang mewarisi saklar global lama). */
  aktif?: boolean;
  /** Secret terkonfirmasi — satu-satunya yang berlaku untuk login. */
  secret?: string;
  /** Secret pendaftaran yang belum dikonfirmasi kode pertama. */
  tertunda?: string;
  /** ISO waktu penyiapan selesai (secret dikonfirmasi). */
  disiapkanPada?: string;
}

export interface PenyimpananTotp {
  getItem(kunci: string): string | null;
  setItem(kunci: string, nilai: string): void;
}

/* ================= SHA-1 + HMAC murni (FIPS 180-1 / RFC 2104) ===== */

function putarKiri(x: number, n: number): number {
  return (x << n) | (x >>> (32 - n));
}

/** SHA-1 atas byte masukan → 20 byte ringkasan. Diekspor untuk uji. */
export function hitungSha1(pesan: Uint8Array): Uint8Array {
  const ml = pesan.length;
  const total = Math.ceil((ml + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(pesan);
  buf[ml] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor(ml / 0x20000000), false);
  dv.setUint32(total - 4, (ml * 8) >>> 0, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;
  const w = new Int32Array(80);

  for (let blok = 0; blok < total; blok += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(blok + i * 4, false);
    for (let i = 16; i < 80; i++) {
      w[i] = putarKiri(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    for (let i = 0; i < 80; i++) {
      let f: number;
      let k: number;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const tmp = (putarKiri(a, 5) + f + e + k + w[i]) | 0;
      e = d;
      d = c;
      c = putarKiri(b, 30);
      b = a;
      a = tmp;
    }
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
  }

  const hasil = new Uint8Array(20);
  const keluar = new DataView(hasil.buffer);
  keluar.setInt32(0, h0, false);
  keluar.setInt32(4, h1, false);
  keluar.setInt32(8, h2, false);
  keluar.setInt32(12, h3, false);
  keluar.setInt32(16, h4, false);
  return hasil;
}

/** HMAC-SHA1 (blok 64 byte). Diekspor untuk uji. */
export function hitungHmacSha1(
  kunci: Uint8Array,
  pesan: Uint8Array,
): Uint8Array {
  let k = kunci;
  if (k.length > 64) k = hitungSha1(k);
  const dalam = new Uint8Array(64 + pesan.length);
  const luarKepala = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    const kb = i < k.length ? k[i] : 0;
    dalam[i] = kb ^ 0x36;
    luarKepala[i] = kb ^ 0x5c;
  }
  dalam.set(pesan, 64);
  const ringkasanDalam = hitungSha1(dalam);
  const luar = new Uint8Array(64 + ringkasanDalam.length);
  luar.set(luarKepala, 0);
  luar.set(ringkasanDalam, 64);
  return hitungSha1(luar);
}

/* ================= Base32 (RFC 4648, tanpa padding) =============== */

const ALFABET_BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function kodekanBase32(bytes: Uint8Array): string {
  let hasil = "";
  let buffer = 0;
  let bits = 0;
  for (let idx = 0; idx < bytes.length; idx++) {
    const b = bytes[idx];
    buffer = (buffer << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      hasil += ALFABET_BASE32[(buffer >>> bits) & 31];
    }
    buffer &= (1 << bits) - 1;
  }
  if (bits > 0) hasil += ALFABET_BASE32[(buffer << (5 - bits)) & 31];
  return hasil;
}

/** Dekode Base32 — toleran spasi, tanda "=", dan huruf kecil. */
export function dekodeBase32(teks: string): Uint8Array {
  const bersih = teks.replace(/[\s=]/g, "").toUpperCase();
  const hasil: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of bersih) {
    const v = ALFABET_BASE32.indexOf(ch);
    if (v < 0) continue;
    buffer = (buffer << 5) | v;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      hasil.push((buffer >>> bits) & 0xff);
      buffer &= (1 << bits) - 1;
    }
  }
  return new Uint8Array(hasil);
}

/** Tampilan kunci manual: kelompok 4 huruf dipisah spasi. */
export function kelompokkanSecret(secret: string): string {
  return secret.replace(/(.{4})/g, "$1 ").trim();
}

/* ================= Inti TOTP (RFC 6238) =========================== */

/** Secret baru: 20 byte acak aman → 32 karakter Base32. */
export function buatSecretTotp(): string {
  const bytes = new Uint8Array(20);
  try {
    globalThis.crypto.getRandomValues(bytes);
  } catch {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return kodekanBase32(bytes);
}

function kodePadaLangkah(
  secretBytes: Uint8Array,
  langkah: number,
  digit: number,
): string {
  const pesan = new Uint8Array(8);
  const dv = new DataView(pesan.buffer);
  dv.setUint32(0, Math.floor(langkah / 0x100000000), false);
  dv.setUint32(4, langkah >>> 0, false);
  const hash = hitungHmacSha1(secretBytes, pesan);
  const offset = hash[hash.length - 1] & 0x0f;
  const biner =
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);
  return String(biner % 10 ** digit).padStart(digit, "0");
}

/** Kode TOTP untuk satu waktu (milidetik epoch). `digit` bawaan 6;
    8 dipakai vektor uji resmi RFC 6238. */
export function hitungTotp(
  secretBase32: string,
  waktuMs: number,
  digit: number = DIGIT_KODE,
): string {
  const langkah = Math.floor(waktuMs / 1000 / LANGKAH_DETIK);
  return kodePadaLangkah(dekodeBase32(secretBase32), langkah, digit);
}

/**
 * Verifikasi kode terhadap secret: diterima bila cocok dengan kode
 * langkah berjalan atau ±`jendela` langkah di sekitarnya (toleransi
 * jam perangkat & waktu mengetik). Masukan dibersihkan dari non-digit.
 */
export function verifikasiTotp(
  secretBase32: string,
  kode: string,
  waktuMs: number,
  jendela: number = JENDELA_TOTP,
): boolean {
  const target = kode.replace(/\D/g, "");
  if (target.length !== DIGIT_KODE) return false;
  const secretBytes = dekodeBase32(secretBase32);
  if (secretBytes.length === 0) return false;
  const langkah = Math.floor(waktuMs / 1000 / LANGKAH_DETIK);
  for (let geser = -jendela; geser <= jendela; geser++) {
    if (kodePadaLangkah(secretBytes, langkah + geser, DIGIT_KODE) === target) {
      return true;
    }
  }
  return false;
}

/** URI otpauth:// untuk kode QR & aplikasi autentikator. */
export function uriOtpauth(email: string, secret: string): string {
  const label = encodeURIComponent(`${ISSUER_TOTP}:${email}`);
  const params = new URLSearchParams({
    secret,
    issuer: ISSUER_TOTP,
    algorithm: "SHA1",
    digits: String(DIGIT_KODE),
    period: String(LANGKAH_DETIK),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

/* ================= Lapisan penyimpanan per akun =================== */

function penyimpananBrowser(): PenyimpananTotp | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function catatanSehat(data: unknown): CatatanTotp | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const catatan: CatatanTotp = {};
  if (typeof d.aktif === "boolean") catatan.aktif = d.aktif;
  if (typeof d.secret === "string" && d.secret) catatan.secret = d.secret;
  if (typeof d.tertunda === "string" && d.tertunda) {
    catatan.tertunda = d.tertunda;
  }
  if (typeof d.disiapkanPada === "string" && d.disiapkanPada) {
    catatan.disiapkanPada = d.disiapkanPada;
  }
  return catatan.aktif !== undefined || catatan.secret || catatan.tertunda
    ? catatan
    : null;
}

function bacaPeta(simpan: PenyimpananTotp): Record<string, CatatanTotp> {
  try {
    const mentah = simpan.getItem(KUNCI_TOTP);
    if (!mentah) return {};
    const data = JSON.parse(mentah) as Record<string, unknown>;
    const peta: Record<string, CatatanTotp> = {};
    for (const [email, nilai] of Object.entries(data ?? {})) {
      const sehat = catatanSehat(nilai);
      if (sehat) peta[email] = sehat;
    }
    return peta;
  } catch {
    return {};
  }
}

function tulisPeta(
  simpan: PenyimpananTotp,
  peta: Record<string, CatatanTotp>,
): void {
  try {
    simpan.setItem(KUNCI_TOTP, JSON.stringify(peta));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

/* ---------- Resolusi kunci per ORANG (pola foto/kontak) ----------
   Catatan disimpan di bawah identitas ORANG pemilik akun: emailAsli
   akun, dengan wajah pemilik dipetakan ke email guru dummy (satu
   orang dua wajah). Catatan lama yang tersimpan di bawah email wajah
   mentah (mis. email admin) diadopsi saat dibaca dan dipindahkan ke
   kunci orang pada penulisan berikutnya. */

function akunDariEmail(email: string): AkunDummy | null {
  try {
    return (
      akunEfektif().find(
        (a) => a.email.trim().toLowerCase() === email.trim().toLowerCase(),
      ) ?? null
    );
  } catch {
    return null;
  }
}

/** Kunci peta untuk orang pemilik email ini. */
export function kunciTotpOrang(email: string): string {
  const akun = akunDariEmail(email);
  const emailAsli = akun?.emailAsli ?? email;
  const id =
    emailAsli.trim().toLowerCase() === AKUN_ADMIN.email.toLowerCase()
      ? AKUN_DUMMY.email
      : emailAsli;
  return id.trim().toLowerCase();
}

/** Semua kunci kandidat untuk orang ini, urut prioritas: kunci orang,
    emailAsli, email efektif, email mentah masukan (warisan) — plus
    email wajah pasangan dua-wajah, karena catatan lama bisa
    tersimpan di bawah email wajah sebelah (mis. penyiapan dilakukan
    dari mode admin sebelum kunci per orang ada). */
function kandidatKunci(email: string): string[] {
  const akun = akunDariEmail(email);
  const hasil: string[] = [];
  const tambah = (e?: string | null) => {
    if (!e) return;
    const k = e.trim().toLowerCase();
    if (k && !hasil.includes(k)) hasil.push(k);
  };
  tambah(kunciTotpOrang(email));
  tambah(akun?.emailAsli);
  tambah(akun?.email);
  tambah(email);
  if (akun) {
    const pasangan = akunPasangan(akun);
    tambah(pasangan?.emailAsli);
    tambah(pasangan?.email);
  }
  return hasil;
}

function bacaCatatanDariPeta(
  peta: Record<string, CatatanTotp>,
  email: string,
): CatatanTotp | null {
  for (const kunci of kandidatKunci(email)) {
    if (peta[kunci]) return peta[kunci];
  }
  return null;
}

/** Tulis catatan di bawah kunci orang; kunci warisan wajah lain untuk
    orang yang sama dibersihkan agar tidak ada catatan bayangan. */
function tulisCatatanKePeta(
  peta: Record<string, CatatanTotp>,
  email: string,
  catatan: CatatanTotp | null,
): void {
  const kunci = kunciTotpOrang(email);
  for (const k of kandidatKunci(email)) {
    if (k !== kunci) delete peta[k];
  }
  if (catatan) peta[kunci] = catatan;
  else delete peta[kunci];
}

const EMAIL_ASLI_DUMMY: string[] = [
  AKUN_DUMMY.email,
  AKUN_ADMIN.email,
  AKUN_ADMIN_BIASA.email,
].map((e) => e.toLowerCase());

/** true bila email ini milik salah satu dari tiga akun dummy dasar —
    hanya mereka yang mewarisi bawaan saklar global lama. Akun dataset
    (termasuk yang tak terselesaikan) TIDAK mewarisinya. */
function adalahAkunDummy(email: string): boolean {
  const akun = akunDariEmail(email);
  if (!akun) return false;
  return EMAIL_ASLI_DUMMY.includes(akun.emailAsli.trim().toLowerCase());
}

/** Nilai saklar global lama: "nonaktif" eksplisit = mati; selain
    itu (termasuk belum pernah ditulis) = menyala — semantik yang
    sama seperti bacaStatus2FA lama. Kini HANYA dipakai
    penyiapan2FABelumSelesai() untuk mengenali keadaan warisan di
    kartu Keamanan; tidak ada jalur login yang membacanya. */
function saklarGlobalLama(simpan: PenyimpananTotp): boolean {
  try {
    return simpan.getItem(KUNCI_2FA) !== "nonaktif";
  } catch {
    return true;
  }
}

/** Baca catatan TOTP satu akun (null bila belum ada sama sekali). */
export function bacaCatatanTotp(
  email: string,
  penyimpanan?: PenyimpananTotp,
): CatatanTotp | null {
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (!simpan) return null;
  return bacaCatatanDariPeta(bacaPeta(simpan), email);
}

/**
 * Mulai pendaftaran/atur ulang: buat secret BARU dan simpan sebagai
 * secret TERTUNDA. Secret terkonfirmasi yang lama (bila ada) TIDAK
 * disentuh — ia baru gugur saat secret baru dikonfirmasi.
 */
export function mulaiPendaftaranTotp(
  email: string,
  penyimpanan?: PenyimpananTotp,
): { secret: string; uri: string } {
  const secret = buatSecretTotp();
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (simpan) {
    const peta = bacaPeta(simpan);
    const catatan = bacaCatatanDariPeta(peta, email) ?? {};
    tulisCatatanKePeta(peta, email, { ...catatan, tertunda: secret });
    tulisPeta(simpan, peta);
  }
  return { secret, uri: uriOtpauth(email.trim(), secret) };
}

/**
 * Konfirmasi pendaftaran dengan kode pertama dari aplikasi
 * autentikator. Benar → secret tertunda menjadi secret berlaku dan
 * waktu penyiapan dicatat. Salah → catatan tidak berubah.
 */
export function konfirmasiPendaftaranTotp(
  email: string,
  kode: string,
  waktuMs: number = Date.now(),
  penyimpanan?: PenyimpananTotp,
): boolean {
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (!simpan) return false;
  const peta = bacaPeta(simpan);
  const catatan = bacaCatatanDariPeta(peta, email);
  if (!catatan?.tertunda) return false;
  if (!verifikasiTotp(catatan.tertunda, kode, waktuMs)) return false;
  tulisCatatanKePeta(peta, email, {
    aktif: true,
    secret: catatan.tertunda,
    disiapkanPada: new Date(waktuMs).toISOString(),
  });
  tulisPeta(simpan, peta);
  return true;
}

/** Batalkan pendaftaran berjalan: secret tertunda dibuang; secret
    terkonfirmasi (bila ada) tetap berlaku. */
export function batalkanPendaftaranTotp(
  email: string,
  penyimpanan?: PenyimpananTotp,
): void {
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (!simpan) return;
  const peta = bacaPeta(simpan);
  const catatan = bacaCatatanDariPeta(peta, email);
  if (!catatan) return;
  const { tertunda: _dibuang, ...sisa } = catatan;
  tulisCatatanKePeta(
    peta,
    email,
    sisa.secret || sisa.aktif !== undefined ? sisa : null,
  );
  tulisPeta(simpan, peta);
}

/** true bila akun punya secret terkonfirmasi (2FA sungguhan siap). */
export function totpTerdaftar(
  email: string,
  penyimpanan?: PenyimpananTotp,
): boolean {
  return !!bacaCatatanTotp(email, penyimpanan)?.secret;
}

/** Verifikasi kode masuk terhadap secret terkonfirmasi akun. */
export function verifikasiMasukTotp(
  email: string,
  kode: string,
  waktuMs: number = Date.now(),
  penyimpanan?: PenyimpananTotp,
): boolean {
  const catatan = bacaCatatanTotp(email, penyimpanan);
  if (!catatan?.secret) return false;
  return verifikasiTotp(catatan.secret, kode, waktuMs);
}

/**
 * Nonaktifkan 2FA akun ini: secret & secret tertunda dibuang dan
 * keadaan eksplisit {aktif: false} dicatat — catatan eksplisit ini
 * penting agar keadaan warisan saklar global (untuk akun dummy)
 * tidak lagi ditampilkan sebagai penyiapan yang belum selesai
 * sesudah akun memang dimatikan dengan sadar. Akun/orang lain
 * tidak disentuh sama sekali.
 */
export function nonaktifkan2FAAkun(
  email: string,
  penyimpanan?: PenyimpananTotp,
): void {
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (!simpan) return;
  const peta = bacaPeta(simpan);
  tulisCatatanKePeta(peta, email, { aktif: false });
  tulisPeta(simpan, peta);
}

/**
 * Status 2FA jujur PER AKUN — ATURAN FINAL (satu-satunya penentu
 * kewajiban kode saat login dan tampilan saklar di Pengaturan):
 * - punya secret terkonfirmasi → "aktif": login menuntut kode TOTP
 *   sungguhan dari aplikasi autentikator.
 * - SEMUA keadaan lain → "nonaktif": login langsung sesudah sandi,
 *   TANPA halaman kode. Termasuk: belum pernah mengaktifkan, catatan
 *   eksplisit aktif = false, saklar warisan menyala tanpa secret,
 *   dan penyiapan yang dimulai tetapi tidak pernah selesai.
 */
export function status2FAAkun(
  email: string,
  penyimpanan?: PenyimpananTotp,
): Status2FAAkun {
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (!simpan) return "nonaktif";
  const catatan = bacaCatatanDariPeta(bacaPeta(simpan), email);
  return catatan?.secret ? "aktif" : "nonaktif";
}

/**
 * true bila akun ini punya sisa keadaan "pernah dinyalakan/dimulai
 * tetapi penyiapan autentikator tidak pernah selesai" TANPA secret
 * terkonfirmasi:
 * - catatan eksplisit aktif = true tanpa secret, atau
 * - secret tertunda (penyiapan dimulai, belum dikonfirmasi), atau
 * - belum ada catatan sama sekali pada akun dummy sementara saklar
 *   global lama masih menyala (warisan perilaku lama).
 * Catatan eksplisit aktif = false selalu berarti TIDAK (akun memang
 * dimatikan dengan sadar). Fungsi ini HANYA untuk tampilan kartu
 * Keamanan — statusnya tetap "nonaktif" dan login berjalan tanpa
 * kode; kartu menawarkannya menyelesaikan penyiapan.
 */
export function penyiapan2FABelumSelesai(
  email: string,
  penyimpanan?: PenyimpananTotp,
): boolean {
  const simpan = penyimpanan ?? penyimpananBrowser();
  if (!simpan) return false;
  const catatan = bacaCatatanDariPeta(bacaPeta(simpan), email);
  if (catatan?.secret) return false;
  if (catatan) {
    if (catatan.aktif === false) return false;
    return catatan.aktif === true || !!catatan.tertunda;
  }
  return adalahAkunDummy(email) && saklarGlobalLama(simpan);
}
