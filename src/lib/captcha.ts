/* CAPTCHA Cloudflare Turnstile di halaman login.
   Kredensial & mode diatur Admin Sekolah dari Pengaturan Admin →
   Keamanan Login — CAPTCHA, disimpan di server (tabel `pengaturan`
   Turso lewat gateway /api/db/captcha) — lib ini berisi tipe bersama,
   logika murni (anti-terkunci + ambang adaptif), penghitung gagal
   masuk per akun di peramban, dan pembantu klien untuk berbicara ke
   gateway. Logika murni ditulis tanpa DOM agar bisa diuji Node.

   KEAMANAN:
   - Secret Key TIDAK PERNAH dikirim server ke klien sesudah disimpan;
     config-publik hanya memuat {aktif, mode, siteKey}.
   - Anti-terkunci: captcha hanya dianggap aktif bila saklar menyala
     DAN kedua kunci terisi. Config tak lengkap = captcha mati, supaya
     tidak ada guru/admin yang terkunci di luar.
   - Penghitung gagal masih di peramban (localStorage) selama auth
     belum server — penyerang yang membersihkan penyimpanan peramban
     bisa mengulang hitungan; perlindungan sungguhan per akun ada di
     tahap auth server. Mode "selalu" tidak bergantung penghitung.
   TAHAP B: hitungan gagal kini juga ditegakkan SERVER per akun di
   endpoint login; penghitung peramban hanya petunjuk tampil. */

import { headerOtorisasi } from "./auth-klien";

export type ModeCaptcha = "adaptif" | "selalu";

export interface KonfigCaptchaPenuh {
  aktif: boolean;
  mode: ModeCaptcha;
  siteKey: string;
  secretKey: string;
}

export interface KonfigCaptchaPublik {
  aktif: boolean;
  mode: ModeCaptcha;
  siteKey: string;
}

export interface KonfigCaptchaAdmin {
  aktif: boolean;
  mode: ModeCaptcha;
  siteKey: string;
  /** true bila Secret Key sudah tersimpan di server (nilainya tidak
      pernah dikirim kembali ke klien). */
  secretTerdaftar: boolean;
}

export const KONFIG_CAPTCHA_BAWAAN: KonfigCaptchaPenuh = {
  aktif: false,
  mode: "adaptif",
  siteKey: "",
  secretKey: "",
};

/** Kedua kunci wajib terisi agar captcha bisa benar-benar aktif. */
export function konfigCaptchaLengkap(
  k: Pick<KonfigCaptchaPenuh, "siteKey" | "secretKey">
): boolean {
  return k.siteKey.trim() !== "" && k.secretKey.trim() !== "";
}

/**
 * Bentuk publik dari config — menerapkan pengaman anti-terkunci:
 * saklar menyala tetapi kredensial belum lengkap → aktif:false dan
 * siteKey dikosongkan, halaman login berperilaku seperti biasa.
 */
export function konfigCaptchaPublikDari(
  k: KonfigCaptchaPenuh
): KonfigCaptchaPublik {
  const lengkap = konfigCaptchaLengkap(k);
  return {
    aktif: k.aktif && lengkap,
    mode: k.mode,
    siteKey: lengkap ? k.siteKey.trim() : "",
  };
}

/** Bentuk untuk panel admin: secret diganti penanda terdaftar. */
export function konfigCaptchaAdminDari(
  k: KonfigCaptchaPenuh
): KonfigCaptchaAdmin {
  return {
    aktif: k.aktif,
    mode: k.mode,
    siteKey: k.siteKey,
    secretTerdaftar: k.secretKey.trim() !== "",
  };
}

/** Urai JSON config tersimpan secara longgar (toleran kolom hilang). */
export function uraiKonfigCaptcha(mentah: unknown): KonfigCaptchaPenuh {
  if (!mentah || typeof mentah !== "object" || Array.isArray(mentah)) {
    return { ...KONFIG_CAPTCHA_BAWAAN };
  }
  const o = mentah as Record<string, unknown>;
  return {
    aktif: o.aktif === true,
    mode: o.mode === "selalu" ? "selalu" : "adaptif",
    siteKey: typeof o.siteKey === "string" ? o.siteKey : "",
    secretKey: typeof o.secretKey === "string" ? o.secretKey : "",
  };
}

