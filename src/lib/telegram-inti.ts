/* Inti murni Bot Telegram Presensi V2 — tanpa akses DB/jaringan,
   agar format pesan (gaya bot STB: tanpa emoji, simbol ✓/✗/[!],
   blok label), normalisasi konfigurasi, dan deteksi guru alpa
   dapat diuji di Node. Dipakai telegram-server + menu Admin. */

export type JenisTopikTelegram =
  | "mengajar"
  | "piket"
  | "izin"
  | "alpa"
  | "banding"
  | "sandi"
  | "ringkasan";

export const DAFTAR_TOPIK_TELEGRAM: {
  kunci: JenisTopikTelegram;
  label: string;
  sub: string;
}[] = [
  { kunci: "mengajar", label: "Presensi Mengajar", sub: "Foto bukti + maps + tombol ACC" },
  { kunci: "piket", label: "Piket", sub: "Siapa menggantikan siapa + tombol ACC" },
  { kunci: "izin", label: "Izin", sub: "Izin masuk + kabar sesudah di-ACC" },
  { kunci: "alpa", label: "Guru Alpa", sub: "Ada JP tapi tidak presensi, tanpa tombol" },
  { kunci: "banding", label: "Banding", sub: "Banding presensi ditolak + tombol keputusan" },
  { kunci: "sandi", label: "Pengajuan Sandi", sub: "Pengajuan ubah/lupa kata sandi masuk" },
  { kunci: "ringkasan", label: "Ringkasan & Pengingat", sub: "Ringkasan pagi + pengingat antrean ACC" },
];

export interface AdminBotTelegram {
  /** ID Telegram angka (bukan username). */
  id: number;
  nama: string;
}

export interface TopikTelegram {
  threadId: number | null;
  aktif: boolean;
}

/* ---------- Topik General — Riwayat Admin ----------
   General adalah topik bawaan grup forum Telegram: pesan dikirim
   ke grup tertaut TANPA message_thread_id. Switch per kelompok;
   Login Gagal bawaan OFF (keputusan user), sisanya ON. */
export type KelompokRiwayat =
  | "keputusan"
  | "keuangan"
  | "data"
  | "pengaturan"
  | "keamanan"
  | "pengumuman"
  | "login-gagal";

export const DAFTAR_KELOMPOK_RIWAYAT: {
  kunci: KelompokRiwayat;
  label: string;
  sub: string;
  bawaan: boolean;
}[] = [
  { kunci: "keputusan", label: "Keputusan", sub: "ACC/tolak presensi, piket, izin, banding, sandi", bawaan: true },
  { kunci: "keuangan", label: "Keuangan", sub: "Cairkan honor, tarif, bonus/potongan", bawaan: true },
  { kunci: "data", label: "Data", sub: "Guru, mapel, jabatan, jadwal, libur", bawaan: true },
  { kunci: "pengaturan", label: "Pengaturan", sub: "Mode gajian/piket, logo/kop, saklar, Telegram, CAPTCHA, Firebase", bawaan: true },
  { kunci: "keamanan", label: "Keamanan", sub: "Login admin, 2FA, sandi, backup, pulihkan, reset", bawaan: true },
  { kunci: "pengumuman", label: "Pengumuman", sub: "Notifikasi khusus yang dikirim admin", bawaan: true },
  { kunci: "login-gagal", label: "Login Gagal", sub: "Percobaan masuk admin yang gagal (tanpa sandi)", bawaan: false },
];

export type SaklarRiwayat = Record<KelompokRiwayat, boolean>;

export function saklarRiwayatBawaan(): SaklarRiwayat {
  const hasil = {} as SaklarRiwayat;
  for (const k of DAFTAR_KELOMPOK_RIWAYAT) hasil[k.kunci] = k.bawaan;
  return hasil;
}

