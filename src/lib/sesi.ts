/**
 * STORE SESI PRESENSI NYATA — Presensi V2 (tahap frontend, localStorage).
 *
 * Record sesi yang benar-benar dikirim guru dari form presensi/piket
 * (modul guru menulis ke sini; modul admin membaca untuk antrean
 * verifikasi & riwayat semua guru). Kunci: "presensi-v2:sesi".
 *
 * Status verifikasi mengikuti label repo: menunggu | acc | tolak.
 * Hasil hitungan JP yang sudah dibekukan (hasilBeku) TIDAK dihitung
 * ulang di sisi admin — admin hanya menampilkan jpDibayar &
 * keterangan dari fakta beku itu (aturan repo: perubahan pengaturan
 * belakangan tidak menulis ulang sejarah).
 */

import {
  bacaPengaturanHonor,
  hitungJpEfektif,
  type HasilJpEfektif,
} from "./pengaturan-honor";
import { hariIniWIB } from "./periode";
import type { LokasiPresensi } from "./lokasi";
import {
  dorongKeServer,
  dorongKeServerTunggu,
  tarikDariServerSekali,
} from "./sinkron-server";

export type { LokasiPresensi } from "./lokasi";

export type StatusVerifikasiSesi = "menunggu" | "acc" | "tolak";
export type JenisSesi = "mengajar" | "piket";

/**
 * Status jalannya sesi (konsep repo `selesai_jenis`): sesi yang baru
 * dikirim berstatus "berlangsung" sampai guru menandainya "selesai"
 * (manual) / "tidak-selesai" (dini + alasan), atau "selesai-otomatis"
 * saat jam selesai rencana terlewati. Record lama tanpa field ini
 * dianggap sudah terekam selesai (tidak mengunci form).
 */
export type StatusSesi =
  | "berlangsung"
  | "selesai"
  | "selesai-otomatis"
  | "tidak-selesai";

export interface SesiPresensi {
  id: string;
  guruId?: string;
  guruNama: string;
  jenis: JenisSesi;
  mapel: string;
  jenjang?: string;
  /** Kelas/ruang gabungan bila sumber tidak memisahkannya. */
  kelas?: string;
  ruang?: string;
  materi?: string;
  /** Tanggal mengajar (yyyy-mm-dd). */
  tanggal: string;
  /** Jam mulai format titik 24 jam, mis. "07.30". */
  jamMulai: string;
  /** Jam selesai terencana format titik 24 jam, mis. "09.00". */
  jamSelesai: string;
  jpRencana: number;
  fotoDataUrl?: string;
  fotoNama?: string;
  /** Id foto bukti di server (Turso, tabel foto_bukti). Bila terisi,
   *  tampilan memakai /api/db/foto/bukti/<id>; foto server otomatis
   *  terhapus setelah 60 hari — fotoDataUrl lokal tetap cadangan. */
  fotoId?: string;
  /** Lokasi perangkat saat presensi dikirim; null = tidak tersedia
   *  (izin ditolak / perangkat tidak mendukung) dan ditampilkan
   *  sebagai "Lokasi tidak tersedia". */
  lokasi?: LokasiPresensi | null;
  statusVerifikasi: StatusVerifikasiSesi;
  alasanTolak?: string;
  /** Hasil hitungan pintar JP yang dibekukan saat sesi selesai. */
  hasilBeku?: HasilJpEfektif | null;
  /** Khusus piket: nama guru yang digantikan. */
  menggantikan?: string;
  /** Khusus piket: alasan menggantikan (wajib di form). */
  alasanPiket?: string;
  /** Khusus piket tertunjuk: siapa yang menunjuk pengganti ini
      (nama guru yang absen / nama Admin Sekolah). */
  ditunjukOleh?: string;
  /** Waktu pengiriman (ISO) bila dicatat pengirim. */
  diajukanPada?: string;
  /* --- Siklus hidup sesi (modul Inti Sesi) --- */
  /** Status jalannya sesi; absen = record lama yang sudah terekam. */
  statusSesi?: StatusSesi;
  /** Snapshot menit per JP saat sesi dibuat (pembekuan hitungan). */
  menitPerJp?: number;
  /** Alasan wajib bila sesi ditandai "tidak-selesai". */
  alasanTidakSelesai?: string;
  /** Khusus piket: info penggantian terstruktur. */
  piketInfo?: { digantiNama: string; alasan: string };
  /** ISO timestamp pembuatan record. */
  dibuatPada?: string;
}

