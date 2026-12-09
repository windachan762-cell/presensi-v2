/**
 * LAPISAN TAMPIL SESI — Riwayat & Detail guru Presensi V2.
 *
 * Menggabungkan record sesi nyata dari store terpusat (lib/sesi.ts)
 * dengan tiga kartu contoh lama sebagai data benih tampilan, plus
 * label & format tampil ala repo acuan `aplikasi-presensi-sekolah`:
 * status sesi (Berlangsung/Selesai/Selesai Otomatis/JP Tidak Selesai)
 * diturunkan dari hasil beku & tanggal — record store tidak membawa
 * field status sesi sendiri.
 */

import { bacaSesi, type SesiPresensi } from "./sesi";
import { AKUN_DUMMY } from "./dummy";
import { hariIniWIB, NAMA_BULAN_SINGKAT } from "./periode";
import { dataSudahDikosongkan } from "./data-dikosongkan";
import { slugGuru } from "./jadwal-guru";

/* ---------- Data contoh tampilan (benih) ---------- */

/* Tiga kartu contoh lama Riwayat sebagai record utuh. Tampil hanya
   bila id-nya belum ada di store asli. */
export const SESI_CONTOH: SesiPresensi[] = [
  {
    id: "contoh-acc",
    guruNama: AKUN_DUMMY.nama,
    jenis: "mengajar",
    mapel: "Matematika",
    jenjang: "SMP",
    kelas: "8A",
    ruang: "Ruang Kelas 8A",
    tanggal: "2026-12-14",
    jamMulai: "07.30",
    jamSelesai: "09.00",
    jpRencana: 2,
    fotoNama: "Bukti Presensi Nabila Windasari 2026-12-14 07.30.jpg",
    statusVerifikasi: "acc",
    hasilBeku: {
      jpDibayar: 2,
      jpHangus: 0,
      keterangan: "Dihitung 2 JP dari 2 JP × Rp100.000 = Rp200.000",
      toleransiEfektif: 10,
      jpTuntas: 2,
      bonusToleransi: false,
      kekuranganMenit: null,
      sisaMenit: 0,
    },
  },
  {
    id: "contoh-piket",
    guruNama: "Ustadzah Siti Aminah, S.Pd.",
    jenis: "piket",
    mapel: "Bahasa Inggris",
    jenjang: "SMP",
    kelas: "9B",
    tanggal: "2026-12-15",
    jamMulai: "09.15",
    jamSelesai: "10.45",
    jpRencana: 2,
    fotoNama: "Bukti Presensi Siti Aminah 2026-12-15 09.15.jpg",
    statusVerifikasi: "menunggu",
    hasilBeku: null,
    menggantikan: "Ustadz Ahmad Fauzi, S.Pd.",
    alasanPiket: "Berhalangan hadir",
  },
  {
    id: "contoh-tolak",
    guruNama: AKUN_DUMMY.nama,
    jenis: "mengajar",
    mapel: "Matematika",
    jenjang: "SMP",
    kelas: "7C",
    tanggal: "2026-12-16",
    jamMulai: "10.45",
    jamSelesai: "12.15",
    jpRencana: 2,
    fotoNama: "Bukti Presensi Nabila Windasari 2026-12-16 10.45.jpg",
    statusVerifikasi: "tolak",
    alasanTolak: "Foto bukti kurang jelas",
    hasilBeku: null,
  },
];

/**
 * Daftar tampil Riwayat: record store (terbaru dulu) + contoh yang
 * id-nya belum ada di store. Sesudah Reset Total (penanda
 * dikosongkan aktif), kartu contoh TIDAK digabungkan lagi — daftar
 * murni isi store, kosong berarti memang kosong.
 */