export interface KonfigTelegram {
  admins: AdminBotTelegram[];
  grupId: string;
  grupNama: string;
  topik: Record<JenisTopikTelegram, TopikTelegram>;
  /** Saklar kelompok Riwayat Admin di topik General. */
  riwayat: SaklarRiwayat;
  /** Keadaan General terdeteksi: "ok" | "tertutup" (disembunyikan/
      ditutup di grup) — diisi server dari jawaban Bot API/webhook. */
  generalStatus: string;
  kirimFoto: boolean;
  kirimMaps: boolean;
  ambangAlpaMenit: number;
  pengingatAntreanJam: number;
  botUsername: string;
  botNama: string;
}

export const MAKS_ADMIN_BOT = 5;

export function konfigTelegramBawaan(): KonfigTelegram {
  const topik = {} as Record<JenisTopikTelegram, TopikTelegram>;
  for (const t of DAFTAR_TOPIK_TELEGRAM) {
    topik[t.kunci] = { threadId: null, aktif: true };
  }
  return {
    admins: [],
    grupId: "",
    grupNama: "",
    topik,
    riwayat: saklarRiwayatBawaan(),
    generalStatus: "",
    kirimFoto: true,
    kirimMaps: true,
    ambangAlpaMenit: 20,
    pengingatAntreanJam: 6,
    botUsername: "",
    botNama: "",
  };
}

const teks = (v: unknown): string => (typeof v === "string" ? v : "");

