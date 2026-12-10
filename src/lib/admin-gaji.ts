// Data & helper Penggajian Admin Presensi V2 (tahap frontend: data contoh + localStorage).

import { periodeBerjalan, periodePertama } from "./periode";
import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";

export interface GuruGaji {
  id: string;
  nama: string;
  inisial: string;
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

const petaCairKeItems = (peta: Record<string, string[]>): unknown[] =>
  Object.entries(peta).map(([id, daftar]) => ({ id, daftar }));

function pastikanSinkronCair() {
  tarikDariServerSekali("gaji-cair", {
    bacaLokal: () => petaCairKeItems(petaCairMentah()),
    tulisCermin: (items) => {
      const peta: Record<string, string[]> = {};
      for (const it of items as { id?: unknown; daftar?: unknown }[]) {
        if (it && typeof it.id === "string") peta[it.id] = saringId(it.daftar);
      }
      try {
        window.localStorage.setItem(KUNCI_CAIR, JSON.stringify(peta));
      } catch {
        /* abaikan */
      }
    },
  });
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
  try {
    window.localStorage.setItem(KUNCI_CAIR, JSON.stringify(peta));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
  dorongKeServer("gaji-cair", petaCairKeItems(peta));
}

/** Label mode penggajian dari simpanan Pengaturan admin. */
export function bacaLabelModeGajian(): string {
  if (typeof window === "undefined") return "Periode Penggajian 2 Minggu";
  return window.localStorage.getItem(KUNCI_MODE) === "bulan"
    ? "Periode Penggajian Bulanan"
    : "Periode Penggajian 2 Minggu";
}
