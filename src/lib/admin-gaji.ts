// Data & helper Penggajian Admin Presensi V2 (tahap frontend: data contoh + localStorage).

import { periodeBerjalan, periodePertama } from "./periode";
import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";

export interface GuruGaji {
  id: string;
  nama: string;
  inisial: string;
  /** Email dataset untuk foto profil (AvatarGuru). */
  email?: string;
  mapel: string;
  jenjang: string;
  jp: number;
  piket: number;
  potongan: number;
  bersih: number;
}

export const PERIODE_LABEL = "1 – 14 Mei 2025";

export const GAJI_GURU: GuruGaji[] = [
  { id: "g1", nama: "Ahmad Fauzi, S.Pd", inisial: "AF", mapel: "Matematika", jenjang: "SMA", jp: 24, piket: 2, potongan: 0, bersih: 1420000 },
  { id: "g2", nama: "Siti Aminah, M.Pd", inisial: "SA", mapel: "Bahasa Arab", jenjang: "SMP", jp: 22, piket: 3, potongan: 50000, bersih: 1310000 },
  { id: "g3", nama: "Budi Santoso, S.Si", inisial: "BS", mapel: "Fisika", jenjang: "SMA", jp: 20, piket: 1, potongan: 0, bersih: 1150000 },
  { id: "g4", nama: "Nurul Hidayah, S.Ag", inisial: "NH", mapel: "Pendidikan Agama Islam", jenjang: "SMP", jp: 24, piket: 2, potongan: 0, bersih: 1420000 },
  { id: "g5", nama: "Rizky Pratama, S.Kom", inisial: "RP", mapel: "Informatika", jenjang: "SMA", jp: 18, piket: 2, potongan: 25000, bersih: 1085000 },
  { id: "g6", nama: "Hendra Wijaya, S.Pd", inisial: "HW", mapel: "Bahasa Indonesia", jenjang: "SMP", jp: 20, piket: 2, potongan: 0, bersih: 1220000 },
];

const KUNCI_CAIR = "presensi-v2:admin-gaji-cair";
const KUNCI_CAIR_NOMINAL = "presensi-v2:admin-gaji-cair-nominal";
const KUNCI_CAIR_WAKTU = "presensi-v2:admin-gaji-cair-waktu";
const KUNCI_MODE = "presensi-v2:mode-gajian";

/** Id guru yang status awalnya sudah cair (bawaan sebelum ada simpanan).
    Audit R2: daftar ini sekarang KOSONG — versi lama menanam g4/g5/g6
    (guru contoh) sebagai "sudah cair" pada perangkat baru, padahal
    belum ada pencairan apa pun. Status cair hanya lahir dari tindakan
    Cairkan admin yang nyata. Konstanta dipertahankan karena halaman
    gaji mengimpornya sebagai nilai awal state. */
export const ID_CAIR_AWAL: string[] = [];

/** Kunci periode yang sedang berjalan (jatuh ke periode pertama
    sebelum domain gajian dimulai) — status cair diikat ke kunci ini. */
function kunciPeriodeBerjalan(): string {
  return (periodeBerjalan() ?? periodePertama()).kunci;
}

function saringId(hasil: unknown): string[] {
  return Array.isArray(hasil)
    ? hasil.filter((x): x is string => typeof x === "string")
    : [];
}

/**
 * Id guru yang sudah cair PADA PERIODE `kunciPeriode` (bawaan: periode
 * berjalan). Format simpanan baru adalah peta { kunciPeriode: id[] } —
 * status cair satu periode TIDAK mengunci periode lain: saat periode
 * berganti, semua guru kembali bisa dicairkan untuk periode baru,
 * sementara di dalam periode yang sama pencairan ganda tetap tertahan
 * (id yang sama tidak pernah tercatat dua kali untuk satu periode).
 * Format lama (daftar datar tanpa periode, dari versi sebelum status
 * diikat periode) diperlakukan sebagai milik periode berjalan saat
 * pertama dibaca, lalu bermigrasi ke format peta pada simpan pertama.
 */
/* Sinkronisasi server status cair (Migrasi Tahap A): peta
   { kunciPeriode: id[] } menjadi domain "gaji-cair" berisi item
   { id: kunciPeriode, daftar: id[] }. bacaLokal memakai peta MENTAH
   tersimpan (format lama daftar datar = milik periode berjalan,
   sama seperti pembacaan efektifnya). */