export const KUNCI_SESI = "presensi-v2:sesi";

function sesiSah(s: unknown): s is SesiPresensi {
  if (!s || typeof s !== "object") return false;
  const r = s as Partial<SesiPresensi>;
  return (
    typeof r.id === "string" &&
    typeof r.guruNama === "string" &&
    typeof r.tanggal === "string" &&
    typeof r.mapel === "string"
  );
}

function bacaSesiMentah(): SesiPresensi[] {
  if (typeof window === "undefined") return [];
  try {
    const mentah = window.localStorage.getItem(KUNCI_SESI);
    if (!mentah) return [];
    const data = JSON.parse(mentah) as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter(sesiSah).map((s) => ({
      ...s,
      jenis: s.jenis === "piket" ? "piket" : "mengajar",
      statusVerifikasi:
        s.statusVerifikasi === "acc" || s.statusVerifikasi === "tolak"
          ? s.statusVerifikasi
          : "menunggu",
      jpRencana: Math.max(0, Math.floor(Number(s.jpRencana) || 0)),
      // Hasil beku bentuk lama/rusak (jpDibayar bukan angka) dibuang:
      // tanpa ini NaN merambat ke Honor/Gaji/Rekap (RpNaN).
      hasilBeku:
        s.hasilBeku &&
        typeof s.hasilBeku === "object" &&
        Number.isFinite(Number(s.hasilBeku.jpDibayar))
          ? {
              ...s.hasilBeku,
              jpDibayar: Math.max(0, Number(s.hasilBeku.jpDibayar)),
              tarifJp: Number.isFinite(Number(s.hasilBeku.tarifJp))
                ? Number(s.hasilBeku.tarifJp)
                : undefined,
            }
          : null,
    }));
  } catch {
    return [];
  }
}

function simpanSemuaSesiMentah(daftar: SesiPresensi[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_SESI, JSON.stringify(daftar));
  } catch {
    /* penyimpanan penuh/ditolak — abaikan */
  }
}

/**
 * Salinan sesi untuk server: fotoDataUrl TIDAK PERNAH ikut payload
 * domain sesi (audit T1). Alasan: payload dikirim UTUH per domain
 * pada setiap penulisan — data URL ±150 KB per sesi membuat total
 * payload melewati batas body server sesudah puluhan sesi dan
 * sesudah itu SETIAP dorongan ditolak (sinkron mati senyap). Foto
 * bukti punya jalur sendiri (tabel foto_bukti lewat /api/db/foto/
 * bukti); sesi yang fotonya belum terunggah ditangani
 * unggahFotoTertunda() di bawah — fotoId-nya dicatat begitu unggahan
 * berhasil, dan dorongan berikutnya membawa fotoId itu.
 */
function salinanSesiUntukServer(s: SesiPresensi): SesiPresensi {
  if (!s.fotoDataUrl) return s;
  const salinan = { ...s };
  delete salinan.fotoDataUrl;
  return salinan;
}

/* ---------- Unggahan foto bukti tertunda (audit T1) ----------
   Sesi yang punya foto lokal (fotoDataUrl) tetapi belum punya
   fotoId — biasanya karena unggahan saat kirim presensi gagal
   jaringan — diunggah lewat jalur foto pada setiap penulisan/bacaan
   store sampai berhasil. Id yang sedang diunggah ditandai agar tidak
   ada unggahan ganda; keberhasilan dicatat lewat ubahSesi (yang
   sekaligus mendorong ulang domain dengan fotoId terisi). Kegagalan
   dibiarkan untuk dicoba lagi pada pemanggilan berikutnya. */
const unggahFotoBerjalan = new Set<string>();

