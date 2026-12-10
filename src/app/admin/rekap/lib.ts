// Data & helper Rekap Kehadiran Guru format DH (tahap frontend).
//
// Sumber data utama halaman rekap adalah record sesi nyata
// (lib/sesi-tampil `bacaSesiGabungan`, Di-ACC saja). Dataset contoh
// lama halaman ini dipetakan menjadi record sesi benih
// (SESI_BENIH_REKAP) yang tersebar pada tanggal Periode 1
// (1–14 Mei 2025) agar tampilan DH periode itu tidak kosong.

import type { SesiPresensi } from "../../../lib/sesi";
import { tambahHari } from "../../../lib/periode";
import { dorongSetelan, tarikSetelanSekali } from "../../../lib/setelan-klien";

/* ---------- Pengaturan dokumen (bawaan kode, pola repo) ---------- */

export const PENGATURAN_DOKUMEN = {
  /** Judul baris 1 lembar DH. */
  judulRekap: "DAFTAR HADIR DAN KESEJAHATERAAN GURU",
  /** Judul baris 2 lembar DH. */
  namaYayasan: "YAYASAN PESANTREN IQOMATUR RISALAH DARINGAN",
  /** Kota blok tanda tangan (DEFAULT_SETTINGS repo, persis). */
  kotaTtd: "Grujugan",
  /** Jabatan penanda tangan (DEFAULT_SETTINGS repo, persis). */
  jabatanTtd: "Pengasuh YPP IQOMATUR RISALAH",
  /** Nama penanda tangan (DEFAULT_SETTINGS repo, persis). */
  namaTtd: "K. BAIHAQI ZAINI",
} as const;

/* ---------- Slug inti guru ---------- */

/**
 * Slug inti nama guru (gelar depan/belakang dibuang) — kunci
 * pencocokan penyesuaian & data guru antar dataset contoh, pola
 * `slugGuru` halaman gaji: "Ustadz Ahmad Fauzi, S.Pd" → "ahmad-fauzi".
 */
