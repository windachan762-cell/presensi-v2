/**
 * PEMBANGKIT PDF SLIP GAJI (KLIEN) — Presensi V2.
 *
 * Padanan FE dari slip-pdf.ts repo acuan `aplikasi-presensi-sekolah`
 * (di repo: pdfkit di server; di V2 tahap frontend: jsPDF di klien,
 * dimuat DINAMIS oleh halaman honor agar tidak membebani halaman
 * lain). Isi & susunan meniru slip repo: kop yayasan, judul, identitas
 * guru, tabel sesi Di-ACC, ringkasan (Honor Mengajar & Honor Piket —
 * baris piket SELALU tampil walau 0), penyesuaian PER ENTRI, TOTAL
 * DITERIMA, Terbilang bahasa Indonesia, dua blok tanda tangan (guru
 * penerima & Admin Sekolah) dengan gambar TTD bila tersimpan.
 */

import type { jsPDF as DokumenPdf } from "jspdf";
import {
  bacaPengaturanHonor,
  labelPenyesuaian,
  type PenyesuaianGuru,
} from "./pengaturan-honor";
import { jpEfektifSesi, type SesiPresensi } from "./sesi";
import { formatTanggalSesi } from "./sesi-tampil";
import { bacaTtdGuru, penandaTanganMengetahui } from "./ttd";
import { namaTampil } from "./nama-gelar";
import { bacaLogoSekolahCermin } from "./logo-sekolah";
import {
  hariIniWIB,
  NAMA_BULAN,
  namaBerkasSlip,
  type PeriodeGajian,
} from "./periode";

export type ModeSlip = "harian" | "periode" | "bulanan";

export interface BarisSlip {
  /** "Senin, 8 Des 2026" */
  tanggalLabel: string;
  /** "07.30 – 09.00" */
  jamLabel: string;
  mapel: string;
  /** Teks kecil di bawah mapel (Keterangan Gaji / menggantikan); "" bila tak ada. */
  keterangan: string;
  jenis: "mengajar" | "piket";
  /** JP yang dibayar untuk sesi ini. */
  jp: number;
  tarif: number;
  jumlah: number;
}

export interface EntriSlipPenyesuaian {
  /** Label siap cetak (labelPenyesuaian dari lib/pengaturan-honor). */
  label: string;
  arah: "tambah" | "kurang";
  nominal: number;
}

export interface DataSlip {
  mode: ModeSlip;
  /** "Harian" / "Per 2 Minggu" / "Bulanan". */
  modeLabel: string;
  /** Label periode manusiawi untuk kepala slip. */
  periodeLabel: string;
  /** Potongan nama berkas, mis. "8 Des 2026" / "Desember 2026". */
  periodeBerkas: string;
  /**
   * Periode gajian terpusat asal slip ini (dari lib/periode) — dasar
   * nama berkas SLIP-GAJI-<NAMA>-PERIODE-... agar nama berkas selalu
   * sejalan dengan isi slip. Kosong pada slip harian (di luar skema
   * periode gajian) → nama berkas warisan dipakai.
   */
  periodeGajian?: PeriodeGajian;
  namaGuru: string;
  nip: string;
  tarif: number;
  baris: BarisSlip[];
  jpMengajar: number;
  honorMengajar: number;
  jpPiket: number;
  honorPiket: number;
  /** Rincian penyesuaian per entri (kosong pada slip harian). */
  penyesuaian: EntriSlipPenyesuaian[];
  totalDiterima: number;
  /** "8 Desember 2026" — tanggal cetak WIB. */
  tanggalCetak: string;
  /** Data URL gambar TTD guru; null = kolom dikosongkan. */
  ttdGuru: string | null;
  /** Data URL gambar TTD penanda tangan "Mengetahui" (Kepala
      Sekolah); null = kolom dikosongkan. */
  ttdAdmin: string | null;
  /** Nama penanda tangan "Mengetahui" — Kepala Sekolah, cadangan
      "Admin Sekolah" bila belum ada yang berjabatan itu. */
  namaAdmin: string;
}

