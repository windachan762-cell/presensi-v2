/* Data contoh terstruktur untuk Pengajuan Izin / Absen (tahap frontend).
   Pengajuan yang dikirim disimpan di localStorage perangkat ini, lalu
   dibaca halaman lain yang terkait:
   - /piket: sesi izin guru yang login masuk daftar pilihan jadwal piket
     (tunduk pada aturan anti-double klaim yang sama).
   - /riwayat: kartu izin tampil paling atas selama statusnya menunggu.
   Nanti diganti data + alur persetujuan dari backend asli. */

import { profilGuruLogin } from "./dummy";
import {
  bacaJadwalGuru,
  jadwalPerGuru,
  jamSelesaiDari,
  slugGuru,
  type EntriJadwalGuru,
} from "./jadwal-guru";
import {
  NAMA_HARI_ID,
  hariIniWIB,
  labelTanggalLengkap,
  tambahHari,
} from "./periode";
import {
  dorongKeServer,
  dorongKeServerTunggu,
  tarikDariServerSekali,
  type HasilDorongTunggu,
} from "./sinkron-server";
import {
  normalisasiPetaPengganti,
  type PetaPengganti,
} from "./pengganti-inti";

export type { PetaPengganti, PenunjukanPengganti } from "./pengganti-inti";

export interface SesiIzin {
  id: string;
  mapel: string;
  kelas: string;
  jp: string;
  jam: string;
}

/* Jadwal mengajar guru yang login pada tanggal contoh (mapel mengikuti
   akun guru). Id stabil dipakai sebagai kunci klaim piket. */
export const SESI_IZIN: SesiIzin[] = [
  {
    id: "izin-xipa1",
    mapel: "Matematika Wajib",
    kelas: "X IPA 1",
    jp: "JP 1–2",
    jam: "07:30 – 09:00",
  },
  {
    id: "izin-xiipa2",
    mapel: "Matematika Wajib",
    kelas: "XI IPA 2",
    jp: "JP 3–4",
    jam: "09:15 – 10:45",
  },
  {
    id: "izin-viiia",
    mapel: "Matematika",
    kelas: "VIII A",
    jp: "JP 5–6",
    jam: "11:00 – 12:30",
  },
];

/* TANGGAL_IZIN lama (12–17 Mei 2025) adalah tanggal contoh desain
   yang membekukan halaman Izin (F3): hari ini tidak bisa dipilih.
   Kini opsi tanggal DIBANGUN dari hari ini WIB yang sebenarnya. */
export const TANGGAL_IZIN: string[] = [
  "Senin, 12 Mei 2025",
  "Selasa, 13 Mei 2025",
  "Rabu, 14 Mei 2025",
  "Kamis, 15 Mei 2025",
  "Jumat, 16 Mei 2025",
  "Sabtu, 17 Mei 2025",
];

/**
 * Opsi tanggal izin: label "Hari, D Bulan YYYY" mulai HARI INI (WIB)
 * sebanyak `jumlah` hari ke depan — tanggal selalu nyata, tidak
 * pernah membeku di contoh desain.
 */
export function opsiTanggalIzin(jumlah = 31): string[] {
  const hasil: string[] = [];
  let ymd = hariIniWIB();
  for (let i = 0; i < jumlah; i++) {
    hasil.push(labelTanggalLengkap(ymd));
    ymd = tambahHari(ymd, 1);
  }
  return hasil;
}

/** Label tanggal izin untuk hari ini (WIB). */
export function labelHariIniIzin(): string {
  return labelTanggalLengkap(hariIniWIB());
}

export const KATEGORI_IZIN: string[] = [
  "Sakit",
  "Keperluan Keluarga",
  "Tugas Luar / Dinas",
  "Lainnya",
];

/* ---------- Sesi izin dari JADWAL RESMI guru (F3) ----------
   Pilihan sesi/JP pada form izin dulu katalog contoh statis
   (SESI_IZIN). Kini sesi diturunkan dari Setting Jadwal Guru untuk
   hari pada tanggal terpilih, milik guru yang sedang masuk — guru
   tanpa jadwal pada hari itu mendapat daftar kosong yang jujur.
   Id sesi memakai awalan "jadwal:" + id entri jadwal agar stabil
   dan bisa diselesaikan kembali oleh sesiById (dipakai /piket dan
   pencocokan izin di /presensi). */