async function unggahFotoTertunda(daftar: SesiPresensi[]): Promise<void> {
  if (typeof window === "undefined") return;
  const { unggahFotoBukti } = await import("./foto-klien");
  for (const s of daftar) {
    if (!s.fotoDataUrl || s.fotoId || unggahFotoBerjalan.has(s.id)) continue;
    unggahFotoBerjalan.add(s.id);
    try {
      const fotoId = await unggahFotoBukti(s.id, s.fotoDataUrl);
      if (fotoId) ubahSesi(s.id, { fotoId });
    } catch {
      /* jaringan — dicoba lagi pada penulisan/bacaan berikutnya */
    } finally {
      unggahFotoBerjalan.delete(s.id);
    }
  }
}

/** Seluruh sesi nyata tersimpan (paling lama dulu sesuai urutan simpan).
 *  Tahap migrasi 1: pemanggilan pertama per sesi peramban memicu
 *  tarikan data server yang menggantikan cermin lokal ini. */
export function bacaSesi(): SesiPresensi[] {
  tarikDariServerSekali("sesi", {
    bacaLokal: () => bacaSesiMentah(),
    tulisCermin: (items) =>
      simpanSemuaSesiMentah(items as SesiPresensi[]),
    untukServer: (items) =>
      (items as SesiPresensi[]).map(salinanSesiUntukServer),
  });
  const daftar = bacaSesiMentah();
  // Foto lokal yang belum terunggah ke server diunggah sekarang
  // (audit T1) — fire-and-forget, tidak menahan bacaan.
  void unggahFotoTertunda(daftar);
  return daftar;
}

export function simpanSemuaSesi(daftar: SesiPresensi[]): void {
  simpanSemuaSesiMentah(daftar);
  // Dorong isi terbaru ke server (fire-and-forget; gagal jaringan
  // tidak menghalangi pemakaian lokal).
  dorongKeServer("sesi", daftar.map(salinanSesiUntukServer));
  void unggahFotoTertunda(daftar);
}

/** Tambah satu sesi baru (dipakai form guru); mengembalikan record-nya. */
export function tambahSesi(
  masukan: Omit<SesiPresensi, "id" | "statusVerifikasi"> &
    Partial<Pick<SesiPresensi, "id" | "statusVerifikasi">>
): SesiPresensi {
  const sesi: SesiPresensi = {
    ...masukan,
    id:
      masukan.id ??
      `sesi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    statusVerifikasi: masukan.statusVerifikasi ?? "menunggu",
  };
  simpanSemuaSesi([...bacaSesi(), sesi]);
  return sesi;
}

/**
 * Tambah sesi baru dan TUNGGU konfirmasi server (piket: balapan
 * klaim / reservasi / mode ditolak server dengan pesan spesifik).
 * Cermin lokal dikembalikan bila server menolak.
 */
export async function tambahSesiTunggu(
  masukan: Omit<SesiPresensi, "id" | "statusVerifikasi"> &
    Partial<Pick<SesiPresensi, "id" | "statusVerifikasi">>,
): Promise<
  | { ok: true; sesi: SesiPresensi }
  | { ok: false; pesan: string }
> {
  const sesi: SesiPresensi = {
    ...masukan,
    id:
      masukan.id ??
      `sesi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    statusVerifikasi: masukan.statusVerifikasi ?? "menunggu",
  };
  const sebelum = bacaSesi();
  const daftar = [...sebelum, sesi];
  simpanSemuaSesiMentah(daftar);
  const hasil = await dorongKeServerTunggu(
    "sesi",
    daftar.map(salinanSesiUntukServer),
  );
  if (!hasil.ok) {
    simpanSemuaSesiMentah(sebelum);
    return { ok: false, pesan: hasil.pesan ?? "Server menolak sesi piket." };
  }
  void unggahFotoTertunda(daftar);
  return { ok: true, sesi };
}

/**
 * Tulis keputusan verifikasi admin atas satu sesi nyata.
 * ACC (dan Batalkan → menunggu) membersihkan alasan tolak sesi itu.
 */
export function simpanStatusSesi(
  id: string,
  status: StatusVerifikasiSesi,
  alasanTolak?: string
): void {
  const semua = bacaSesi();
  let berubah = false;
  const baru = semua.map((s) => {
    if (s.id !== id) return s;
    berubah = true;
    return {
      ...s,
      statusVerifikasi: status,
      alasanTolak:
        status === "tolak" ? alasanTolak?.trim() || undefined : undefined,
    };
  });
  if (berubah) simpanSemuaSesi(baru);
}

