// Sesi Login Presensi V2 (tahap frontend, penyimpanan perangkat).
//
// Desain penyimpanan (diperbaiki 2026-12-10 dari laporan user
// "Ingat saya sudah dicentang tapi sesi tidak teringat"):
// - "Ingat saya" DICENTANG → catatan sesi di localStorage dengan
//   kedaluwarsa 60 hari; pulih otomatis saat peramban dibuka lagi
//   TANPA penanda tab apa pun.
// - TANPA centang → catatan sesi di sessionStorage: hidup hanya
//   seumur sesi peramban/tab itu, hilang dengan sendirinya saat
//   sesi peramban berakhir (tidak ada catatan zombie di
//   localStorage yang bisa dibersihkan tab lain atau bangkit lagi).
// - Kunci "presensi-v2:akun-aktif" (identitas tampil) tetap di
//   localStorage agar semua pembaca lama tidak berubah — tetapi
//   akun-aktif SENDIRI bukan bukti sesi hidup: penunjuk
//   "presensi-v2:sesi-jenis" mencatat jenis & id sesi terakhir, dan
//   pemeriksaan sesi mengikuti penunjuk itu. (Sesi warisan sebelum
//   penunjuk ada tetap dianggap sah seperti perilaku lama.)
// - Jalur Keluar membersihkan kedua penyimpanan + penunjuk.
// - Satu perangkat: registri "presensi-v2:sesi-aktif" menyimpan sesi
//   terakhir per akun; login yang lebih baru menimpa entri akun itu
//   dan PenjagaSesi mengakhiri sesi lama. Registri tinggal di
//   penyimpanan yang sama, jadi ia hanya bisa menandai login yang
//   lebih baru pada peramban yang sama — sesi "Ingat saya" yang
//   pulih adalah catatan yang sama dengan entri registri terbaru,
//   jadi tidak pernah dibunuh oleh registri peramban sendiri.
// - TAHAP B (auth server): sesi kini diterbitkan SERVER — catatan
//   sesi membawa TOKEN server + id sesi server; riwayat login
//   dicatat SERVER pada titik login (klien tidak lagi mencatat).
//   Catatan sesi TANPA token = warisan tahap frontend → dianggap
//   berakhir (cutover: sesi berjalan gugur satu kali, sesuai
//   pemberitahuan ke user).

export const KUNCI_AKUN_AKTIF = "presensi-v2:akun-aktif";
export const KUNCI_SESI_LOGIN = "presensi-v2:sesi-login";
export const KUNCI_SESI_JENIS = "presensi-v2:sesi-jenis";
export const KUNCI_SESI_AKTIF = "presensi-v2:sesi-aktif";
export const KUNCI_ID_PERANGKAT = "presensi-v2:id-perangkat";
export const KUNCI_TAB_SESI = "presensi-v2:tab-sesi";
export const KUNCI_CATATAN_LOGIN = "presensi-v2:catatan-login";
export const LAMA_INGAT_HARI = 60;

export interface AkunSesi {
  email: string;
  peran: string;
  nama: string;
}

export interface SesiLogin {
  idSesi: string;
  /** Token sesi SERVER (Tahap B). Tanpa token = sesi warisan →
      berakhir. Token polos hanya hidup di catatan perangkat ini;
      server hanya menyimpan hash-nya. */
  token?: string;
  idPerangkat: string;
  labelPerangkat: string;
  email: string;
  nama: string;
  peran: string;
  /** Waktu masuk (ISO). */
  masukPada: string;
  ingatSaya: boolean;
  /** ISO kedaluwarsa untuk sesi "Ingat saya"; null untuk sesi tab. */
  kedaluwarsa: string | null;
}

export interface EntriSesiAktif {
  idSesi: string;
  idPerangkat: string;
  labelPerangkat: string;
  /** Waktu masuk (ISO). */
  pada: string;
}

type PetaSesiAktif = Record<string, EntriSesiAktif>;

interface PenunjukSesi {
  jenis: "ingat" | "tab";
  idSesi: string;
}

/* ---------- Helper penyimpanan ---------- */