/* ---------- Terbilang (bahasa Indonesia) — pola repo ---------- */

const SATUAN = [
  "", "satu", "dua", "tiga", "empat", "lima",
  "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas",
];

function terbilangMentah(n: number): string {
  if (n < 12) return SATUAN[n];
  if (n < 20) return terbilangMentah(n - 10) + " belas";
  if (n < 100) return terbilangMentah(Math.floor(n / 10)) + " puluh " + terbilangMentah(n % 10);
  if (n < 200) return "seratus " + terbilangMentah(n - 100);
  if (n < 1000) return terbilangMentah(Math.floor(n / 100)) + " ratus " + terbilangMentah(n % 100);
  if (n < 2000) return "seribu " + terbilangMentah(n - 1000);
  if (n < 1_000_000) return terbilangMentah(Math.floor(n / 1000)) + " ribu " + terbilangMentah(n % 1000);
  if (n < 1_000_000_000) return terbilangMentah(Math.floor(n / 1e6)) + " juta " + terbilangMentah(n % 1e6);
  if (n < 1_000_000_000_000) return terbilangMentah(Math.floor(n / 1e9)) + " miliar " + terbilangMentah(n % 1e9);
  return terbilangMentah(Math.floor(n / 1e12)) + " triliun " + terbilangMentah(n % 1e12);
}

/** 1885000 → "Satu juta delapan ratus delapan puluh lima ribu". */
export function terbilang(n: number): string {
  const negatif = n < 0;
  const kata = terbilangMentah(Math.floor(Math.abs(n)))
    .replace(/\s+/g, " ")
    .trim();
  const hasil = (negatif ? "minus " : "") + (kata || "nol");
  return hasil.charAt(0).toUpperCase() + hasil.slice(1);
}

/* ---------- Util gambar TTD ---------- */

