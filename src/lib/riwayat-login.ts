// Riwayat Login Presensi V2 (tahap frontend, localStorage perangkat).
//
// Semantik menyamai web V1 (repo aplikasi-presensi-sekolah,
// web/src/lib/login-history-server.ts — diverifikasi dari kodenya):
// - Hanya login BERHASIL yang dicatat, tepat SATU kali per login
//   (pencatatan di titik tunggal pembuatan sesi, lib/sesi-login —
//   jalur sandi langsung, jalur selesai-2FA, dan jalur kode
//   pemulihan semuanya melewati titik itu). Login gagal tidak pernah
//   sampai ke titik itu. Peristiwa Keluar TIDAK dicatat (V1 tidak
//   mencatatnya) — versi lama V2 mencatat keluar/perangkat-lain dan
//   mengotori daftar; entri warisan berjenis selain "masuk" dibuang
//   saat dibaca.
// - Baris menampilkan nama perangkat sungguhan dari UA (mis.
//   "Samsung SM-A546E", "Redmi Note 11", "iPhone", "PC Windows"),
//   pil jenis Ponsel/Tablet/Komputer, peramban + OS (dengan versi
//   mayor), penanda "via Aplikasi" untuk WebView APK, alamat IP
//   utuh, dan waktu bersahabat ("Hari ini · 07.12").
// - Lencana "Sesi ini" pada baris milik sesi yang sedang berjalan
//   (id sesi dicocokkan).
// - Entri tersimpan 60 hari lalu terhapus otomatis (dibersihkan
//   malas saat dibaca/ditulis); simpanan dibatasi 50 per akun,
//   yang DITAMPILKAN hanya 5 terbaru (kartu personal).
// - Setiap akun hanya melihat riwayatnya sendiri (kunci per akun).
//
// Alamat IP dibaca dari server lewat jalur kecil di gateway yang
// sama (GET /api/db/ip — header x-forwarded-for di fungsi itu,
// tanpa layanan pihak ketiga). UA mentah + IP disimpan pada entri;
// info perangkat diurai SAAT DIBACA dari UA tersimpan (pola enrich
// V1), jadi baris lama pun tampil sebaik yang terbaca. Client Hints
// (model perangkat) ditangkap saat login bila tersedia dan dipakai
// hanya bila UA tidak memuat model. Lintas perangkat tetap lokal
// per peramban sampai migrasi auth server.

export const KUNCI_RIWAYAT_LOGIN = "presensi-v2:riwayat-login";
/** Batas SIMPANAN per akun (V1 menyimpan semua ≤60 hari; tampilan 5). */
export const MAKS_SIMPAN_RIWAYAT_LOGIN = 50;
/** Batas TAMPILAN kartu personal (keputusan V1: cukup 5 terbaru). */
export const MAKS_TAMPIL_RIWAYAT_LOGIN = 5;
export const LAMA_RIWAYAT_HARI = 60;

/* ---------- Info perangkat (port parseDeviceInfo V1) ---------- */

export interface InfoPerangkat {
  /** Nama/model perangkat manusiawi, mis. "Samsung SM-A546E". */
  namaPerangkat: string;
  /** "Ponsel" | "Tablet" | "Komputer" | null (tak terbaca). */
  jenisPerangkat: "Ponsel" | "Tablet" | "Komputer" | null;
  /** Browser + versi mayor, mis. "Chrome 131"; WebView → "Aplikasi Presensi". */
  peramban: string;
  /** Sistem operasi, mis. "Android 14", "iOS 17", "Windows". */
  os: string;
  /** true bila login lewat WebView aplikasi (APK). */
  viaAplikasi: boolean;
}

function versiMayor(ua: string, re: RegExp): string | null {
  const m = ua.match(re);
  return m ? m[1] : null;
}

function merekUntukModel(model: string): string | null {
  if (/^SM-/i.test(model)) return "Samsung";
  if (/^CPH/i.test(model)) return "OPPO";
  if (/^RMX/i.test(model)) return "realme";
  if (/^V2\d/i.test(model) || /^PD2?\d/i.test(model)) return "vivo";
  if (/^X\d{3}/i.test(model)) return "Infinix";
  if (/^2\d{4}/.test(model) || /^M2\d{3}/i.test(model)) return "Xiaomi";
  return null;
}

const KATA_MEREK =
  /samsung|redmi|xiaomi|poco|oppo|vivo|realme|infinix|tecno|itel|nokia|huawei|honor|asus|sony|oneplus|google|pixel|motorola|lenovo/i;

