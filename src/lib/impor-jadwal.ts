// Impor Jadwal Massal dari Excel — Presensi V2 (tahap frontend).
//
// Alur: Admin Sekolah mengunduh template .xlsx per jenjang (ExcelJS),
// mengisinya, mengunggah kembali lewat tab SMP/SMA di halaman Atur
// Jadwal (/admin/jadwal-guru). Jenjang dikunci tab: baris jenjang lain
// berstatus "dilewati" (tidak ikut tersimpan), sehingga berkas gabungan
// lama tetap bisa diunggah di kedua tab.
// Berkas dibaca & divalidasi SUPER TELITI per baris di modul ini —
// tidak ada data yang disimpan sebelum admin meninjau hasil dan
// menekan tombol Simpan. Baris yang lolos disimpan lewat lib
// jadwal-guru (sumber tunggal jadwal), jadi otomatis tampil di
// Jadwal Saya guru, auto-isi Presensi, dan pilihan Piket.
//
// Modul ini sengaja memisahkan logika murni (normalisasi & validasi)
// dari localStorage: konteks (dataset guru, katalog mapel, jadwal
// tersimpan, menitPerJp) disuntikkan pemanggil, sehingga fungsi yang
// sama bisa diuji langsung lewat Node (lihat skrip uji impor).

import ExcelJS from "exceljs";
import {
  DAFTAR_HARI,
  cariBentrokJadwal,
  hitungJpDariRentang,
  jamDariMenit,
  jamSelesaiDari,
  menitDariJam,
  slugGuru,
  type EntriJadwalGuru,
  type HariJadwal,
} from "./jadwal-guru";

/* ================= Template ================= */

export const NAMA_BERKAS_TEMPLATE = "Template-Jadwal-Guru.xlsx";

export type JenjangImpor = "SMP" | "SMA";
export type ModeImpor = "tambah" | "ganti";

/** Nama berkas template: per jenjang bila jenjang disebut. */
export function namaBerkasTemplate(jenjang?: JenjangImpor): string {
  return jenjang ? `Template-Jadwal-${jenjang}.xlsx` : NAMA_BERKAS_TEMPLATE;
}

/** Kolom template PERSIS sesuai urutan ini (baris header sheet Jadwal). */
export const KOLOM_TEMPLATE = [
  "Hari",
  "Nama Guru",
  "Mata Pelajaran",
  "Jenjang",
  "Kelas",
  "Ruang",
  "Jam Mulai",
  "Jam Selesai",
] as const;

const HIJAU_MEREK = "FF0D6E5C";
const HIJAU_GELAP = "FF0B5345";
const GARIS = "FFBFC9C4";

const batasTipis: Partial<ExcelJS.Borders> = {
  left: { style: "thin", color: { argb: GARIS } },
  right: { style: "thin", color: { argb: GARIS } },
  top: { style: "thin", color: { argb: GARIS } },
  bottom: { style: "thin", color: { argb: GARIS } },
};

function gayaHeader(sel: ExcelJS.Cell) {
  sel.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: HIJAU_MEREK },
  };
  sel.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  sel.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  sel.border = batasTipis;
}

const LEBAR_KOLOM = [12, 32, 26, 10, 14, 16, 12, 12];

function pasangLebarKolom(ws: ExcelJS.Worksheet) {
  LEBAR_KOLOM.forEach((lebar, i) => {
    ws.getColumn(i + 1).width = lebar;
  });
}

function tulisHeader(ws: ExcelJS.Worksheet, baris: number) {
  KOLOM_TEMPLATE.forEach((nama, i) => {
    const sel = ws.getCell(baris, i + 1);
    sel.value = nama;
    gayaHeader(sel);
  });
  ws.getRow(baris).height = 30;
}

/**
 * Bangun workbook template impor jadwal:
 * - Sheet "Jadwal": baris judul menyatu + header kolom + 30 baris
 *   kosong bergaris siap isi + validasi daftar Hari & Jenjang.
 * - Sheet "Petunjuk": langkah pengisian & aturan format.
 * - Sheet "Contoh Pengisian": 3 baris contoh terisi.
 */