const AWALAN_SESI_JADWAL = "jadwal:";

function jamTitikKeColon(jam: string): string {
  return jam.replace(/\./g, ":");
}

/** Bangun satu SesiIzin dari entri jadwal + nomor JP awalnya hari itu. */
function sesiIzinDariEntri(entri: EntriJadwalGuru, jpMulai: number): SesiIzin {
  const jpAkhir = jpMulai + Math.max(1, entri.jp) - 1;
  return {
    id: `${AWALAN_SESI_JADWAL}${entri.id}`,
    mapel: entri.mapel,
    kelas: entri.kelas,
    jp: jpAkhir > jpMulai ? `JP ${jpMulai}–${jpAkhir}` : `JP ${jpMulai}`,
    jam: `${jamTitikKeColon(entri.jamMulai)} – ${jamTitikKeColon(
      jamSelesaiDari(entri),
    )}`,
  };
}

/** Semua sesi izin (dari jadwal resmi) seorang guru pada satu hari. */
function sesiIzinSehari(
  entriHari: EntriJadwalGuru[],
): SesiIzin[] {
  const urut = [...entriHari].sort((a, b) =>
    a.jamMulai.localeCompare(b.jamMulai),
  );
  let jpBerikut = 1;
  return urut.map((e) => {
    const sesi = sesiIzinDariEntri(e, jpBerikut);
    jpBerikut += Math.max(1, e.jp);
    return sesi;
  });
}

/**
 * Sesi yang bisa dipilih guru `namaGuru` untuk izin pada tanggal
 * berlabel `tanggalLabel` ("Senin, 12 Mei 2025"): entri jadwal resmi
 * guru itu pada hari tersebut. Minggu / hari tanpa jadwal → [].
 */
export function sesiIzinUntukGuru(
  namaGuru: string,
  tanggalLabel: string,
): SesiIzin[] {
  const tanggal = parseTanggalId(tanggalLabel);
  if (!tanggal) return [];
  const namaHari = NAMA_HARI_ID[tanggal.getDay()];
  const entriHari = jadwalPerGuru(slugGuru(namaGuru)).filter(
    (e) => e.hari === namaHari,
  );
  return sesiIzinSehari(entriHari);
}

/**
 * Label jenis izin mengikuti RENTANG SEBENARNYA (F3): mode rentang
 * satu hari TIDAK berlabel "Beberapa Hari".
 */
export function labelJenisIzin(
  izin: Pick<PengajuanIzin, "mode" | "mulai" | "selesai">,
): string {
  if (izin.mode === "jp") return "Mapel / JP Tertentu";
  return izin.mulai === izin.selesai ? "Satu Hari" : "Beberapa Hari";
}

/** Nama guru pemilik pengajuan izin = akun yang sedang login. */
export function guruIzinNama(): string {
  return profilGuruLogin().nama;
}

/** Id (slug) guru pemilik pengajuan izin, untuk pencocokan di /piket. */
export function guruIzinId(): string {
  return slugGuru(guruIzinNama());
}

export type ModeIzin = "hari" | "jp";

export type StatusIzin = "Menunggu" | "Di-ACC" | "Ditolak";

export interface PengajuanIzin {
  /** Id unik pengajuan (store kini DAFTAR pengajuan, bukan record tunggal). */
  id: string;
  mode: ModeIzin;
  mulai: string;
  selesai: string;
  sesiIds: string[];
  kategori: string;
  alasan: string;
  buktiNama: string | null;
  guru: string;
  /** Keputusan Admin Sekolah atas pengajuan ini. */
  status: StatusIzin;
  /** ISO waktu pengajuan (pengingat antrean cron); absen pada data lama. */
  diajukanPada?: string;
  /** Guru pengganti tertunjuk per sesiId (boleh kosong per sesi).
      Ketersediaannya divalidasi server; status "ditolak" berarti
      pengganti menolak dan reservasi lepas. */
  pengganti?: PetaPengganti;
}