function namaPerangkatAndroid(model: string | null): string {
  if (!model) return "Perangkat Android";
  if (/pixel/i.test(model)) {
    return /^google/i.test(model) ? model : `Google ${model}`;
  }
  if (KATA_MEREK.test(model)) return model;
  const merek = merekUntukModel(model);
  return merek ? `${merek} ${model}` : model;
}

/** Token model Android dari segmen kurung UA, atau null. */
function modelAndroid(ua: string): string | null {
  const kurung = ua.match(/\(([^)]*)\)/);
  if (!kurung) return null;
  const bagian = kurung[1].split(";").map((p) => p.trim());
  const idx = bagian.findIndex((p) => /^Android\b/i.test(p));
  if (idx < 0) return null;
  for (let i = idx + 1; i < bagian.length; i++) {
    const mentah = bagian[i].split(/\s+Build\//i)[0].trim();
    if (!mentah) continue;
    if (/^(Linux|U|wv)$/i.test(mentah)) continue;
    if (/^[a-z]{2}-[a-z]{2}$/i.test(mentah)) continue;
    if (mentah.length < 3) return null;
    return mentah;
  }
  return null;
}

/**
 * Urai user-agent menjadi info perangkat lengkap, TANPA dependensi
 * (persis pendekatan V1). UA tidak selalu jujur/lengkap (iPhone/iPad
 * tidak pernah menyebut model; desktop hanya menyebut OS) — kolom
 * diisi sebaik yang terbaca, tidak dikarang. `modelPetunjuk` (Client
 * Hints) dipakai hanya untuk perangkat Android bila UA tidak memuat
 * model.
 */
export function uraiInfoPerangkat(
  uaRaw: string | null | undefined,
  modelPetunjuk?: string | null,
): InfoPerangkat {
  const ua = uaRaw || "";
  if (!ua) {
    return {
      namaPerangkat: "Perangkat tidak dikenal",
      jenisPerangkat: null,
      peramban: "",
      os: "",
      viaAplikasi: false,
    };
  }

  const isIPhone = /iPhone/i.test(ua);
  const isIPad = /iPad/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isWindows = /Windows/i.test(ua);
  const isMac = /Macintosh|Mac OS X/i.test(ua) && !isIPhone && !isIPad;
  const isLinux = /Linux/i.test(ua) && !isAndroid;

  let platform = "Perangkat lain";
  if (isIPhone) platform = "iPhone";
  else if (isIPad) platform = "iPad";
  else if (isAndroid) platform = "Android";
  else if (isWindows) platform = "Windows";
  else if (isMac) platform = "macOS";
  else if (isLinux) platform = "Linux";

  let os = platform === "Perangkat lain" ? "" : platform;
  if (isAndroid) {
    const v = versiMayor(ua, /Android (\d+)/i);
    os = v ? `Android ${v}` : "Android";
  } else if (isIPhone || isIPad) {
    const v = versiMayor(ua, /\bOS (\d+)[_.]/i);
    os = v ? `iOS ${v}` : "iOS";
  } else if (isMac) {
    const v = versiMayor(ua, /Mac OS X (\d+)[_.]/i);
    os = v ? `macOS ${v}` : "macOS";
  }

  let jenisPerangkat: InfoPerangkat["jenisPerangkat"] = null;
  if (isIPad || /\bTablet\b/i.test(ua)) jenisPerangkat = "Tablet";
  else if (isAndroid)
    jenisPerangkat = /Mobile/i.test(ua) ? "Ponsel" : "Tablet";
  else if (isWindows || isMac || isLinux) jenisPerangkat = "Komputer";
  else if (isIPhone || /Mobile/i.test(ua)) jenisPerangkat = "Ponsel";

  let namaPerangkat: string;
  if (isIPhone) namaPerangkat = "iPhone";
  else if (isIPad) namaPerangkat = "iPad";
  else if (isAndroid) {
    const dariUa = modelAndroid(ua);
    namaPerangkat = namaPerangkatAndroid(
      dariUa ?? (modelPetunjuk?.trim() ? modelPetunjuk.trim() : null),
    );
  } else if (isWindows) namaPerangkat = "PC Windows";
  else if (isMac) namaPerangkat = "Mac";
  else if (isLinux) namaPerangkat = "PC Linux";
  else namaPerangkat = "Perangkat tidak dikenal";

  // WebView Android menandai UA-nya dengan "; wv)" — itulah aplikasi
  // (WebView APK) maupun WebView Android lain.
  const viaAplikasi =
    /;\s*wv[);]/.test(ua) || /\bwv\b/.test(ua) || /WebView/i.test(ua);
  let peramban = "";
  if (viaAplikasi) {
    peramban = "Aplikasi Presensi";
  } else if (/SamsungBrowser/i.test(ua)) {
    const v = versiMayor(ua, /SamsungBrowser\/(\d+)/i);
    peramban = v ? `Samsung Internet ${v}` : "Samsung Internet";
  } else if (/Edg(A|iOS)?\//i.test(ua)) {
    const v = versiMayor(ua, /Edg(?:A|iOS)?\/(\d+)/i);
    peramban = v ? `Edge ${v}` : "Edge";
  } else if (/Firefox|FxiOS/i.test(ua)) {
    const v = versiMayor(ua, /(?:Firefox|FxiOS)\/(\d+)/i);
    peramban = v ? `Firefox ${v}` : "Firefox";
  } else if (/Chrome|CriOS/i.test(ua)) {
    const v = versiMayor(ua, /(?:Chrome|CriOS)\/(\d+)/i);
    peramban = v ? `Chrome ${v}` : "Chrome";
  } else if (/Safari/i.test(ua)) {
    const v = versiMayor(ua, /Version\/(\d+)/i);
    peramban = v ? `Safari ${v}` : "Safari";
  }

  return { namaPerangkat, jenisPerangkat, peramban, os, viaAplikasi };
}