/** ID Telegram sah: angka bulat positif (boleh string angka). */
export function idTelegramSah(v: unknown): number | null {
  const n =
    typeof v === "number"
      ? v
      : typeof v === "string" && /^\d{1,15}$/.test(v.trim())
        ? Number(v.trim())
        : Number.NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export function normalisasiKonfigTelegram(mentah: unknown): KonfigTelegram {
  const dasar = konfigTelegramBawaan();
  if (!mentah || typeof mentah !== "object" || Array.isArray(mentah)) {
    return dasar;
  }
  const o = mentah as Record<string, unknown>;
  if (Array.isArray(o.admins)) {
    const terlihat = new Set<number>();
    for (const a of o.admins) {
      if (!a || typeof a !== "object") continue;
      const id = idTelegramSah((a as Record<string, unknown>).id);
      if (!id || terlihat.has(id)) continue;
      terlihat.add(id);
      dasar.admins.push({
        id,
        nama: teks((a as Record<string, unknown>).nama).slice(0, 80),
      });
      if (dasar.admins.length >= MAKS_ADMIN_BOT) break;
    }
  }
  dasar.grupId = teks(o.grupId).slice(0, 40);
  dasar.grupNama = teks(o.grupNama).slice(0, 120);
  if (o.topik && typeof o.topik === "object" && !Array.isArray(o.topik)) {
    const t = o.topik as Record<string, unknown>;
    for (const d of DAFTAR_TOPIK_TELEGRAM) {
      const v = t[d.kunci];
      if (!v || typeof v !== "object") continue;
      const vv = v as Record<string, unknown>;
      const thread =
        typeof vv.threadId === "number" && Number.isSafeInteger(vv.threadId) && vv.threadId > 0
          ? vv.threadId
          : null;
      dasar.topik[d.kunci] = {
        threadId: thread,
        aktif: vv.aktif !== false,
      };
    }
  }
  if (o.riwayat && typeof o.riwayat === "object" && !Array.isArray(o.riwayat)) {
    const r = o.riwayat as Record<string, unknown>;
    for (const k of DAFTAR_KELOMPOK_RIWAYAT) {
      if (typeof r[k.kunci] === "boolean") dasar.riwayat[k.kunci] = r[k.kunci] as boolean;
    }
  }
  dasar.generalStatus = teks(o.generalStatus).slice(0, 40);
  dasar.kirimFoto = o.kirimFoto !== false;
  dasar.kirimMaps = o.kirimMaps !== false;
  const ambang = Number(o.ambangAlpaMenit);
  if (Number.isFinite(ambang)) {
    dasar.ambangAlpaMenit = Math.min(240, Math.max(0, Math.round(ambang)));
  }
  const pengingat = Number(o.pengingatAntreanJam);
  if (Number.isFinite(pengingat)) {
    dasar.pengingatAntreanJam = Math.min(72, Math.max(1, Math.round(pengingat)));
  }
  dasar.botUsername = teks(o.botUsername).slice(0, 64);
  dasar.botNama = teks(o.botNama).slice(0, 120);
  return dasar;
}

/* ---------- Format pesan gaya bot STB ---------- */

export interface TombolTelegram {
  teks: string;
  /** callback_data (maks 64 byte) — salah satu callback/url. */
  callback?: string;
  url?: string;
}

export interface PesanTelegram {
  teks: string;
  tombol: TombolTelegram[][];
}

/* Format Opsi B — Tabel Monospace (pilihan user 11 Des 2026):
   judul tebal ber-simbol, isi blok <pre> label:titik dua sejajar
   presisi, nilai panjang dibungkus menjorok sejajar (tidak hilang
   terpotong), tautan di luar blok kode agar bisa diklik. Semua
   pesan bot lewat formatter bersama ini; teks dinamis di-escape
   HTML dan pengiriman memakai parse_mode HTML. */
export const LEBAR_BARIS_TELEGRAM = 34;

export function escapeHtmlTelegram(nilai: string): string {
  return String(nilai ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Bungkus nilai selebar kolom; kata lebih panjang dari kolom
    (mis. username bot) dipotong keras tanpa kehilangan isi. */
function bungkusNilai(nilai: string, lebarKolom: number): string[] {
  const hasil: string[] = [];
  for (const segmen of String(nilai).split("\n")) {
    const kata = segmen.split(/\s+/).filter(Boolean);
    if (!kata.length) continue;
    let baris = "";
    for (const k of kata) {
      let sisa = k;
      if (sisa.length > lebarKolom) {
        // Potong seimbang (username bot/email) agar tidak menyisakan
        // serpihan 1-2 huruf di baris terakhir.
        const jumlahPotong = Math.ceil(sisa.length / lebarKolom);
        const lebarPotong = Math.ceil(sisa.length / jumlahPotong);
        while (sisa.length > lebarPotong) {
          if (baris) {
            hasil.push(baris);
            baris = "";
          }
          hasil.push(sisa.slice(0, lebarPotong));
          sisa = sisa.slice(lebarPotong);
        }
      }
      if (!baris) baris = sisa;
      else if (baris.length + 1 + sisa.length <= lebarKolom) baris += ` ${sisa}`;
      else {
        hasil.push(baris);
        baris = sisa;
      }
    }
    if (baris) hasil.push(baris);
  }
  return hasil.length ? hasil : [""];
}

function barisTabel(baris: [string, string][]): string[] {
  const bersih = baris.filter(([, v]) => String(v ?? "").trim() !== "");
  const lebar = Math.max(...bersih.map(([k]) => k.length), 1);
  const lebarNilai = Math.max(LEBAR_BARIS_TELEGRAM - lebar - 2, 10);
  const indent = " ".repeat(lebar + 2);
  const hasil: string[] = [];
  for (const [k, v] of bersih) {
    const potongan = bungkusNilai(String(v), lebarNilai);
    hasil.push(`${k.padEnd(lebar)}: ${potongan[0]}`);
    for (const lanjutan of potongan.slice(1)) hasil.push(`${indent}${lanjutan}`);
  }
  return hasil;
}

export interface OpsiBlokTelegram {
  /** Tautan di luar blok kode (mis. Maps) agar bisa diklik. */
  tautan?: { teks: string; url: string };
  /** Baris bebas di dalam blok sesudah tabel (rincian gabungan). */
  rincian?: string[];
}

export function blok(
  judul: string,
  baris: [string, string][],
  opsi: OpsiBlokTelegram = {},
): string {
  const isi = barisTabel(baris);
  if (opsi.rincian?.length) {
    isi.push("-".repeat(LEBAR_BARIS_TELEGRAM));
    for (const r of opsi.rincian) {
      const cocok = /^(\d+\.\s)(.*)$/.exec(r);
      const awalan = cocok ? cocok[1] : "";
      const potongan = bungkusNilai(
        cocok ? cocok[2] : r,
        LEBAR_BARIS_TELEGRAM - awalan.length,
      );
      isi.push(`${awalan}${potongan[0]}`);
      for (const lanjutan of potongan.slice(1)) {
        isi.push(`${" ".repeat(awalan.length)}${lanjutan}`);
      }
    }
  }
  let teks = `<b>${escapeHtmlTelegram(judul)}</b>\n<pre>${escapeHtmlTelegram(isi.join("\n"))}</pre>`;
  if (opsi.tautan?.url) {
    teks += `\n<a href="${escapeHtmlTelegram(opsi.tautan.url).replace(/"/g, "&quot;")}">${escapeHtmlTelegram(opsi.tautan.teks)}</a>`;
  }
  return teks;
}

/** Potong teks HTML terformat pada batas baris agar tag tidak
    terbelah (caption foto Telegram maks 1024). */
export function potongHtmlTelegram(teks: string, maks: number): string {
  if (teks.length <= maks) return teks;
  const penutup = "\n…</pre>";
  const batas = maks - penutup.length;
  let potong = teks.slice(0, batas);
  const barisTerakhir = potong.lastIndexOf("\n");
  if (barisTerakhir > 0) potong = potong.slice(0, barisTerakhir);
  if (!potong.includes("</pre>")) potong += penutup;
  return potong;
}

export interface KeputusanTelegram {
  status: "acc" | "tolak";
  oleh: string;
  padaWib: string;
  via: "Telegram" | "Aplikasi";
  alasan?: string;
}

function barisStatusKeputusan(
  labelAcc: string,
  labelTolak: string,
  k: KeputusanTelegram,
): [string, string][] {
  const baris: [string, string][] = [
    [
      "Status",
      k.status === "acc" ? labelAcc : labelTolak,
    ],
    [
      k.status === "acc" ? "Disetujui oleh" : "Ditolak oleh",
      `${k.oleh} · ${k.padaWib} WIB via ${k.via}`,
    ],
  ];
  if (k.status === "tolak" && k.alasan) baris.push(["Alasan", k.alasan]);
  return baris;
}

export interface DataPesanSesi {
  guru: string;
  mapel: string;
  kelas: string;
  jenjang: string;
  jadwal: string;
  jp: number;
  presensiPada: string;
  lokasiTeks: string;
  mapsUrl: string;
  menggantikan?: string;
  modePiket?: string;
  keputusan?: KeputusanTelegram | null;
}

export function pesanPresensiMengajar(
  d: DataPesanSesi,
  kode: string,
  tampilMaps: boolean,
): PesanTelegram {
  const judul = d.keputusan
    ? d.keputusan.status === "acc"
      ? "✓ PRESENSI DISETUJUI"
      : "✕ PRESENSI DITOLAK"
    : "» PRESENSI MENGAJAR";
  const baris: [string, string][] = [
    ["Guru", d.guru],
    ["Mapel", d.mapel],
    ["Kelas", [d.kelas, d.jenjang].filter(Boolean).join(" · ")],
    ["Jadwal", `${d.jadwal} · ${d.jp} JP`],
    ["Presensi", d.presensiPada],
  ];
  if (tampilMaps && d.lokasiTeks) baris.push(["Lokasi", d.lokasiTeks]);
  if (d.keputusan) {
    baris.push(...barisStatusKeputusan("DISETUJUI", "DITOLAK", d.keputusan));
  } else {
    baris.push(["Status", "MENUNGGU ACC"]);
  }
  const tombol: TombolTelegram[][] = [];
  if (!d.keputusan) {
    tombol.push([
      { teks: "✓ Setujui", callback: `a:${kode}` },
      { teks: "✕ Tolak", callback: `t:${kode}` },
    ]);
    if (tampilMaps && d.mapsUrl) {
      tombol.push([{ teks: "Lihat di Maps", url: d.mapsUrl }]);
    }
  }
  return {
    teks: blok(judul, baris, {
      tautan:
        tampilMaps && d.mapsUrl
          ? { teks: "Lihat lokasi di Maps", url: d.mapsUrl }
          : undefined,
    }),
    tombol,
  };
}

export function pesanPiket(
  d: DataPesanSesi,
  kode: string,
  tampilMaps: boolean,
): PesanTelegram {
  const judul = d.keputusan
    ? d.keputusan.status === "acc"
      ? "✓ PIKET DISETUJUI"
      : "✕ PIKET DITOLAK"
    : "» PIKET MENGGANTIKAN";
  const baris: [string, string][] = [
    ["Pengganti", d.guru],
    ["Digantikan", d.menggantikan ?? ""],
    ["Mapel", d.mapel],
    ["Kelas", [d.kelas, d.jenjang].filter(Boolean).join(" · ")],
    ["Jadwal", `${d.jadwal} · ${d.jp} JP`],
    ["Mode", d.modePiket ?? ""],
    ["Presensi", d.presensiPada],
  ];
  if (tampilMaps && d.lokasiTeks) baris.push(["Lokasi", d.lokasiTeks]);
  if (d.keputusan) {
    baris.push(...barisStatusKeputusan("DISETUJUI", "DITOLAK", d.keputusan));
  } else {
    baris.push(["Status", "MENUNGGU ACC"]);
  }
  const tombol: TombolTelegram[][] = [];
  if (!d.keputusan) {
    tombol.push([
      { teks: "✓ Setujui", callback: `a:${kode}` },
      { teks: "✕ Tolak", callback: `t:${kode}` },
    ]);
    if (tampilMaps && d.mapsUrl) {
      tombol.push([{ teks: "Lihat di Maps", url: d.mapsUrl }]);
    }
  }
  return {
    teks: blok(judul, baris, {
      tautan:
        tampilMaps && d.mapsUrl
          ? { teks: "Lihat lokasi di Maps", url: d.mapsUrl }
          : undefined,
    }),
    tombol,
  };
}

export interface DataPesanIzin {
  guru: string;
  kategori: string;
  alasan: string;
  rentang: string;
  sesiTeks: string;
  penggantiTeks: string;
  diajukanPada: string;
  keputusan?: KeputusanTelegram | null;
}

export function pesanIzin(d: DataPesanIzin, kode: string): PesanTelegram {
  const judul = d.keputusan
    ? d.keputusan.status === "acc"
      ? "✓ IZIN DISETUJUI"
      : "✕ IZIN DITOLAK"
    : "» PENGAJUAN IZIN";
  const baris: [string, string][] = [
    ["Guru", d.guru],
    ["Kategori", d.kategori],
    ["Alasan", d.alasan],
    ["Tanggal", d.rentang],
    ["Sesi izin", d.sesiTeks],
    ["Pengganti", d.penggantiTeks],
    ["Diajukan", d.diajukanPada],
  ];
  if (d.keputusan) {
    baris.push(...barisStatusKeputusan("DISETUJUI", "DITOLAK", d.keputusan));
  } else {
    baris.push(["Status", "MENUNGGU ACC"]);
  }
  const tombol: TombolTelegram[][] = d.keputusan
    ? []
    : [
        [
          { teks: "✓ Setujui", callback: `a:${kode}` },
          { teks: "✕ Tolak", callback: `t:${kode}` },
        ],
      ];
  return { teks: blok(judul, baris), tombol };
}

export interface DataPesanAlpa {
  guru: string;
  mapel: string;
  kelas: string;
  jenjang: string;
  jadwal: string;
  jp: number;
  keterangan: string;
  /** Terisi bila guru kemudian presensi terlambat. */
  sudahPresensiPada?: string;
}

export function pesanAlpa(d: DataPesanAlpa, urlAplikasi: string): PesanTelegram {
  const judul = d.sudahPresensiPada ? "✓ GURU ALPA — SUDAH PRESENSI" : "[!] GURU ALPA";
  const baris: [string, string][] = [
    ["Guru", d.guru],
    ["Mapel", d.mapel],
    ["Kelas", [d.kelas, d.jenjang].filter(Boolean).join(" · ")],
    ["Jadwal", d.jadwal],
    ["JP hilang", `${d.jp} JP tidak diajar`],
    ["Keterangan", d.keterangan],
    [
      "Status",
      d.sudahPresensiPada
        ? `Sudah presensi ${d.sudahPresensiPada} WIB (terlambat)`
        : "ALPA — PERLU DITINDAKLANJUTI",
    ],
  ];
  return {
    teks: blok(judul, baris),
    tombol: urlAplikasi
      ? [[{ teks: "Buka Data Guru di Aplikasi", url: urlAplikasi }]]
      : [],
  };
}

export interface DataPesanBanding {
  guru: string;
  mapel: string;
  kelas: string;
  jadwal: string;
  alasanBanding: string;
  diajukanPada: string;
  keputusan?: KeputusanTelegram | null;
}

export function pesanBanding(d: DataPesanBanding, kode: string): PesanTelegram {
  const judul = d.keputusan
    ? d.keputusan.status === "acc"
      ? "✓ BANDING DISETUJUI"
      : "✕ BANDING DITOLAK"
    : "» BANDING PRESENSI";
  const baris: [string, string][] = [
    ["Guru", d.guru],
    ["Mapel", [d.mapel, d.kelas].filter(Boolean).join(" · ")],
    ["Jadwal", d.jadwal],
    ["Alasan banding", d.alasanBanding],
    ["Diajukan", d.diajukanPada],
  ];
  if (d.keputusan) {
    baris.push(
      ...barisStatusKeputusan(
        "DISETUJUI — presensi Di-ACC",
        "DITOLAK — presensi tetap ditolak",
        d.keputusan,
      ),
    );
  } else {
    baris.push(["Status", "MENUNGGU KEPUTUSAN"]);
  }
  const tombol: TombolTelegram[][] = d.keputusan
    ? []
    : [
        [
          { teks: "✓ Setujui Banding", callback: `a:${kode}` },
          { teks: "✕ Tolak Banding", callback: `t:${kode}` },
        ],
      ];
  return { teks: blok(judul, baris), tombol };
}

export function pesanSandi(d: {
  nama: string;
  email: string;
  jenis: string;
  diajukanPada: string;
  urlAplikasi: string;
}): PesanTelegram {
  return {
    teks: blok("» PENGAJUAN KATA SANDI", [
      ["Nama", d.nama],
      ["Email", d.email],
      ["Jenis", d.jenis],
      ["Diajukan", d.diajukanPada],
      ["Status", "MENUNGGU KEPUTUSAN DI APLIKASI"],
    ]),
    tombol: d.urlAplikasi
      ? [[{ teks: "Putuskan di Aplikasi", url: d.urlAplikasi }]]
      : [],
  };
}

export function pesanRingkasan(
  judul: string,
  baris: [string, string][],
): PesanTelegram {
  return { teks: blok(judul, baris), tombol: [] };
}

export function pesanUji(jenisLabel: string, botUsername: string): PesanTelegram {
  return {
    teks: blok("» PESAN UJI", [
      ["Topik", jenisLabel],
      ["Bot", botUsername ? `@${botUsername}` : "Bot Presensi"],
      ["Status", "Sambungan Telegram bekerja ✓"],
    ]),
    tombol: [],
  };
}

/* ---------- Deteksi guru alpa (murni) ---------- */

export interface EntriJadwalAlpa {
  id: string;
  guruSlug: string;
  guruNama: string;
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  jp: number;
  mapel: string;
  jenjang: string;
  kelas: string;
}

export interface SesiAlpaLike {
  guruNama?: string;
  guruId?: string;
  tanggal?: string;
  jamMulai?: string;
  jamSelesai?: string;
  jenis?: string;
  statusVerifikasi?: string;
  menggantikan?: string;
}

export interface IzinAlpaLike {
  guru?: string;
  mulai?: string;
  selesai?: string;
  status?: string;
  sesiIds?: string[];
}

function menitDariJam(jam: string): number {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec(jam.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : Number.NaN;
}

function tumpangTindih(aMulai: number, aSelesai: number, bMulai: number, bSelesai: number): boolean {
  return aMulai < bSelesai && bMulai < aSelesai;
}

/**
 * Entri jadwal hari ini yang sudah melewati ambang alpa dan belum
 * ada presensi guru itu / piket pengganti / izin Di-ACC yang
 * menutupinya. Libur diperiksa pemanggil (hari libur = kosong).
 */
export function deteksiAlpa(masukan: {
  tanggal: string;
  hari: string;
  menitSekarangWib: number;
  ambangMenit: number;
  jadwal: EntriJadwalAlpa[];
  sesi: SesiAlpaLike[];
  izin: IzinAlpaLike[];
  slugDariNama: (nama: string) => string;
}): EntriJadwalAlpa[] {
  const hasil: EntriJadwalAlpa[] = [];
  for (const e of masukan.jadwal) {
    if (e.hari !== masukan.hari) continue;
    const mulai = menitDariJam(e.jamMulai);
    const selesai = menitDariJam(e.jamSelesai);
    if (Number.isNaN(mulai) || Number.isNaN(selesai)) continue;
    if (masukan.menitSekarangWib < mulai + masukan.ambangMenit) continue;
    // Izin Di-ACC yang mencakup tanggal + sesi ini menutupi alpa.
    const tertutupIzin = masukan.izin.some((iz) => {
      if (iz.status !== "Di-ACC") return false;
      if (masukan.slugDariNama(iz.guru ?? "") !== e.guruSlug) return false;
      const mulaiIz = iz.mulai ?? "";
      const selesaiIz = iz.selesai ?? mulaiIz;
      if (masukan.tanggal < mulaiIz || masukan.tanggal > selesaiIz) return false;
      const ids = iz.sesiIds ?? [];
      // Izin hari penuh (tanpa sesi terpilih) menutupi semua sesi;
      // izin per sesi hanya sesi jadwal yang dipilih.
      return ids.length === 0 || ids.includes(`jadwal:${e.id}`) || ids.includes(e.id);
    });
    if (tertutupIzin) continue;
    // Presensi guru itu sendiri atau piket pengganti pada jam sama.
    const adaSesi = masukan.sesi.some((s) => {
      if (s.tanggal !== masukan.tanggal) return false;
      if (s.statusVerifikasi === "tolak") return false;
      const sMulai = menitDariJam(s.jamMulai ?? "");
      const sSelesai = menitDariJam(s.jamSelesai ?? "");
      if (Number.isNaN(sMulai) || Number.isNaN(sSelesai)) return false;
      if (!tumpangTindih(mulai, selesai, sMulai, sSelesai)) return false;
      const slugSesi = masukan.slugDariNama(s.guruNama ?? "");
      if (slugSesi === e.guruSlug) return true;
      if (
        s.jenis === "piket" &&
        masukan.slugDariNama(s.menggantikan ?? "") === e.guruSlug
      ) {
        return true;
      }
      return false;
    });
    if (adaSesi) continue;
    hasil.push(e);
  }
  return hasil;
}

/* ---------- Format pesan Riwayat Admin (topik General) ----------
   Gaya bot STB persis mockup: judul »/✓/✕/[!] RIWAYAT · KELOMPOK,
   blok label Admin/Aksi/sasaran/Waktu. Penyaring rahasia di sini
   adalah lapis terakhir: nilai yang mirip token/sandi/kode tidak
   pernah lolos ke pesan walau pemanggil keliru menyertakannya. */

export interface EntriRiwayatAdmin {
  kelompok: KelompokRiwayat;
  /** Simbol judul: "»" biasa, "✓" keputusan ACC, "✕" tolak,
      "[!]" peringatan keamanan (reset/pulihkan/login gagal). */
  simbol?: string;
  admin: string;
  aksi: string;
  /** Baris sasaran/rincian berlabel (Guru, Periode, Nominal, …). */
  baris?: [string, string][];
  padaWib: string;
  via: "Aplikasi" | "Telegram";
  /** Kunci penggabungan anti-banjir (aksi sejenis beruntun). */
  kunciGabung?: string;
  /** Ringkasan satu baris untuk pesan gabungan. */
  ringkas?: string;
}

const POLA_RAHASIA =
  /(\b\d{6,10}:[A-Za-z0-9_-]{25,}\b|\b(?:sk|ghp|gho|glpat|xox[baprs])[-_][A-Za-z0-9_-]{10,}\b|-----BEGIN|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|data:image\/[a-z]+;base64,[A-Za-z0-9+/=]{40,})/g;

/** Buang pola mirip rahasia + potong panjang teks bebas. */
export function saringRahasiaRiwayat(nilai: string, maks = 300): string {
  return String(nilai ?? "")
    .replace(POLA_RAHASIA, "[disembunyikan]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maks);
}

export function labelKelompokRiwayat(k: KelompokRiwayat): string {
  return (
    DAFTAR_KELOMPOK_RIWAYAT.find((d) => d.kunci === k)?.label ?? k
  ).toUpperCase();
}

export function pesanRiwayatAdmin(e: EntriRiwayatAdmin): string {
  const simbol = e.simbol || "»";
  const baris: [string, string][] = [
    ["Admin", saringRahasiaRiwayat(e.admin, 120) || "Admin Sekolah"],
    ["Aksi", saringRahasiaRiwayat(e.aksi, 200)],
  ];
  for (const [k, v] of e.baris ?? []) {
    const nilai = saringRahasiaRiwayat(v, 400);
    if (nilai) baris.push([k.slice(0, 24), nilai]);
  }
  baris.push(["Waktu", `${e.padaWib} WIB · via ${e.via}`]);
  return blok(`${simbol} RIWAYAT · ${labelKelompokRiwayat(e.kelompok)}`, baris);
}

/** Pesan gabungan anti-banjir: satu ringkasan + rincian per aksi.
    Rincian tidak pernah dibuang; bila sangat panjang, dipotong
    pada batas pesan Telegram dengan penanda jumlah sisanya. */
export function pesanRiwayatGabungan(
  entri: EntriRiwayatAdmin[],
): string {
  const pertama = entri[0];
  const simbol = pertama.simbol || "»";
  const kepala: [string, string][] = [
    ["Admin", saringRahasiaRiwayat(pertama.admin, 120) || "Admin Sekolah"],
    ["Aksi", `${saringRahasiaRiwayat(pertama.aksi, 160)} (${entri.length} aksi)`],
    ["Waktu", `${pertama.padaWib} WIB · via ${pertama.via}`],
  ];
  const rincian = entri.map((e, i) => {
    const teksRingkas =
      saringRahasiaRiwayat(e.ringkas || e.aksi, 220) || e.aksi;
    return `${i + 1}. ${teksRingkas}`;
  });
  const judul = `${simbol} RIWAYAT · ${labelKelompokRiwayat(pertama.kelompok)}`;
  let teks = blok(judul, kepala, { rincian });
  if (teks.length > 3900) {
    let tampil = rincian.length;
    while (tampil > 1 && teks.length > 3900) {
      tampil -= 1;
      teks = blok(judul, kepala, {
        rincian: [
          ...rincian.slice(0, tampil),
          `… dan ${rincian.length - tampil} aksi lain (lihat audit di aplikasi)`,
        ],
      });
    }
  }
  return teks;
}