/* ---------- Penghitung gagal masuk per akun (mode adaptif) ---------- */

/** CAPTCHA wajib sesudah jumlah gagal sandi ini dalam satu jendela. */
export const AMBANG_GAGAL_CAPTCHA = 3;
/** Jendela penghitungan gagal: 15 menit sejak gagal pertama. */
export const JENDELA_GAGAL_MS = 15 * 60 * 1000;

export const KUNCI_GAGAL_MASUK = "presensi-v2:gagal-masuk";

export interface EntriGagal {
  /** Waktu gagal pertama pada jendela berjalan (ms epoch). */
  pertama: number;
  jumlah: number;
}

export type PetaGagal = Record<string, EntriGagal>;

export interface PenyimpananGagal {
  getItem(kunci: string): string | null;
  setItem(kunci: string, nilai: string): void;
  removeItem(kunci: string): void;
}

/** Kunci akun untuk penghitung: identitas yang diketik, dinormalkan. */
export function kunciAkunGagal(identitas: string): string {
  return identitas.trim().toLowerCase();
}

export function bacaPetaGagal(s: PenyimpananGagal): PetaGagal {
  try {
    const mentah = s.getItem(KUNCI_GAGAL_MASUK);
    if (!mentah) return {};
    const data = JSON.parse(mentah) as unknown;
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const hasil: PetaGagal = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (
        v &&
        typeof v === "object" &&
        typeof (v as EntriGagal).pertama === "number" &&
        typeof (v as EntriGagal).jumlah === "number"
      ) {
        hasil[k] = {
          pertama: (v as EntriGagal).pertama,
          jumlah: (v as EntriGagal).jumlah,
        };
      }
    }
    return hasil;
  } catch {
    return {};
  }
}

function simpanPetaGagal(s: PenyimpananGagal, peta: PetaGagal) {
  try {
    s.setItem(KUNCI_GAGAL_MASUK, JSON.stringify(peta));
  } catch {
    /* penyimpanan penuh/diblokir — penghitung berhenti bekerja,
       mode "selalu" tidak terpengaruh */
  }
}

/** Jumlah gagal yang masih berlaku untuk akun ini pada waktu `sekarang`. */
export function jumlahGagalBerlaku(
  peta: PetaGagal,
  kunciAkun: string,
  sekarang: number
): number {
  const entri = peta[kunciAkun];
  if (!entri) return 0;
  if (sekarang - entri.pertama > JENDELA_GAGAL_MS) return 0;
  return entri.jumlah;
}

/** Catat satu kegagalan sandi; mengembalikan jumlah berlaku sesudahnya. */
export function catatGagal(
  s: PenyimpananGagal,
  kunciAkun: string,
  sekarang: number
): number {
  if (!kunciAkun) return 0;
  const peta = bacaPetaGagal(s);
  const entri = peta[kunciAkun];
  if (!entri || sekarang - entri.pertama > JENDELA_GAGAL_MS) {
    peta[kunciAkun] = { pertama: sekarang, jumlah: 1 };
  } else {
    peta[kunciAkun] = { pertama: entri.pertama, jumlah: entri.jumlah + 1 };
  }
  simpanPetaGagal(s, peta);
  return peta[kunciAkun].jumlah;
}

/** Kosongkan penghitung satu akun (dipanggil sesudah masuk berhasil). */
export function kosongkanGagal(s: PenyimpananGagal, kunciAkun: string) {
  if (!kunciAkun) return;
  const peta = bacaPetaGagal(s);
  if (kunciAkun in peta) {
    delete peta[kunciAkun];
    simpanPetaGagal(s, peta);
  }
}

/**
 * Apakah CAPTCHA wajib ditampilkan/dipenuhi untuk percobaan masuk ini?
 * Mode "selalu": sejak awal. Mode "adaptif": sesudah ambang gagal
 * tercapai dalam jendelanya.
 */