/** JP efektif sesi: dari hasil beku bila ada, selain itu JP rencana. */
export function jpEfektifSesi(s: SesiPresensi): number {
  const beku = s.hasilBeku ? Number(s.hasilBeku.jpDibayar) : Number.NaN;
  if (Number.isFinite(beku)) return Math.max(0, beku);
  const rencana = Number(s.jpRencana);
  return Number.isFinite(rencana) ? Math.max(0, rencana) : 0;
}

/** "07.30" → "07:30" untuk tampilan admin. */
export function formatJamTitik(jam: string): string {
  return String(jam || "").replace(".", ":");
}

/** Rentang jam tampil sesi: "07:30 - 09:00". */
export function rentangJamSesi(s: SesiPresensi): string {
  return `${formatJamTitik(s.jamMulai)} - ${formatJamTitik(s.jamSelesai)}`;
}

/* ==================================================================
 * SIKLUS HIDUP SESI — konsep repo web/src/lib/selesai.ts:
 * mengirim form MEMULAI sesi; sesi berjalan tampil di Beranda dengan
 * sisa waktu dan penjaga SATU sesi aktif; sesi diakhiri "Selesai"
 * (manual), "Tidak Selesai" (dini, alasan wajib), atau SELESAI
 * OTOMATIS saat jam selesai rencana terlewati. Saat ditandai selesai,
 * hitungan pintar JP dihitung dari DURASI NYATA dan DIBEKUKAN.
 * Semua jam adalah jam dinding WIB (UTC+7 tetap): epoch ms satu sesi
 * = Date.UTC(tanggal + jam) − 7 jam (pola `akhirTerencanaMs` repo).
 * ================================================================== */

const pad2 = (n: number) => String(n).padStart(2, "0");

/** "HH.MM"/"HH:MM" → menit dalam sehari (0–1439); NaN bila tak sah. */
export function jamKeMenit(jam: string): number {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec(String(jam || "").trim());
  if (!m) return Number.NaN;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return Number.NaN;
  return h * 60 + mi;
}

/** Menit dalam sehari → "HH.MM" (dibungkus modulo 24 jam). */
export function menitKeJam(menit: number): string {
  const total = ((Math.floor(menit) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(total / 60))}.${pad2(total % 60)}`;
}

/** Jam "HH.MM" ditambah n menit → "HH.MM". */
export function tambahMenitJam(jam: string, n: number): string {
  const dasar = jamKeMenit(jam);
  if (Number.isNaN(dasar)) return jam;
  return menitKeJam(dasar + n);
}

/** Epoch ms dari tanggal (yyyy-mm-dd) + jam dinding WIB ("HH.MM"). */
export function waktuWIBKeMs(tanggal: string, jam: string): number {
  const [y, mo, d] = String(tanggal).split("-").map(Number);
  const menit = jamKeMenit(jam);
  if ([y, mo, d].some((n) => Number.isNaN(n)) || Number.isNaN(menit)) {
    return Number.NaN;
  }
  return Date.UTC(y, mo - 1, d, 0, menit, 0) - 7 * 3600_000;
}

export interface SekarangWIB {
  /** Tanggal hari ini WIB "yyyy-mm-dd". */
  tanggal: string;
  /** Menit dalam sehari menurut WIB. */
  menit: number;
  /** Jam sekarang WIB "HH.MM". */
  jam: string;
}

/** Waktu sekarang menurut WIB (bukan jam perangkat bila beda zona). */
export function sekarangWIB(nowMs: number = Date.now()): SekarangWIB {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(nowMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
  const menit = (get("hour") % 24) * 60 + get("minute");
  return { tanggal: hariIniWIB(nowMs), menit, jam: menitKeJam(menit) };
}

/** Durasi nyata sesi dari jam mulai tercatat s.d. sekarang (menit, ≥ 0). */
export function durasiMenitNyata(
  sesi: Pick<SesiPresensi, "tanggal" | "jamMulai">,
  nowMs: number = Date.now()
): number {
  const mulai = waktuWIBKeMs(sesi.tanggal, sesi.jamMulai);
  if (Number.isNaN(mulai)) return 0;
  return Math.max(0, Math.floor((nowMs - mulai) / 60000));
}

/** Teks sisa waktu ramah ala repo: "tersisa ±25 menit" dsb. */
export function sisaWaktuTeks(
  sesi: Pick<SesiPresensi, "tanggal" | "jamSelesai">,
  nowMs: number = Date.now()
): string {
  const akhir = waktuWIBKeMs(sesi.tanggal, sesi.jamSelesai);
  if (Number.isNaN(akhir)) return "";
  const diffMs = akhir - nowMs;
  if (diffMs <= 0) return "sudah berakhir";
  const menit = Math.ceil(diffMs / 60000);
  if (menit < 60) return `tersisa ±${menit} menit`;
  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;
  return sisa ? `tersisa ±${jam} jam ${sisa} menit` : `tersisa ±${jam} jam`;
}

/** ID sesi format repo V2: "PRS-YYYYMMDD-xxxx". */
export function buatIdSesi(tanggal: string): string {
  const acak = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PRS-${String(tanggal).replace(/-/g, "")}-${acak}`;
}

