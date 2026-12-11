/**
 * PENYELESAI PERIODE GAJIAN TERPUSAT — Presensi V2 (tahap frontend).
 *
 * Pola persis repo acuan `aplikasi-presensi-sekolah` (web/src/lib/periode.ts):
 * SATU-SATUNYA tempat logika periode gajian tinggal. Honor guru, Slip,
 * Rekap admin, dan Penyesuaian semua menurunkan rentang tanggal, label,
 * dan daftar periode dari berkas ini — dilarang menulis ulang logika
 * periode di tempat lain, dan dilarang membentuk kunci periode sendiri.
 *
 * Dua mode, dibaca dari Pengaturan Admin (localStorage):
 * - "bulan"   : periode = bulan kalender. Nilai tersimpan pada kunci
 *               "presensi-v2:mode-gajian" adalah "bulan".
 * - "2minggu" : periode = blok 14 hari berurutan yang dijangkar pada
 *               tanggal mulai periode gajian PERTAMA (kunci
 *               "presensi-v2:jangkar-gajian", bawaan "2026-12-07"):
 *               periode ke-k adalah [jangkar + 14k, jangkar + 14k + 13].
 *               DOMAIN PERIODE MULAI DI JANGKAR — tanggal sebelum
 *               jangkar tidak masuk periode mana pun (null).
 *
 * Semua hitungan memakai aritmetika tanggal kalender UTC atas string
 * "yyyy-mm-dd" — tidak ada konversi zona waktu di sini, tanpa date-fns.
 * "Hari ini" selalu tanggal kalender WIB (Asia/Jakarta).
 */

import { tarikSetelanSekali } from "./setelan-klien";

export type ModeGajian = "bulan" | "2minggu";

/** Status sebuah periode relatif terhadap hari ini (kalender WIB). */
export type StatusPeriode = "Arsip" | "Sedang Berjalan" | "Akan Datang";

export interface PeriodeGajian {
  mode: ModeGajian;
  /** Tanggal mulai periode, inklusif ("yyyy-mm-dd"). */
  dari: string;
  /** Tanggal akhir periode, EKSKLUSIF ("yyyy-mm-dd"). */
  sampai: string;
  /** Tanggal terakhir periode, inklusif (= sampai − 1 hari). */
  akhirInklusif: string;
  /** Label manusiawi: "Desember 2026" / "7 – 20 Des 2026". */
  label: string;
  /**
   * Kunci stabil periode untuk URL & state: mode bulan memakai
   * "yyyy-mm"; mode 2 minggu memakai tanggal mulainya ("yyyy-mm-dd").
   */
  kunci: string;
}

export const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export const NAMA_BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

/** Nama hari indeks getDay()/getUTCDay() (0 = Minggu). */
export const NAMA_HARI_ID = [
  "Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu",
];

/**
 * Label tanggal lengkap dari ymd: "Kamis, 10 Desember 2026".
 * Hari dihitung dari kalender UTC agar tidak bergeser zona.
 * Dipakai kepala halaman guru & admin (F4: tanggal TIDAK boleh
 * hardcoded — selalu tanggal yang benar-benar berjalan).
 */