export function bangunTemplateImporJadwal(
  jenjang?: JenjangImpor,
): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Presensi V2 — Admin Sekolah";
  wb.created = new Date();

  /* ----- Sheet Jadwal ----- */
  const ws = wb.addWorksheet("Jadwal");
  pasangLebarKolom(ws);
  ws.mergeCells("A1:H1");
  const judul = ws.getCell("A1");
  judul.value = jenjang
    ? `TEMPLATE JADWAL MENGAJAR ${jenjang} — isi mulai baris data, jangan mengubah nama kolom`
    : "TEMPLATE JADWAL MENGAJAR — isi mulai baris data, jangan mengubah nama kolom";
  judul.font = { bold: true, size: 12, color: { argb: HIJAU_GELAP } };
  judul.alignment = { horizontal: "left", vertical: "middle" };
  ws.getRow(1).height = 26;

  tulisHeader(ws, 2);

  // 30 baris kosong bergaris siap isi (baris 3..32). Template per
  // jenjang: kolom Jenjang sudah terisi jenjang itu di semua baris data.
  for (let r = 3; r <= 32; r++) {
    for (let c = 1; c <= KOLOM_TEMPLATE.length; c++) {
      ws.getCell(r, c).border = batasTipis;
    }
    if (jenjang) ws.getCell(r, 4).value = jenjang;
    ws.getRow(r).height = 20;
  }
  // Validasi daftar untuk kolom Hari (A) & Jenjang (D) — baris 3..102
  // agar tetap berlaku bila admin menambah baris sendiri.
  for (let r = 3; r <= 102; r++) {
    ws.getCell(r, 1).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ['"Senin,Selasa,Rabu,Kamis,Jumat,Sabtu"'],
      showErrorMessage: true,
      errorTitle: "Hari tidak sah",
      error: "Pilih hari Senin sampai Sabtu.",
    };
    ws.getCell(r, 4).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [jenjang ? `"${jenjang}"` : '"SMP,SMA"'],
      showErrorMessage: true,
      errorTitle: "Jenjang tidak sah",
      error: jenjang
        ? `Template ini khusus jenjang ${jenjang} — kolom Jenjang harus ${jenjang}.`
        : "Pilih jenjang SMP atau SMA.",
    };
  }
  ws.views = [{ state: "frozen", ySplit: 2, topLeftCell: "A3" }];

  /* ----- Sheet Petunjuk ----- */
  const petunjuk = wb.addWorksheet("Petunjuk");
  petunjuk.getColumn(1).width = 118;
  const barisPetunjuk = [
    jenjang
      ? `PETUNJUK PENGISIAN TEMPLATE JADWAL MENGAJAR ${jenjang}`
      : "PETUNJUK PENGISIAN TEMPLATE JADWAL MENGAJAR",
    "",
    "1. Buka lembar “Jadwal”. Isi data mulai baris 3, di bawah baris judul kolom berwarna hijau.",
    "2. Jangan mengubah nama kolom pada baris judul — sistem membaca data dari nama kolom tersebut.",
    "3. Kolom Hari hanya boleh diisi: Senin, Selasa, Rabu, Kamis, Jumat, atau Sabtu. Tidak ada jadwal hari Minggu.",
    "4. Kolom Nama Guru harus sama dengan nama guru pada menu Data Guru. Gelar boleh ditulis — sistem tetap mengenali nama guru.",
    "5. Kolom Mata Pelajaran mengikuti katalog mapel pada menu Data & Mapel. Mapel di luar katalog tetap boleh disimpan, tetapi akan ditandai sebagai Peringatan saat peninjauan.",
    jenjang
      ? `6. Kolom Jenjang sudah terisi ${jenjang} — jangan diubah. Template ini khusus jadwal ${jenjang}; jadwal jenjang sebelah diisi di template-nya sendiri.`
      : "6. Kolom Jenjang hanya boleh diisi SMP atau SMA.",
    "7. Kolom Kelas diisi nama kelas, contoh: VII A, 9A, XI IPA 1. Kolom Ruang diisi nama ruang, contoh: R. 1, Ruang 9A (boleh dikosongkan).",
    "8. Kolom Jam Mulai dan Jam Selesai ditulis dengan format 24 jam, contoh 07.00 atau 07:00. Jam Selesai harus setelah Jam Mulai.",
    "9. Jumlah JP TIDAK perlu diisi — dihitung otomatis dari Jam Mulai dan Jam Selesai saat peninjauan.",
    jenjang
      ? `10. Simpan berkas dalam format Excel (.xlsx), lalu unggah di aplikasi: menu Admin → Atur Jadwal → Impor Jadwal dari Excel → tab ${jenjang} → Unggah Berkas ${jenjang}.`
      : "10. Simpan berkas dalam format Excel (.xlsx), lalu unggah di aplikasi: menu Admin → Atur Jadwal → Impor Jadwal dari Excel.",
    "11. Setelah diunggah, periksa halaman Peninjauan terlebih dahulu. Baris berstatus Galat tidak dapat disimpan — perbaiki di berkas lalu unggah ulang, atau simpan baris yang Valid saja.",
    "12. Lihat lembar “Contoh Pengisian” untuk contoh baris yang benar.",
  ];
  barisPetunjuk.forEach((teks, i) => {
    const sel = petunjuk.getCell(i + 1, 1);
    sel.value = teks;
    sel.alignment = { wrapText: true, vertical: "top" };
    if (i === 0) {
      sel.font = { bold: true, size: 13, color: { argb: HIJAU_GELAP } };
    } else {
      sel.font = { size: 11 };
    }
    petunjuk.getRow(i + 1).height = i === 0 ? 24 : 30;
  });

  /* ----- Sheet Contoh Pengisian ----- */
  const contoh = wb.addWorksheet("Contoh Pengisian");
  pasangLebarKolom(contoh);
  tulisHeader(contoh, 1);
  const barisContoh: string[][] =
    jenjang === "SMA"
      ? [
          ["Senin", "Ustadz Ahmad Fauzi, S.Pd", "Matematika", "SMA", "XI IPA 1", "R. 5", "09.00", "10.30"],
          ["Selasa", "Nabila Windasari, S.Pd.", "Matematika", "SMA", "X-1", "R. 4", "07.30", "09.00"],
          ["Rabu", "Siti Nurhaliza, M.Pd", "Bahasa Indonesia", "SMA", "XII IPS 2", "R. 6", "07.00", "08.30"],
        ]
      : [
          ["Senin", "Nabila Windasari, S.Pd.", "Matematika", "SMP", "VII A", "R. 1", "07.00", "08.30"],
          ["Senin", "Ustadz Ahmad Fauzi, S.Pd", "Matematika", "SMP", "IX B", "R. 3", "09.00", "10.30"],
          ["Selasa", "Siti Nurhaliza, M.Pd", "Bahasa Indonesia", "SMP", "VIII B", "R. 2", "07.00", "08.30"],
        ];
  barisContoh.forEach((nilai, ri) => {
    nilai.forEach((v, ci) => {
      const sel = contoh.getCell(ri + 2, ci + 1);
      sel.value = v;
      sel.border = batasTipis;
    });
    contoh.getRow(ri + 2).height = 20;
  });
  contoh.views = [{ state: "frozen", ySplit: 1, topLeftCell: "A2" }];

  return wb;
}