/** Ubah sebagian field satu sesi; mengembalikan record terbaru / null. */
export function ubahSesi(
  id: string,
  patch: Partial<SesiPresensi>
): SesiPresensi | null {
  const semua = bacaSesi();
  const idx = semua.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  semua[idx] = { ...semua[idx], ...patch, id: semua[idx].id };
  simpanSemuaSesi(semua);
  return semua[idx];
}

/** Sesi yang sedang berlangsung (penjaga satu sesi aktif), atau null. */
export function sesiBerlangsung(): SesiPresensi | null {
  return bacaSesi().find((s) => s.statusSesi === "berlangsung") ?? null;
}

function pengaturanUntukSesi(sesi: SesiPresensi) {
  // menitPerJp memakai snapshot sesi bila ada; tarif & toleransi dari
  // pengaturan yang berlaku saat penyelesaian (lalu dibekukan).
  const dasar = bacaPengaturanHonor();
  return { ...dasar, menitPerJp: sesi.menitPerJp ?? dasar.menitPerJp };
}

/**
 * Pratinjau hitungan pintar untuk sheet konfirmasi Selesai / Tidak
 * Selesai — rumus yang sama persis dengan yang dibekukan saat
 * konfirmasi, dihitung dari durasi nyata s.d. sekarang.
 */
export function pratinjauSelesai(
  sesi: SesiPresensi,
  tidakSelesai: boolean,
  alasan?: string,
  nowMs: number = Date.now()
): HasilJpEfektif {
  return hitungJpEfektif(
    {
      jpRencana: sesi.jpRencana,
      menitAktual: durasiMenitNyata(sesi, nowMs),
      selesaiNormal: !tidakSelesai,
      alasanTidakSelesai: alasan,
    },
    pengaturanUntukSesi(sesi)
  );
}

/**
 * Selesaikan sesi secara manual: hitung JP dari durasi nyata
 * (jamMulai → sekarang WIB), BEKUKAN hasilnya (jpDibayar, jpHangus,
 * keterangan di dalam hasilBeku), dan tandai status "selesai"
 * (normal) atau "tidak-selesai" (dini + alasan).
 */
export function selesaikanSesi(
  id: string,
  opsi: { tidakSelesai: boolean; alasan?: string },
  nowMs: number = Date.now()
): SesiPresensi | null {
  const sesi = bacaSesi().find((s) => s.id === id);
  if (!sesi || sesi.statusSesi !== "berlangsung") return null;
  const hasil = pratinjauSelesai(sesi, opsi.tidakSelesai, opsi.alasan, nowMs);
  return ubahSesi(id, {
    statusSesi: opsi.tidakSelesai ? "tidak-selesai" : "selesai",
    alasanTidakSelesai: opsi.tidakSelesai
      ? String(opsi.alasan || "").trim() || undefined
      : undefined,
    hasilBeku: hasil,
  });
}