export function bacaSesiGabungan(): SesiPresensi[] {
  const store = [...bacaSesi()].sort((a, b) => {
    if (a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal);
    return (b.diajukanPada ?? "").localeCompare(a.diajukanPada ?? "");
  });
  if (dataSudahDikosongkan()) return store;
  const idStore = new Set(store.map((s) => s.id));
  return [...store, ...SESI_CONTOH.filter((c) => !idStore.has(c.id))];
}

/**
 * SUMBER TUNGGAL hitungan honor guru (F5): sesi Di-ACC milik guru
 * `slug` pada rentang [dari, sampai), dari daftar gabungan yang sama
 * yang tampil di Riwayat. Halaman Honor dan Ringkasan Honor Beranda
 * WAJIB memakai fungsi ini agar daftar, total JP, dan hitungan sesi
 * antar-halaman tidak pernah bertentangan.
 */
export function sesiAccGuruPeriode(
  slug: string,
  dari: string,
  sampai: string,
): SesiPresensi[] {
  return saringSesiAccGuru(bacaSesiGabungan(), slug, dari, sampai);
}

/** Bentuk murni dari saringan yang sama, untuk daftar yang sudah
    dimuat halaman (keadaan React) — semantik identik, satu sumber. */
export function saringSesiAccGuru(
  daftar: SesiPresensi[],
  slug: string,
  dari: string,
  sampai: string,
): SesiPresensi[] {
  return daftar
    .filter(
      (s) =>
        slugGuru(s.guruNama) === slug &&
        s.statusVerifikasi === "acc" &&
        s.tanggal >= dari &&
        s.tanggal < sampai,
    )
    .sort((a, b) =>
      a.tanggal !== b.tanggal
        ? a.tanggal < b.tanggal
          ? -1
          : 1
        : a.jamMulai < b.jamMulai
          ? -1
          : 1,
    );
}

/** Cari record untuk halaman Detail: store dulu, lalu contoh
    (contoh hanya sebelum Reset Total). */
export function cariSesiGabungan(id: string): SesiPresensi | null {
  const dariStore = bacaSesi().find((s) => s.id === id);
  if (dariStore) return dariStore;
  if (dataSudahDikosongkan()) return null;
  return SESI_CONTOH.find((s) => s.id === id) ?? null;
}

export function contohById(id: string): SesiPresensi {
  return SESI_CONTOH.find((s) => s.id === id) ?? SESI_CONTOH[0];
}

/* ---------- Label & format ---------- */

/**
 * Label status sesi ala repo, diturunkan dari fakta record:
 * - ada hasil beku: JP hangus > 0 → "JP Tidak Selesai", selain itu
 *   "Selesai";
 * - belum dibekukan & tanggalnya hari ini/sesudahnya → "Berlangsung";
 * - belum dibekukan & tanggalnya sudah lewat → "Selesai Otomatis"
 *   (jam terencana lewat = sesi efektif selesai otomatis, aturan repo).
 */
export function labelStatusSesi(s: SesiPresensi): string {
  if (s.hasilBeku) {
    return s.hasilBeku.jpHangus > 0 ? "JP Tidak Selesai" : "Selesai";
  }
  return s.tanggal >= hariIniWIB() ? "Berlangsung" : "Selesai Otomatis";
}

const NAMA_HARI = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

/** "2026-12-14" -> "Senin, 14 Des 2026" (dihitung kalender UTC). */
export function formatTanggalSesi(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${NAMA_HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${
    NAMA_BULAN_SINGKAT[d.getUTCMonth()]
  } ${d.getUTCFullYear()}`;
}

/**
 * Kode tampil sesi: tanggal + akhiran id sesi agar UNIK per sesi
 * (dua sesi di tanggal yang sama tidak lagi berbagi kode yang sama):
 * id "PRS-20261214-AB12" -> "#PRS-20261214-AB12".
 */
export function kodeSesi(s: SesiPresensi): string {
  const akhiran = s.id
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-4)
    .toUpperCase();
  return `#PRS-${s.tanggal.replace(/-/g, "")}${akhiran ? `-${akhiran}` : ""}`;
}
