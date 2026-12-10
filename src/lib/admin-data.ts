// Data & helper Modul Data Guru & Mapel Admin Presensi V2
// (tahap frontend: data contoh dari desain + localStorage perangkat).

import { dataSudahDikosongkan } from "./data-dikosongkan";
import {
  dorongKeServer,
  dorongKeServerTunggu,
  tarikDariServerSekali,
  type HasilDorongTunggu,
} from "./sinkron-server";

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

// ---------- Sinkronisasi server dataset guru (Migrasi Tahap A) ----------
//
// Dataset guru bersifat KOMPOSIT (tambahan + edit + tombstone hapus +
// penugasan mapel + katalog mapel + sisa reset sandi) — setiap bagian
// menjadi domain server-first sendiri dengan konversi bentuk di sini.
// Tarikan dipicu sekali per sesi oleh pembaca mana pun dari dataset
// ini; bacaLokal SELALU isi mentah tersimpan (bukan hasil hitungan
// ber-cadangan contoh), persis pola domain Tahap 1.

function mentahTambahan(): GuruAdmin[] {
  const data = bacaJSON<GuruAdmin[]>(KUNCI_GURU_TAMBAHAN);
  return Array.isArray(data) ? data : [];
}
function mentahEdit(): Record<string, GuruAdmin> {
  const data = bacaJSON<Record<string, GuruAdmin>>(KUNCI_GURU_EDIT);
  return data && typeof data === "object" ? data : {};
}
function mentahHapus(): string[] {
  const data = bacaJSON<string[]>(KUNCI_GURU_HAPUS);
  return Array.isArray(data) ? data : [];
}
function mentahMapelGuru(): PetaMapelGuru {
  const data = bacaJSON<PetaMapelGuru>(KUNCI_MAPEL_GURU);
  return data && typeof data === "object" ? data : {};
}
function mentahReset(): string[] {
  const data = bacaJSON<string[]>(KUNCI_RESET_SANDI);
  return Array.isArray(data) ? data : [];
}
function mentahKatalog(): KatalogMapel | null {
  const data = bacaJSON<KatalogMapel>(KUNCI_MAPEL);
  return data && Array.isArray(data.smp) && Array.isArray(data.sma) ? data : null;
}

const editKeItems = (peta: Record<string, GuruAdmin>): unknown[] =>
  Object.entries(peta).map(([id, g]) => ({ ...g, id }));
const itemsKeEdit = (items: unknown[]): Record<string, GuruAdmin> => {
  const peta: Record<string, GuruAdmin> = {};
  for (const it of items as GuruAdmin[]) {
    if (it && typeof it.id === "string") peta[it.id] = it;
  }
  return peta;
};
const mapelGuruKeItems = (peta: PetaMapelGuru): unknown[] =>
  Object.entries(peta).map(([id, penugasan]) => ({ id, penugasan }));
const itemsKeMapelGuru = (items: unknown[]): PetaMapelGuru => {
  const peta: PetaMapelGuru = {};
  for (const it of items as { id?: unknown; penugasan?: unknown }[]) {
    if (it && typeof it.id === "string" && Array.isArray(it.penugasan)) {
      peta[it.id] = it.penugasan as PenugasanMapel[];
    }
  }
  return peta;
};
const idsKeItems = (ids: string[]): unknown[] => ids.map((id) => ({ id }));
const itemsKeIds = (items: unknown[]): string[] =>
  (items as { id?: unknown }[])
    .map((it) => (it && typeof it.id === "string" ? it.id : ""))
    .filter(Boolean);

