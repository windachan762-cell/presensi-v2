// Data & helper Modul E Admin Presensi V2: Kelola Jadwal (PDF), Pengajuan
// Masuk, Libur Sekolah, dan Pengaturan Admin (tahap frontend: data contoh +
// localStorage perangkat ini).

import {
  bacaDaftarIzin,
  simpanDaftarIzin,
  type PengajuanIzin,
} from "./izin";
import { hariIniWIB } from "./periode";
import { KUNCI_PENGAJUAN_SANDI } from "./pengaturan";
import {
  AKUN_DUMMY,
  cariAkun,
  simpanKredensialUbah,
} from "./dummy";
import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";
import { dataSudahDikosongkan } from "./data-dikosongkan";

/* ---------- Helper umum ---------- */

function bacaJson<T>(kunci: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(kunci);
    if (!mentah) return null;
    return JSON.parse(mentah) as T;
  } catch {
    return null;
  }
}

function simpanJson(kunci: string, nilai: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

const BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

function dua(n: number): string {
  return n.toString().padStart(2, "0");
}

/* "12 Jan 2025, 08:15 WIB" */
export function formatTanggalWaktu(d: Date): string {
  return `${d.getDate()} ${BULAN_SINGKAT[d.getMonth()]} ${d.getFullYear()}, ${dua(d.getHours())}:${dua(d.getMinutes())} WIB`;
}

/* "2026-12-22" -> "22 Des 2026" */
export function formatTanggalInput(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${Number(m[3])} ${BULAN_SINGKAT[Number(m[2]) - 1]} ${m[1]}`;
}

/* Ukuran berkas gaya Indonesia: "980 KB", "2,4 MB". */
export function formatUkuran(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1).replace(".", ",")} MB`;
}

/* ---------- Kelola Jadwal (PDF) ---------- */

export interface JadwalPdf {
  nama: string;
  ukuran: string;
  jenjang: string;
  tanggal: string;
}

export const KUNCI_JADWAL_PDF = "presensi-v2:jadwal-pdf";
export const KUNCI_JADWAL_RIWAYAT = "presensi-v2:jadwal-riwayat";

export const JADWAL_AKTIF_BAWAAN: JadwalPdf = {
  nama: "Jadwal_Mengajar_Genap_2025.pdf",
  ukuran: "2,4 MB",
  jenjang: "SMP & SMA",
  tanggal: "12 Jan 2025, 08:15 WIB",
};

export const RIWAYAT_JADWAL_BAWAAN: JadwalPdf[] = [
  { nama: "Jadwal_Mengajar_Ganjil_2024.pdf", ukuran: "2,1 MB", jenjang: "SMP & SMA", tanggal: "15 Jul 2024" },
  { nama: "Jadwal_Ujian_Akhir_SMA_2024.pdf", ukuran: "1,4 MB", jenjang: "Khusus SMA", tanggal: "28 Mei 2024" },
  { nama: "Jadwal_Ramadhan_SMP_2024.pdf", ukuran: "980 KB", jenjang: "Khusus SMP", tanggal: "10 Mar 2024" },
];

export const PILIHAN_JENJANG = ["SMP & SMA", "Khusus SMP", "Khusus SMA"];

export function bacaJadwalAktif(): JadwalPdf {
  const data = bacaJson<Partial<JadwalPdf>>(KUNCI_JADWAL_PDF);
  if (data && typeof data.nama === "string") {
    return { ...JADWAL_AKTIF_BAWAAN, ...data } as JadwalPdf;
  }
  return JADWAL_AKTIF_BAWAAN;
}

export function simpanJadwalAktif(j: JadwalPdf) {
  simpanJson(KUNCI_JADWAL_PDF, j);
}

export function bacaRiwayatJadwal(): JadwalPdf[] {
  const data = bacaJson<JadwalPdf[]>(KUNCI_JADWAL_RIWAYAT);
  if (Array.isArray(data)) return data;
  // Penanda dikosongkan (Reset Total): riwayat contoh tidak tampil lagi.
  return dataSudahDikosongkan() ? [] : RIWAYAT_JADWAL_BAWAAN;
}

export function simpanRiwayatJadwal(daftar: JadwalPdf[]) {
  simpanJson(KUNCI_JADWAL_RIWAYAT, daftar);
}

/* ----- Model daftar berkas jadwal (penyelarasan repo #80/#53) -----
   Admin mengelola BANYAK berkas PDF jadwal; entri teratas daftar adalah
   yang paling baru diterbitkan dan tayang ke guru. Model lama (satu
   berkas aktif + riwayat) di atas hanya dipertahankan sebagai sumber
   migrasi awal. */

export interface EntriJadwal {
  id: string;
  judul: string;
  namaBerkas: string;
  ukuran: string;
  jenjang: string;
  diterbitkan: string;
}

export const KUNCI_JADWAL_DAFTAR = "presensi-v2:jadwal-daftar";

/* Judul awal dari nama berkas lama: "Jadwal_Mengajar_Genap_2025.pdf"
   -> "Jadwal Mengajar Genap 2025". */
function judulDariNamaBerkas(nama: string): string {
  return nama.replace(/\.pdf$/i, "").replace(/_/g, " ").trim();
}

function keEntriJadwal(j: JadwalPdf, id: string): EntriJadwal {
  return {
    id,
    judul: judulDariNamaBerkas(j.nama),
    namaBerkas: j.nama,
    ukuran: j.ukuran,
    jenjang: j.jenjang,
    diterbitkan: j.tanggal,
  };
}

/* Daftar benih/migrasi: berkas aktif lama menjadi entri teratas,
   disusul riwayat lama. */
export function daftarJadwalAwal(): EntriJadwal[] {
  return [
    keEntriJadwal(bacaJadwalAktif(), "jadwal-lama-aktif"),
    ...bacaRiwayatJadwal().map((r, i) => keEntriJadwal(r, `jadwal-lama-${i}`)),
  ];
}

export function bacaDaftarJadwal(): EntriJadwal[] {
  const data = bacaJson<EntriJadwal[]>(KUNCI_JADWAL_DAFTAR);
  if (Array.isArray(data)) {
    return data.filter(
      (e) => e && typeof e.namaBerkas === "string" && typeof e.judul === "string",
    );
  }
  // Penanda dikosongkan (Reset Total): daftar contoh tidak tampil lagi.
  return dataSudahDikosongkan() ? [] : daftarJadwalAwal();
}

export function simpanDaftarJadwal(daftar: EntriJadwal[]) {
  simpanJson(KUNCI_JADWAL_DAFTAR, daftar);
}

/* Benih tunggal sisi guru bila daftar berkas kosong: berkas aktif lama. */
export function entriJadwalBenih(): EntriJadwal {
  return keEntriJadwal(JADWAL_AKTIF_BAWAAN, "jadwal-benih-guru");
}

/* ---------- Pengajuan Masuk ---------- */

export type StatusPengajuan = "Menunggu" | "Di-ACC" | "Ditolak";

export type IzinAdmin = PengajuanIzin;

/** Pengajuan yang ditinjau admin = pengajuan terakhir pada daftar.
    DIPERTAHANKAN untuk pembaca lama; antrean admin kini memakai
    bacaSemuaIzinAdmin() di bawah. */
export function bacaIzinAdmin(): IzinAdmin | null {
  const daftar = bacaDaftarIzin();
  return daftar.length > 0 ? daftar[daftar.length - 1] : null;
}

/**
 * SEMUA pengajuan izin dari semua guru (audit T3). Versi lama
 * antrean admin hanya membaca entri TERAKHIR daftar — pengajuan
 * "Menunggu" yang lebih lama dari guru yang sama tidak pernah tampil
 * dan tidak pernah bisa diputuskan. Daftar dikembalikan apa adanya
 * (urutan pengajuan); halaman antrean yang mengelompokkan menurut
 * status.
 */
export function bacaSemuaIzinAdmin(): IzinAdmin[] {
  return bacaDaftarIzin();
}

/** Pengajuan izin yang masih menunggu keputusan, semua guru. */
export function bacaIzinMenungguAdmin(): IzinAdmin[] {
  return bacaDaftarIzin().filter((p) => p.status === "Menunggu");
}

/**
 * Tulis keputusan ke pengajuan BERDASARKAN ID-nya (audit T3);
 * pengajuan lain — termasuk milik guru yang sama — tidak berubah.
 * Mengembalikan pengajuan yang diperbarui, atau null bila id tidak
 * ditemukan.
 */
export function putuskanIzin(
  id: string,
  status: StatusPengajuan
): IzinAdmin | null {
  const daftar = bacaDaftarIzin();
  const idx = daftar.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  daftar[idx] = { ...daftar[idx], status };
  simpanDaftarIzin(daftar);
  return daftar[idx];
}

/* Keputusan untuk item contoh statis (izin & perubahan data). */
export const KUNCI_PENGAJUAN_CONTOH = "presensi-v2:admin-pengajuan-contoh";

function mentahKeputusanContoh(): Record<string, StatusPengajuan> {
  return bacaJson<Record<string, StatusPengajuan>>(KUNCI_PENGAJUAN_CONTOH) ?? {};
}

const keputusanContohKeItems = (
  peta: Record<string, StatusPengajuan>
): unknown[] =>
  Object.entries(peta).map(([id, status]) => ({ id, status }));

function pastikanSinkronPengajuanContoh() {
  tarikDariServerSekali("pengajuan-contoh", {
    bacaLokal: () => keputusanContohKeItems(mentahKeputusanContoh()),
    tulisCermin: (items) => {
      const peta: Record<string, StatusPengajuan> = {};
      for (const it of items as { id?: unknown; status?: unknown }[]) {
        if (it && typeof it.id === "string" && typeof it.status === "string") {
          peta[it.id] = it.status as StatusPengajuan;
        }
      }
      simpanJson(KUNCI_PENGAJUAN_CONTOH, peta);
    },
  });
}

export function bacaKeputusanContoh(): Record<string, StatusPengajuan> {
  pastikanSinkronPengajuanContoh();
  return mentahKeputusanContoh();
}

export function simpanKeputusanContoh(id: string, status: StatusPengajuan) {
  const semua = bacaKeputusanContoh();
  semua[id] = status;
  simpanJson(KUNCI_PENGAJUAN_CONTOH, semua);
  dorongKeServer("pengajuan-contoh", keputusanContohKeItems(semua));
}

/* Pengajuan ubah kata sandi dari sisi guru (Pengaturan Guru).
   Record kini membawa identitas pengaju (email + nama) dan sandi
   baru yang diusulkan: sebelumnya record hanya berisi waktu, antrean
   admin selalu menempelkan nama/email akun guru dummy, dan sandi
   usulan tidak pernah tersimpan sehingga ACC admin tidak mengubah
   apa pun. Sandi usulan dibuang dari record begitu diputuskan. */
export interface PengajuanSandi {
  diajukanPada?: string;
  status?: string;
  /** Email akun pengaju (efektif saat mengajukan). */
  email?: string;
  /** Nama pengaju untuk tampilan antrean admin. */
  nama?: string;
  /** Sandi baru yang diusulkan pengaju; berlaku sesudah di-ACC. */
  sandiBaru?: string;
}

/* Sinkronisasi server pengajuan sandi (Migrasi Tahap A): record
   TUNGGAL menjadi domain "pengajuan-sandi" berisi satu item
   ber-id "utama"; cermin kosong berarti tidak ada pengajuan. */
export const ID_PENGAJUAN_SANDI = "utama";

export function pengajuanSandiKeItems(
  data: PengajuanSandi | null
): unknown[] {
  return data ? [{ ...data, id: ID_PENGAJUAN_SANDI }] : [];
}

export function tulisCerminPengajuanSandi(items: unknown[]) {
  if (typeof window === "undefined") return;
  const pertama = (items as (PengajuanSandi & { id?: string })[])[0];
  try {
    if (!pertama) {
      window.localStorage.removeItem(KUNCI_PENGAJUAN_SANDI);
    } else {
      const { id: _id, ...sisa } = pertama;
      window.localStorage.setItem(
        KUNCI_PENGAJUAN_SANDI,
        JSON.stringify(sisa)
      );
    }
  } catch {
    /* abaikan */
  }
}

export function pastikanSinkronPengajuanSandi() {
  tarikDariServerSekali("pengajuan-sandi", {
    bacaLokal: () =>
      pengajuanSandiKeItems(bacaJson<PengajuanSandi>(KUNCI_PENGAJUAN_SANDI)),
    tulisCermin: (items) => tulisCerminPengajuanSandi(items),
  });
}

/** Dorong keadaan pengajuan sandi cermin saat ini ke server —
    dipanggil juga oleh halaman pengaju (pengaturan/ubah-sandi)
    yang menulis kunci cermin secara langsung. */
export function dorongPengajuanSandi() {
  dorongKeServer(
    "pengajuan-sandi",
    pengajuanSandiKeItems(bacaJson<PengajuanSandi>(KUNCI_PENGAJUAN_SANDI))
  );
}

export function bacaPengajuanSandi(): PengajuanSandi | null {
  pastikanSinkronPengajuanSandi();
  return bacaJson<PengajuanSandi>(KUNCI_PENGAJUAN_SANDI);
}

/**
 * Putuskan pengajuan ubah kata sandi. Pada "Di-ACC", sandi usulan
 * pengaju menjadi sandi efektif akunnya lewat override kredensial
 * (kunci = emailAsli akun; pengajuan lama tanpa email diarahkan ke
 * akun guru dummy — satu-satunya pengaju yang mungkin saat itu).
 * Apa pun keputusannya, sandi usulan tidak disimpan lagi sesudahnya.
 */
export function putuskanPengajuanSandi(keputusan: "Di-ACC" | "Ditolak") {
  const data = bacaPengajuanSandi();
  if (!data) return;
  /* TAHAP B: fungsi ini kini HANYA mencatat keputusan pada record.
     Penerapan sandi usulan ke akun pengaju dilakukan pemanggil
     (keamanan.putuskanPengajuan) lewat endpoint atur sandi SERVER
     sesudah keputusan diambil — tidak ada lagi override lokal. */
  const { sandiBaru: _dibuang, ...sisa } = data;
  simpanJson(KUNCI_PENGAJUAN_SANDI, { ...sisa, status: keputusan });
  dorongPengajuanSandi();
}

export function accPengajuanSandi() {
  putuskanPengajuanSandi("Di-ACC");
}

/* ---------- Libur Sekolah ---------- */

export interface PeriodeLibur {
  id: string;
  mulai: string; // "YYYY-MM-DD"
  selesai: string; // "YYYY-MM-DD"
  keterangan: string;
}

export const KUNCI_LIBUR = "presensi-v2:admin-libur";

export const LIBUR_BENIH: PeriodeLibur[] = [
  {
    id: "libur-benih-1",
    mulai: "2026-12-22",
    selesai: "2027-01-03",
    keterangan: "Libur semester ganjil",
  },
];

function bacaLiburMentah(): PeriodeLibur[] {
  // Penanda dikosongkan (Reset Total): store kosong = memang kosong,
  // libur benih contoh TIDAK boleh bangkit lagi (ia bahkan menahan
  // presensi pada rentang tanggalnya).
  const kosongAtauBenih = (): PeriodeLibur[] =>
    dataSudahDikosongkan() ? [] : LIBUR_BENIH;
  if (typeof window === "undefined") return kosongAtauBenih();
  try {
    const mentah = window.localStorage.getItem(KUNCI_LIBUR);
    if (mentah === null) return kosongAtauBenih();
    const data = JSON.parse(mentah) as unknown;
    return Array.isArray(data) ? (data as PeriodeLibur[]) : kosongAtauBenih();
  } catch {
    return kosongAtauBenih();
  }
}

export function bacaLibur(): PeriodeLibur[] {
  // Tahap migrasi 1: tarik data server sekali per sesi peramban;
  // hasil tarikan menggantikan cermin lokal yang dibaca di sini.
  tarikDariServerSekali("libur", {
    bacaLokal: () => bacaLiburMentah(),
    tulisCermin: (items) => simpanJson(KUNCI_LIBUR, items),
  });
  return bacaLiburMentah();
}

export function simpanLibur(daftar: PeriodeLibur[]) {
  simpanJson(KUNCI_LIBUR, daftar);
  // Dorong isi terbaru ke server (fire-and-forget; gagal jaringan
  // tidak menghalangi pemakaian lokal).
  dorongKeServer("libur", daftar);
}

/* Periode libur yang sedang berjalan pada tanggal WIB hari ini
   (inklusif), atau null bila tidak ada. Dipakai form guru untuk
   menahan pengiriman presensi selama libur. Tanggal selalu WIB —
   bukan tanggal lokal perangkat — agar konsisten dengan seluruh
   logika presensi. */
export function liburBerjalanHariIni(): PeriodeLibur | null {
  const iso = hariIniWIB();
  return bacaLibur().find((p) => p.mulai <= iso && iso <= p.selesai) ?? null;
}

export type StatusLibur = "akan" | "berjalan" | "selesai";

export function statusLibur(p: PeriodeLibur): StatusLibur {
  const iso = hariIniWIB();
  if (iso < p.mulai) return "akan";
  if (iso > p.selesai) return "selesai";
  return "berjalan";
}