function petaCairMentah(): Record<string, string[]> {
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_CAIR);
    if (mentah === null) return {};
    const hasil = JSON.parse(mentah) as unknown;
    if (Array.isArray(hasil)) {
      return { [kunciPeriodeBerjalan()]: saringId(hasil) };
    }
    if (hasil && typeof hasil === "object") {
      const peta: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(hasil)) peta[k] = saringId(v);
      return peta;
    }
    return {};
  } catch {
    return {};
  }
}

const petaCairKeItems = (
  peta: Record<string, string[]>,
  petaNominal: PetaNominalCair = {},
  petaWaktu: PetaWaktuCair = {},
): unknown[] =>
  Object.entries(peta).map(([id, daftar]) => {
    const nominal = petaNominal[id];
    const waktu = petaWaktu[id];
    return {
      id,
      daftar,
      ...(nominal && Object.keys(nominal).length > 0 ? { nominal } : {}),
      ...(waktu && Object.keys(waktu).length > 0 ? { waktu } : {}),
    };
  });

function pastikanSinkronCair() {
  tarikDariServerSekali("gaji-cair", {
    bacaLokal: () =>
      petaCairKeItems(petaCairMentah(), petaNominalMentah(), petaWaktuMentah()),
    tulisCermin: (items) => {
      const peta: Record<string, string[]> = {};
      const petaNominal: PetaNominalCair = {};
      const petaWaktu: PetaWaktuCair = {};
      for (const it of items as {
        id?: unknown;
        daftar?: unknown;
        nominal?: unknown;
        waktu?: unknown;
      }[]) {
        if (it && typeof it.id === "string") {
          peta[it.id] = saringId(it.daftar);
          const nominal = saringNominal(it.nominal);
          if (Object.keys(nominal).length > 0) petaNominal[it.id] = nominal;
          const waktu = saringWaktu(it.waktu);
          if (Object.keys(waktu).length > 0) petaWaktu[it.id] = waktu;
        }
      }
      try {
        window.localStorage.setItem(KUNCI_CAIR, JSON.stringify(peta));
        window.localStorage.setItem(
          KUNCI_CAIR_NOMINAL,
          JSON.stringify(petaNominal),
        );
        window.localStorage.setItem(
          KUNCI_CAIR_WAKTU,
          JSON.stringify(petaWaktu),
        );
      } catch {
        /* abaikan */
      }
    },
  });
}

/* ---------- Aturan cair terpusat (bug Rp0 bisa dicairkan) ----------
   Nominal bersih ≤ Rp0 TIDAK PERNAH bisa dicairkan dan tidak
   pernah berstatus "Sudah Cair", apa pun bendera tersimpannya.
   Bendera lama dari masa sebelum aturan ini (guru Rp0 terlanjur
   ditandai cair) tidak dihitung di ringkasan/filter/daftar, dan
   dipangkas oleh pangkasBenderaCairBasi begitu teramati pada
   data yang menetap — sehingga bila nominalnya nanti naik
   > Rp0 pada periode yang sama, guru itu kembali "Belum Cair"
   sampai admin benar-benar mencairkan. Pencairan sah mencatat
   nominal saat cair; bendera tercatat > Rp0 tidak dipangkas
   walau nominal sesaat turun ≤ Rp0 (mis. sesi dibatalkan
   sesudah dibayar) — statusnya kembali "Sudah Cair" begitu
   nominal naik lagi, karena uangnya memang sudah dibayar. */
export type StatusCair = "sudah-cair" | "belum-cair" | "tanpa-honor";

export function bisaDicairkan(nominalBersih: number): boolean {
  return nominalBersih > 0;
}

export function statusCairGuru(
  nominalBersih: number,
  benderaCair: boolean,
  nominalTercatat?: number,
): StatusCair {
  if (!bisaDicairkan(nominalBersih)) return "tanpa-honor";
  if (benderaCair && (nominalTercatat === undefined || nominalTercatat > 0)) {
    return "sudah-cair";
  }
  return "belum-cair";
}

type PetaNominalCair = Record<string, Record<string, number>>;