/**
 * Selesai otomatis (pola lazy repo): sesi berlangsung yang jam
 * selesai rencananya sudah terlewati menjadi "selesai-otomatis"
 * dengan JP dibayar PENUH, dibekukan. Dipanggil saat Beranda/form
 * dimuat dan berkala. Mengembalikan daftar sesi terbaru.
 */
export function periksaSelesaiOtomatis(
  nowMs: number = Date.now()
): SesiPresensi[] {
  const semua = bacaSesi();
  let berubah = false;
  const hasil = semua.map((sesi) => {
    if (sesi.statusSesi !== "berlangsung") return sesi;
    const akhir = waktuWIBKeMs(sesi.tanggal, sesi.jamSelesai);
    if (Number.isNaN(akhir) || nowMs < akhir) return sesi;
    berubah = true;
    const pengaturan = pengaturanUntukSesi(sesi);
    const penuh = hitungJpEfektif(
      {
        jpRencana: sesi.jpRencana,
        menitAktual: sesi.jpRencana * pengaturan.menitPerJp,
        selesaiNormal: true,
      },
      pengaturan
    );
    return {
      ...sesi,
      statusSesi: "selesai-otomatis" as StatusSesi,
      hasilBeku: penuh,
    };
  });
  if (berubah) simpanSemuaSesi(hasil);
  return hasil;
}

/* ==================================================================
 * FOTO BUKTI — nama baku + kompresi. Pola repo web/src/lib/
 * photoName.ts + compressPhoto.ts: nama berkas "Bukti Presensi
 * {Nama} {YYYY-MM-DD} {HH.mm.ss}.jpg" dari waktu foto DIAMBIL (EXIF
 * DateTimeOriginal bila terbaca, selain itu waktu ambil di aplikasi —
 * keduanya jam dinding WIB); gambar dikompresi adaptif di perangkat:
 * dimensi maks 1024px, lalu kualitas JPEG diturunkan bertahap
 * (lantai 0,6 agar tetap jelas) sampai ukuran <= 150 KB — seringan
 * mungkin dengan kualitas tetap sedang.
 * ================================================================== */

export interface TimeParts {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
  s: number;
}

const padN = (n: number, l = 2) => String(n).padStart(l, "0");