export function captchaWajib(
  konfig: Pick<KonfigCaptchaPublik, "aktif" | "mode">,
  jumlahGagal: number
): boolean {
  if (!konfig.aktif) return false;
  if (konfig.mode === "selalu") return true;
  return jumlahGagal >= AMBANG_GAGAL_CAPTCHA;
}

/* ---------- Pembantu klien (berbicara ke gateway) ---------- */

export type HasilVerifikasiCaptcha =
  | { keadaan: "sukses" }
  | { keadaan: "gagal" }
  | { keadaan: "tak-terjangkau" };

async function pesanDariRespons(r: Response, bawaan: string): Promise<string> {
  try {
    const data = (await r.json()) as { pesan?: unknown };
    if (typeof data.pesan === "string" && data.pesan) return data.pesan;
  } catch {
    /* isi bukan JSON — pakai pesan bawaan */
  }
  return bawaan;
}

/** Config publik untuk halaman login; null bila server tak terjangkau. */
export async function ambilKonfigCaptchaPublik(): Promise<KonfigCaptchaPublik | null> {
  try {
    const r = await fetch("/api/db/captcha/config-publik", {
      cache: "no-store",
    });
    if (!r.ok) return null;
    const data = (await r.json()) as Partial<KonfigCaptchaPublik>;
    return {
      aktif: data.aktif === true,
      mode: data.mode === "selalu" ? "selalu" : "adaptif",
      siteKey: typeof data.siteKey === "string" ? data.siteKey : "",
    };
  } catch {
    return null;
  }
}

/** Config untuk panel admin (secret hanya berupa penanda terdaftar). */
export async function ambilKonfigCaptchaAdmin(): Promise<KonfigCaptchaAdmin> {
  const r = await fetch("/api/db/captcha/config-admin", {
    cache: "no-store",
    headers: { ...headerOtorisasi() },
  });
  if (!r.ok) {
    throw new Error(
      await pesanDariRespons(r, "Gagal membaca pengaturan CAPTCHA di server.")
    );
  }
  const data = (await r.json()) as Partial<KonfigCaptchaAdmin>;
  return {
    aktif: data.aktif === true,
    mode: data.mode === "selalu" ? "selalu" : "adaptif",
    siteKey: typeof data.siteKey === "string" ? data.siteKey : "",
    secretTerdaftar: data.secretTerdaftar === true,
  };
}

/**
 * Simpan config dari panel admin. `secretKey` undefined/kosong berarti
 * "pertahankan secret yang tersimpan" — server yang menerapkannya.
 */
export async function simpanKonfigCaptchaAdmin(isi: {
  aktif: boolean;
  mode: ModeCaptcha;
  siteKey: string;
  secretKey?: string;
}): Promise<KonfigCaptchaAdmin> {
  const r = await fetch("/api/db/captcha/config", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headerOtorisasi() },
    body: JSON.stringify(isi),
  });
  if (!r.ok) {
    throw new Error(
      await pesanDariRespons(r, "Gagal menyimpan pengaturan CAPTCHA di server.")
    );
  }
  const data = (await r.json()) as { konfig?: Partial<KonfigCaptchaAdmin> };
  const k = data.konfig ?? {};
  return {
    aktif: k.aktif === true,
    mode: k.mode === "selalu" ? "selalu" : "adaptif",
    siteKey: typeof k.siteKey === "string" ? k.siteKey : "",
    secretTerdaftar: k.secretTerdaftar === true,
  };
}

/**
 * Minta server memverifikasi token Turnstile. Kegagalan jaringan /
 * respons tak terbaca dibedakan sebagai "tak-terjangkau" agar halaman
 * login bisa berpesan jujur dan TIDAK meloloskan diam-diam.
 */
export async function verifikasiCaptchaDiServer(
  token: string
): Promise<HasilVerifikasiCaptcha> {
  let r: Response;
  try {
    r = await fetch("/api/db/captcha/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ token }),
    });
  } catch {
    return { keadaan: "tak-terjangkau" };
  }
  try {
    const data = (await r.json()) as { sukses?: unknown };
    if (typeof data.sukses !== "boolean") return { keadaan: "tak-terjangkau" };
    return { keadaan: data.sukses ? "sukses" : "gagal" };
  } catch {
    return { keadaan: "tak-terjangkau" };
  }
}