function formatGambar(dataUrl: string): "PNG" | "JPEG" | "WEBP" | null {
  if (dataUrl.startsWith("data:image/png")) return "PNG";
  if (dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg")) return "JPEG";
  if (dataUrl.startsWith("data:image/webp")) return "WEBP";
  return null;
}

function dimensiGambar(dataUrl: string): Promise<{ w: number; h: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve(img.naturalWidth > 0 ? { w: img.naturalWidth, h: img.naturalHeight } : null);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

/* ---------- Pembangkit PDF ---------- */

const TEAL: [number, number, number] = [13, 110, 92];
const TEAL_DEEP: [number, number, number] = [10, 95, 69];
const INK: [number, number, number] = [26, 29, 32];
const MUTED: [number, number, number] = [107, 116, 122];
const LINE: [number, number, number] = [209, 215, 211];
const HAIR: [number, number, number] = [226, 230, 227];
const SHADE: [number, number, number] = [246, 248, 247];
const WHITE: [number, number, number] = [255, 255, 255];

function rp(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

function angka(n: number): string {
  return Math.round(n).toLocaleString("id-ID");
}

/**
 * Nama berkas unduhan/pratinjau slip — SATU sumber untuk unduhan &
 * pratinjau: skema SLIP-GAJI-<NAMA>-PERIODE-... dari lib/periode bila
 * slip membawa periode gajian terpusat; slip harian memakai pola
 * warisan.
 */
export function namaBerkasUntukSlip(slip: DataSlip): string {
  return slip.periodeGajian
    ? namaBerkasSlip(slip.namaGuru, slip.periodeGajian)
    : `Slip Gaji ${slip.namaGuru} ${slip.periodeBerkas}.pdf`.replace(
        /[/\\?%*:|"<>]/g,
        "-"
      );
}

async function bangunDokumenSlip(
  slip: DataSlip
): Promise<{ doc: DokumenPdf; namaBerkas: string }> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 40;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const BOTTOM = PAGE_H - 58;
  const x0 = MARGIN;
  const xEnd = PAGE_W - MARGIN;
  let y = MARGIN;

  const teks = (
    t: string,
    x: number,
    yy: number,
    opts: { width?: number; align?: "left" | "center" | "right" } = {}
  ) => {
    doc.text(t, x, yy, {
      maxWidth: opts.width,
      align: opts.align ?? "left",
    });
  };

  /* ---------- Kepala surat ---------- */
  /* Logo sekolah dari setelan (lib/logo-sekolah) di kiri kop bila
     admin sudah mengaturnya; tanpa logo, kop teks seperti semula.
     Gambar digambar PROPORSIONAL (rasio aspek asli terjaga, dipas
     ke kotak 32×32 tanpa gepeng) memakai dimensi alami gambar.
     Gambar yang gagal digambar TIDAK boleh menggagalkan slip. */
  let geserKop = 0;
  const logoKop = bacaLogoSekolahCermin();
  if (logoKop) {
    const formatKop = logoKop.startsWith("data:image/jpeg")
      ? "JPEG"
      : logoKop.startsWith("data:image/png")
        ? "PNG"
        : null;
    if (formatKop) {
      try {
        const dim = await dimensiGambar(logoKop);
        let wKop = 32;
        let hKop = 32;
        if (dim && dim.w > 0 && dim.h > 0) {
          const skala = Math.min(32 / dim.w, 32 / dim.h);
          wKop = Math.max(1, Math.round(dim.w * skala * 100) / 100);
          hKop = Math.max(1, Math.round(dim.h * skala * 100) / 100);
        }
        doc.addImage(logoKop, formatKop, x0, y - 2 + (32 - hKop) / 2, wKop, hKop);
        geserKop = 40;
      } catch {
        geserKop = 0;
      }
    }
  }
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  teks("YPP Iqomatur Risalah", x0 + geserKop, y + 10);
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  teks("Aplikasi Presensi & Gaji Guru", x0 + geserKop, y + 24);
  y += 34;
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(1.6);
  doc.line(x0, y, xEnd, y);
  y += 24;

  /* ---------- Judul & periode ---------- */
  doc.setTextColor(...TEAL_DEEP);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  teks("SLIP GAJI GURU", x0 + CONTENT_W / 2, y, { align: "center" });
  y += 15;
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  teks(
    `Periode ${slip.modeLabel} — ${slip.periodeLabel}`,
    x0 + CONTENT_W / 2,
    y,
    { align: "center" }
  );
  y += 20;

  /* ---------- Identitas guru (dua kolom, garis rambut) ---------- */
  const halfW = (CONTENT_W - 18) / 2;
  const colX = [x0, x0 + halfW + 18];
  const LABEL_W = 78;
  const identitas: [string, string][][] = [
    [
      ["Nama Guru", slip.namaGuru],
      ["Periode", slip.periodeLabel],
    ],
    [
      ["NIP", slip.nip || "—"],
      ["Tanggal Cetak", slip.tanggalCetak],
    ],
    [
      ["Tarif per JP", rp(slip.tarif)],
      ["Mode Slip", slip.modeLabel],
    ],
  ];
  for (const row of identitas) {
    let rowH = 13;
    doc.setFontSize(9.5);
    for (let c = 0; c < 2; c++) {
      doc.setFont("helvetica", "bold");
      const h = doc.splitTextToSize(row[c][1], halfW - LABEL_W - 4).length * 11;
      rowH = Math.max(rowH, h);
    }
    for (let c = 0; c < 2; c++) {
      doc.setTextColor(...MUTED);
      doc.setFont("helvetica", "normal");
      teks(row[c][0], colX[c], y + 9);
      doc.setTextColor(...INK);
      doc.setFont("helvetica", "bold");
      const lines = doc.splitTextToSize(row[c][1], halfW - LABEL_W - 4);
      lines.forEach((ln: string, i: number) =>
        teks(ln, colX[c] + LABEL_W + 4, y + 9 + i * 11)
      );
      doc.setDrawColor(...HAIR);
      doc.setLineWidth(0.5);
      doc.line(colX[c], y + rowH + 3, colX[c] + halfW, y + rowH + 3);
    }
    y += rowH + 7;
  }
  y += 6;

  /* ---------- Tabel sesi ---------- */
  const COLS: { title: string; w: number; align: "left" | "center" | "right" }[] = [
    { title: "No", w: 22, align: "center" },
    { title: "Tanggal", w: 80, align: "left" },
    { title: "Jam", w: 60, align: "center" },
    { title: "Mapel", w: 148, align: "left" },
    { title: "Jenis", w: 50, align: "center" },
    { title: "JP", w: 25, align: "center" },
    { title: "Tarif (Rp)", w: 55, align: "right" },
    { title: "Jumlah (Rp)", w: 75, align: "right" },
  ];
  const MAPEL_COL = 3;

  const headerRow = (yy: number): number => {
    doc.setFillColor(...TEAL);
    doc.rect(x0, yy, CONTENT_W, 21, "F");
    doc.setTextColor(...WHITE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    let cx = x0;
    for (const col of COLS) {
      teks(col.title, cx + col.w / 2, yy + 13.5, { align: "center" });
      cx += col.w;
    }
    doc.setTextColor(...INK);
    return yy + 21;
  };

  const gridRow = (yy: number, rowH: number) => {
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.5);
    let cx = x0;
    for (const col of COLS) {
      doc.line(cx, yy, cx, yy + rowH);
      cx += col.w;
    }
    doc.line(xEnd, yy, xEnd, yy + rowH);
    doc.line(x0, yy + rowH, xEnd, yy + rowH);
  };

  y = headerRow(y);

  if (slip.baris.length === 0) {
    const rowH = 28;
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9.5);
    teks(
      "Belum ada sesi yang disetujui (Di-ACC) pada periode ini.",
      x0 + CONTENT_W / 2,
      y + 17,
      { align: "center" }
    );
    doc.setTextColor(...INK);
    gridRow(y, rowH);
    y += rowH;
  }

  slip.baris.forEach((r, idx) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    const mapelLines = doc.splitTextToSize(r.mapel, COLS[MAPEL_COL].w - 8);
    const hMapel = mapelLines.length * 10.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    const ketLines = r.keterangan
      ? doc.splitTextToSize(r.keterangan, COLS[MAPEL_COL].w - 8)
      : [];
    const hKet = ketLines.length * 9.5;
    doc.setFontSize(8.5);
    const tglLines = doc.splitTextToSize(r.tanggalLabel, COLS[1].w - 8);
    const hTgl = tglLines.length * 10.5;
    const rowH = Math.max(hMapel + (ketLines.length ? hKet + 1.5 : 0), hTgl, 11) + 10;

    if (y + rowH > BOTTOM) {
      doc.addPage();
      y = MARGIN;
      doc.setTextColor(...MUTED);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      teks(`Slip Gaji Guru — ${slip.namaGuru} (lanjutan)`, x0, y + 9);
      doc.setTextColor(...INK);
      y += 16;
      y = headerRow(y);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(...SHADE);
      doc.rect(x0, y, CONTENT_W, rowH, "F");
    }

    const cells: { text: string; bold?: boolean }[] = [
      { text: String(idx + 1) },
      { text: r.tanggalLabel },
      { text: r.jamLabel },
      { text: r.mapel, bold: true },
      { text: r.jenis === "piket" ? "Piket" : "Mengajar" },
      { text: String(r.jp) },
      { text: angka(r.tarif) },
      { text: angka(r.jumlah), bold: true },
    ];
    let cx = x0;
    cells.forEach((cell, i) => {
      const col = COLS[i];
      doc.setFont("helvetica", cell.bold ? "bold" : "normal");
      doc.setFontSize(8.5);
      if (i === MAPEL_COL) {
        mapelLines.forEach((ln: string, li: number) =>
          teks(ln, cx + 4, y + 13 + li * 10.5)
        );
      } else if (i === 1) {
        tglLines.forEach((ln: string, li: number) =>
          teks(ln, cx + 4, y + 13 + li * 10.5)
        );
      } else if (col.align === "right") {
        teks(cell.text, cx + col.w - 4, y + 13, { align: "right" });
      } else if (col.align === "center") {
        teks(cell.text, cx + col.w / 2, y + 13, { align: "center" });
      } else {
        teks(cell.text, cx + 4, y + 13);
      }
      cx += col.w;
    });
    if (ketLines.length) {
      const mapelX =
        x0 + COLS.slice(0, MAPEL_COL).reduce((s, c) => s + c.w, 0);
      doc.setTextColor(...MUTED);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.8);
      ketLines.forEach((ln: string, li: number) =>
        teks(ln, mapelX + 4, y + 14.5 + hMapel + li * 9.5)
      );
      doc.setTextColor(...INK);
    }
    gridRow(y, rowH);
    y += rowH;
  });
  y += 16;

  /* ---------- Ringkasan & total ---------- */
  const sumRow = (label: string, value: string, bold = false, size = 10) => {
    doc.setTextColor(...INK);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    teks(label, x0, y + size * 0.9);
    teks(value, xEnd, y + size * 0.9, { align: "right" });
    y += size + 6;
  };

  const estRingkasan =
    16 * 2 +
    (slip.mode !== "harian" ? slip.penyesuaian.length * 16 : 0) +
    30 +
    20 +
    (slip.mode === "harian" ? 14 : 0);
  if (y + estRingkasan > BOTTOM) {
    doc.addPage();
    y = MARGIN;
  }

  sumRow(`Honor Mengajar — ${slip.jpMengajar} JP`, rp(slip.honorMengajar));
  sumRow(`Honor Guru Piket — ${slip.jpPiket} JP`, rp(slip.honorPiket));
  if (slip.mode !== "harian") {
    for (const e of slip.penyesuaian) {
      sumRow(e.label, `${e.arah === "kurang" ? "-" : "+"} ${rp(e.nominal)}`);
    }
  }
  y += 1;
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(1.1);
  doc.line(x0, y, xEnd, y);
  y += 5;
  sumRow("TOTAL DITERIMA", rp(slip.totalDiterima), true, 11.5);
  doc.line(x0, y - 3, xEnd, y - 3);
  y += 4;
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9.5);
  const terbLines = doc.splitTextToSize(
    `Terbilang: ${terbilang(slip.totalDiterima)} rupiah.`,
    CONTENT_W
  );
  terbLines.forEach((ln: string, i: number) => teks(ln, x0, y + 9 + i * 11.5));
  y += terbLines.length * 11.5 + 2;
  if (slip.mode === "harian") {
    doc.setTextColor(...MUTED);
    doc.setFontSize(8.5);
    teks(
      "Slip harian: bonus, potongan, dan tunjangan jabatan dihitung pada slip bulanan.",
      x0,
      y + 8
    );
    doc.setTextColor(...INK);
    y += 12;
  }
  y += 24;

  /* ---------- Tanda tangan ---------- */
  if (y + 108 > BOTTOM) {
    doc.addPage();
    y = MARGIN;
  }
  const signW = 215;
  const leftX = x0;
  const rightX = xEnd - signW;
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  teks("Guru Penerima,", leftX, y + 9);
  teks(slip.tanggalCetak, rightX, y + 9);
  teks("Mengetahui,", rightX, y + 22);
  const nameY = y + 76;

  const gambarTtd = async (dataUrl: string | null, x: number) => {
    if (!dataUrl) return;
    const format = formatGambar(dataUrl);
    if (!format) return;
    const dim = await dimensiGambar(dataUrl);
    if (!dim) return;
    try {
      const skala = Math.min(130 / dim.w, 50 / dim.h);
      const w = dim.w * skala;
      const h = dim.h * skala;
      doc.addImage(dataUrl, format, x, nameY - 6 - h, w, h);
    } catch {
      /* berkas TTD rusak — biarkan ruang tanda tangan kosong */
    }
  };
  await gambarTtd(slip.ttdGuru, leftX);
  await gambarTtd(slip.ttdAdmin, rightX);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  teks(slip.namaGuru, leftX, nameY + 9);
  teks(slip.namaAdmin, rightX, nameY + 9);

  /* ---------- Footer semua halaman ---------- */
  const sekarang = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
  const jumlahHalaman = doc.getNumberOfPages();
  for (let i = 1; i <= jumlahHalaman; i++) {
    doc.setPage(i);
    doc.setDrawColor(...HAIR);
    doc.setLineWidth(0.5);
    doc.line(x0, PAGE_H - 38, xEnd, PAGE_H - 38);
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    teks(
      "Slip gaji ini dibuat otomatis oleh aplikasi Presensi & Gaji Guru · Hanya sesi berstatus Di-ACC yang tercantum dan dihitung.",
      x0 + CONTENT_W / 2,
      PAGE_H - 27,
      { align: "center" }
    );
    teks(
      `Dicetak ${sekarang} WIB · Halaman ${i} dari ${jumlahHalaman}`,
      x0 + CONTENT_W / 2,
      PAGE_H - 16,
      { align: "center" }
    );
  }

  const namaBerkas = namaBerkasUntukSlip(slip);
  return { doc, namaBerkas };
}