/** Buang karakter ilegal nama berkas (/\?%*:|"<>) + rapatkan spasi. */
export function sanitizeNamaGuru(name: string): string {
  return name
    .replace(/[/\\?%*:|"<>]/g, "")
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function bangunNamaFoto(namaGuru: string, t: TimeParts, ext = "jpg"): string {
  const aman = sanitizeNamaGuru(namaGuru) || "Guru";
  return `Bukti Presensi ${aman} ${padN(t.y, 4)}-${padN(t.mo)}-${padN(t.d)} ${padN(t.h)}.${padN(t.mi)}.${padN(t.s)}.${ext}`;
}

/** Komponen jam dinding WIB dari sebuah Date (jalur tanpa EXIF). */
export function wibParts(date: Date): TimeParts {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const p: Record<string, number> = {};
  for (const part of fmt.formatToParts(date)) {
    if (part.type !== "literal") p[part.type] = Number(part.value);
  }
  return {
    y: p.year || 0,
    mo: p.month || 0,
    d: p.day || 0,
    h: (p.hour || 0) % 24,
    mi: p.minute || 0,
    s: p.second || 0,
  };
}

/* Pembaca EXIF JPEG minimal (tanpa dependensi) — port dari repo:
 * segmen APP1 "Exif" → IFD0 → EXIF IFD (0x8769) → DateTimeOriginal
 * (0x9003) / CreateDate (0x9004); DateTime IFD0 (0x0132) cadangan. */

function parseTeksTanggalExif(text: string): TimeParts | null {
  const m = text.match(/(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const t: TimeParts = { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: +m[6] };
  if (t.mo < 1 || t.mo > 12 || t.d < 1 || t.d > 31 || t.h > 23 || t.mi > 59 || t.s > 60) {
    return null;
  }
  return t;
}

interface EntriIfd {
  type: number;
  count: number;
  valueOff: number;
  inline: number[];
}

function bacaIfd(
  v: DataView,
  tiffStart: number,
  ifdOff: number,
  le: boolean
): Map<number, EntriIfd> {
  const map = new Map<number, EntriIfd>();
  const base = tiffStart + ifdOff;
  if (base + 2 > v.byteLength) return map;
  const u16 = (o: number) => v.getUint16(o, le);
  const u32 = (o: number) => v.getUint32(o, le);
  const count = u16(base);
  for (let i = 0; i < count; i++) {
    const e = base + 2 + i * 12;
    if (e + 12 > v.byteLength) break;
    const tag = u16(e);
    const type = u16(e + 2);
    const cnt = u32(e + 4);
    const typeSize = [0, 1, 1, 2, 4, 8, 1, 2, 4, 8][type] || 1;
    const total = typeSize * cnt;
    let valueOff = e + 8;
    if (total > 4) valueOff = tiffStart + u32(e + 8);
    const inline: number[] = [];
    for (let b = 0; b < Math.min(4, total); b++) inline.push(v.getUint8(e + 8 + b));
    map.set(tag, { type, count: cnt, valueOff, inline });
  }
  return map;
}

function asciiEntri(v: DataView, entry: EntriIfd): string {
  let out = "";
  const total = entry.count;
  for (let i = 0; i < total; i++) {
    const off = entry.valueOff + i;
    const code = total <= 4 ? entry.inline[i] : off < v.byteLength ? v.getUint8(off) : 0;
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out;
}

function longEntri(v: DataView, entry: EntriIfd, le: boolean): number | null {
  try {
    if (entry.type === 4 && entry.count >= 1) {
      if (entry.count * 4 <= 4) {
        const b = entry.inline;
        return le
          ? b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)
          : (b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3];
      }
      return v.getUint32(entry.valueOff, le);
    }
    if (entry.type === 3 && entry.count >= 1) {
      const b = entry.inline;
      return le ? b[0] | (b[1] << 8) : (b[0] << 8) | b[1];
    }
  } catch {
    return null;
  }
  return null;
}

function parseTiff(v: DataView, tiffStart: number): TimeParts | null {
  if (tiffStart + 8 > v.byteLength) return null;
  const order = v.getUint16(tiffStart);
  const le = order === 0x4949; // "II"; "MM" = big-endian
  if (!le && order !== 0x4d4d) return null;
  const u32 = (o: number) => v.getUint32(o, le);
  if (v.getUint16(tiffStart + 2, le) !== 42) return null;
  const ifd0 = bacaIfd(v, tiffStart, u32(tiffStart + 4), le);
  const exifPtr = ifd0.get(0x8769);
  if (exifPtr) {
    const exifOff = longEntri(v, exifPtr, le);
    if (exifOff !== null) {
      const exifIfd = bacaIfd(v, tiffStart, exifOff, le);
      for (const tag of [0x9003, 0x9004]) {
        const e = exifIfd.get(tag);
        if (e && e.type === 2) {
          const t = parseTeksTanggalExif(asciiEntri(v, e));
          if (t) return t;
        }
      }
    }
  }
  const dt = ifd0.get(0x0132);
  if (dt && dt.type === 2) return parseTeksTanggalExif(asciiEntri(v, dt));
  return null;
}

/** Baca waktu ambil asli dari EXIF JPEG; null bila tidak ada/bukan JPEG. */
export async function bacaWaktuExif(file: File): Promise<TimeParts | null> {
  try {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer();
    const v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return null;
    let off = 2;
    while (off + 4 <= v.byteLength) {
      if (v.getUint8(off) !== 0xff) return null;
      const marker = v.getUint8(off + 1);
      if (marker === 0xda) break; // SOS: data gambar dimulai
      const len = v.getUint16(off + 2);
      if (len < 2) return null;
      if (
        marker === 0xe1 &&
        off + 10 <= v.byteLength &&
        v.getUint32(off + 4) === 0x45786966
      ) {
        return parseTiff(v, off + 10);
      }
      off += 2 + len;
    }
    return null;
  } catch {
    return null;
  }
}

const DIM_MAKS_FOTO = 1024;
/** Sasaran ukuran hasil kompresi: seringan mungkin, maks 150 KB. */
const TARGET_UKURAN_FOTO = 150 * 1024;
/** Kualitas JPEG terendah yang dipakai — di bawah ini gambar mulai
 *  buram, jadi dimensi yang dikecilkan lebih lanjut, bukan kualitas. */
const KUALITAS_LANTAI_FOTO = 0.6;
/** Tangga kualitas yang dicoba pada tiap ukuran dimensi. */
const TANGGA_KUALITAS_FOTO = [0.8, 0.74, 0.68, 0.62, KUALITAS_LANTAI_FOTO];
/** Dimensi terpanjang minimum saat mengecilkan demi ukuran. */
const DIM_MIN_FOTO = 320;

/** Perkiraan ukuran bita sebuah data URL base64. */
export function ukuranDataUrl(dataUrl: string): number {
  const koma = dataUrl.indexOf(",");
  const isi = koma >= 0 ? dataUrl.length - koma - 1 : dataUrl.length;
  return Math.max(0, Math.floor((isi * 3) / 4));
}

/** "860 B" / "86 KB" / "2,4 MB" — koma desimal ala Indonesia. */
export function formatUkuranFoto(butir: number): string {
  if (!Number.isFinite(butir) || butir < 0) return "0 B";
  if (butir < 1000) return `${Math.round(butir)} B`;
  const kb = butir / 1024;
  if (kb < 1024) {
    const teks = kb >= 100 ? String(Math.round(kb)) : kb.toFixed(1).replace(/\.0$/, "");
    return `${teks.replace(".", ",")} KB`;
  }
  const mb = kb / 1024;
  const teks = mb >= 100 ? String(Math.round(mb)) : mb.toFixed(1).replace(/\.0$/, "");
  return `${teks.replace(".", ",")} MB`;
}

function muatGambar(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
    img.src = src;
  });
}

function gambarKeCanvas(img: HTMLImageElement, skala: number): HTMLCanvasElement | null {
  const w = Math.max(1, Math.round((img.naturalWidth || 1) * skala));
  const h = Math.max(1, Math.round((img.naturalHeight || 1) * skala));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

/**
 * Kompresi adaptif: dimensi diperkecil ke maks 1024px, kualitas JPEG
 * diturunkan bertahap sampai hasil <= 150 KB. Bila pada kualitas
 * lantai (0,6) masih terlalu besar, dimensi dikecilkan lagi (kualitas
 * tidak diturunkan di bawah lantai agar gambar tetap jelas).
 */
async function kompresFoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await muatGambar(url);
    const sisiTerpanjang = Math.max(img.naturalWidth || 1, img.naturalHeight || 1);
    let skala = Math.min(1, DIM_MAKS_FOTO / sisiTerpanjang);
    let hasil = "";
    for (let putaran = 0; putaran < 6; putaran++) {
      const canvas = gambarKeCanvas(img, skala);
      if (!canvas) break;
      for (const q of TANGGA_KUALITAS_FOTO) {
        hasil = canvas.toDataURL("image/jpeg", q);
        if (ukuranDataUrl(hasil) <= TARGET_UKURAN_FOTO) return hasil;
      }
      // Kualitas lantai pun masih besar → kecilkan dimensi, ulangi.
      if (sisiTerpanjang * skala <= DIM_MIN_FOTO) break;
      skala *= 0.8;
    }
    return hasil;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface HasilFotoBukti {
  nama: string;
  dataUrl: string;
  /** Ukuran berkas asli dari kamera (bita). */
  ukuranAsli: number;
  /** Ukuran hasil kompresi (bita, perkiraan dari data URL). */
  ukuranHasil: number;
}

/**
 * Proses foto bukti dari kamera: baca waktu ambil (EXIF → jam
 * aplikasi), kompres adaptif ke maks 1024px / <= 150 KB, dan bangun
 * nama berkas baku.
 */
export async function prosesFotoBukti(
  file: File,
  namaGuru: string
): Promise<HasilFotoBukti> {
  const exif = await bacaWaktuExif(file);
  const waktu = exif ?? wibParts(new Date());
  const dataUrl = await kompresFoto(file);
  return {
    nama: bangunNamaFoto(namaGuru, waktu),
    dataUrl,
    ukuranAsli: file.size,
    ukuranHasil: ukuranDataUrl(dataUrl),
  };
}