/** Id unik pengajuan izin baru. */
export function buatIdIzin(): string {
  return `izin-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export const IZIN_KEY = "presensi-v2:izin";

/* ---------- Perhitungan hari kerja ---------- */

const BULAN_ID: Record<string, number> = {
  Januari: 0,
  Februari: 1,
  Maret: 2,
  April: 3,
  Mei: 4,
  Juni: 5,
  Juli: 6,
  Agustus: 7,
  September: 8,
  Oktober: 9,
  November: 10,
  Desember: 11,
};

/* "Senin, 12 Mei 2025" -> Date lokal; null bila format tak dikenal. */
export function parseTanggalId(label: string): Date | null {
  const m = label.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (!m) return null;
  const bulan = BULAN_ID[m[2]];
  if (bulan === undefined) return null;
  return new Date(Number(m[3]), bulan, Number(m[1]));
}

/* Hari kerja = Senin s.d. Sabtu (Minggu tidak dihitung), inklusif.
   Negatif bila tanggal selesai sebelum tanggal mulai. */
export function hitungHariKerja(mulai: string, selesai: string): number {
  const a = parseTanggalId(mulai);
  const b = parseTanggalId(selesai);
  if (!a || !b) return 0;
  if (b.getTime() < a.getTime()) return -1;
  let total = 0;
  const d = new Date(a);
  while (d.getTime() <= b.getTime()) {
    if (d.getDay() !== 0) total += 1;
    d.setDate(d.getDate() + 1);
  }
  return total;
}

/* ---------- Teks bantu ---------- */

export function sesiById(id: string): SesiIzin | undefined {
  const contoh = SESI_IZIN.find((s) => s.id === id);
  if (contoh) return contoh;
  /* Sesi dinamis dari jadwal resmi (id "jadwal:<id entri>"): bangun
     kembali dari entri jadwalnya, dengan rentang JP dihitung dari
     urutan entri guru itu pada hari yang sama. */
  if (id.startsWith(AWALAN_SESI_JADWAL)) {
    const idEntri = id.slice(AWALAN_SESI_JADWAL.length);
    const semua = bacaJadwalGuru();
    const entri = semua.find((e) => e.id === idEntri);
    if (!entri) return undefined;
    const seHari = semua.filter(
      (e) => e.guruSlug === entri.guruSlug && e.hari === entri.hari,
    );
    return sesiIzinSehari(seHari).find((s) => s.id === id);
  }
  return undefined;
}

export function teksSesiIzin(sesi: SesiIzin): string {
  return `${sesi.mapel} · ${sesi.kelas}`;
}

export function teksJadwalIzin(sesi: SesiIzin): string {
  return `${sesi.jam} · ${sesi.jp} · Kelas ${sesi.kelas}`;
}

/* Kunci klaim piket untuk sesi yang berasal dari pengajuan izin.
   Stabil per sesi + tanggal mulai izin. */
export function kunciKlaimIzin(sesiId: string, tanggalMulai: string): string {
  return `izin:${sesiId}:${tanggalMulai}`;
}

/* ---------- localStorage: DAFTAR pengajuan ----------
   Store kini berupa daftar pengajuan ber-id dengan status masing-
   masing. Record tunggal lama (objek polos) dimigrasikan saat dibaca
   menjadi daftar berisi satu entri, jadi riwayat lama tidak hilang.
   Pembaca lama memakai pengajuan TERAKHIR (paling baru) sebagai
   pengajuan aktif — perilaku pengguna akhir tidak berubah. */

function sahPengajuan(data: unknown): data is PengajuanIzin {
  return Boolean(
    data &&
      typeof data === "object" &&
      typeof (data as PengajuanIzin).guru === "string" &&
      Array.isArray((data as PengajuanIzin).sesiIds)
  );
}

function normalisasiPengajuan(data: PengajuanIzin): PengajuanIzin {
  const pengganti = normalisasiPetaPengganti(data.pengganti);
  return {
    ...data,
    id: typeof data.id === "string" && data.id ? data.id : buatIdIzin(),
    status:
      data.status === "Di-ACC" || data.status === "Ditolak"
        ? data.status
        : "Menunggu",
    ...(Object.keys(pengganti).length > 0
      ? { pengganti }
      : { pengganti: undefined }),
  };
}

function bacaDaftarIzinMentah(): PengajuanIzin[] {
  try {
    const mentah = window.localStorage.getItem(IZIN_KEY);
    if (!mentah) return [];
    const data: unknown = JSON.parse(mentah);
    if (Array.isArray(data)) {
      return data.filter(sahPengajuan).map(normalisasiPengajuan);
    }
    /* Migrasi record tunggal lama -> daftar satu entri. */
    if (sahPengajuan(data)) return [normalisasiPengajuan(data)];
    return [];
  } catch {
    return [];
  }
}

function simpanDaftarIzinMentah(daftar: PengajuanIzin[]) {
  try {
    if (daftar.length === 0) {
      window.localStorage.removeItem(IZIN_KEY);
    } else {
      window.localStorage.setItem(IZIN_KEY, JSON.stringify(daftar));
    }
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

/** Baca daftar pengajuan. Tahap migrasi 1: pemanggilan pertama per
 *  sesi peramban memicu tarikan data server yang menggantikan
 *  cermin lokal ini. */
export function bacaDaftarIzin(): PengajuanIzin[] {
  tarikDariServerSekali("izin", {
    bacaLokal: () => bacaDaftarIzinMentah(),
    tulisCermin: (items) =>
      simpanDaftarIzinMentah(items as PengajuanIzin[]),
  });
  return bacaDaftarIzinMentah();
}

export function simpanDaftarIzin(daftar: PengajuanIzin[]) {
  simpanDaftarIzinMentah(daftar);
  // Dorong isi terbaru ke server (fire-and-forget; gagal jaringan
  // tidak menghalangi pemakaian lokal).
  dorongKeServer("izin", daftar);
}

/** Pengajuan aktif = entri terakhir daftar (paling baru diajukan). */
export function bacaIzin(): PengajuanIzin | null {
  const daftar = bacaDaftarIzin();
  const slug = guruIzinId();
  const milik = daftar.filter(
    (p) => typeof p.guru === "string" && slugGuru(p.guru) === slug,
  );
  return milik.length > 0 ? milik[milik.length - 1] : null;
}

/** Tambahkan pengajuan baru ke daftar (pengajuan lama tetap tersimpan). */
export function simpanIzin(data: PengajuanIzin) {
  const daftar = bacaDaftarIzin();
  daftar.push(normalisasiPengajuan(data));
  simpanDaftarIzin(daftar);
}

/** Batalkan pengajuan aktif: hanya entri terakhir yang dibuang dari
    daftar; riwayat pengajuan sebelumnya tetap tersimpan. */
export function hapusIzin() {
  const daftar = bacaDaftarIzin();
  const slug = guruIzinId();
  for (let i = daftar.length - 1; i >= 0; i--) {
    if (typeof daftar[i].guru === "string" && slugGuru(daftar[i].guru) === slug) {
      daftar.splice(i, 1);
      break;
    }
  }
  simpanDaftarIzin(daftar);
}

/**
 * Simpan daftar izin dan TUNGGU konfirmasi server. Server
 * memvalidasi ulang ketersediaan guru pengganti; bila ditolak,
 * cermin lokal dikembalikan agar tampilan tidak berbohong dan
 * pesan sebab dari server diteruskan ke pemanggil.
 */
export async function simpanDaftarIzinTunggu(
  daftar: PengajuanIzin[],
): Promise<HasilDorongTunggu> {
  const lama = bacaDaftarIzinMentah();
  const bersih = daftar.map(normalisasiPengajuan);
  simpanDaftarIzinMentah(bersih);
  const hasil = await dorongKeServerTunggu("izin", bersih);
  if (!hasil.ok) simpanDaftarIzinMentah(lama);
  return hasil;
}

/** Tambah pengajuan baru dengan konfirmasi server (validasi pengganti). */
export async function simpanIzinTunggu(
  data: PengajuanIzin,
): Promise<HasilDorongTunggu> {
  const daftar = bacaDaftarIzin();
  daftar.push(normalisasiPengajuan(data));
  return simpanDaftarIzinTunggu(daftar);
}