/* ---------- Entri tersimpan & tampilan ---------- */

/** Entri mentah tersimpan (UA & IP apa adanya; diurai saat dibaca). */
export interface EntriRiwayatLoginMentah {
  idSesi: string;
  email: string;
  nama: string;
  peran: string;
  /** Waktu login berhasil (ISO). */
  pada: string;
  /** Alamat IP utuh dari server; null bila tidak tersedia. */
  ip: string | null;
  /** User-agent mentah saat login. */
  ua: string;
  /** Model dari Client Hints bila UA tidak memuatnya. */
  modelPetunjuk?: string | null;
  /** Label perangkat warisan (entri lama sebelum skema ini). */
  labelWarisan?: string;
}

/** Entri siap tampil: mentah + info perangkat hasil urai. */
export interface EntriRiwayatLogin extends EntriRiwayatLoginMentah {
  info: InfoPerangkat;
}

type PetaRiwayat = Record<string, EntriRiwayatLoginMentah[]>;

function bacaPeta(): PetaRiwayat {
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_RIWAYAT_LOGIN);
    if (!mentah) return {};
    const peta = JSON.parse(mentah) as PetaRiwayat;
    return peta && typeof peta === "object" ? peta : {};
  } catch {
    return {};
  }
}

function simpanPeta(peta: PetaRiwayat) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_RIWAYAT_LOGIN, JSON.stringify(peta));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

function batasBawah(): number {
  return Date.now() - LAMA_RIWAYAT_HARI * 24 * 60 * 60 * 1000;
}

/**
 * Normalkan satu entri tersimpan (termasuk bentuk warisan versi
 * lama) menjadi bentuk mentah baru, atau null bila entri bukan
 * catatan login berhasil (jenis keluar/perangkat-lain warisan
 * dibuang — V1 tidak mencatat peristiwa keluar).
 */
function normalkanEntri(e: unknown): EntriRiwayatLoginMentah | null {
  if (!e || typeof e !== "object") return null;
  const x = e as Record<string, unknown>;
  const jenis = typeof x.jenis === "string" ? x.jenis : "masuk";
  if (jenis !== "masuk") return null;
  const email = typeof x.email === "string" ? x.email : "";
  const pada = typeof x.pada === "string" ? x.pada : "";
  if (!email || !pada || Number.isNaN(Date.parse(pada))) return null;
  return {
    idSesi: typeof x.idSesi === "string" ? x.idSesi : "",
    email,
    nama: typeof x.nama === "string" ? x.nama : "",
    peran: typeof x.peran === "string" ? x.peran : "",
    pada,
    ip: typeof x.ip === "string" && x.ip ? x.ip : null,
    ua: typeof x.ua === "string" ? x.ua : "",
    modelPetunjuk:
      typeof x.modelPetunjuk === "string" ? x.modelPetunjuk : null,
    labelWarisan:
      typeof x.labelPerangkat === "string" ? x.labelPerangkat : undefined,
  };
}

