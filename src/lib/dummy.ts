// AKUN DUMMY — hanya untuk testing login di tahap frontend.
// Bukan backend/database: kredensial ini dicek di sisi klien saja
// dan WAJIB diganti dengan autentikasi backend sungguhan nanti.
export const AKUN_DUMMY = {
  nama: "Nabila Windasari, S.Pd.",
  nip: "198504122010011002",
  email: "nabila@ypp.sch.id",
  kataSandi: "dummy123",
  kodeOtp: "123456",
  peran: "guru",
} as const;

// AKUN DUMMY ADMIN PEMILIK — akun utama pemilik panel Admin Sekolah.
export const AKUN_ADMIN = {
  nama: "Admin Utama",
  email: "admin@ypp.sch.id",
  kataSandi: "admin123",
  kodeOtp: "123456",
  peran: "pemilik",
} as const;

// AKUN DUMMY ADMIN BIASA — staf admin tanpa hak mengelola akun admin.
export const AKUN_ADMIN_BIASA = {
  nama: "Staf Admin",
  email: "staf@ypp.sch.id",
  kataSandi: "staf123",
  kodeOtp: "123456",
  peran: "admin",
} as const;

/* ---------- Kredensial efektif (override ganti email/sandi) ---------- */
// Perubahan email/sandi yang dilakukan dari panel disimpan sebagai
// override di localStorage dan langsung berlaku pada login berikutnya.
// Kunci peta = email ASLI akun dummy; nilai = email/sandi pengganti.
export const KUNCI_KREDENSIAL_UBAH = "presensi-v2:kredensial-ubah";

export type OverrideKredensial = { emailBaru?: string; sandiBaru?: string };
export type PetaKredensialUbah = Record<string, OverrideKredensial>;

export type AkunDummy = {
  nama: string;
  nip?: string;
  email: string;
  /** Email asli akun (sebelum override) — kunci peta override. */
  emailAsli: string;
  kataSandi: string;
  kodeOtp: string;
  peran: string;
};

const AKUN_DASAR: AkunDummy[] = [
  { ...AKUN_DUMMY, emailAsli: AKUN_DUMMY.email },
  { ...AKUN_ADMIN, emailAsli: AKUN_ADMIN.email },
  { ...AKUN_ADMIN_BIASA, emailAsli: AKUN_ADMIN_BIASA.email },
];

export function bacaKredensialUbah(): PetaKredensialUbah {
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_KREDENSIAL_UBAH);
    if (!mentah) return {};
    const peta = JSON.parse(mentah) as PetaKredensialUbah;
    return peta && typeof peta === "object" ? peta : {};
  } catch {
    return {};
  }
}

export function simpanKredensialUbah(
  emailAkun: string,
  ubah: OverrideKredensial,
): void {
  if (typeof window === "undefined") return;
  try {
    const peta = bacaKredensialUbah();
    const kunci = emailAkun.trim().toLowerCase();
    peta[kunci] = { ...(peta[kunci] ?? {}), ...ubah };
    window.localStorage.setItem(KUNCI_KREDENSIAL_UBAH, JSON.stringify(peta));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

/** Daftar akun dummy SETELAH override ganti email/sandi diterapkan. */
export function akunEfektif(): AkunDummy[] {
  const peta = bacaKredensialUbah();
  return AKUN_DASAR.map((akun) => {
    const o = peta[akun.emailAsli.toLowerCase()];
    if (!o) return akun;
    return {
      ...akun,
      email: o.emailBaru?.trim() ? o.emailBaru.trim() : akun.email,
      kataSandi: o.sandiBaru ? o.sandiBaru : akun.kataSandi,
    };
  });
}

/** Cari akun efektif berdasarkan email efektifnya (tidak peka huruf). */
export function cariAkun(email: string): AkunDummy | undefined {
  const target = email.trim().toLowerCase();
  if (!target) return undefined;
  return akunEfektif().find((a) => a.email.toLowerCase() === target);
}

/** Akun bila pasangan email + sandi cocok dengan kredensial efektif. */
export function cocokkanLogin(
  email: string,
  sandi: string,
): AkunDummy | undefined {
  const akun = cariAkun(email);
  if (!akun || akun.kataSandi !== sandi) return undefined;
  return akun;
}

/* ---------- Profil tunggal akun yang sedang login ---------- */
// SEMUA tampilan & record yang mewakili "saya / pengguna ini" WAJIB
// mengambil identitas dari sini — jangan mengetik nama pribadi di
// halaman. Sumbernya: sesi tersimpan ("presensi-v2:akun-aktif",
// kunci yang sama dengan lib/sesi-login.ts) dicocokkan ke akunEfektif.

const KUNCI_AKUN_AKTIF_PROFIL = "presensi-v2:akun-aktif";

/** Akun efektif milik sesi yang sedang login; null bila tak ada sesi. */
export function akunLoginAktif(): AkunDummy | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(KUNCI_AKUN_AKTIF_PROFIL);
    if (!mentah) return null;
    const sesi = JSON.parse(mentah) as { email?: string };
    if (!sesi.email?.trim()) return null;
    return cariAkun(sesi.email) ?? null;
  } catch {
    return null;
  }
}

/** Profil guru yang sedang login (bawaan: akun guru dummy). */
export function profilGuruLogin(): AkunDummy {
  const akun = akunLoginAktif();
  if (akun && akun.peran === "guru") return akun;
  return { ...AKUN_DUMMY, emailAsli: AKUN_DUMMY.email };
}

/** Profil admin/pemilik yang sedang login (bawaan: akun pemilik). */
export function profilAdminLogin(): AkunDummy {
  const akun = akunLoginAktif();
  if (akun && akun.peran !== "guru") return akun;
  return { ...AKUN_ADMIN, emailAsli: AKUN_ADMIN.email };
}
