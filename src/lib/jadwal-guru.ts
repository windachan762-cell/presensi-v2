// Setting Jadwal Guru — jadwal mengajar mingguan per guru yang diatur
// Admin Sekolah (tahap frontend: localStorage perangkat).
// Dipakai halaman admin /admin/jadwal-guru (atur) dan /jadwal guru
// (seksi "Jadwal Saya"), form /presensi (auto-isi + status JP), dan
// form /piket (sesi guru yang digantikan) — lib ini SATU-SATUNYA
// sumber jadwal mengajar.
//
// Model jam: entri menyimpan jamMulai DAN jamSelesai ("HH.MM").
// Jumlah JP adalah TURUNAN OTOMATIS dari rentang jam:
//   jp = bulat((jamSelesai - jamMulai) / menitPerJp)
// dengan menitPerJp dari Pengaturan Honor. Nilai jp hasil hitung itu
// tetap disimpan di entri agar konsumen lama cukup membaca .jp.
// Entri lama/benih tanpa jamSelesai dimigrasi saat dibaca:
//   jamSelesai = jamMulai + jp x menitPerJp.
// Hari yang bisa dijadwalkan hanya Senin–Sabtu (tidak ada Minggu).

import {
  bacaPengaturanHonor,
  PENGATURAN_HONOR_BAWAAN,
} from "./pengaturan-honor";
import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";
import { dataSudahDikosongkan } from "./data-dikosongkan";

export type HariJadwal = "Senin" | "Selasa" | "Rabu" | "Kamis" | "Jumat" | "Sabtu";

export const DAFTAR_HARI: HariJadwal[] = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

export interface EntriJadwalGuru {
  id: string;
  guruSlug: string;
  guruNama: string;
  hari: HariJadwal;
  /** Format titik 24 jam "HH.MM" (pola TimeSelect repo). */
  jamMulai: string;
  /** Format titik 24 jam "HH.MM"; selalu setelah jamMulai. */
  jamSelesai: string;
  /** Turunan otomatis dari rentang jam (lihat hitungJpDariRentang). */
  jp: number;
  mapel: string;
  jenjang: "SMP" | "SMA";
  kelas: string;
  ruang: string;
}

export const KUNCI_JADWAL_GURU = "presensi-v2:jadwal-guru";

/**
 * Slug stabil dari nama guru — gelar depan (Ustadz/Ustadzah) dan gelar
 * belakang (setelah koma) dibuang. Pola yang sama dengan halaman
 * Honor & Penyesuaian admin.
 */