/** Saring simpanan: buang >60 hari & bukan-login, urut terbaru, cap 50. */
function saringSimpanan(entri: unknown[]): EntriRiwayatLoginMentah[] {
  const bawah = batasBawah();
  return entri
    .map(normalkanEntri)
    .filter((e): e is EntriRiwayatLoginMentah => e !== null)
    .filter((e) => Date.parse(e.pada) >= bawah)
    .sort((a, b) => Date.parse(b.pada) - Date.parse(a.pada))
    .slice(0, MAKS_SIMPAN_RIWAYAT_LOGIN);
}

function lengkapi(e: EntriRiwayatLoginMentah): EntriRiwayatLogin {
  if (!e.ua && e.labelWarisan) {
    // Entri warisan tanpa UA: label lama adalah satu-satunya fakta.
    return {
      ...e,
      info: {
        namaPerangkat: e.labelWarisan,
        jenisPerangkat: null,
        peramban: "",
        os: "",
        viaAplikasi: false,
      },
    };
  }
  return { ...e, info: uraiInfoPerangkat(e.ua, e.modelPetunjuk) };
}

/* ---------- Persiapan info login (IP server + Client Hints) ---------- */

let ipSiap: string | null = null;
let modelSiap: string | null = null;
let idSesiTerakhir: string | null = null;
let persiapanBerjalan: Promise<void> | null = null;

interface UserAgentDataRingkas {
  getHighEntropyValues?: (
    hints: string[],
  ) => Promise<Record<string, unknown>>;
}

/**
 * Siapkan IP pemanggil (dari gateway yang sama, /api/db/ip) dan
 * model perangkat Client Hints — dipanggil halaman login saat
 * dimuat agar tersedia ketika login berhasil dicatat. Bila IP tiba
 * SESUDAH entri login terakhir ditulis (balapan), entri itu ditambal.
 * Semua kegagalan dibiarkan senyap: IP tampil '—', tidak dikarang.
 */
export function siapkanInfoLogin(): void {
  if (typeof window === "undefined") return;
  if (persiapanBerjalan) return;
  persiapanBerjalan = (async () => {
    try {
      const r = await fetch("/api/db/ip", { cache: "no-store" });
      if (r.ok) {
        const data = (await r.json()) as { ip?: unknown };
        if (typeof data.ip === "string" && data.ip) {
          ipSiap = data.ip;
          tambalEntriTerakhir();
        }
      }
    } catch {
      /* abaikan — IP tidak tersedia */
    }
    try {
      const uad = (navigator as Navigator & { userAgentData?: UserAgentDataRingkas })
        .userAgentData;
      if (uad?.getHighEntropyValues) {
        const hasil = await uad.getHighEntropyValues([
          "model",
          "platform",
          "platformVersion",
          "mobile",
        ]);
        if (typeof hasil.model === "string" && hasil.model.trim()) {
          modelSiap = hasil.model.trim();
          tambalEntriTerakhir();
        }
      }
    } catch {
      /* abaikan — petunjuk tidak tersedia */
    }
  })();
}

/** Tambal entri login terakhir bila IP/model tiba terlambat. */
function tambalEntriTerakhir() {
  if (!idSesiTerakhir) return;
  const peta = bacaPeta();
  for (const kunci of Object.keys(peta)) {
    const daftar = peta[kunci] ?? [];
    const idx = daftar.findIndex((e) => e.idSesi === idSesiTerakhir);
    if (idx < 0) continue;
    const e = { ...daftar[idx] };
    let berubah = false;
    if (!e.ip && ipSiap) {
      e.ip = ipSiap;
      berubah = true;
    }
    if (!e.modelPetunjuk && modelSiap) {
      e.modelPetunjuk = modelSiap;
      berubah = true;
    }
    if (berubah) {
      daftar[idx] = e;
      peta[kunci] = daftar;
      simpanPeta(peta);
    }
    return;
  }
}

/* ---------- Pencatatan & pembacaan ---------- */

/**
 * Catat SATU login berhasil untuk sebuah akun. Dipanggil tepat
 * sekali dari titik tunggal pembuatan sesi (lib/sesi-login).
 */
