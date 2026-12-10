// Klien Auth Server Presensi V2 (Tahap B — semua data di Turso).
//
// Pembungkus tipis endpoint /api/db/auth/* pada gateway yang sama.
// Token sesi server disimpan di catatan sesi (lib/sesi-login) dan
// dilampirkan sebagai "Authorization: Bearer …" pada SEMUA fetch
// /api/db/* klien (headerOtorisasi dipakai lib sinkron/foto/setelan
// dan halaman admin). Foto <img> tidak bisa membawa header — untuk
// itu server juga menanam cookie httpOnly saat login (lihat gateway).

import { bacaTokenSesi } from "./sesi-login";
import { bacaTokenFcmApk } from "./jembatan-apk";

export interface AkunServer {
  email: string;
  nama: string;
  peran: string;
  nip: string;
  guruId: string | null;
}

export interface HasilLoginServer {
  ok: boolean;
  status: number;
  akun?: AkunServer;
  token?: string;
  idSesi?: string;
  kedaluwarsa?: string;
  perluKode?: boolean;
  tokenPending?: string;
  /** null = akun belum punya kode pemulihan; 0 = habis. */
  sisaKodePemulihan?: number | null;
  pesan?: string;
  jumlahGagal?: number;
  perluCaptcha?: boolean;
  sisaPercobaan?: number;
}

export interface InfoPerangkatLogin {
  ua?: string;
  modelPetunjuk?: string | null;
  versiPlatformPetunjuk?: string | null;
  lokasi?: { lat: number; lng: number; akurasi: number; alamat?: string } | null;
  sumberPerangkat?: "apk" | "web";
  infoApk?: unknown;
}

export function bacaTokenSesiKlien(): string | null {
  return bacaTokenSesi();
}