/* ================= Normalisasi sel & nilai ================= */

/** Teks sel apa adanya: rich text & hasil rumus dibuka ke nilai dasar. */
export function nilaiDasarSel(nilai: unknown): unknown {
  if (nilai === null || nilai === undefined) return null;
  if (nilai instanceof Date) return nilai;
  if (typeof nilai === "object") {
    const o = nilai as Record<string, unknown>;
    if (Array.isArray(o.richText)) {
      return o.richText
        .map((b) => String((b as { text?: unknown }).text ?? ""))
        .join("");
    }
    if ("result" in o) return nilaiDasarSel(o.result);
    if ("text" in o) return nilaiDasarSel(o.text);
    if ("hyperlink" in o && "text" in o) return nilaiDasarSel(o.text);
    return null;
  }
  return nilai;
}

/** Sel -> teks bersih (spasi diringkas, ujung dipangkas). */
export function teksSel(nilai: unknown): string {
  const dasar = nilaiDasarSel(nilai);
  if (dasar === null || dasar === undefined) return "";
  if (dasar instanceof Date) return "";
  return String(dasar).replace(/\s+/g, " ").trim();
}

function normalKunci(teks: string): string {
  return teks.toLowerCase().replace(/\s+/g, " ").trim();
}

const PETA_HARI: Record<string, HariJadwal> = {
  senin: "Senin",
  sen: "Senin",
  selasa: "Selasa",
  sel: "Selasa",
  rabu: "Rabu",
  rab: "Rabu",
  kamis: "Kamis",
  kam: "Kamis",
  jumat: "Jumat",
  "jum'at": "Jumat",
  jumat_: "Jumat",
  jum: "Jumat",
  sabtu: "Sabtu",
  sab: "Sabtu",
};

