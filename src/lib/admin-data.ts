// Data & helper Modul Data Guru & Mapel Admin Presensi V2
// (tahap frontend: data contoh dari desain + localStorage perangkat).

import { dataSudahDikosongkan } from "./data-dikosongkan";

export type Jenjang = "SMP" | "SMA" | "SMP/SMA";
export type WarnaAvatar = "mint" | "peach" | "pink";
export type PeranAkun = "guru" | "admin" | "pemilik";

export interface GuruAdmin {
  id: string;
  nama: string;
  email: string;
  nip: string;
  /** Mapel utama (warisan tampilan); penugasan lengkap di PetaMapelGuru. */
  mapel: string;
  jenjang: Jenjang;
  inisial: string;
  avatar: WarnaAvatar;
  aktif: boolean;
  peranAkun: PeranAkun;
  duaFa: boolean;
  /** Tunjangan jabatan per guru (Rp per periode gajian) — pola repo. */
  tunjanganJabatan: number;
  /** Nama data guru lain yang tertaut ke akun ini (boleh kosong). */
  tautanGuru?: string;
  /** Sandi awal akun (contoh tahap frontend; kosong = tidak diubah). */
  sandiAwal?: string;
}

export const GURU_AWAL: GuruAdmin[] = [
  {
    // Samakan persis dengan akun dummy guru (lib/dummy.ts AKUN_DUMMY)
    // agar guru yang masuk bisa dipilih di halaman admin.
    id: "guru-nw",
    nama: "Nabila Windasari, S.Pd.",
    email: "nabila@ypp.sch.id",
    nip: "198504122010011002",
    mapel: "Matematika",
    jenjang: "SMP/SMA",
    inisial: "NW",
    avatar: "peach",
    aktif: true,
    peranAkun: "guru",
    duaFa: true,
    tunjanganJabatan: 0,
  },
  {
    id: "guru-af",
    nama: "Ustadz Ahmad Fauzi, S.Pd",
    email: "ahmad.fauzi@iqomatur.sch.id",
    nip: "198904122015031002",
    mapel: "Matematika",
    jenjang: "SMP/SMA",
    inisial: "AF",
    avatar: "mint",
    aktif: true,
    peranAkun: "admin",
    duaFa: true,
    tunjanganJabatan: 500000,
  },
  {
    id: "guru-sn",
    nama: "Siti Nurhaliza, M.Pd",
    email: "siti.nurhaliza@iqomatur.sch.id",
    nip: "199107192018012004",
    mapel: "Bahasa Indonesia",
    jenjang: "SMP",
    inisial: "SN",
    avatar: "peach",
    aktif: true,
    peranAkun: "guru",
    duaFa: false,
    tunjanganJabatan: 0,
  },
  {
    id: "guru-rk",
    nama: "Ustadz Ridwan Kamil, Lc.",
    email: "ridwan.kamil@iqomatur.sch.id",
    nip: "198711032014021001",
    mapel: "Pendidikan Agama Islam",
    jenjang: "SMP/SMA",
    inisial: "RK",
    avatar: "mint",
    aktif: true,
    peranAkun: "guru",
    duaFa: true,
    tunjanganJabatan: 0,
  },
  {
    id: "guru-ds",
    nama: "Dewi Sartika, S.Si",
    email: "dewi.sartika@iqomatur.sch.id",
    nip: "199302252019032007",
    mapel: "Fisika",
    jenjang: "SMA",
    inisial: "DS",
    avatar: "pink",
    aktif: true,
    peranAkun: "guru",
    duaFa: false,
    tunjanganJabatan: 0,
  },
  {
    id: "guru-hw",
    nama: "Hendra Wijaya, S.Pd",
    email: "hendra.wijaya@iqomatur.sch.id",
    nip: "199008142016041005",
    mapel: "Bahasa Inggris",
    jenjang: "SMP",
    inisial: "HW",
    avatar: "mint",
    aktif: true,
    peranAkun: "guru",
    duaFa: false,
    tunjanganJabatan: 300000,
  },
  {
    id: "guru-nh",
    nama: "Nurul Hidayah, M.Si",
    email: "nurul.hidayah@iqomatur.sch.id",
    nip: "198812092015012003",
    mapel: "Kimia",
    jenjang: "SMA",
    inisial: "NH",
    avatar: "peach",
    aktif: true,
    peranAkun: "admin",
    duaFa: true,
    tunjanganJabatan: 350000,
  },
];

// ---------- Permintaan reset kata sandi ----------

export interface PermintaanReset {
  id: string;
  nama: string;
  email: string;
  waktu: string;
}

export const RESET_AWAL: PermintaanReset[] = [
  {
    id: "reset-af",
    nama: "Ustadz Ahmad Fauzi, S.Pd",
    email: "ahmad.fauzi@iqomatur.sch.id",
    waktu: "Diminta 15 menit lalu",
  },
  {
    id: "reset-sn",
    nama: "Siti Nurhaliza, M.Pd",
    email: "siti.nurhaliza@iqomatur.sch.id",
    waktu: "Diminta 1 jam lalu",
  },
];