export function slugGuru(nama: string): string {
  const tanpaGelarDepan = nama.replace(/^(ustadzah|ustadz|ust\.?)\s+/i, "");
  const inti = tanpaGelarDepan.split(",")[0] ?? tanpaGelarDepan;
  return inti
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ---------- Bantu jam "HH.MM" ---------- */

const pad2 = (n: number) => String(n).padStart(2, "0");

/** "HH.MM"/"HH:MM" -> menit sejak tengah malam; NaN bila tak sah. */
export function menitDariJam(jam: string): number {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec(String(jam || "").trim());
  if (!m) return Number.NaN;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return Number.NaN;
  return h * 60 + mi;
}

/** Menit sejak tengah malam -> "HH.MM" (dibungkus modulo 24 jam). */
export function jamDariMenit(menit: number): string {
  const total = ((Math.floor(menit) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(total / 60))}.${pad2(total % 60)}`;
}

/** Jam "HH.MM" digeser n menit -> "HH.MM". */
export function tambahMenitKeJam(jam: string, n: number): string {
  const dasar = menitDariJam(jam);
  if (Number.isNaN(dasar)) return jam;
  return jamDariMenit(dasar + n);
}

/* ---------- JP turunan dari rentang jam ---------- */

export interface HasilRentang {
  /** JP hasil hitung: bulat(durasi / menitPerJp), minimal 1 bila rentang sah. */
  jp: number;
  /** Durasi rentang dalam menit (0 bila rentang tidak sah). */
  durasiMenit: number;
  /** true bila durasi tepat kelipatan menitPerJp. */
  kelipatan: boolean;
}

function menitPerJpSah(menitPerJp?: number): number {
  const n = Number(menitPerJp);
  return Number.isInteger(n) && n >= 1 && n <= 240
    ? n
    : PENGATURAN_HONOR_BAWAAN.menitPerJp;
}

/** Rentang sah: kedua jam terbaca dan jamSelesai setelah jamMulai
    (jadwal tidak lintas tengah malam). */
export function rentangValid(mulai: string, selesai: string): boolean {
  const a = menitDariJam(mulai);
  const b = menitDariJam(selesai);
  return Number.isFinite(a) && Number.isFinite(b) && b > a;
}

/**
 * JP OTOMATIS dari rentang jam: jp = bulat(durasi / menitPerJp),
 * minimal 1 untuk rentang sah. Durasi yang bukan kelipatan menitPerJp
 * dibulatkan ke JP terdekat (ditandai kelipatan = false agar form
 * admin bisa menampilkan catatan pembulatan).
 */
export function hitungJpDariRentang(
  mulai: string,
  selesai: string,
  menitPerJp: number = bacaPengaturanHonor().menitPerJp,
): HasilRentang {
  const mpj = menitPerJpSah(menitPerJp);
  const a = menitDariJam(mulai);
  const b = menitDariJam(selesai);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) {
    return { jp: 0, durasiMenit: 0, kelipatan: false };
  }
  const durasiMenit = b - a;
  return {
    jp: Math.max(1, Math.round(durasiMenit / mpj)),
    durasiMenit,
    kelipatan: durasiMenit % mpj === 0,
  };
}

/**
 * Jam selesai efektif satu entri: jamSelesai tersimpan bila sah,
 * selain itu turunan lama jamMulai + jp x menitPerJp (migrasi entri
 * lama yang belum menyimpan jamSelesai).
 */
export function jamSelesaiDari(
  e: Pick<EntriJadwalGuru, "jamMulai" | "jamSelesai" | "jp">,
  menitPerJp: number = bacaPengaturanHonor().menitPerJp,
): string {
  if (e.jamSelesai && rentangValid(e.jamMulai, e.jamSelesai)) {
    return e.jamSelesai;
  }
  const mpj = menitPerJpSah(menitPerJp);
  return tambahMenitKeJam(e.jamMulai, Math.max(0, Math.floor(e.jp) || 0) * mpj);
}

/** Samakan entri dengan model baru: jamSelesai selalu terisi dan jp
    selalu turunan dari rentang jam menurut menitPerJp berjalan. */
function normalisasiEntri(
  e: EntriJadwalGuru,
  menitPerJp: number,
): EntriJadwalGuru {
  const jamSelesai = jamSelesaiDari(e, menitPerJp);
  const hasil = hitungJpDariRentang(e.jamMulai, jamSelesai, menitPerJp);
  return {
    ...e,
    jamSelesai,
    jp: hasil.jp > 0 ? hasil.jp : e.jp,
  };
}

/* ---------- Urutan & anti-bentrok ---------- */

/** Urutan baku semua konsumen: hari Senin->Sabtu, lalu jamMulai naik. */
export function urutkanJadwal(entri: EntriJadwalGuru[]): EntriJadwalGuru[] {
  return [...entri].sort(
    (a, b) =>
      DAFTAR_HARI.indexOf(a.hari) - DAFTAR_HARI.indexOf(b.hari) ||
      a.jamMulai.localeCompare(b.jamMulai),
  );
}

/**
 * Cari entri yang BENTROK dengan calon jadwal: guru yang sama, hari
 * yang sama, dan rentang jam tumpang tindih (ujung yang tepat
 * bersentuhan TIDAK dianggap bentrok). Mengembalikan entri yang
 * bentrok, atau null bila aman. `kecualiId` dipakai saat mengubah
 * entri yang sudah ada agar tidak bentrok dengan dirinya sendiri.
 */
export function cariBentrokJadwal(
  daftar: EntriJadwalGuru[],
  calon: {
    guruSlug: string;
    hari: HariJadwal;
    jamMulai: string;
    jamSelesai: string;
  },
  kecualiId?: string,
): EntriJadwalGuru | null {
  const a1 = menitDariJam(calon.jamMulai);
  const a2 = menitDariJam(calon.jamSelesai);
  if (!Number.isFinite(a1) || !Number.isFinite(a2) || a2 <= a1) return null;
  for (const e of daftar) {
    if (kecualiId && e.id === kecualiId) continue;
    if (e.guruSlug !== calon.guruSlug || e.hari !== calon.hari) continue;
    const b1 = menitDariJam(e.jamMulai);
    const b2 = menitDariJam(jamSelesaiDari(e));
    if (Number.isFinite(b1) && Number.isFinite(b2) && a1 < b2 && b1 < a2) {
      return e;
    }
  }
  return null;
}

// ---------- Benih contoh (3 guru, Senin–Rabu) ----------
// jamSelesai benih = jamMulai + jp x 45 menit (menitPerJp bawaan).

const JADWAL_AWAL: EntriJadwalGuru[] = [
  {
    id: "jg-b1",
    guruSlug: "ahmad-fauzi",
    guruNama: "Ahmad Fauzi",
    hari: "Senin",
    jamMulai: "07.00",
    jamSelesai: "08.30",
    jp: 2,
    mapel: "Matematika",
    jenjang: "SMP",
    kelas: "9A",
    ruang: "Ruang 9A",
  },
  {
    id: "jg-b2",
    guruSlug: "siti-aminah",
    guruNama: "Siti Aminah",
    hari: "Senin",
    jamMulai: "07.00",
    jamSelesai: "08.30",
    jp: 2,
    mapel: "Bahasa Arab",
    jenjang: "SMP",
    kelas: "7B",
    ruang: "Ruang 7B",
  },
  {
    id: "jg-b3",
    guruSlug: "nabila-windasari",
    guruNama: "Nabila Windasari",
    hari: "Senin",
    jamMulai: "09.00",
    jamSelesai: "10.30",
    jp: 2,
    mapel: "Matematika",
    jenjang: "SMP",
    kelas: "8A",
    ruang: "Ruang 8A",
  },
  {
    id: "jg-b4",
    guruSlug: "ahmad-fauzi",
    guruNama: "Ahmad Fauzi",
    hari: "Selasa",
    jamMulai: "08.00",
    jamSelesai: "09.30",
    jp: 2,
    mapel: "Matematika",
    jenjang: "SMA",
    kelas: "XI IPA 1",
    ruang: "Ruang XI IPA 1",
  },
  {
    id: "jg-b5",
    guruSlug: "nabila-windasari",
    guruNama: "Nabila Windasari",
    hari: "Selasa",
    jamMulai: "07.30",
    jamSelesai: "09.00",
    jp: 2,
    mapel: "Matematika",
    jenjang: "SMA",
    kelas: "X-1",
    ruang: "Ruang X-1",
  },
  {
    id: "jg-b6",
    guruSlug: "siti-aminah",
    guruNama: "Siti Aminah",
    hari: "Selasa",
    jamMulai: "10.00",
    jamSelesai: "11.30",
    jp: 2,
    mapel: "Bahasa Arab",
    jenjang: "SMP",
    kelas: "8C",
    ruang: "Ruang 8C",
  },
  {
    id: "jg-b7",
    guruSlug: "ahmad-fauzi",
    guruNama: "Ahmad Fauzi",
    hari: "Rabu",
    jamMulai: "09.30",
    jamSelesai: "11.00",
    jp: 2,
    mapel: "Matematika",
    jenjang: "SMP",
    kelas: "7C",
    ruang: "Ruang 7C",
  },
  {
    id: "jg-b8",
    guruSlug: "nabila-windasari",
    guruNama: "Nabila Windasari",
    hari: "Rabu",
    jamMulai: "10.15",
    jamSelesai: "11.00",
    jp: 1,
    mapel: "Bahasa Inggris",
    jenjang: "SMP",
    kelas: "9B",
    ruang: "Ruang 9B",
  },
];

// ---------- Penyimpanan ----------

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

/**
 * Seluruh entri jadwal; perangkat baru memakai benih contoh. Entri
 * tersimpan selalu dinormalisasi ke model baru (jamSelesai terisi,
 * jp turunan dari rentang) memakai menitPerJp berjalan.
 */
export function bacaJadwalGuru(): EntriJadwalGuru[] {
  // Tahap migrasi 1: tarik data server sekali per sesi peramban;
  // hasil tarikan menggantikan cermin lokal (localStorage) yang
  // dibaca baris-baris di bawah ini — tanda tangan tidak berubah.
  tarikDariServerSekali("jadwal", {
    bacaLokal: () => {
      const data = bacaJSON<EntriJadwalGuru[]>(KUNCI_JADWAL_GURU);
      // Penanda dikosongkan (Reset Total): store kosong = memang
      // kosong, JANGAN bangkitkan benih contoh.
      return Array.isArray(data)
        ? data
        : dataSudahDikosongkan()
          ? []
          : JADWAL_AWAL;
    },
    tulisCermin: (items) => simpanJSON(KUNCI_JADWAL_GURU, items),
  });
  const mpj = bacaPengaturanHonor().menitPerJp;
  const data = bacaJSON<EntriJadwalGuru[]>(KUNCI_JADWAL_GURU);
  const sumber = Array.isArray(data)
    ? data
    : dataSudahDikosongkan()
      ? []
      : JADWAL_AWAL;
  return sumber.map((e) => normalisasiEntri(e, mpj));
}

export function simpanJadwalGuru(daftar: EntriJadwalGuru[]) {
  simpanJSON(KUNCI_JADWAL_GURU, daftar);
  // Dorong isi terbaru ke server (fire-and-forget; gagal jaringan
  // tidak menghalangi pemakaian lokal).
  dorongKeServer("jadwal", daftar);
}

// ---------- CRUD ----------

export function tambahJadwalGuru(
  masukan: Omit<EntriJadwalGuru, "id">,
): EntriJadwalGuru {
  const mpj = bacaPengaturanHonor().menitPerJp;
  const baru: EntriJadwalGuru = normalisasiEntri(
    {
      ...masukan,
      // Akhiran acak: impor massal menambah banyak entri dalam
      // milidetik yang sama — id tidak boleh kembar.
      id: `jg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    },
    mpj,
  );
  simpanJadwalGuru([...bacaJadwalGuru(), baru]);
  return baru;
}

