// Data & helper Penggajian Admin Presensi V2 (tahap frontend: data contoh + localStorage).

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

/** Id guru yang status awalnya sudah cair (bawaan sebelum ada simpanan). */
export const ID_CAIR_AWAL: string[] = ["g4", "g5", "g6"];

export function bacaIdCair(): string[] {
  if (typeof window === "undefined") return [...ID_CAIR_AWAL];
  try {
    const mentah = window.localStorage.getItem(KUNCI_CAIR);
    if (mentah === null) return [...ID_CAIR_AWAL];
    const hasil = JSON.parse(mentah) as unknown;
    if (Array.isArray(hasil)) return hasil.filter((x): x is string => typeof x === "string");
    return [...ID_CAIR_AWAL];
  } catch {
    return [...ID_CAIR_AWAL];
  }
}

export function simpanIdCair(ids: string[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KUNCI_CAIR, JSON.stringify(ids));
}

/** Label mode penggajian dari simpanan Pengaturan admin. */
export function bacaLabelModeGajian(): string {
  if (typeof window === "undefined") return "Periode Penggajian 2 Minggu";
  return window.localStorage.getItem(KUNCI_MODE) === "bulan"
    ? "Periode Penggajian Bulanan"
    : "Periode Penggajian 2 Minggu";
}