// ---------- Kunci localStorage ----------

export const KUNCI_GURU_TAMBAHAN = "presensi-v2:admin-guru-tambahan";
export const KUNCI_GURU_EDIT = "presensi-v2:admin-guru-edit";
export const KUNCI_GURU_HAPUS = "presensi-v2:admin-guru-hapus";
export const KUNCI_MAPEL_GURU = "presensi-v2:admin-mapel-guru";
export const KUNCI_RESET_SANDI = "presensi-v2:admin-reset-sandi";
export const KUNCI_MAPEL = "presensi-v2:admin-mapel";

function bacaJSON<T>(kunci: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(kunci);
    return mentah ? (JSON.parse(mentah) as T) : null;
  } catch {
    return null;
  }
}

function simpanJSON(kunci: string, nilai: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    /* abaikan */
  }
}

// ---------- Guru tambahan & hasil edit ----------

export function bacaGuruTambahan(): GuruAdmin[] {
  const data = bacaJSON<GuruAdmin[]>(KUNCI_GURU_TAMBAHAN);
  return Array.isArray(data) ? data : [];
}

export function simpanGuruTambahan(daftar: GuruAdmin[]) {
  simpanJSON(KUNCI_GURU_TAMBAHAN, daftar);
}

export function bacaGuruEdit(): Record<string, GuruAdmin> {
  const data = bacaJSON<Record<string, GuruAdmin>>(KUNCI_GURU_EDIT);
  return data && typeof data === "object" ? data : {};
}

export function simpanGuruEdit(peta: Record<string, GuruAdmin>) {
  simpanJSON(KUNCI_GURU_EDIT, peta);
}

/** Lengkapi field baru untuk record lama yang tersimpan sebelum perluasan. */
function normalisasiGuru(g: GuruAdmin): GuruAdmin {
  return {
    ...g,
    // NIP boleh kosong (permintaan user 2026-12-10); record lama
    // tanpa field NIP dinormalkan menjadi string kosong.
    nip: typeof g.nip === "string" ? g.nip : "",
    aktif: g.aktif !== false,
    peranAkun: g.peranAkun ?? "guru",
    duaFa: g.duaFa === true,
    tunjanganJabatan: Number(g.tunjanganJabatan) || 0,
  };
}

/** Gabungkan guru bawaan + tambahan, terapkan edit, buang yang terhapus.
    Sesudah Reset Total (penanda dikosongkan aktif), dataset contoh
    GURU_AWAL TIDAK lagi menjadi alas — daftar hanya berisi guru yang
    benar-benar ditambahkan admin. */
export function gabungGuru(
  tambahan: GuruAdmin[],
  edit: Record<string, GuruAdmin>,
  terhapus: string[] = [],
): GuruAdmin[] {
  const alas = dataSudahDikosongkan() ? [] : GURU_AWAL;
  return [...alas, ...tambahan]
    .filter((g) => !terhapus.includes(g.id))
    .map((g) => normalisasiGuru(edit[g.id] ?? g));
}

// ---------- Guru yang dihapus permanen (tombstone) ----------

export function bacaGuruTerhapus(): string[] {
  const data = bacaJSON<string[]>(KUNCI_GURU_HAPUS);
  return Array.isArray(data) ? data : [];
}

export function simpanGuruTerhapus(ids: string[]) {
  simpanJSON(KUNCI_GURU_HAPUS, ids);
}

// ---------- Penugasan mapel per guru ----------

export interface PenugasanMapel {
  jenjang: "SMP" | "SMA";
  mapel: string;
}

/** Peta id guru -> daftar penugasan mapelnya. */
export type PetaMapelGuru = Record<string, PenugasanMapel[]>;

function penugasanAwal(): PetaMapelGuru {
  const peta: PetaMapelGuru = {};
  for (const g of GURU_AWAL) {
    const daftar: PenugasanMapel[] = [];
    if (g.jenjang === "SMP" || g.jenjang === "SMP/SMA") {
      daftar.push({ jenjang: "SMP", mapel: g.mapel });
    }
    if (g.jenjang === "SMA" || g.jenjang === "SMP/SMA") {
      daftar.push({ jenjang: "SMA", mapel: g.mapel });
    }
    peta[g.id] = daftar;
  }
  return peta;
}

export function bacaMapelGuru(): PetaMapelGuru {
  const data = bacaJSON<PetaMapelGuru>(KUNCI_MAPEL_GURU);
  if (data && typeof data === "object") return data;
  // Penanda dikosongkan: penugasan contoh tidak dibangun lagi.
  return dataSudahDikosongkan() ? {} : penugasanAwal();
}