/**
 * Simpan hasil impor Excel satu jenjang secara ATOMIK (satu kali
 * tulis): entri baru diberi id unik dan dinormalisasi, lalu daftar
 * akhir disimpan sekali. Bila `jenjangGanti` diisi (mode Ganti
 * Semua), seluruh jadwal lama jenjang itu dibuang lebih dulu —
 * jadwal jenjang sebelah tidak disentuh. Mengembalikan daftar baru.
 */
export function simpanImporJadwal(
  entriBaru: Omit<EntriJadwalGuru, "id">[],
  jenjangGanti?: "SMP" | "SMA",
): EntriJadwalGuru[] {
  const mpj = bacaPengaturanHonor().menitPerJp;
  const lama = bacaJadwalGuru().filter(
    (e) => !jenjangGanti || e.jenjang !== jenjangGanti,
  );
  const cap = Date.now();
  const baru = entriBaru.map((e, i) =>
    normalisasiEntri(
      {
        ...e,
        // Indeks + akhiran acak: banyak entri dalam milidetik yang
        // sama tidak boleh kembar id-nya.
        id: `jg-${cap}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      },
      mpj,
    ),
  );
  const daftar = [...lama, ...baru];
  simpanJadwalGuru(daftar);
  return daftar;
}

export function ubahJadwalGuru(
  id: string,
  ubahan: Partial<Omit<EntriJadwalGuru, "id">>,
): EntriJadwalGuru[] {
  const mpj = bacaPengaturanHonor().menitPerJp;
  const daftar = bacaJadwalGuru().map((e) =>
    e.id === id ? normalisasiEntri({ ...e, ...ubahan }, mpj) : e,
  );
  simpanJadwalGuru(daftar);
  return daftar;
}

export function hapusJadwalGuru(id: string): EntriJadwalGuru[] {
  const daftar = bacaJadwalGuru().filter((e) => e.id !== id);
  simpanJadwalGuru(daftar);
  return daftar;
}

// ---------- Pengelompokan ----------

/** Entri milik satu guru (berdasarkan slug), urut hari lalu jam. */
export function jadwalPerGuru(slug: string): EntriJadwalGuru[] {
  return urutkanJadwal(bacaJadwalGuru().filter((e) => e.guruSlug === slug));
}

export interface GrupJadwalHari {
  hari: HariJadwal;
  entri: EntriJadwalGuru[];
}

/** Kelompokkan entri per hari Senin→Sabtu; hari kosong tidak disertakan. */
export function grupPerHari(entri: EntriJadwalGuru[]): GrupJadwalHari[] {
  return DAFTAR_HARI.map((hari) => ({
    hari,
    entri: urutkanJadwal(entri.filter((e) => e.hari === hari)),
  })).filter((g) => g.entri.length > 0);
}