async function unduhSlipPdfInti(slip: DataSlip): Promise<void> {
  const { doc, namaBerkas } = await bangunDokumenSlip(slip);
  unduhDokumen(doc, namaBerkas);
}

/**
 * Unduh dokumen sebagai berkas `namaBerkas`. SENGAJA tidak memakai
 * doc.save() bawaan jsPDF sebagai jalur utama: save() jsPDF menyerahkan
 * unduhan ke FileSaver yang memilih caranya dari deteksi lingkungan —
 * cabang deteksinya mencakup saveAs NOOP (tanpa efek apa pun) dan
 * fallback popup yang mudah terblokir, sehingga klik tombol bisa berlalu
 * TANPA unduhan dan TANPA error (kegagalan senyap yang terlihat pada uji
 * live halaman honor). Di sini blob diambil langsung dari dokumen dan
 * diunduh lewat jangkar <a download> milik sendiri; doc.save() hanya
 * cadangan bila jalur blob gagal.
 */
function unduhDokumen(doc: DokumenPdf, namaBerkas: string): void {
  let url: string | null = null;
  try {
    const blob = doc.output("blob");
    url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = namaBerkas;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch {
    doc.save(namaBerkas);
  } finally {
    if (url) {
      const tautan = url;
      window.setTimeout(() => URL.revokeObjectURL(tautan), 4000);
    }
  }
}

/* ==================================================================
 * PINTU MASUK ADMIN — slip dibangun dari record sesi & penyesuaian
 * mentah (dipakai modal slip di /admin/gaji). Bentuk panggilan:
 *   unduhSlipPdf({ namaGuru, nip, labelPeriode, sesi, penyesuaian, mode })
 * Hanya sesi Di-ACC yang dihitung; JP memakai hasil beku sesi
 * (jpEfektifSesi); Terbilang & blok TTD ditangani pembangkit inti di
 * atas — gambar TTD dibaca dari kunci localStorage
 * "presensi-v2:ttd-guru" / "presensi-v2:ttd-admin" (nama penanda
 * tangan admin dari "presensi-v2:ttd-admin-nama", bawaan
 * "Admin Sekolah").
 * ================================================================== */

export interface MasukanSlipAdmin {
  namaGuru: string;
  nip: string;
  /** Label periode manusiawi, mis. "7 – 20 Des 2026". */
  labelPeriode: string;
  /** Sesi guru pada cakupan slip (yang bukan Di-ACC disaring di sini). */
  sesi: SesiPresensi[];
  /** Entri penyesuaian periode itu (diabaikan pada mode harian). */
  penyesuaian: PenyesuaianGuru[];
  mode: ModeSlip;
  /** Periode gajian terpusat asal slip — dasar nama berkas unduhan. */
  periode?: PeriodeGajian;
}

export function unduhSlipPdf(slip: DataSlip): Promise<void>;
export function unduhSlipPdf(masukan: MasukanSlipAdmin): Promise<void>;
export async function unduhSlipPdf(
  arg: DataSlip | MasukanSlipAdmin
): Promise<void> {
  if ("baris" in arg) {
    await unduhSlipPdfInti(arg);
    return;
  }
  await unduhSlipPdfInti(bangunDataSlipDariMasukan(arg));
}

/**
 * Bentuk Blob dari slip yang sama persis dengan hasil unduhSlipPdf —
 * untuk PRATINJAU di penampil PDF (PdfViewer) tanpa mengubah jalur
 * unduh yang sudah terbukti. Menerima DataSlip jadi atau masukan
 * mentah admin seperti unduhSlipPdf.
 */
export function buatBlobSlipPdf(slip: DataSlip): Promise<Blob>;
export function buatBlobSlipPdf(masukan: MasukanSlipAdmin): Promise<Blob>;
export async function buatBlobSlipPdf(
  arg: DataSlip | MasukanSlipAdmin
): Promise<Blob> {
  const data = "baris" in arg ? arg : bangunDataSlipDariMasukan(arg);
  const { doc } = await bangunDokumenSlip(data);
  return doc.output("blob");
}

/* Susun DataSlip dari record sesi & penyesuaian mentah (jalur admin).
   Diekspor agar logika tarif beku (audit S2) bisa diuji murni. */
export function bangunDataSlipDariMasukan(arg: MasukanSlipAdmin): DataSlip {
  const tarifBerjalan = bacaPengaturanHonor().tarifJp;
  const acc = arg.sesi
    .filter((s) => s.statusVerifikasi === "acc")
    .sort((a, b) =>
      a.tanggal === b.tanggal
        ? a.jamMulai.localeCompare(b.jamMulai)
        : a.tanggal.localeCompare(b.tanggal)
    );

  /* Tarif per baris (audit S2): tarif yang DIBEKUKAN pada sesi
     (hasilBeku.tarifJp) selalu menang — teks Keterangan Gaji sesi
     dihitung dengan tarif itu, jadi baris & total slip harus memakai
     tarif yang sama agar dokumen tidak memuat dua tarif yang tidak
     cocok sesudah admin mengubah tarif berjalan. Sesi tanpa data
     beku (atau hasil beku lama sebelum tarif ikut dibekukan) memakai
     tarif berjalan sebagai cadangan. */
  const tarifSesi = (s: SesiPresensi): number =>
    typeof s.hasilBeku?.tarifJp === "number" && s.hasilBeku.tarifJp > 0
      ? s.hasilBeku.tarifJp
      : tarifBerjalan;

  const baris: BarisSlip[] = acc.map((s) => {
    const jp = jpEfektifSesi(s);
    const tarif = tarifSesi(s);
    const ket: string[] = [];
    if (s.jenis === "piket" && (s.menggantikan || s.piketInfo?.digantiNama)) {
      ket.push(`Menggantikan: ${s.menggantikan ?? s.piketInfo?.digantiNama}.`);
    }
    if (s.hasilBeku && (s.hasilBeku.jpHangus > 0 || s.hasilBeku.bonusToleransi)) {
      ket.push(s.hasilBeku.keterangan);
    }
    return {
      tanggalLabel: formatTanggalSesi(s.tanggal),
      jamLabel: `${s.jamMulai} – ${s.jamSelesai}`,
      mapel: s.kelas ? `${s.mapel} · ${s.kelas}` : s.mapel,
      keterangan: ket.join(" "),
      jenis: s.jenis,
      jp,
      tarif,
      jumlah: jp * tarif,
    };
  });

  const jpMengajar = baris
    .filter((b) => b.jenis === "mengajar")
    .reduce((s, b) => s + b.jp, 0);
  const jpPiket = baris
    .filter((b) => b.jenis === "piket")
    .reduce((s, b) => s + b.jp, 0);
  // Total = JUMLAH baris per jenis (tarif per baris bisa berbeda
  // antar sesi beku), bukan JP total × satu tarif.
  const honorMengajar = baris
    .filter((b) => b.jenis === "mengajar")
    .reduce((s, b) => s + b.jumlah, 0);
  const honorPiket = baris
    .filter((b) => b.jenis === "piket")
    .reduce((s, b) => s + b.jumlah, 0);
  /* Tarif kepala dokumen: tarif beku sesi pertama yang memilikinya,
     agar kepala slip tidak menampakkan tarif yang tidak dipakai
     satu baris pun; tarif berjalan bila tidak ada data beku. */
  const tarif =
    acc.map(tarifSesi).find((t, i) => acc[i].hasilBeku?.tarifJp) ??
    tarifBerjalan;

  const pakaiPenyesuaian = arg.mode !== "harian";
  const penyesuaian: EntriSlipPenyesuaian[] = pakaiPenyesuaian
    ? arg.penyesuaian.map((p) => ({
        label: labelPenyesuaian(p),
        arah: p.jenis === "potongan" ? ("kurang" as const) : ("tambah" as const),
        nominal: p.nominal,
      }))
    : [];
  const totalPenyesuaian = penyesuaian.reduce(
    (s, e) => s + (e.arah === "kurang" ? -e.nominal : e.nominal),
    0
  );

  let ttdGuru: string | null = null;
  let ttdAdmin: string | null = null;
  let namaAdmin = "Admin Sekolah";
  try {
    // TTD setelan server dengan cermin lokal (lib/ttd). Blok kanan
    // "Mengetahui" adalah Kepala Sekolah (penegasan user), bukan
    // Admin Sekolah generik; cadangan lama bila belum ada.
    const g = bacaTtdGuru();
    if (g && g.startsWith("data:image/")) ttdGuru = g;
    const penanda = penandaTanganMengetahui();
    namaAdmin = namaTampil(penanda.nama);
    ttdAdmin = penanda.ttd;
  } catch {
    /* abaikan — kolom TTD dikosongkan */
  }

  const [cy, cm, cd] = hariIniWIB().split("-").map(Number);
  const data: DataSlip = {
    mode: arg.mode,
    modeLabel:
      arg.mode === "harian"
        ? "Harian"
        : arg.mode === "bulanan"
          ? "Bulanan"
          : "Periode Gajian",
    periodeLabel: arg.labelPeriode,
    periodeBerkas: arg.labelPeriode,
    periodeGajian: arg.periode,
    namaGuru: namaTampil(arg.namaGuru),
    nip: arg.nip,
    tarif,
    baris,
    jpMengajar,
    honorMengajar,
    jpPiket,
    honorPiket,
    penyesuaian,
    totalDiterima: honorMengajar + honorPiket + totalPenyesuaian,
    tanggalCetak: `${cd} ${NAMA_BULAN[cm - 1]} ${cy}`,
    ttdGuru,
    ttdAdmin,
    namaAdmin,
  };
  return data;
}