/** Hari dari teks bebas -> HariJadwal, atau null bila tidak dikenal. */
export function normalisasiHari(nilai: unknown): HariJadwal | null {
  const kunci = normalKunci(teksSel(nilai)).replace(/[^a-z']/g, "");
  return PETA_HARI[kunci] ?? null;
}

/**
 * Jam dari nilai sel: teks "07.00"/"07:00"/"7.00"/"7", angka pecahan
 * hari Excel (0,2917 = 07.00), angka jam utuh (7 = 07.00), atau Date
 * asli sel Excel. Hasil selalu "HH.MM"; null bila tidak terbaca.
 */
export function normalisasiJam(nilai: unknown): string | null {
  const dasar = nilaiDasarSel(nilai);
  if (dasar === null || dasar === undefined) return null;
  if (dasar instanceof Date) {
    if (Number.isNaN(dasar.getTime())) return null;
    return jamDariMenit(dasar.getUTCHours() * 60 + dasar.getUTCMinutes());
  }
  if (typeof dasar === "number") {
    if (!Number.isFinite(dasar)) return null;
    if (dasar > 0 && dasar < 1) {
      return jamDariMenit(Math.round(dasar * 1440) % 1440);
    }
    if (Number.isInteger(dasar) && dasar >= 0 && dasar <= 23) {
      return jamDariMenit(dasar * 60);
    }
    return null;
  }
  const s = String(dasar).trim();
  if (!s) return null;
  const m = /^(\d{1,2})(?:[.:](\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const jam = Number(m[1]);
  const menit = m[2] === undefined ? 0 : Number(m[2]);
  if (jam > 23 || menit > 59) return null;
  return jamDariMenit(jam * 60 + menit);
}

/** Jenjang dari teks bebas -> "SMP" | "SMA" | null. */
export function normalisasiJenjang(nilai: unknown): "SMP" | "SMA" | null {
  const s = teksSel(nilai).toUpperCase();
  return s === "SMP" || s === "SMA" ? s : null;
}

/* ---------- Saran nama terdekat (untuk guru tak dikenal) ---------- */

function jarakLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let sebelum = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const kini = [i];
    for (let j = 1; j <= n; j++) {
      kini[j] = Math.min(
        sebelum[j] + 1,
        kini[j - 1] + 1,
        sebelum[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    sebelum = kini;
  }
  return sebelum[n];
}

/** Nama dataset terdekat dari slug masukan, atau null bila terlalu jauh. */
export function saranNamaGuru(
  slugMasukan: string,
  daftar: { slug: string; nama: string }[],
): string | null {
  if (!slugMasukan) return null;
  let terbaik: { nama: string; jarak: number } | null = null;
  for (const g of daftar) {
    if (g.slug.includes(slugMasukan) || slugMasukan.includes(g.slug)) {
      return g.nama;
    }
    const jarak = jarakLevenshtein(slugMasukan, g.slug);
    if (!terbaik || jarak < terbaik.jarak) terbaik = { nama: g.nama, jarak };
  }
  if (!terbaik) return null;
  const ambang = Math.max(2, Math.floor(slugMasukan.length / 3));
  return terbaik.jarak <= ambang ? terbaik.nama : null;
}

/* ================= Pembacaan berkas ================= */

export interface BarisMentahImpor {
  /** Nomor baris asli di sheet Excel (untuk rujukan admin). */
  nomor: number;
  hari: unknown;
  guru: unknown;
  mapel: unknown;
  jenjang: unknown;
  kelas: unknown;
  ruang: unknown;
  jamMulai: unknown;
  jamSelesai: unknown;
}

export interface HasilBacaImpor {
  baris: BarisMentahImpor[];
  /** Diisi bila berkas tidak bisa dibaca sama sekali. */
  galatBerkas?: string;
}

const ALIAS_KOLOM: Record<string, string[]> = {
  hari: ["hari"],
  guru: ["nama guru", "guru"],
  mapel: ["mata pelajaran", "mapel"],
  jenjang: ["jenjang"],
  kelas: ["kelas"],
  ruang: ["ruang"],
  jamMulai: ["jam mulai"],
  jamSelesai: ["jam selesai", "jam berakhir"],
};

const KOLOM_WAJIB: { kunci: keyof typeof ALIAS_KOLOM; label: string }[] = [
  { kunci: "hari", label: "Hari" },
  { kunci: "guru", label: "Nama Guru" },
  { kunci: "mapel", label: "Mata Pelajaran" },
  { kunci: "jenjang", label: "Jenjang" },
  { kunci: "jamMulai", label: "Jam Mulai" },
  { kunci: "jamSelesai", label: "Jam Selesai" },
];

/**
 * Baca workbook unggahan: pilih sheet "Jadwal" (atau sheet pertama),
 * cari baris header dari nama kolom (5 baris pertama), petakan kolom,
 * lalu kumpulkan baris data mentah. Baris kosong penuh dilewati.
 */
export async function bacaBerkasImpor(
  data: ArrayBuffer | Uint8Array,
): Promise<HasilBacaImpor> {
  const wb = new ExcelJS.Workbook();
  try {
    // ExcelJS menerima ArrayBuffer maupun Buffer/Uint8Array.
    await wb.xlsx.load(data as ExcelJS.Buffer);
  } catch {
    return {
      baris: [],
      galatBerkas:
        "Berkas tidak dapat dibaca sebagai file Excel (.xlsx). Pastikan berkas hasil unduhan template dan belum rusak.",
    };
  }
  const ws =
    wb.worksheets.find((w) => normalKunci(w.name) === "jadwal") ??
    wb.worksheets[0];
  if (!ws) {
    return { baris: [], galatBerkas: "Berkas tidak memiliki lembar kerja." };
  }

  // Cari baris header: baris (dari 5 pertama) yang memuat "hari" dan
  // kolom guru — templat resmi menaruhnya di baris 2.
  let barisHeader = 0;
  let petaKolom = new Map<string, number>();
  for (let r = 1; r <= Math.min(5, ws.rowCount); r++) {
    const peta = new Map<string, number>();
    ws.getRow(r).eachCell({ includeEmpty: false }, (sel, kolom) => {
      const kunci = normalKunci(teksSel(sel.value));
      if (kunci) peta.set(kunci, kolom);
    });
    const adaHari = ALIAS_KOLOM.hari.some((a) => peta.has(a));
    const adaGuru = ALIAS_KOLOM.guru.some((a) => peta.has(a));
    if (adaHari && adaGuru) {
      barisHeader = r;
      petaKolom = peta;
      break;
    }
  }
  if (!barisHeader) {
    return {
      baris: [],
      galatBerkas:
        "Baris judul kolom tidak ditemukan. Gunakan Template-Jadwal-Guru.xlsx resmi dan jangan mengubah nama kolom (Hari, Nama Guru, Mata Pelajaran, Jenjang, Kelas, Ruang, Jam Mulai, Jam Selesai).",
    };
  }

  const kolomDari = (kunci: string): number | null => {
    for (const alias of ALIAS_KOLOM[kunci]) {
      const k = petaKolom.get(alias);
      if (k) return k;
    }
    return null;
  };
  const hilang = KOLOM_WAJIB.filter((k) => !kolomDari(k.kunci)).map(
    (k) => k.label,
  );
  if (hilang.length > 0) {
    return {
      baris: [],
      galatBerkas: `Kolom wajib tidak ditemukan di berkas: ${hilang.join(", ")}. Jangan mengubah nama kolom pada template.`,
    };
  }

  const kol = {
    hari: kolomDari("hari")!,
    guru: kolomDari("guru")!,
    mapel: kolomDari("mapel")!,
    jenjang: kolomDari("jenjang")!,
    kelas: kolomDari("kelas"),
    ruang: kolomDari("ruang"),
    jamMulai: kolomDari("jamMulai")!,
    jamSelesai: kolomDari("jamSelesai")!,
  };

  const baris: BarisMentahImpor[] = [];
  for (let r = barisHeader + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const ambil = (k: number | null) =>
      k === null ? null : nilaiDasarSel(row.getCell(k).value);
    const mentah: BarisMentahImpor = {
      nomor: r,
      hari: ambil(kol.hari),
      guru: ambil(kol.guru),
      mapel: ambil(kol.mapel),
      jenjang: ambil(kol.jenjang),
      kelas: ambil(kol.kelas),
      ruang: ambil(kol.ruang),
      jamMulai: ambil(kol.jamMulai),
      jamSelesai: ambil(kol.jamSelesai),
    };
    /* Baris yang hanya berisi Jenjang (template per jenjang mengisi
       kolom itu di semua baris data) dianggap baris kosong. */
    const semuaKosong = [
      mentah.hari,
      mentah.guru,
      mentah.mapel,
      mentah.kelas,
      mentah.ruang,
      mentah.jamMulai,
      mentah.jamSelesai,
    ].every((v) => teksSel(v) === "" && normalisasiJam(v) === null);
    if (semuaKosong) continue;
    baris.push(mentah);
  }
  return { baris };
}

/* ================= Validasi per baris ================= */

export type StatusBarisImpor = "valid" | "peringatan" | "galat" | "dilewati";

export interface KonteksImpor {
  /** Dataset Data Guru: slug hasil slugGuru(nama) + nama resmi.
      jenjangPenugasan (mis. "SMP", "SMA", "SMP/SMA") bila ada dipakai
      untuk peringatan guru yang belum ditugaskan di jenjang baris. */
  guru: { slug: string; nama: string; jenjangPenugasan?: string }[];
  katalog: { smp: string[]; sma: string[] };
  jadwalTersimpan: EntriJadwalGuru[];
  menitPerJp: number;
  /** Jenjang tab yang mengunggah: baris jenjang lain = "dilewati". */
  jenjangTerkunci?: JenjangImpor;
  /** "ganti": jadwal tersimpan jenjang terkunci akan dihapus saat
      simpan, jadi bentrok/duplikat melawannya diabaikan. */
  mode?: ModeImpor;
  /** Baris tercentang yang lolos di peninjauan tab jenjang sebelah
      (belum disimpan) — bentrok melawannya = Galat lintas jenjang. */
  calonLain?: EntriJadwalGuru[];
  /** Nomor baris yang dicentang admin. Bila diisi, baris lolos yang
      TIDAK dicentang tidak menghalangi baris lain (melepas centang
      bisa menyembuhkan galat bentrok baris sesudahnya). */
  pilihanNomor?: ReadonlySet<number> | readonly number[];
}

export interface HasilBarisImpor {
  /** Nomor baris asli di sheet Excel. */
  nomor: number;
  status: StatusBarisImpor;
  /** Pesan galat/peringatan spesifik baris ini (kosong = bersih). */
  pesan: string[];
  /* Nilai tampil untuk tabel peninjauan (ternormalisasi bila bisa). */
  hariTampil: string;
  guruTampil: string;
  mapelTampil: string;
  jenjangTampil: string;
  kelasTampil: string;
  ruangTampil: string;
  jamTampil: string;
  jpTampil: number | null;
  /** Entri siap simpan (null bila galat/dilewati). */
  entri: Omit<EntriJadwalGuru, "id"> | null;
}

function samaLonggar(a: string, b: string): boolean {
  return normalKunci(a) === normalKunci(b);
}

function kunciDuplikat(e: {
  guruSlug: string;
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  mapel: string;
  jenjang: string;
  kelas: string;
}): string {
  return [
    e.guruSlug,
    e.hari,
    e.jamMulai,
    e.jamSelesai,
    normalKunci(e.mapel),
    e.jenjang,
    normalKunci(e.kelas),
  ].join("|");
}

/** Kelas lazim untuk jenjangnya: SMP VII/VIII/IX atau 7/8/9, SMA
    X/XI/XII atau 10/11/12 (boleh diikuti huruf/ruang, mis. "9A",
    "XI IPA 1", "X-1"). Kelas generik "SMP"/"SMA" tidak lazim. */
export function kelasLazim(kelas: string, jenjang: JenjangImpor): boolean {
  const k = kelas.trim().toUpperCase();
  if (!k || k === "SMP" || k === "SMA") return false;
  return jenjang === "SMP"
    ? /^(VII|VIII|IX|7|8|9)([^0-9]|$)/.test(k)
    : /^(XII|XI|X|10|11|12)([^0-9]|$)/.test(k);
}

/**
 * Validasi seluruh baris mentah secara berurutan. Bentrok & duplikat
 * diperiksa melawan jadwal tersimpan DAN baris unggahan sebelumnya
 * yang lolos (bukan galat), karena baris galat tidak akan disimpan.
 */
export function validasiBarisImpor(
  barisMentah: BarisMentahImpor[],
  konteks: KonteksImpor,
): HasilBarisImpor[] {
  const petaGuru = new Map(konteks.guru.map((g) => [g.slug, g]));
  const pilihan = konteks.pilihanNomor
    ? new Set(konteks.pilihanNomor)
    : null;
  // Calon tersimpan: jadwal lama + calon tab sebelah + baris unggahan
  // yang sudah lolos. Mode Ganti Semua: jadwal lama jenjang terkunci
  // tidak ikut, karena akan dihapus saat simpan.
  const tersimpanRelevan =
    konteks.mode === "ganti" && konteks.jenjangTerkunci
      ? konteks.jadwalTersimpan.filter(
          (e) => e.jenjang !== konteks.jenjangTerkunci,
        )
      : konteks.jadwalTersimpan;
  const calonLain = konteks.calonLain ?? [];
  const idCalonLain = new Set(calonLain.map((e) => e.id));
  const calon: EntriJadwalGuru[] = [...tersimpanRelevan, ...calonLain];
  const kunciCalon = new Set(calon.map((e) => kunciDuplikat(e)));

  return barisMentah.map((b) => {
    const galat: string[] = [];
    const peringatan: string[] = [];

    const hariTeks = teksSel(b.hari);
    const guruTeks = teksSel(b.guru);
    const mapelTeks = teksSel(b.mapel);
    const jenjangTeks = teksSel(b.jenjang);
    const kelasTeks = teksSel(b.kelas);
    const ruangTeks = teksSel(b.ruang);

    /* --- Kolom wajib --- */
    const kosong: string[] = [];
    if (!hariTeks) kosong.push("Hari");
    if (!guruTeks) kosong.push("Nama Guru");
    if (!mapelTeks) kosong.push("Mata Pelajaran");
    if (!jenjangTeks) kosong.push("Jenjang");
    if (teksSel(b.jamMulai) === "" && normalisasiJam(b.jamMulai) === null)
      kosong.push("Jam Mulai");
    if (teksSel(b.jamSelesai) === "" && normalisasiJam(b.jamSelesai) === null)
      kosong.push("Jam Selesai");
    if (kosong.length > 0) {
      galat.push(`Kolom wajib belum diisi: ${kosong.join(", ")}.`);
    }

    /* --- Hari --- */
    const hari = hariTeks ? normalisasiHari(b.hari) : null;
    if (hariTeks && !hari) {
      if (normalKunci(hariTeks).startsWith("ming")) {
        galat.push("Hari Minggu tidak ada jadwal mengajar (jadwal hanya Senin–Sabtu).");
      } else {
        galat.push(
          `Hari tidak dikenal: “${hariTeks}”. Isi salah satu dari Senin, Selasa, Rabu, Kamis, Jumat, Sabtu.`,
        );
      }
    }

    /* --- Jenjang --- */
    const jenjang = jenjangTeks ? normalisasiJenjang(b.jenjang) : null;
    if (jenjangTeks && !jenjang) {
      galat.push(`Jenjang tidak dikenal: “${jenjangTeks}”. Isi SMP atau SMA.`);
    }

    /* --- Jenjang terkunci tab: baris jenjang lain dilewati --- */
    if (
      konteks.jenjangTerkunci &&
      jenjang &&
      jenjang !== konteks.jenjangTerkunci
    ) {
      const jm = normalisasiJam(b.jamMulai);
      const js = normalisasiJam(b.jamSelesai);
      const guruDilewati = guruTeks
        ? petaGuru.get(slugGuru(guruTeks))
        : undefined;
      return {
        nomor: b.nomor,
        status: "dilewati" as const,
        pesan: [
          `Jenjang ${jenjang} — baris ini dilewati di tab ${konteks.jenjangTerkunci}, unggah lewat tab ${jenjang}.`,
        ],
        hariTampil: hari ?? (hariTeks || "—"),
        guruTampil: guruDilewati ? guruDilewati.nama : guruTeks || "—",
        mapelTampil: mapelTeks || "—",
        jenjangTampil: jenjang,
        kelasTampil: kelasTeks || "—",
        ruangTampil: ruangTeks || "—",
        jamTampil: jm && js ? `${jm}–${js}` : "—",
        jpTampil:
          jm && js && menitDariJam(js) > menitDariJam(jm)
            ? hitungJpDariRentang(jm, js, konteks.menitPerJp).jp
            : null,
        entri: null,
      };
    }

    /* --- Jam --- */
    const jamMulai = normalisasiJam(b.jamMulai);
    const jamSelesai = normalisasiJam(b.jamSelesai);
    if (teksSel(b.jamMulai) !== "" || normalisasiJam(b.jamMulai) !== null) {
      if (!jamMulai)
        galat.push(
          `Jam Mulai tidak terbaca: “${teksSel(b.jamMulai)}”. Gunakan format 24 jam, contoh 07.00.`,
        );
    }
    if (teksSel(b.jamSelesai) !== "" || normalisasiJam(b.jamSelesai) !== null) {
      if (!jamSelesai)
        galat.push(
          `Jam Selesai tidak terbaca: “${teksSel(b.jamSelesai)}”. Gunakan format 24 jam, contoh 08.30.`,
        );
    }
    let jp: number | null = null;
    if (jamMulai && jamSelesai) {
      if (menitDariJam(jamSelesai) <= menitDariJam(jamMulai)) {
        galat.push(
          `Jam Selesai (${jamSelesai}) harus setelah Jam Mulai (${jamMulai}).`,
        );
      } else {
        const hasil = hitungJpDariRentang(jamMulai, jamSelesai, konteks.menitPerJp);
        jp = hasil.jp;
        if (hasil.durasiMenit < konteks.menitPerJp) {
          galat.push(
            `Durasi hanya ${hasil.durasiMenit} menit — kurang dari 1 JP (${konteks.menitPerJp} menit). Perpanjang Jam Selesai.`,
          );
          jp = null;
        } else if (!hasil.kelipatan) {
          peringatan.push(
            `Durasi ${hasil.durasiMenit} menit bukan kelipatan ${konteks.menitPerJp} menit — JP dibulatkan menjadi ${hasil.jp} JP.`,
          );
        }
      }
    }

    /* --- Guru (harus ada di Data Guru) --- */
    const slug = guruTeks ? slugGuru(guruTeks) : "";
    const guruKetemu = slug ? petaGuru.get(slug) : undefined;
    if (guruTeks && !guruKetemu) {
      const saran = saranNamaGuru(slug, konteks.guru);
      galat.push(
        `Nama guru tidak ditemukan di Data Guru: “${guruTeks}”.` +
          (saran ? ` Mungkin maksud Anda: ${saran}.` : " Periksa ejaan atau tambahkan guru dulu di menu Data Guru."),
      );
    }

    /* --- Mapel (katalog = peringatan saja) --- */
    let mapelFinal = mapelTeks;
    if (mapelTeks && jenjang) {
      const katalogJenjang =
        jenjang === "SMP" ? konteks.katalog.smp : konteks.katalog.sma;
      const cocokKatalog = katalogJenjang.find((m) => samaLonggar(m, mapelTeks));
      if (cocokKatalog) {
        mapelFinal = cocokKatalog;
      } else {
        peringatan.push(
          `Mapel “${mapelTeks}” belum ada di katalog mapel ${jenjang} — tetap disimpan sebagai mapel baru.`,
        );
      }
    }

    /* --- Kelas kosong = peringatan --- */
    if (!kelasTeks) {
      peringatan.push("Kolom Kelas kosong — jadwal disimpan tanpa nama kelas.");
    } else if (jenjang && !kelasLazim(kelasTeks, jenjang)) {
      peringatan.push(
        `Kelas “${kelasTeks}” tidak lazim untuk jenjang ${jenjang} (lazimnya ${jenjang === "SMP" ? "VII/VIII/IX" : "X/XI/XII"}) — tetap disimpan apa adanya.`,
      );
    }

    /* --- Guru belum ditugaskan di jenjang baris = peringatan --- */
    if (guruKetemu && jenjang && guruKetemu.jenjangPenugasan) {
      const penugasan = guruKetemu.jenjangPenugasan
        .split("/")
        .map((j) => j.trim().toUpperCase());
      if (!penugasan.includes(jenjang)) {
        peringatan.push(
          `Guru ini di Data Guru ditugaskan jenjang ${guruKetemu.jenjangPenugasan}, belum mencakup ${jenjang} — jadwal tetap disimpan, periksa penugasannya di Data Guru.`,
        );
      }
    }

    /* --- Duplikat & bentrok (hanya bila identitas baris lengkap) --- */
    let entri: Omit<EntriJadwalGuru, "id"> | null = null;
    if (hari && guruKetemu && jenjang && jamMulai && jamSelesai && jp !== null) {
      const calonEntri: Omit<EntriJadwalGuru, "id"> = {
        guruSlug: guruKetemu.slug,
        guruNama: guruKetemu.nama,
        hari,
        jamMulai,
        jamSelesai,
        jp,
        mapel: mapelFinal,
        jenjang,
        kelas: kelasTeks,
        ruang: ruangTeks,
      };
      const kunci = kunciDuplikat(calonEntri);
      if (kunciCalon.has(kunci)) {
        galat.push(
          "Duplikat: jadwal yang sama persis sudah ada (tersimpan atau baris lain di berkas ini).",
        );
      } else {
        const bentrok = cariBentrokJadwal(
          calon,
          { guruSlug: guruKetemu.slug, hari, jamMulai, jamSelesai },
        );
        if (bentrok) {
          galat.push(
            idCalonLain.has(bentrok.id)
              ? `Bentrok jam dengan peninjauan ${bentrok.jenjang} yang belum disimpan: ${bentrok.mapel} pukul ${bentrok.jamMulai}–${jamSelesaiDari(bentrok, konteks.menitPerJp)} hari ${bentrok.hari} untuk guru ini. Simpan/batalkan tab ${bentrok.jenjang} dulu, atau lepas centang baris lawannya di tab itu.`
              : `Bentrok jam dengan jadwal ${bentrok.mapel} pukul ${bentrok.jamMulai}–${jamSelesaiDari(bentrok, konteks.menitPerJp)} hari ${bentrok.hari} untuk guru ini.`,
          );
        }
      }
      if (galat.length === 0) {
        entri = calonEntri;
        // Baris yang tidak dicentang tidak menghalangi baris lain.
        if (!pilihan || pilihan.has(b.nomor)) {
          calon.push({ ...calonEntri, id: `impor-${b.nomor}` });
          kunciCalon.add(kunci);
        }
      }
    }

    const status: StatusBarisImpor =
      galat.length > 0 ? "galat" : peringatan.length > 0 ? "peringatan" : "valid";

    return {
      nomor: b.nomor,
      status,
      pesan: [...galat, ...peringatan],
      hariTampil: hari ?? (hariTeks || "—"),
      guruTampil: guruKetemu ? guruKetemu.nama : guruTeks || "—",
      mapelTampil: mapelFinal || "—",
      jenjangTampil: jenjang ?? (jenjangTeks || "—"),
      kelasTampil: kelasTeks || "—",
      ruangTampil: ruangTeks || "—",
      jamTampil:
        jamMulai && jamSelesai ? `${jamMulai}–${jamSelesai}` : "—",
      jpTampil: jp,
      entri: status === "galat" ? null : entri,
    };
  });
}

/** Gabungan baca + validasi untuk pemanggil halaman. */
export async function prosesBerkasImpor(
  data: ArrayBuffer | Uint8Array,
  konteks: KonteksImpor,
): Promise<{ galatBerkas?: string; hasil?: HasilBarisImpor[] }> {
  const baca = await bacaBerkasImpor(data);
  if (baca.galatBerkas) return { galatBerkas: baca.galatBerkas };
  if (baca.baris.length === 0) {
    return {
      galatBerkas:
        "Tidak ada baris data yang terbaca. Isi jadwal mulai baris data di bawah judul kolom pada sheet Jadwal.",
    };
  }
  return { hasil: validasiBarisImpor(baca.baris, konteks) };
}

/** Daftar hari untuk konteks/uji (hindari impor ganda di pemanggil). */
export { DAFTAR_HARI };