function saringNominal(hasil: unknown): Record<string, number> {
  if (!hasil || typeof hasil !== "object") return {};
  const peta: Record<string, number> = {};
  for (const [k, v] of Object.entries(hasil)) {
    if (typeof v === "number" && Number.isFinite(v)) peta[k] = v;
  }
  return peta;
}

function petaNominalMentah(): PetaNominalCair {
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_CAIR_NOMINAL);
    if (mentah === null) return {};
    const hasil = JSON.parse(mentah) as unknown;
    if (!hasil || typeof hasil !== "object") return {};
    const peta: PetaNominalCair = {};
    for (const [k, v] of Object.entries(hasil)) peta[k] = saringNominal(v);
    return peta;
  } catch {
    return {};
  }
}

/** Nominal tercatat saat pencairan sah, per id guru, pada periode ini. */
export function bacaNominalCair(
  kunciPeriode: string = kunciPeriodeBerjalan(),
): Record<string, number> {
  pastikanSinkronCair();
  return petaNominalMentah()[kunciPeriode] ?? {};
}

type PetaWaktuCair = Record<string, Record<string, string>>;

function saringWaktu(hasil: unknown): Record<string, string> {
  if (!hasil || typeof hasil !== "object") return {};
  const peta: Record<string, string> = {};
  for (const [k, v] of Object.entries(hasil)) {
    if (typeof v === "string" && v) peta[k] = v;
  }
  return peta;
}

function petaWaktuMentah(): PetaWaktuCair {
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_CAIR_WAKTU);
    if (mentah === null) return {};
    const hasil = JSON.parse(mentah) as unknown;
    if (!hasil || typeof hasil !== "object") return {};
    const peta: PetaWaktuCair = {};
    for (const [k, v] of Object.entries(hasil)) peta[k] = saringWaktu(v);
    return peta;
  } catch {
    return {};
  }
}

export interface CatatanCair {
  /** Nominal yang dicairkan; absen pada record lama. */
  nominal?: number;
  /** Waktu pencairan ISO; absen pada record lama (jangan dikarang). */
  waktu?: string;
}

/** Catatan pencairan (nominal + waktu) per id guru pada periode ini —
    dibaca halaman Honor guru untuk menampilkan status pencairannya. */
export function bacaCatatanCair(
  kunciPeriode: string = kunciPeriodeBerjalan(),
): Record<string, CatatanCair> {
  pastikanSinkronCair();
  const nominal = petaNominalMentah()[kunciPeriode] ?? {};
  const waktu = petaWaktuMentah()[kunciPeriode] ?? {};
  const hasil: Record<string, CatatanCair> = {};
  for (const id of Array.from(new Set([...Object.keys(nominal), ...Object.keys(waktu)]))) {
    hasil[id] = { nominal: nominal[id], waktu: waktu[id] };
  }
  return hasil;
}

export function bacaIdCair(
  kunciPeriode: string = kunciPeriodeBerjalan(),
): string[] {
  pastikanSinkronCair();
  if (typeof window === "undefined") return [...ID_CAIR_AWAL];
  try {
    const mentah = window.localStorage.getItem(KUNCI_CAIR);
    if (mentah === null) {
      // Benih awal hanya berlaku untuk periode berjalan saat ini.
      return kunciPeriode === kunciPeriodeBerjalan()
        ? [...ID_CAIR_AWAL]
        : [];
    }
    const hasil = JSON.parse(mentah) as unknown;
    if (Array.isArray(hasil)) {
      // Format lama: milik periode berjalan, bukan semua periode.
      return kunciPeriode === kunciPeriodeBerjalan() ? saringId(hasil) : [];
    }
    if (hasil && typeof hasil === "object") {
      return saringId((hasil as Record<string, unknown>)[kunciPeriode]);
    }
    return [...ID_CAIR_AWAL];
  } catch {
    return [...ID_CAIR_AWAL];
  }
}