export function labelTanggalLengkap(ymd: string): string {
  if (!ymdValid(ymd)) return ymd;
  const [y, m, d] = ymd.split("-").map(Number);
  const hari = NAMA_HARI_ID[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${hari}, ${d} ${NAMA_BULAN[m - 1]} ${y}`;
}

export const KUNCI_MODE_GAJIAN = "presensi-v2:mode-gajian";
export const KUNCI_JANGKAR_GAJIAN = "presensi-v2:jangkar-gajian";
/** Jangkar bawaan V2 (periode gajian pertama: 7 Desember 2026). */
export const JANGKAR_BAWAAN = "2026-12-07";

/* ---------------- Aritmetika tanggal (string yyyy-mm-dd) ---------------- */

const HARI_MS = 86400_000;

export function ymdValid(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
  );
}

export function ymdKeMs(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function msKeYmd(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** ymd + n hari (n boleh negatif). */
export function tambahHari(ymd: string, n: number): string {
  return msKeYmd(ymdKeMs(ymd) + n * HARI_MS);
}

/** Selisih hari dari a ke b (b − a); positif bila b sesudah a. */
export function selisihHari(a: string, b: string): number {
  return Math.round((ymdKeMs(b) - ymdKeMs(a)) / HARI_MS);
}

/** Semua tanggal dalam rentang [dari, sampai) sebagai daftar ymd. */
export function daftarTanggal(dari: string, sampai: string): string[] {
  const out: string[] = [];
  let cur = dari;
  while (cur < sampai) {
    out.push(cur);
    cur = tambahHari(cur, 1);
  }
  return out;
}

/** Tanggal hari ini (yyyy-mm-dd) menurut WIB — bukan tanggal UTC perangkat. */
export function hariIniWIB(nowMs: number = Date.now()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(nowMs));
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Label rentang tanggal inklusif [dari, akhirInklusif]. */
export function labelRentang(dari: string, akhirInklusif: string): string {
  const [y1, m1, d1] = dari.split("-").map(Number);
  const [y2, m2, d2] = akhirInklusif.split("-").map(Number);
  if (y1 === y2 && m1 === m2) {
    return `${d1} – ${d2} ${NAMA_BULAN_SINGKAT[m1 - 1]} ${y1}`;
  }
  if (y1 === y2) {
    return `${d1} ${NAMA_BULAN_SINGKAT[m1 - 1]} – ${d2} ${NAMA_BULAN_SINGKAT[m2 - 1]} ${y2}`;
  }
  return `${d1} ${NAMA_BULAN_SINGKAT[m1 - 1]} ${y1} – ${d2} ${NAMA_BULAN_SINGKAT[m2 - 1]} ${y2}`;
}

/* ---------------- Pengaturan (cermin lokal setelan server) ----------------
   Migrasi Tahap A: mode gajian & jangkar adalah setelan server
   generik; kunci lokal di bawah tetap CERMIN yang dibaca sinkron. */

function aksesCerminPeriode(kunci: string) {
  return {
    bacaCerminMentah: () =>
      typeof window === "undefined" ? null : window.localStorage.getItem(kunci),
    tulisCerminMentah: (mentah: string | null) => {
      if (typeof window === "undefined") return;
      try {
        if (mentah === null) window.localStorage.removeItem(kunci);
        else window.localStorage.setItem(kunci, mentah);
      } catch {
        /* abaikan */
      }
    },
  };
}

function tarikSetelanPeriode() {
  tarikSetelanSekali("mode-gajian", aksesCerminPeriode(KUNCI_MODE_GAJIAN));
  tarikSetelanSekali("jangkar-gajian", aksesCerminPeriode(KUNCI_JANGKAR_GAJIAN));
}

/** Mode gajian tersimpan; bawaan "2minggu" (selain "bulan" = 2 minggu). */
export function bacaModeGajian(): ModeGajian {
  tarikSetelanPeriode();
  if (typeof window === "undefined") return "2minggu";
  try {
    return window.localStorage.getItem(KUNCI_MODE_GAJIAN) === "bulan"
      ? "bulan"
      : "2minggu";
  } catch {
    return "2minggu";
  }
}

/** Jangkar tersimpan bila sah; selain itu jangkar bawaan V2. */
export function bacaJangkar(): string {
  tarikSetelanPeriode();
  if (typeof window === "undefined") return JANGKAR_BAWAAN;
  try {
    const tersimpan = window.localStorage.getItem(KUNCI_JANGKAR_GAJIAN);
    return ymdValid(tersimpan) ? tersimpan : JANGKAR_BAWAAN;
  } catch {
    return JANGKAR_BAWAAN;
  }
}

/* ---------------- Mode bulanan ---------------- */

function kunciBulan(year: number, monthIdx0: number): string {
  return `${year}-${String(monthIdx0 + 1).padStart(2, "0")}`;
}

export function periodeBulanan(year: number, monthIdx0: number): PeriodeGajian {
  const total = year * 12 + monthIdx0;
  const y = Math.floor(total / 12);
  const idx = ((total % 12) + 12) % 12;
  const dari = `${kunciBulan(y, idx)}-01`;
  const sampai = periodeBulananMentah(y, idx + 1);
  return {
    mode: "bulan",
    dari,
    sampai,
    akhirInklusif: tambahHari(sampai, -1),
    label: `${NAMA_BULAN[idx]} ${y}`,
    kunci: kunciBulan(y, idx),
  };
}

function periodeBulananMentah(year: number, monthIdx0: number): string {
  const total = year * 12 + monthIdx0;
  const y = Math.floor(total / 12);
  const m = ((total % 12) + 12) % 12;
  return `${y}-${String(m + 1).padStart(2, "0")}-01`;
}

export function periodeBulananUntukTanggal(ymd: string): PeriodeGajian {
  const [y, m] = ymd.split("-").map(Number);
  return periodeBulanan(y, m - 1);
}

/* ---------------- Mode 2 minggu ---------------- */

/** Periode gajian PERTAMA (blok ke-0) — mulai tepat pada jangkar. */
export function periodePertama(jangkar: string = bacaJangkar()): PeriodeGajian {
  const sampai = tambahHari(jangkar, 14);
  return {
    mode: "2minggu",
    dari: jangkar,
    sampai,
    akhirInklusif: tambahHari(sampai, -1),
    label: labelRentang(jangkar, tambahHari(sampai, -1)),
    kunci: jangkar,
  };
}

/**
 * Periode 2 minggu (blok 14 hari) yang MEMUAT tanggal `ymd`.
 * DOMAIN PERIODE MULAI DI JANGKAR: tanggal SEBELUM periode pertama
 * TIDAK masuk periode mana pun — fungsi ini mengembalikan null
 * untuknya, dan setiap pemanggil wajib menangani null dengan anggun.
 */
export function periodeDuaMingguanUntukTanggal(
  jangkar: string,
  ymd: string
): PeriodeGajian | null {
  if (ymd < jangkar) return null;
  const k = Math.floor(selisihHari(jangkar, ymd) / 14);
  const dari = tambahHari(jangkar, k * 14);
  const sampai = tambahHari(dari, 14);
  return {
    mode: "2minggu",
    dari,
    sampai,
    akhirInklusif: tambahHari(sampai, -1),
    label: labelRentang(dari, tambahHari(sampai, -1)),
    kunci: dari,
  };
}

/**
 * Periode 2 minggu yang MULAI tepat pada `dari` (harus sejajar grid
 * jangkar). Blok SEBELUM jangkar hanya sah sebagai perpanjangan
 * pemilih ke data lama hasil pulihkan backup (daftarPeriode yang
 * membatasinya lewat batasBulanNavigasi) — periode yang sedang
 * berjalan tetap tidak pernah sebelum jangkar
 * (periodeDuaMingguanUntukTanggal mengembalikan null di sana).
 */
export function periodeDuaMingguanDariMulai(
  jangkar: string,
  dari: string
): PeriodeGajian | null {
  if (!ymdValid(dari) || !ymdValid(jangkar)) return null;
  if (selisihHari(jangkar, dari) % 14 !== 0) return null;
  const sampai = tambahHari(dari, 14);
  return {
    mode: "2minggu",
    dari,
    sampai,
    akhirInklusif: tambahHari(sampai, -1),
    label: labelRentang(dari, tambahHari(sampai, -1)),
    kunci: dari,
  };
}

/* ---------------- Umum ---------------- */

/**
 * Periode yang memuat tanggal `iso` menurut mode & jangkar efektif
 * (argumen mode/jangkar boleh dikosongkan → dibaca dari pengaturan).
 * Mode bulan selalu punya periode; mode 2 minggu mengembalikan null
 * bila tanggal sebelum jangkar.
 */
export function periodeUntukTanggal(
  iso: string,
  mode: ModeGajian = bacaModeGajian(),
  jangkar: string = bacaJangkar()
): PeriodeGajian | null {
  if (!ymdValid(iso)) return null;
  return mode === "2minggu"
    ? periodeDuaMingguanUntukTanggal(jangkar, iso)
    : periodeBulananUntukTanggal(iso);
}

/**
 * Periode yang sedang berjalan (memuat hari ini WIB). Mode 2 minggu
 * mengembalikan null bila hari ini SEBELUM periode pertama — keadaan
 * sah "periode gajian belum dimulai", bukan error; pemanggil
 * menampilkan periode pertama sebagai pilihan bawaan.
 */
export function periodeBerjalan(
  mode: ModeGajian = bacaModeGajian(),
  jangkar: string = bacaJangkar(),
  hariIni: string = hariIniWIB()
): PeriodeGajian | null {
  return periodeUntukTanggal(hariIni, mode, jangkar);
}

/**
 * Turunkan periode dari kunci URL/state. Mengembalikan null bila
 * kunci tidak sah untuk mode itu (mis. tanggal mulai blok yang tidak
 * sejajar jangkar).
 */
export function periodeDariKunci(
  kunci: string,
  mode: ModeGajian = bacaModeGajian(),
  jangkar: string = bacaJangkar()
): PeriodeGajian | null {
  if (mode === "2minggu") {
    return periodeDuaMingguanDariMulai(jangkar, kunci);
  }
  const m = /^(\d{4})-(\d{2})(?:-01)?$/.exec(kunci || "");
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
  return periodeBulanan(year, month - 1);
}

/* ---------------- Batas navigasi bulan/periode ----------------
   SATU-SATUNYA aturan mentok untuk semua navigator bulan/periode
   (Riwayat guru, Honor, slip bulanan, Rekap periode & bulanan):
   - Batas BAWAH = bulan paling awal yang bermakna: yang lebih awal
     antara bulan jangkar gajian (setelan admin) dan bulan data nyata
     paling awal yang relevan (sesi presensi/izin/penyesuaian).
     Sesudah memulihkan backup lama, batas mengikuti isi data hasil
     pulihan — bukan tanggal karangan. Tanpa data & tanpa jangkar
     sah: mentok di bulan berjalan.
   - Batas ATAS navigasi bulan = bulan berjalan WIB. Pemilih periode
     gajian tetap memuat SATU periode "Akan Datang" sesudah periode
     berjalan (keputusan lama yang disengaja, chip statusnya jelas),
     tidak lebih. */

export interface BatasBulanNavigasi {
  /** Bulan paling awal yang boleh dituju ("yyyy-mm"). */
  bawah: string;
  /** Bulan berjalan WIB ("yyyy-mm") — mentok navigasi bulan. */
  atas: string;
  /** Tanggal paling awal yang bermakna ("yyyy-mm-dd"). */
  tanggalBawah: string;
}

/** Tanggal data paling awal yang sah & masuk akal, atau null. */
function tanggalDataPalingAwal(
  tanggalData: readonly (string | null | undefined)[] | undefined
): string | null {
  if (!tanggalData) return null;
  let awal: string | null = null;
  for (const t of tanggalData) {
    if (!ymdValid(t)) continue;
    const tahun = Number(t.slice(0, 4));
    if (tahun < 2000 || tahun > 2100) continue;
    if (awal === null || t < awal) awal = t;
  }
  return awal;
}

export function batasBulanNavigasi(
  tanggalData?: readonly (string | null | undefined)[],
  jangkar: string = bacaJangkar(),
  hariIni: string = hariIniWIB()
): BatasBulanNavigasi {
  const atas = hariIni.slice(0, 7);
  const kandidat: string[] = [];
  if (ymdValid(jangkar)) kandidat.push(jangkar);
  const dataAwal = tanggalDataPalingAwal(tanggalData);
  if (dataAwal) kandidat.push(dataAwal);
  const tanggalBawah =
    kandidat.length > 0 ? kandidat.sort()[0] : hariIni;
  const bawahMentah = tanggalBawah.slice(0, 7);
  // Jangkar/data yang semuanya di masa depan tidak menggeser batas
  // bawah melewati bulan berjalan.
  return {
    bawah: bawahMentah < atas ? bawahMentah : atas,
    atas,
    tanggalBawah,
  };
}

/** Jepit kunci bulan ("yyyy-mm") ke dalam batas navigasi. */
export function jepitKunciBulan(
  kunci: string,
  batas: BatasBulanNavigasi
): string {
  if (!/^\d{4}-\d{2}$/.test(kunci)) return batas.atas;
  if (kunci < batas.bawah) return batas.bawah;
  if (kunci > batas.atas) return batas.atas;
  return kunci;
}

/** Geser kunci bulan sejauh delta, mentok di kedua batas. */
export function geserKunciBulan(
  kunci: string,
  delta: number,
  batas: BatasBulanNavigasi
): string {
  const [y, m] = jepitKunciBulan(kunci, batas).split("-").map(Number);
  const total = y * 12 + (m - 1) + delta;
  const hasil = `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
  return jepitKunciBulan(hasil, batas);
}

/**
 * Daftar periode untuk pemilih (urut menaik menurut tanggal mulai),
 * mentok mengikuti batasBulanNavigasi:
 * - bulan   : bulan batas bawah s.d. 1 bulan sesudah bulan berjalan
 *   (satu "Akan Datang", keputusan lama);
 * - 2minggu : blok yang memuat tanggal batas bawah (jangkar, atau
 *   data lama hasil pulihkan yang lebih awal dari jangkar — blok
 *   sejajar grid jangkar) s.d. periode berjalan + 1 berikutnya.
 *   Bila periode pertama pun belum mulai, daftar memuat periode
 *   pertama + berikutnya.
 * `tanggalData` = tanggal data nyata relevan (sesi/izin/penyesuaian)
 * agar batas bawah mengikuti isi data, termasuk hasil pulihkan.
 */
export function daftarPeriode(
  mode: ModeGajian = bacaModeGajian(),
  jangkar: string = bacaJangkar(),
  hariIni: string = hariIniWIB(),
  tanggalData?: readonly (string | null | undefined)[]
): PeriodeGajian[] {
  const out: PeriodeGajian[] = [];
  const batas = batasBulanNavigasi(tanggalData, jangkar, hariIni);
  if (mode === "2minggu") {
    const aktif = periodeDuaMingguanUntukTanggal(jangkar, hariIni);
    const kBerjalan = aktif ? selisihHari(jangkar, aktif.dari) / 14 : 0;
    const kMax = kBerjalan + 1; // + 1 periode berikutnya
    const kMin =
      batas.tanggalBawah < jangkar
        ? Math.floor(selisihHari(jangkar, batas.tanggalBawah) / 14)
        : 0;
    for (let k = kMin; k <= kMax; k++) {
      const p = periodeDuaMingguanDariMulai(jangkar, tambahHari(jangkar, k * 14));
      if (p) out.push(p);
    }
    return out;
  }
  const [yBawah, mBawah] = batas.bawah.split("-").map(Number);
  const [yAtas, mAtas] = batas.atas.split("-").map(Number);
  const totalBawah = yBawah * 12 + (mBawah - 1);
  const totalAtas = yAtas * 12 + (mAtas - 1) + 1; // +1 Akan Datang
  for (let total = totalBawah; total <= totalAtas; total++) {
    out.push(periodeBulanan(Math.floor(total / 12), total % 12));
  }
  return out;
}

/** Label tampil sebuah periode (sama dengan field `label`). */
export function labelPeriode(p: PeriodeGajian): string {
  return p.label;
}

/* ---------------- Nama berkas unduhan (gajian & slip) ----------------
   Skema nama berkas unduhan admin & guru diturunkan dari PeriodeGajian
   yang SAMA dengan isi dokumennya, agar nama dan isi tidak pernah
   berbeda:
   - mode bulan   : "<BULAN>-<TAHUN>"            (mis. DESEMBER-2026)
   - mode 2minggu : "<DD>-<DD>-<BULAN>-<TAHUN>"  satu bulan yang sama
                    "<DD>-<BULAN>-<DD>-<BULAN>-<TAHUN>" lintas bulan
                    "<DD>-<BULAN>-<TAHUN>-<DD>-<BULAN>-<TAHUN>" lintas tahun
   Nama bulan huruf besar Bahasa Indonesia; tanggal dua digit. */

/** Segmen periode untuk nama berkas, dari rentang periode terpusat. */
export function segmenPeriodeNamaBerkas(p: PeriodeGajian): string {
  const [y1, m1, d1] = p.dari.split("-").map(Number);
  const bulan1 = (NAMA_BULAN[m1 - 1] ?? "").toUpperCase();
  if (p.mode === "bulan") {
    return `${bulan1}-${y1}`;
  }
  const [y2, m2, d2] = p.akhirInklusif.split("-").map(Number);
  const bulan2 = (NAMA_BULAN[m2 - 1] ?? "").toUpperCase();
  const dd1 = String(d1).padStart(2, "0");
  const dd2 = String(d2).padStart(2, "0");
  if (y1 === y2 && m1 === m2) return `${dd1}-${dd2}-${bulan1}-${y1}`;
  if (y1 === y2) return `${dd1}-${bulan1}-${dd2}-${bulan2}-${y1}`;
  return `${dd1}-${bulan1}-${y1}-${dd2}-${bulan2}-${y2}`;
}

/** Nama berkas ekspor rekapan gajian admin (.xlsx). */
export function namaBerkasGajian(p: PeriodeGajian): string {
  return `GAJIAN-PERIODE-${segmenPeriodeNamaBerkas(p)}.xlsx`;
}

/**
 * Nama orang untuk nama berkas: huruf besar, spasi menjadi tanda
 * hubung, karakter yang tidak aman untuk nama berkas dibuang, tanda
 * hubung ganda diringkas.
 */
export function namaOrangNamaBerkas(nama: string): string {
  return (nama || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Nama berkas slip gaji guru (.pdf): nama guru + segmen periode. */
export function namaBerkasSlip(namaGuru: string, p: PeriodeGajian): string {
  const nama = namaOrangNamaBerkas(namaGuru) || "GURU";
  return `SLIP-GAJI-${nama}-PERIODE-${segmenPeriodeNamaBerkas(p)}.pdf`;
}

/** Status periode relatif terhadap hari ini (kalender WIB). */
export function statusPeriode(
  p: PeriodeGajian,
  hariIni: string = hariIniWIB()
): StatusPeriode {
  if (hariIni < p.dari) return "Akan Datang";
  if (hariIni >= p.sampai) return "Arsip";
  return "Sedang Berjalan";
}