export function slugInti(nama: string): string {
  const tanpaGelarDepan = nama.replace(/^(ustadzah|ustadz|ust\.?)\s+/i, "");
  const inti = tanpaGelarDepan.split(",")[0] ?? tanpaGelarDepan;
  return inti
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ---------- Sesi benih (dataset contoh lama, dipetakan) ---------- */

interface BenihGuru {
  nama: string;
  mapel: string;
  jenjang: string;
  /** [tanggal, jp] — tersebar dalam Periode 1 (1–14 Mei 2025). */
  sesi: [string, number][];
}

const BENIH: BenihGuru[] = [
  {
    nama: "Ahmad Fauzi",
    mapel: "Matematika",
    jenjang: "SMP",
    sesi: [
      ["2025-05-01", 2], ["2025-05-02", 2], ["2025-05-05", 2],
      ["2025-05-06", 2], ["2025-05-07", 2], ["2025-05-08", 2],
      ["2025-05-09", 2], ["2025-05-12", 2], ["2025-05-13", 2],
      ["2025-05-14", 2],
    ],
  },
  {
    nama: "Siti Aminah",
    mapel: "Bahasa Arab",
    jenjang: "SMA",
    sesi: [
      ["2025-05-01", 2], ["2025-05-03", 2], ["2025-05-05", 2],
      ["2025-05-07", 2], ["2025-05-09", 2], ["2025-05-12", 2],
      ["2025-05-14", 2],
    ],
  },
  {
    nama: "Muhammad Ridwan",
    mapel: "IPA Terpadu",
    jenjang: "SMP",
    sesi: [
      ["2025-05-02", 2], ["2025-05-05", 2], ["2025-05-06", 2],
      ["2025-05-08", 2], ["2025-05-09", 2], ["2025-05-12", 2],
      ["2025-05-13", 2], ["2025-05-14", 2],
    ],
  },
  {
    nama: "Nurul Hidayah",
    mapel: "Bahasa Inggris",
    jenjang: "SMA",
    sesi: [
      ["2025-05-01", 2], ["2025-05-02", 2], ["2025-05-06", 2],
      ["2025-05-08", 2], ["2025-05-12", 2], ["2025-05-13", 2],
    ],
  },
  {
    nama: "Hendra Kusuma",
    mapel: "Pendidikan Agama Islam",
    jenjang: "SMP",
    sesi: [
      ["2025-05-03", 2], ["2025-05-05", 2], ["2025-05-07", 2],
      ["2025-05-09", 2], ["2025-05-13", 2], ["2025-05-14", 2],
    ],
  },
];

function jamSelesaiBenih(jamMulai: string, jp: number): string {
  const [h, m] = jamMulai.split(".").map(Number);
  const total = h * 60 + m + jp * 45;
  const hh = String(Math.floor(total / 60)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}.${mm}`;
}

function bangunBenih(): SesiPresensi[] {
  const out: SesiPresensi[] = [];
  for (const g of BENIH) {
    g.sesi.forEach(([tanggal, jp], i) => {
      out.push({
        id: `benih-${slugInti(g.nama)}-${tanggal}-${i}`,
        guruId: slugInti(g.nama),
        guruNama: g.nama,
        jenis: "mengajar",
        mapel: g.mapel,
        jenjang: g.jenjang,
        tanggal,
        jamMulai: "07.30",
        jamSelesai: jamSelesaiBenih("07.30", jp),
        jpRencana: jp,
        statusVerifikasi: "acc",
        hasilBeku: null,
      });
    });
  }
  // Satu sesi "JP Tidak Selesai" (hasil beku: 1 JP hangus) — penanda *
  // pada sel tanggalnya di grid DH.
  out.push({
    id: "benih-ridwan-tidak-selesai",
    guruId: "muhammad-ridwan",
    guruNama: "Muhammad Ridwan",
    jenis: "mengajar",
    mapel: "IPA Terpadu",
    jenjang: "SMP",
    tanggal: "2025-05-07",
    jamMulai: "10.45",
    jamSelesai: "12.15",
    jpRencana: 2,
    statusVerifikasi: "acc",
    hasilBeku: {
      jpDibayar: 1,
      jpHangus: 1,
      keterangan:
        "Dihitung 1 JP dari 2 JP × Rp100.000 = Rp100.000. 1 JP tidak dihitung — Sesi ditandai Tidak Selesai (Ada keperluan mendadak); durasi baru 45 menit.",
      toleransiEfektif: 10,
      jpTuntas: 1,
      bonusToleransi: false,
      kekuranganMenit: 45,
      sisaMenit: 0,
    },
  });
  // Satu sesi piket — JP-nya masuk ke guru PENGGANTI (Ahmad Fauzi).
  out.push({
    id: "benih-fauzi-piket",
    guruId: "ahmad-fauzi",
    guruNama: "Ahmad Fauzi",
    jenis: "piket",
    mapel: "Pendidikan Agama Islam",
    jenjang: "SMP",
    tanggal: "2025-05-10",
    jamMulai: "09.15",
    jamSelesai: "10.45",
    jpRencana: 2,
    statusVerifikasi: "acc",
    hasilBeku: null,
    menggantikan: "Hendra Kusuma",
    alasanPiket: "Berhalangan hadir",
  });
  return out;
}

export const SESI_BENIH_REKAP: SesiPresensi[] = bangunBenih();

/* ---------- Kalender Rekap per bulan ---------- */

export const KUNCI_KALENDER_REKAP = "presensi-v2:kalender-rekap";

export interface KalenderRekap {
  /** Jumlah hari/kolom tanggal yang tampil untuk bulan itu (1–31). */
  days: number;
  /** Nomor tanggal yang diblok merah (terurut, unik, dalam 1..days). */
  red: number[];
}

/** Jumlah hari kalender asli sebuah bulan. */
export function hariDalamBulan(year: number, monthIdx0: number): number {
  return new Date(Date.UTC(year, monthIdx0 + 1, 0)).getUTCDate();
}

/** Nomor tanggal hari Minggu dalam bulan (bawaan tanggal merah). */
export function mingguDalamBulan(year: number, monthIdx0: number): number[] {
  const out: number[] = [];
  const total = hariDalamBulan(year, monthIdx0);
  for (let d = 1; d <= total; d++) {
    if (new Date(Date.UTC(year, monthIdx0, d)).getUTCDay() === 0) out.push(d);
  }
  return out;
}

/** Kalender bawaan: hari kalender asli + semua Minggu merah. */
export function kalenderBawaan(year: number, monthIdx0: number): KalenderRekap {
  return {
    days: hariDalamBulan(year, monthIdx0),
    red: mingguDalamBulan(year, monthIdx0),
  };
}

/** Kunci bulan "yyyy-mm" untuk penyimpanan kalender rekap. */
export function kunciBulanKalender(year: number, monthIdx0: number): string {
  return `${year}-${String(monthIdx0 + 1).padStart(2, "0")}`;
}

function normalisasiKalender(raw: unknown): KalenderRekap | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<KalenderRekap>;
  const days = Number(r.days);
  if (!Number.isInteger(days) || days < 1 || days > 31) return null;
  const red = Array.isArray(r.red)
    ? Array.from(
        new Set(
          r.red
            .map((v) => Number(v))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= days)
        )
      ).sort((a, b) => a - b)
    : [];
  return { days, red };
}

/* Migrasi Tahap A: peta kalender rekap adalah setelan server
   generik "kalender-rekap" dengan cermin lokal kunci yang sama. */
function tarikKalenderRekap() {
  tarikSetelanSekali("kalender-rekap", {
    bacaCerminMentah: () =>
      typeof window === "undefined"
        ? null
        : window.localStorage.getItem(KUNCI_KALENDER_REKAP),
    tulisCerminMentah: (mentah) => {
      if (typeof window === "undefined") return;
      try {
        if (mentah === null) window.localStorage.removeItem(KUNCI_KALENDER_REKAP);
        else window.localStorage.setItem(KUNCI_KALENDER_REKAP, mentah);
      } catch {
        /* abaikan */
      }
    },
  });
}

function dorongKalenderRekap(semua: Record<string, KalenderRekap>) {
  dorongSetelan("kalender-rekap", semua);
}

/** Seluruh peta kalender tersimpan: { "yyyy-mm": KalenderRekap }. */
export function bacaSemuaKalender(): Record<string, KalenderRekap> {
  tarikKalenderRekap();
  if (typeof window === "undefined") return {};
  try {
    const mentah = window.localStorage.getItem(KUNCI_KALENDER_REKAP);
    if (!mentah) return {};
    const data = JSON.parse(mentah) as Record<string, unknown>;
    const out: Record<string, KalenderRekap> = {};
    for (const [k, v] of Object.entries(data ?? {})) {
      const n = normalisasiKalender(v);
      if (n) out[k] = n;
    }
    return out;
  } catch {
    return {};
  }
}

/** Kalender efektif sebulan: simpanan bila ada, selain itu bawaan. */
export function kalenderUntuk(year: number, monthIdx0: number): KalenderRekap {
  return (
    bacaSemuaKalender()[kunciBulanKalender(year, monthIdx0)] ??
    kalenderBawaan(year, monthIdx0)
  );
}

/**
 * Simpan kalender sebulan lalu BACA ULANG dari penyimpanan —
 * mengembalikan nilai yang benar-benar terbaca (verifikasi simpan).
 */
export function simpanKalender(
  year: number,
  monthIdx0: number,
  kal: KalenderRekap
): KalenderRekap | null {
  if (typeof window === "undefined") return null;
  const bersih = normalisasiKalender({
    days: kal.days,
    red: kal.red.filter((n) => n <= kal.days),
  });
  if (!bersih) return null;
  try {
    const semua = bacaSemuaKalender();
    semua[kunciBulanKalender(year, monthIdx0)] = bersih;
    window.localStorage.setItem(KUNCI_KALENDER_REKAP, JSON.stringify(semua));
    dorongKalenderRekap(semua);
  } catch {
    return null;
  }
  return bacaSemuaKalender()[kunciBulanKalender(year, monthIdx0)] ?? null;
}

/** Hapus simpanan sebulan (kembali ke bawaan kalender asli). */
export function hapusKalender(year: number, monthIdx0: number): void {
  if (typeof window === "undefined") return;
  try {
    const semua = bacaSemuaKalender();
    delete semua[kunciBulanKalender(year, monthIdx0)];
    window.localStorage.setItem(KUNCI_KALENDER_REKAP, JSON.stringify(semua));
    dorongKalenderRekap(semua);
  } catch {
    /* abaikan */
  }
}

/** Tanggal-tanggal (ymd) sebuah rentang — pembantu grid periode. */
export function tanggalRentang(dari: string, sampaiEksklusif: string): string[] {
  const out: string[] = [];
  let cur = dari;
  while (cur < sampaiEksklusif) {
    out.push(cur);
    cur = tambahHari(cur, 1);
  }
  return out;
}