function bacaJsonDari(
  store: Storage | null,
  kunci: string,
): Record<string, unknown> | null {
  if (!store) return null;
  try {
    const mentah = store.getItem(kunci);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as unknown;
    return data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function localStore(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function sessionStore(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function simpanJsonKe(store: Storage | null, kunci: string, nilai: unknown) {
  if (!store) return;
  try {
    store.setItem(kunci, JSON.stringify(nilai));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

function hapusDari(store: Storage | null, kunci: string) {
  if (!store) return;
  try {
    store.removeItem(kunci);
  } catch {
    /* abaikan */
  }
}

function buatId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* lanjut ke cadangan */
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/* ---------- Perangkat ---------- */

/** Id perangkat unik per peramban, dibuat sekali lalu disimpan. */
export function idPerangkat(): string {
  if (typeof window === "undefined") return "server";
  try {
    const ada = window.localStorage.getItem(KUNCI_ID_PERANGKAT);
    if (ada) return ada;
    const baru = buatId();
    window.localStorage.setItem(KUNCI_ID_PERANGKAT, baru);
    return baru;
  } catch {
    return buatId();
  }
}

/** Label ringkas dari userAgent, mis. "Android · Chrome". */
export function labelPerangkatDariUA(ua?: string): string {
  const s = ua ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  let os = "Perangkat";
  if (/Android/i.test(s)) os = "Android";
  else if (/iPhone/i.test(s)) os = "iPhone";
  else if (/iPad/i.test(s)) os = "iPad";
  else if (/Windows/i.test(s)) os = "Windows";
  else if (/Macintosh|Mac OS/i.test(s)) os = "Mac";
  else if (/Linux/i.test(s)) os = "Linux";
  let peramban = "Peramban";
  if (/Edg\//i.test(s)) peramban = "Edge";
  else if (/OPR\/|Opera/i.test(s)) peramban = "Opera";
  else if (/Firefox\//i.test(s)) peramban = "Firefox";
  else if (/Chrome\//i.test(s)) peramban = "Chrome";
  else if (/Safari\//i.test(s)) peramban = "Safari";
  return `${os} · ${peramban}`;
}

/* ---------- Penunjuk & pembaca sesi ---------- */

function bacaPenunjuk(): PenunjukSesi | null {
  const data = bacaJsonDari(localStore(), KUNCI_SESI_JENIS);
  if (!data) return null;
  const jenis = data.jenis === "ingat" || data.jenis === "tab" ? data.jenis : null;
  const idSesi = typeof data.idSesi === "string" ? data.idSesi : "";
  return jenis && idSesi ? { jenis, idSesi } : null;
}

function tulisPenunjuk(p: PenunjukSesi | null) {
  if (p) simpanJsonKe(localStore(), KUNCI_SESI_JENIS, p);
  else hapusDari(localStore(), KUNCI_SESI_JENIS);
}

function sebagaiSesi(data: Record<string, unknown> | null): SesiLogin | null {
  if (!data) return null;
  const s = data as unknown as SesiLogin;
  // Bentuk rusak (email/id bukan string) = tidak ada sesi, bukan
  // exception di penjaga sesi/halaman pendaratan.
  return typeof s.idSesi === "string" &&
    s.idSesi &&
    typeof s.email === "string" &&
    s.email
    ? s
    : null;
}

interface HasilBacaSesi {
  sesi: SesiLogin | null;
  /** true bila catatan dibaca dari sessionStorage (sesi tab baru). */
  dariSesiTab: boolean;
  /** true bila tidak ada penunjuk (catatan warisan skema lama). */
  warisan: boolean;
}

function bacaSesiMentah(): HasilBacaSesi {
  const penunjuk = bacaPenunjuk();
  if (penunjuk?.jenis === "tab") {
    return {
      sesi: sebagaiSesi(bacaJsonDari(sessionStore(), KUNCI_SESI_LOGIN)),
      dariSesiTab: true,
      warisan: false,
    };
  }
  if (penunjuk?.jenis === "ingat") {
    return {
      sesi: sebagaiSesi(bacaJsonDari(localStore(), KUNCI_SESI_LOGIN)),
      dariSesiTab: false,
      warisan: false,
    };
  }
  // Warisan: catatan selalu di localStorage (skema lama).
  return {
    sesi: sebagaiSesi(bacaJsonDari(localStore(), KUNCI_SESI_LOGIN)),
    dariSesiTab: false,
    warisan: true,
  };
}

export function bacaAkunAktif(): AkunSesi | null {
  const data = bacaJsonDari(localStore(), KUNCI_AKUN_AKTIF);
  if (!data) return null;
  const a = data as unknown as AkunSesi;
  return typeof a.email === "string" && a.email ? a : null;
}

export function bacaSesiLogin(): SesiLogin | null {
  return bacaSesiMentah().sesi;
}

export function bacaRegistriSesiAktif(): PetaSesiAktif {
  const data = bacaJsonDari(localStore(), KUNCI_SESI_AKTIF);
  return (data as PetaSesiAktif | null) ?? {};
}

function simpanRegistri(registri: PetaSesiAktif) {
  simpanJsonKe(localStore(), KUNCI_SESI_AKTIF, registri);
}

/** Penanda tab (sessionStorage): id sesi milik tab ini. */
export function bacaPenandaTab(): string | null {
  const store = sessionStore();
  if (!store) return null;
  try {
    return store.getItem(KUNCI_TAB_SESI);
  } catch {
    return null;
  }
}

function tulisPenandaTab(idSesi: string | null) {
  const store = sessionStore();
  if (!store) return;
  try {
    if (idSesi) store.setItem(KUNCI_TAB_SESI, idSesi);
    else store.removeItem(KUNCI_TAB_SESI);
  } catch {
    /* abaikan */
  }
}

/* ---------- Mulai sesi (setelah login + 2FA berhasil) ---------- */

export function mulaiSesiLogin(
  akun: AkunSesi,
  ingatSaya: boolean,
  token: string,
  idSesiServer: string,
  kedaluwarsaServer: string | null,
): SesiLogin {
  const sekarang = new Date();
  const sesi: SesiLogin = {
    idSesi: idSesiServer || buatId(),
    token,
    idPerangkat: idPerangkat(),
    labelPerangkat: labelPerangkatDariUA(),
    email: akun.email,
    nama: akun.nama,
    peran: akun.peran,
    masukPada: sekarang.toISOString(),
    ingatSaya,
    kedaluwarsa: ingatSaya
      ? (kedaluwarsaServer ??
        new Date(
          sekarang.getTime() + LAMA_INGAT_HARI * 24 * 60 * 60 * 1000,
        ).toISOString())
      : null,
  };

  // Identitas tampil: kunci lama ditulis persis seperti sebelumnya.
  simpanJsonKe(localStore(), KUNCI_AKUN_AKTIF, {
    email: akun.email,
    peran: akun.peran,
    nama: akun.nama,
  });

  // Catatan sesi hidup di penyimpanan sesuai jenisnya; catatan di
  // penyimpanan sebelah dibersihkan agar tidak ada sisa sesi lama.
  if (ingatSaya) {
    simpanJsonKe(localStore(), KUNCI_SESI_LOGIN, sesi);
    hapusDari(sessionStore(), KUNCI_SESI_LOGIN);
    tulisPenunjuk({ jenis: "ingat", idSesi: sesi.idSesi });
  } else {
    simpanJsonKe(sessionStore(), KUNCI_SESI_LOGIN, sesi);
    hapusDari(localStore(), KUNCI_SESI_LOGIN);
    tulisPenunjuk({ jenis: "tab", idSesi: sesi.idSesi });
  }

  // Registri satu perangkat: login ini menimpa sesi akun yang lama.
  const registri = bacaRegistriSesiAktif();
  registri[akun.email.trim().toLowerCase()] = {
    idSesi: sesi.idSesi,
    idPerangkat: sesi.idPerangkat,
    labelPerangkat: sesi.labelPerangkat,
    pada: sesi.masukPada,
  };
  simpanRegistri(registri);

  tulisPenandaTab(sesi.idSesi);

  // Riwayat login dicatat SERVER pada titik login (Tahap B) —
  // klien tidak lagi menulis entri sendiri.

  return sesi;
}

/** Token sesi server dari catatan sesi berjalan (untuk header
    Authorization semua fetch /api/db/*). */
export function bacaTokenSesi(): string | null {
  return bacaSesiLogin()?.token ?? null;
}

/* ---------- Pemeriksaan sesi tersimpan (halaman login) ---------- */

export type StatusSesiTersimpan =
  | { status: "sah"; akun: AkunSesi }
  | { status: "tidak-ada" }
  | { status: "berakhir" }
  | { status: "perangkat-lain"; sesi: SesiLogin };

export function periksaSesiTersimpan(): StatusSesiTersimpan {
  const akun = bacaAkunAktif();
  const { sesi, dariSesiTab } = bacaSesiMentah();
  if (!akun && !sesi) return { status: "tidak-ada" };
  if (!sesi) {
    // Akun-aktif tanpa catatan sesi TIDAK menghidupkan sesi —
    // sejak Tahap B hanya catatan sesi bertoken server yang sah.
    return { status: "berakhir" };
  }
  if (!akun) return { status: "berakhir" };
  if (!sesi.token) {
    // Cutover Tahap B: sesi warisan tahap frontend (tanpa token
    // server) gugur satu kali — pengguna masuk lagi sekali dan
    // sesudah itu sesi server yang berlaku.
    return { status: "berakhir" };
  }

  if (sesi.ingatSaya) {
    // Sesi persisten: hanya kedaluwarsa yang mengakhirinya — tidak
    // ada penanda tab dalam penilaian ini.
    if (sesi.kedaluwarsa && Date.now() > Date.parse(sesi.kedaluwarsa)) {
      return { status: "berakhir" };
    }
  } else if (!dariSesiTab && bacaPenandaTab() !== sesi.idSesi) {
    // Sesi tab WARISAN (catatan di localStorage): penanda tab tetap
    // menjadi penilai seperti skema lama. Sesi tab skema baru hidup
    // di sessionStorage — kehadirannya di sana sudah membuktikan
    // sesi peramban yang sama.
    return { status: "berakhir" };
  }

  const registri = bacaRegistriSesiAktif();
  const aktif = registri[sesi.email.trim().toLowerCase()];
  if (aktif && aktif.idSesi !== sesi.idSesi) {
    return { status: "perangkat-lain", sesi };
  }
  return { status: "sah", akun };
}

/* ---------- Mengakhiri sesi ---------- */

/** Bersihkan kunci sesi di KEDUA penyimpanan + penunjuk (registri
    & riwayat TIDAK disentuh). */
export function bersihkanSesiLogin(): void {
  hapusDari(localStore(), KUNCI_AKUN_AKTIF);
  hapusDari(localStore(), KUNCI_SESI_LOGIN);
  hapusDari(sessionStore(), KUNCI_SESI_LOGIN);
  // Snapshot akun server (kunci yang sama dengan KUNCI_AKUN_SERVER
  // di lib/akun-server.ts — ditulis literal di sini agar modul
  // sesi tetap mandiri tanpa impor baru).
  hapusDari(localStore(), "presensi-v2:akun-server");
  hapusDari(sessionStore(), "presensi-v2:akun-server");
  tulisPenunjuk(null);
  tulisPenandaTab(null);
}

/**
 * Akhiri sesi secara resmi. Untuk "keluar", entri registri milik
 * sesi ini ikut dihapus; untuk "keluar-perangkat-lain" registri
 * milik sesi yang lebih baru TIDAK disentuh, dan bila kunci lokal
 * kini sudah menjadi milik sesi yang lebih baru (penyimpanan
 * bersama antar tab), kunci itu TIDAK dihapus — cukup penanda tab
 * ini dilepas. `potret` = rincian sesi yang diakhiri bila catatan
 * saat ini sudah tertimpa sesi yang lebih baru.
 *
 * Peristiwa keluar TIDAK dicatat ke riwayat login (semantik V1:
 * riwayat hanya memuat login berhasil).
 */
export function akhiriSesiLogin(
  jenis: "keluar" | "keluar-perangkat-lain",
  potret?: SesiLogin | null,
): void {
  const sesiSaatIni = bacaSesiLogin();
  const sesi = potret ?? sesiSaatIni;
  if (sesi && jenis === "keluar") {
    const registri = bacaRegistriSesiAktif();
    const kunci = sesi.email.trim().toLowerCase();
    if (registri[kunci]?.idSesi === sesi.idSesi) {
      delete registri[kunci];
      simpanRegistri(registri);
    }
  }
  if (
    jenis === "keluar-perangkat-lain" &&
    potret &&
    sesiSaatIni &&
    sesiSaatIni.idSesi !== potret.idSesi
  ) {
    if (bacaPenandaTab() === potret.idSesi) tulisPenandaTab(null);
    return;
  }
  bersihkanSesiLogin();
}

/* ---------- Catatan sekali tampil di halaman login ---------- */

export function simpanCatatanLogin(teks: string): void {
  const store = sessionStore();
  if (!store) return;
  try {
    store.setItem(KUNCI_CATATAN_LOGIN, teks);
  } catch {
    /* abaikan */
  }
}

/** Ambil catatan (sekali baca, langsung dihapus). */
export function ambilCatatanLogin(): string | null {
  const store = sessionStore();
  if (!store) return null;
  try {
    const teks = store.getItem(KUNCI_CATATAN_LOGIN);
    if (teks) store.removeItem(KUNCI_CATATAN_LOGIN);
    return teks;
  } catch {
    return null;
  }
}