export function simpanMapelGuru(peta: PetaMapelGuru) {
  simpanJSON(KUNCI_MAPEL_GURU, peta);
}

/** Penugasan mapel seorang guru; guru baru tanpa catatan memakai field warisannya. */
export function penugasanDari(
  peta: PetaMapelGuru,
  guru: GuruAdmin,
): PenugasanMapel[] {
  const ada = peta[guru.id];
  if (Array.isArray(ada)) return ada;
  const daftar: PenugasanMapel[] = [];
  if (guru.mapel) {
    if (guru.jenjang === "SMP" || guru.jenjang === "SMP/SMA") {
      daftar.push({ jenjang: "SMP", mapel: guru.mapel });
    }
    if (guru.jenjang === "SMA" || guru.jenjang === "SMP/SMA") {
      daftar.push({ jenjang: "SMA", mapel: guru.mapel });
    }
  }
  return daftar;
}

// ---------- Permintaan reset yang masih tersisa ----------

export function bacaResetTersisa(): string[] {
  const data = bacaJSON<string[]>(KUNCI_RESET_SANDI);
  if (Array.isArray(data)) return data;
  // Penanda dikosongkan: permintaan reset contoh tidak tampil lagi.
  return dataSudahDikosongkan() ? [] : RESET_AWAL.map((r) => r.id);
}

export function simpanResetTersisa(ids: string[]) {
  simpanJSON(KUNCI_RESET_SANDI, ids);
}

// ---------- Katalog mapel ----------

export interface KatalogMapel {
  smp: string[];
  sma: string[];
}

const MAPEL_AWAL_SMP = [
  "Matematika",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "Bahasa Arab",
  "IPA Terpadu",
  "Pendidikan Agama Islam",
];

const MAPEL_AWAL_SMA = [
  "Matematika",
  "Fisika",
  "Kimia",
  "Bahasa Inggris",
  "Pendidikan Agama Islam",
  "Informatika",
];

function katalogAwal(): KatalogMapel {
  const smp = [...MAPEL_AWAL_SMP];
  const sma = [...MAPEL_AWAL_SMA];
  for (const g of GURU_AWAL) {
    if ((g.jenjang === "SMP" || g.jenjang === "SMP/SMA") && !smp.includes(g.mapel)) {
      smp.push(g.mapel);
    }
    if ((g.jenjang === "SMA" || g.jenjang === "SMP/SMA") && !sma.includes(g.mapel)) {
      sma.push(g.mapel);
    }
  }
  return { smp, sma };
}

export function bacaKatalogMapel(): KatalogMapel {
  const data = bacaJSON<KatalogMapel>(KUNCI_MAPEL);
  if (data && Array.isArray(data.smp) && Array.isArray(data.sma)) return data;
  // Penanda dikosongkan: katalog contoh tidak dibangun lagi.
  return dataSudahDikosongkan() ? { smp: [], sma: [] } : katalogAwal();
}

export function simpanKatalogMapel(katalog: KatalogMapel) {
  simpanJSON(KUNCI_MAPEL, katalog);
}

/**
 * Jumlah guru yang memakai mapel tertentu di satu jenjang.
 * Bila peta penugasan diberikan, hitungan mengikuti penugasan per guru;
 * bila tidak, mengikuti field mapel/jenjang warisan pada record guru.
 */
export function hitungPemakaiMapel(
  guru: GuruAdmin[],
  mapel: string,
  jenjang: "smp" | "sma",
  penugasan?: PetaMapelGuru,
): number {
  const target = jenjang === "smp" ? "SMP" : "SMA";
  if (penugasan) {
    return guru.filter((g) =>
      penugasanDari(penugasan, g).some(
        (p) => p.jenjang === target && p.mapel === mapel,
      ),
    ).length;
  }
  return guru.filter(
    (g) => g.mapel === mapel && (g.jenjang === target || g.jenjang === "SMP/SMA"),
  ).length;
}

// ---------- Pembantu tampilan ----------

const KATA_GELAR_DEPAN = ["ustadz", "ustadzah", "ust.", "ust"];

/** Inisial dua huruf dari nama, melewati kata gelar di depan. */
export function inisialDariNama(nama: string): string {
  const kata = nama
    .replace(/[.,]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((k) => !KATA_GELAR_DEPAN.includes(k.toLowerCase()));
  const sumber = kata.length > 0 ? kata : nama.split(/\s+/).filter(Boolean);
  return sumber
    .slice(0, 2)
    .map((k) => k.charAt(0).toUpperCase())
    .join("");
}

const URUTAN_WARNA: WarnaAvatar[] = ["mint", "peach", "pink"];

export function warnaDariNama(nama: string): WarnaAvatar {
  let total = 0;
  for (let i = 0; i < nama.length; i++) total += nama.charCodeAt(i);
  return URUTAN_WARNA[total % URUTAN_WARNA.length];
}