function pastikanSinkronDatasetGuru() {
  tarikDariServerSekali("guru", {
    bacaLokal: () => mentahTambahan(),
    tulisCermin: (items) => simpanJSON(KUNCI_GURU_TAMBAHAN, items),
  });
  tarikDariServerSekali("guru-edit", {
    bacaLokal: () => editKeItems(mentahEdit()),
    tulisCermin: (items) => simpanJSON(KUNCI_GURU_EDIT, itemsKeEdit(items)),
  });
  tarikDariServerSekali("guru-hapus", {
    bacaLokal: () => idsKeItems(mentahHapus()),
    tulisCermin: (items) => simpanJSON(KUNCI_GURU_HAPUS, itemsKeIds(items)),
  });
  tarikDariServerSekali("mapel-guru", {
    bacaLokal: () => mapelGuruKeItems(mentahMapelGuru()),
    tulisCermin: (items) =>
      simpanJSON(KUNCI_MAPEL_GURU, itemsKeMapelGuru(items)),
  });
  tarikDariServerSekali("reset-sandi", {
    bacaLokal: () => idsKeItems(mentahReset()),
    tulisCermin: (items) => simpanJSON(KUNCI_RESET_SANDI, itemsKeIds(items)),
  });
  tarikDariServerSekali("mapel", {
    bacaLokal: () => {
      const k = mentahKatalog();
      return k ? [{ id: "katalog", smp: k.smp, sma: k.sma }] : [];
    },
    tulisCermin: (items) => {
      const pertama = (items as { smp?: unknown; sma?: unknown }[])[0];
      simpanJSON(KUNCI_MAPEL, {
        smp: Array.isArray(pertama?.smp) ? pertama.smp : [],
        sma: Array.isArray(pertama?.sma) ? pertama.sma : [],
      });
    },
  });
}

// ---------- Guru tambahan & hasil edit ----------

export function bacaGuruTambahan(): GuruAdmin[] {
  pastikanSinkronDatasetGuru();
  return mentahTambahan();
}

export function simpanGuruTambahan(daftar: GuruAdmin[]) {
  simpanJSON(KUNCI_GURU_TAMBAHAN, daftar);
  dorongKeServer("guru", daftar);
}

/**
 * Simpan domain dataset dan TUNGGU konfirmasi server (form guru
 * satu jalur — dasar popup jujur + pemulihan antar-domain bila
 * satu domain gagal). Cermin lokal ditulis lebih dulu; bila
 * server menolak, cermin dikembalikan ke keadaan semula agar
 * tampilan tidak berbohong.
 */
export async function simpanGuruTambahanTunggu(
  daftar: GuruAdmin[],
): Promise<HasilDorongTunggu> {
  const lama = mentahTambahan();
  simpanJSON(KUNCI_GURU_TAMBAHAN, daftar);
  const hasil = await dorongKeServerTunggu("guru", daftar);
  if (!hasil.ok) simpanJSON(KUNCI_GURU_TAMBAHAN, lama);
  return hasil;
}

export async function simpanGuruEditTunggu(
  peta: Record<string, GuruAdmin>,
): Promise<HasilDorongTunggu> {
  const lama = mentahEdit();
  simpanJSON(KUNCI_GURU_EDIT, peta);
  const hasil = await dorongKeServerTunggu("guru-edit", editKeItems(peta));
  if (!hasil.ok) simpanJSON(KUNCI_GURU_EDIT, lama);
  return hasil;
}

export async function simpanMapelGuruTunggu(
  peta: PetaMapelGuru,
): Promise<HasilDorongTunggu> {
  const lama = mentahMapelGuru();
  simpanJSON(KUNCI_MAPEL_GURU, peta);
  const hasil = await dorongKeServerTunggu(
    "mapel-guru",
    mapelGuruKeItems(peta),
  );
  if (!hasil.ok) simpanJSON(KUNCI_MAPEL_GURU, lama);
  return hasil;
}

export function bacaGuruEdit(): Record<string, GuruAdmin> {
  pastikanSinkronDatasetGuru();
  return mentahEdit();
}

export function simpanGuruEdit(peta: Record<string, GuruAdmin>) {
  simpanJSON(KUNCI_GURU_EDIT, peta);
  dorongKeServer("guru-edit", editKeItems(peta));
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
  pastikanSinkronDatasetGuru();
  return mentahHapus();
}