/** Header otorisasi untuk fetch /api/db/* apa pun. */
export function headerOtorisasi(): Record<string, string> {
  const token = bacaTokenSesiKlien();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface HasilPanggil {
  status: number;
  data: Record<string, unknown>;
}

async function panggil(
  jalur: string,
  opsi: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<HasilPanggil> {
  const token = opsi.token === undefined ? bacaTokenSesiKlien() : opsi.token;
  try {
    const r = await fetch(`/api/db${jalur}`, {
      method: opsi.method ?? "GET",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opsi.body !== undefined ? JSON.stringify(opsi.body) : undefined,
    });
    const data = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: r.status, data };
  } catch {
    return { status: 0, data: { ok: false, pesan: "Tidak dapat terhubung ke server." } };
  }
}

const PESAN_JARINGAN = "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";

export async function loginKeServer(args: {
  identitas: string;
  sandi: string;
  ingatSaya: boolean;
  info: InfoPerangkatLogin;
  tokenCaptcha?: string;
}): Promise<HasilLoginServer> {
  const { status, data } = await panggil("/auth/login", {
    method: "POST",
    token: null,
    body: args,
  });
  if (status === 0) return { ok: false, status, pesan: PESAN_JARINGAN };
  return { ...(data as unknown as HasilLoginServer), status };
}

export async function verifikasiKeServer(
  tokenPending: string,
  isian: { kode?: string; kodePemulihan?: string },
): Promise<HasilLoginServer> {
  const { status, data } = await panggil("/auth/verifikasi", {
    method: "POST",
    token: null,
    body: { tokenPending, ...isian },
  });
  if (status === 0) return { ok: false, status, pesan: PESAN_JARINGAN };
  return { ...(data as unknown as HasilLoginServer), status };
}

/** Pengajuan lupa sandi dari halaman masuk (endpoint publik
    POST /api/db/auth/lupa-sandi). Server selalu menjawab generik;
    fungsi ini tidak membedakan hasil apa pun — pemanggil selalu
    menampilkan pesan sukses yang sama. */
export async function kirimLupaSandiPublik(email: string): Promise<void> {
  await panggil("/auth/lupa-sandi", {
    method: "POST",
    token: null,
    body: { email },
  });
}

/** Validasi token sesi ke server (dipakai PenjagaSesi). */
export async function validasiSesiServer(
  token: string,
): Promise<{ sah: boolean; akun?: AkunServer }> {
  const { status, data } = await panggil("/auth/validasi", {
    method: "POST",
    token,
    body: {},
  });
  return {
    sah: status === 200 && data.ok === true,
    akun: data.akun as AkunServer | undefined,
  };
}

export async function keluarDariServer(token: string): Promise<void> {
  // Token FCM perangkat ikut dikirim agar server menghapusnya —
  // perangkat berhenti menerima push akun yang baru keluar.
  const tokenFcm = bacaTokenFcmApk();
  try {
    window.localStorage.removeItem("presensi-v2:fcm-terdaftar");
  } catch {
    /* abaikan */
  }
  await panggil("/auth/keluar", {
    method: "POST",
    token,
    body: tokenFcm ? { tokenFcm } : {},
  });
}

export interface SayaServer {
  akun: AkunServer;
  totp: { aktif: boolean; sejak: string | null };
  /** null = belum pernah dibuat. */
  sisaKodePemulihan: number | null;
  migrasi: { selesai: boolean; pada: string | null };
}

export async function ambilSayaServer(): Promise<SayaServer | null> {
  const { status, data } = await panggil("/auth/saya");
  if (status !== 200 || data.ok !== true) return null;
  return data as unknown as SayaServer;
}

export async function verifikasiSandiServer(
  sandi: string,
): Promise<{ ok: boolean; pesan?: string }> {
  const { status, data } = await panggil("/auth/verifikasi-sandi", {
    method: "POST",
    body: { sandi },
  });
  return {
    ok: status === 200 && data.ok === true,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function ubahSandiServer(
  sandiLama: string,
  sandiBaru: string,
): Promise<{ ok: boolean; pesan?: string }> {
  const { status, data } = await panggil("/auth/sandi", {
    method: "POST",
    body: { sandiLama, sandiBaru },
  });
  return {
    ok: status === 200 && data.ok === true,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function aturSandiServer(
  email: string,
  sandiBaru: string,
): Promise<{ ok: boolean; pesan?: string }> {
  const { status, data } = await panggil("/auth/atur-sandi", {
    method: "POST",
    body: { email, sandiBaru },
  });
  return {
    ok: status === 200 && data.ok === true,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function aturEmailServer(
  emailBaru: string,
  sandi: string,
): Promise<{ ok: boolean; pesan?: string }> {
  const { status, data } = await panggil("/auth/atur-email", {
    method: "POST",
    body: { emailBaru, sandi },
  });
  return {
    ok: status === 200 && data.ok === true,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function totpMulaiServer(isian: {
  sandi?: string;
  kodeLama?: string;
}): Promise<{ ok: boolean; secret?: string; uri?: string; pesan?: string }> {
  const { status, data } = await panggil("/auth/totp/mulai", {
    method: "POST",
    body: isian,
  });
  return {
    ok: status === 200 && data.ok === true,
    secret: typeof data.secret === "string" ? data.secret : undefined,
    uri: typeof data.uri === "string" ? data.uri : undefined,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function totpKonfirmasiServer(
  kode: string,
): Promise<{ ok: boolean; kodePemulihan?: string[]; pesan?: string }> {
  const { status, data } = await panggil("/auth/totp/konfirmasi", {
    method: "POST",
    body: { kode },
  });
  return {
    ok: status === 200 && data.ok === true,
    kodePemulihan: Array.isArray(data.kodePemulihan)
      ? (data.kodePemulihan as string[])
      : undefined,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function totpBatalServer(): Promise<void> {
  await panggil("/auth/totp/batal", { method: "POST", body: {} });
}

export async function totpNonaktifServer(
  sandi: string,
  kode: string,
): Promise<{ ok: boolean; pesan?: string }> {
  const { status, data } = await panggil("/auth/totp/nonaktif", {
    method: "POST",
    body: { sandi, kode },
  });
  return {
    ok: status === 200 && data.ok === true,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function buatKodePemulihanServer(
  sandi: string,
): Promise<{ ok: boolean; kode?: string[]; pesan?: string }> {
  const { status, data } = await panggil("/auth/kode-pemulihan/buat", {
    method: "POST",
    body: { sandi },
  });
  return {
    ok: status === 200 && data.ok === true,
    kode: Array.isArray(data.kode) ? (data.kode as string[]) : undefined,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function buatPenggunaServer(isian: {
  email: string;
  nama: string;
  peran: string;
  sandi?: string;
  guruId?: string | null;
}): Promise<{ ok: boolean; pesan?: string }> {
  const { status, data } = await panggil("/auth/pengguna", {
    method: "POST",
    body: isian,
  });
  return {
    ok: status === 200 && data.ok === true,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export async function cabutPenggunaServer(
  email: string,
): Promise<{ ok: boolean; pesan?: string }> {
  const { status, data } = await panggil("/auth/pengguna/cabut", {
    method: "POST",
    body: { email },
  });
  return {
    ok: status === 200 && data.ok === true,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}

export interface MuatanMigrasi {
  email: string;
  sandiBukti: string;
  sandiBaru?: string;
  emailBaru?: string;
  totp?: { secret: string; aktif: boolean; sejak: string | null } | null;
  kodePemulihan?: { kode: string; terpakai: boolean }[] | null;
}

export async function migrasiKeServer(
  muatan: MuatanMigrasi,
): Promise<{ ok: boolean; status: number; pesan?: string }> {
  const { status, data } = await panggil("/auth/migrasi", {
    method: "POST",
    token: null,
    body: muatan,
  });
  return {
    ok: status === 200 && data.ok === true,
    status,
    pesan: typeof data.pesan === "string" ? data.pesan : undefined,
  };
}