export function catatRiwayatLogin(args: {
  idSesi: string;
  email: string;
  nama: string;
  peran: string;
  pada: string;
}): void {
  const kunci = args.email.trim().toLowerCase();
  if (!kunci) return;
  const entri: EntriRiwayatLoginMentah = {
    idSesi: args.idSesi,
    email: args.email,
    nama: args.nama,
    peran: args.peran,
    pada: args.pada,
    ip: ipSiap,
    ua: typeof navigator !== "undefined" ? navigator.userAgent : "",
    modelPetunjuk: modelSiap,
  };
  idSesiTerakhir = args.idSesi;
  const peta = bacaPeta();
  peta[kunci] = saringSimpanan([entri, ...(peta[kunci] ?? [])]);
  simpanPeta(peta);
  // IP/model mungkin masih dalam perjalanan — siapkan agar entri
  // ini (dan login berikutnya) lengkap; tambalan menangani balapan.
  siapkanInfoLogin();
}

/** Riwayat milik satu akun (terbaru dulu, sudah dibersihkan 60 hari). */
export function bacaRiwayatLogin(
  email: string,
  maks: number = MAKS_SIMPAN_RIWAYAT_LOGIN,
): EntriRiwayatLogin[] {
  const kunci = email.trim().toLowerCase();
  if (!kunci) return [];
  const peta = bacaPeta();
  const bersih = saringSimpanan(peta[kunci] ?? []);
  if (bersih.length !== (peta[kunci] ?? []).length) {
    peta[kunci] = bersih;
    simpanPeta(peta);
  }
  return bersih.slice(0, Math.max(0, maks)).map(lengkapi);
}

export interface RiwayatPerAkun {
  email: string;
  nama: string;
  peran: string;
  entri: EntriRiwayatLogin[];
}

/** Semua akun yang punya riwayat, untuk tampilan Admin Sekolah. */
export function bacaSemuaRiwayatLogin(): RiwayatPerAkun[] {
  const peta = bacaPeta();
  const hasil: RiwayatPerAkun[] = [];
  let berubah = false;
  for (const kunci of Object.keys(peta)) {
    const bersih = saringSimpanan(peta[kunci] ?? []);
    if (bersih.length !== (peta[kunci] ?? []).length) {
      peta[kunci] = bersih;
      berubah = true;
    }
    if (bersih.length === 0) continue;
    hasil.push({
      email: bersih[0].email,
      nama: bersih[0].nama,
      peran: bersih[0].peran,
      entri: bersih.map(lengkapi),
    });
  }
  if (berubah) simpanPeta(peta);
  hasil.sort((a, b) => Date.parse(b.entri[0].pada) - Date.parse(a.entri[0].pada));
  return hasil;
}

/* ---------- Format waktu ---------- */

/** "Selasa, 8 Des 2026 · 22.15 WIB" — selalu zona Asia/Jakarta. */
export function formatWaktuWib(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  try {
    const fmt = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const bagian = new Map(
      fmt.formatToParts(d).map((p) => [p.type, p.value] as const),
    );
    const jam = (bagian.get("hour") ?? "").replace(/\D/g, "");
    const menit = bagian.get("minute") ?? "";
    return `${bagian.get("weekday") ?? ""}, ${bagian.get("day") ?? ""} ${bagian.get("month") ?? ""} ${bagian.get("year") ?? ""} · ${jam.padStart(2, "0")}.${menit} WIB`;
  } catch {
    return d.toLocaleString("id-ID");
  }
}

const NAMA_BULAN_SINGKAT_WAKTU = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

function bagianWib(d: Date): [number, number, number] {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
  return [get("year"), get("month"), get("day")];
}

function jamWib(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "00";
  const jam = get("hour").replace(/\D/g, "").padStart(2, "0");
  return `${jam === "24" ? "00" : jam}.${get("minute")}`;
}

/**
 * Waktu login bersahabat ala V1: hari kalender WIB yang sama →
 * "Hari ini · HH.mm"; kemarin WIB → "Kemarin · HH.mm"; selain itu
 * "D MMM YYYY · HH.mm".
 */
export function waktuLogin(iso: string, sekarang: Date = new Date()): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "—";
  const [y, m, d] = bagianWib(t);
  const [ny, nm, nd] = bagianWib(sekarang);
  const selisih = Math.round(
    (Date.UTC(ny, nm - 1, nd) - Date.UTC(y, m - 1, d)) / 86400000,
  );
  const jam = jamWib(t);
  if (selisih === 0) return `Hari ini · ${jam}`;
  if (selisih === 1) return `Kemarin · ${jam}`;
  return `${d} ${NAMA_BULAN_SINGKAT_WAKTU[m - 1]} ${y} · ${jam}`;
}