export function simpanGuruTerhapus(ids: string[]) {
  simpanJSON(KUNCI_GURU_HAPUS, ids);
  dorongKeServer("guru-hapus", idsKeItems(ids));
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
  pastikanSinkronDatasetGuru();
  const data = bacaJSON<PetaMapelGuru>(KUNCI_MAPEL_GURU);
  if (data && typeof data === "object") return data;
  // Penanda dikosongkan: penugasan contoh tidak dibangun lagi.
  return dataSudahDikosongkan() ? {} : penugasanAwal();
}

/** Isi cermin penugasan mapel apa adanya (tanpa cadangan benih
    penugasanAwal) — basis yang aman untuk tulisan ke server. */
export function bacaMapelGuruMentah(): PetaMapelGuru {
  pastikanSinkronDatasetGuru();
  return mentahMapelGuru();
}

export function simpanMapelGuru(peta: PetaMapelGuru) {
  simpanJSON(KUNCI_MAPEL_GURU, peta);
  dorongKeServer("mapel-guru", mapelGuruKeItems(peta));
}

/**
 * Simpan penugasan mapel MILIK SENDIRI dari formulir guru (Mapel
 * yang Diampu) dan tunggu konfirmasi server — dasar popup jujur.
 * Domain servernya sama persis dengan admin (mapel-guru, sumber
 * tunggal). Sesi guru mengirim HANYA item miliknya; gateway
 * menggabungkannya (gabung-milik) tanpa menyentuh item guru lain.
 * Sesi admin/pemilik (mode guru) mengirim peta utuh seperti alur
 * admin, karena gateway memperlakukan tulisan admin sebagai
 * ganti-utuh — mengirim satu item saja akan menghapus guru lain.
 * Cermin lokal diperbarui lebih dulu; bila server menolak, cermin
 * dikembalikan ke keadaan semula agar tampilan tidak berbohong.
 */
export async function simpanMapelGuruSendiri(
  idItem: string,
  penugasan: PenugasanMapel[],
  sebagaiAdmin: boolean,
): Promise<HasilDorongTunggu> {
  const petaLama = bacaMapelGuru();
  const petaBaru: PetaMapelGuru = { ...petaLama, [idItem]: penugasan };
  simpanJSON(KUNCI_MAPEL_GURU, petaBaru);
  const hasil = sebagaiAdmin
    ? await dorongKeServerTunggu("mapel-guru", mapelGuruKeItems(petaBaru))
    : await dorongKeServerTunggu("mapel-guru", [{ id: idItem, penugasan }]);
  if (!hasil.ok) {
    simpanJSON(KUNCI_MAPEL_GURU, petaLama);
  }
  return hasil;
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
  pastikanSinkronDatasetGuru();
  const data = bacaJSON<string[]>(KUNCI_RESET_SANDI);
  if (Array.isArray(data)) return data;
  // Penanda dikosongkan: permintaan reset contoh tidak tampil lagi.
  return dataSudahDikosongkan() ? [] : RESET_AWAL.map((r) => r.id);
}

export function simpanResetTersisa(ids: string[]) {
  simpanJSON(KUNCI_RESET_SANDI, ids);
  dorongKeServer("reset-sandi", idsKeItems(ids));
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
  pastikanSinkronDatasetGuru();
  const data = bacaJSON<KatalogMapel>(KUNCI_MAPEL);
  if (
    data &&
    Array.isArray(data.smp) &&
    Array.isArray(data.sma) &&
    (data.smp.length > 0 || data.sma.length > 0)
  ) {
    return data;
  }
  /* Katalog tersimpan kosong (perangkat baru menarik server yang
     belum pernah diisi): katalog awal menjadi alas agar dropdown
     mapel form tidak kosong melompong. Sesudah Reset Total
     katalog memang kosong. */
  return dataSudahDikosongkan() ? { smp: [], sma: [] } : katalogAwal();
}

export function simpanKatalogMapel(katalog: KatalogMapel) {
  simpanJSON(KUNCI_MAPEL, katalog);
  dorongKeServer("mapel", [
    { id: "katalog", smp: katalog.smp, sma: katalog.sma },
  ]);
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