export function simpanIdCair(
  ids: string[],
  kunciPeriode: string = kunciPeriodeBerjalan(),
  catatanBaru: Record<string, CatatanCair> = {},
) {
  if (typeof window === "undefined") return;
  let peta: Record<string, string[]> = {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_CAIR);
    if (mentah !== null) {
      const hasil = JSON.parse(mentah) as unknown;
      if (Array.isArray(hasil)) {
        // Migrasi format lama: daftar datar menjadi milik periode berjalan.
        peta = { [kunciPeriodeBerjalan()]: saringId(hasil) };
      } else if (hasil && typeof hasil === "object") {
        for (const [k, v] of Object.entries(hasil)) peta[k] = saringId(v);
      }
    } else {
      // Belum ada simpanan: benih awal tercatat untuk periode berjalan.
      peta = { [kunciPeriodeBerjalan()]: [...ID_CAIR_AWAL] };
    }
  } catch {
    peta = {};
  }
  peta[kunciPeriode] = Array.from(new Set(ids));
  /* Catatan nominal+waktu: hanya untuk id yang masih berstatus
     cair; catatanBaru (pencairan sah barusan) menimpa yang lama. */
  const petaNominal = petaNominalMentah();
  const petaWaktu = petaWaktuMentah();
  const tercatatNominal: Record<string, number> = {};
  const tercatatWaktu: Record<string, string> = {};
  for (const id of peta[kunciPeriode]) {
    const lamaNominal = petaNominal[kunciPeriode]?.[id];
    if (lamaNominal !== undefined) tercatatNominal[id] = lamaNominal;
    const lamaWaktu = petaWaktu[kunciPeriode]?.[id];
    if (lamaWaktu !== undefined) tercatatWaktu[id] = lamaWaktu;
    if (catatanBaru[id]?.nominal !== undefined) {
      tercatatNominal[id] = catatanBaru[id].nominal;
    }
    if (catatanBaru[id]?.waktu !== undefined) {
      tercatatWaktu[id] = catatanBaru[id].waktu;
    }
  }
  if (Object.keys(tercatatNominal).length > 0) {
    petaNominal[kunciPeriode] = tercatatNominal;
  } else delete petaNominal[kunciPeriode];
  if (Object.keys(tercatatWaktu).length > 0) {
    petaWaktu[kunciPeriode] = tercatatWaktu;
  } else delete petaWaktu[kunciPeriode];
  try {
    window.localStorage.setItem(KUNCI_CAIR, JSON.stringify(peta));
    window.localStorage.setItem(
      KUNCI_CAIR_NOMINAL,
      JSON.stringify(petaNominal),
    );
    window.localStorage.setItem(
      KUNCI_CAIR_WAKTU,
      JSON.stringify(petaWaktu),
    );
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
  dorongKeServer(
    "gaji-cair",
    petaCairKeItems(peta, petaNominal, petaWaktu),
  );
}

/**
 * Pangkas bendera cair Basi: id berflag yang nominal bersihnya
 * kini ≤ Rp0 DAN tidak punya catatan nominal pencairan sah
 * (> Rp0). Bendera seperti itu lahir dari bug lama (Rp0 bisa
 * dicairkan) atau data yang berubah; memangkasnya membuat guru
 * kembali "Belum Cair" begitu nominalnya naik, bukan terlihat
 * sudah dibayar. Pemanggil WAJIB memastikan nominal yang
 * diberikan berasal dari data yang sudah menetap (bukan cermin
 * kosong perangkat segar sebelum tarikan server selesai).
 * Mengembalikan id yang dipangkas.
 */
export function pangkasBenderaCairBasi(
  nominalPerId: Record<string, number>,
  kunciPeriode: string = kunciPeriodeBerjalan(),
): string[] {
  const ids = bacaIdCair(kunciPeriode);
  const tercatat = bacaNominalCair(kunciPeriode);
  const basi = ids.filter(
    (id) =>
      nominalPerId[id] !== undefined &&
      !bisaDicairkan(nominalPerId[id]) &&
      !(tercatat[id] !== undefined && tercatat[id] > 0),
  );
  if (basi.length === 0) return [];
  simpanIdCair(
    ids.filter((id) => !basi.includes(id)),
    kunciPeriode,
  );
  return basi;
}

/** Label mode penggajian dari simpanan Pengaturan admin. */
export function bacaLabelModeGajian(): string {
  if (typeof window === "undefined") return "Periode Penggajian 2 Minggu";
  return window.localStorage.getItem(KUNCI_MODE) === "bulan"
    ? "Periode Penggajian Bulanan"
    : "Periode Penggajian 2 Minggu";
}
