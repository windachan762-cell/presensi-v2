/**
 * PDF CONTOH JADWAL — Presensi V2.
 *
 * Entri jadwal benih lama hanya punya metadata (nama berkas, ukuran,
 * tanggal) tanpa berkas asli. Agar penampil PDF tetap membuka dokumen
 * SUNGGUHAN, berkas contoh dibuat di tempat memakai jsPDF: kop
 * sekolah, judul entri, cap "CONTOH", dan tabel jadwal sederhana.
 * Hasil generate disimpan ke pdf-store (IndexedDB) lewat
 * ambilAtauBuatPdfJadwal() sehingga konsisten di kedua sisi
 * (admin & guru) dan tidak dibuat berulang.
 */

import { ambilPdf, simpanPdf } from "./pdf-store";
import type { EntriJadwal } from "./admin-lain";
import {
  ambilJadwalPdfDariServer,
  idJadwalBenih,
} from "./jadwal-pdf-klien";

const TEAL: [number, number, number] = [13, 110, 92];
const TEAL_DEEP: [number, number, number] = [10, 95, 69];
const INK: [number, number, number] = [26, 29, 32];
const MUTED: [number, number, number] = [107, 116, 122];
const LINE: [number, number, number] = [209, 215, 211];
const SHADE: [number, number, number] = [246, 248, 247];
const WHITE: [number, number, number] = [255, 255, 255];

/* Baris tabel contoh: [Hari, Jam, Mapel, Kelas, Guru] */
const BARIS_CONTOH: [string, string, string, string, string][] = [
  ["Senin", "07.15 – 08.45", "Matematika", "Kelas 7A SMP", "Nabila Windasari, S.Pd."],
  ["Senin", "09.00 – 10.30", "Matematika", "Kelas 8A SMP", "Nabila Windasari, S.Pd."],
  ["Selasa", "07.15 – 08.45", "Bahasa Indonesia", "Kelas 8B SMP", "Syakiyah, S.Pd."],
  ["Rabu", "09.00 – 10.30", "Bahasa Inggris", "Kelas 9B SMP", "Siti Aminah, S.Pd."],
  ["Kamis", "07.15 – 08.45", "IPA", "Kelas 7B SMP", "Ahmad Fauzi, S.Pd."],
  ["Jumat", "07.15 – 08.30", "Pendidikan Agama Islam", "Kelas 9A SMP", "Mahrus Ali, S.Pd.I."],
  ["Sabtu", "08.00 – 09.30", "Matematika", "Kelas 9B SMP", "Nabila Windasari, S.Pd."],
];

/** Buat PDF contoh sungguhan untuk satu entri jadwal. */
export async function buatPdfContohJadwal(entri: EntriJadwal): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const PAGE_W = 595.28;
  const MARGIN = 40;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const x0 = MARGIN;
  const xEnd = PAGE_W - MARGIN;
  let y = MARGIN;

  /* Kepala surat */
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("YPP Iqomatur Risalah", x0, y + 10);
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Jadwal Mengajar • SMP & SMA Iqomatur Risalah", x0, y + 24);
  y += 34;
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(1.6);
  doc.line(x0, y, xEnd, y);
  y += 26;

  /* Judul + cap CONTOH */
  doc.setTextColor(...TEAL_DEEP);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  const judulLines = doc.splitTextToSize(entri.judul, CONTENT_W - 110);
  judulLines.forEach((ln: string, i: number) => doc.text(ln, x0, y + i * 18));
  doc.setFillColor(217, 119, 6);
  doc.roundedRect(xEnd - 92, y - 13, 92, 22, 11, 11, "F");
  doc.setTextColor(...WHITE);
  doc.setFontSize(10.5);
  doc.text("CONTOH", xEnd - 46, y + 1.5, { align: "center" });
  y += judulLines.length * 18 + 4;

  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(
    `${entri.namaBerkas} • Jenjang: ${entri.jenjang} • Diterbitkan ${entri.diterbitkan}`,
    x0,
    y
  );
  y += 14;
  const catatan = doc.splitTextToSize(
    "Berkas contoh yang dibuat otomatis oleh aplikasi karena dokumen asli entri ini tidak tersimpan di perangkat ini. Isi tabel di bawah adalah contoh tampilan jadwal.",
    CONTENT_W
  );
  catatan.forEach((ln: string, i: number) => doc.text(ln, x0, y + i * 12));
  y += catatan.length * 12 + 12;

  /* Tabel jadwal sederhana */
  const COLS: { title: string; w: number }[] = [
    { title: "Hari", w: 62 },
    { title: "Jam", w: 92 },
    { title: "Mata Pelajaran", w: 128 },
    { title: "Kelas", w: 96 },
    { title: "Guru Pengampu", w: 137 },
  ];
  doc.setFillColor(...TEAL);
  doc.rect(x0, y, CONTENT_W, 21, "F");
  doc.setTextColor(...WHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  let cx = x0;
  for (const col of COLS) {
    doc.text(col.title, cx + 6, y + 13.5);
    cx += col.w;
  }
  y += 21;

  BARIS_CONTOH.forEach((baris, idx) => {
    const rowH = 20;
    if (idx % 2 === 1) {
      doc.setFillColor(...SHADE);
      doc.rect(x0, y, CONTENT_W, rowH, "F");
    }
    doc.setTextColor(...INK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    let bx = x0;
    baris.forEach((sel, i) => {
      const potong = doc.splitTextToSize(sel, COLS[i].w - 10);
      doc.text(potong[0] ?? sel, bx + 6, y + 13.5);
      bx += COLS[i].w;
    });
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.5);
    doc.line(x0, y + rowH, xEnd, y + rowH);
    y += rowH;
  });

  y += 20;
  doc.setTextColor(...MUTED);
  doc.setFontSize(8.5);
  doc.text(
    "Dibuat otomatis oleh aplikasi Presensi & Gaji Guru • Berkas contoh — bukan dokumen resmi.",
    x0 + CONTENT_W / 2,
    y,
    { align: "center" }
  );

  return doc.output("blob");
}

/**
 * Ambil berkas PDF entri jadwal: yang tersimpan di pdf-store bila ada;
 * bila belum (entri benih lama), buat PDF contoh sungguhan, simpan,
 * lalu kembalikan blob-nya.
 */
export async function ambilAtauBuatPdfJadwal(
  entri: EntriJadwal
): Promise<Blob | null> {
  const tersimpan = await ambilPdf(entri.id);
  if (tersimpan) return tersimpan;
  // Migrasi Tahap A: entri nyata yang belum ada di perangkat ini
  // diambil dari server (Turso) lebih dulu — PDF contoh hanya untuk
  // entri benih lama yang memang tidak punya berkas asli di mana pun.
  if (!idJadwalBenih(entri.id)) {
    const dariServer = await ambilJadwalPdfDariServer(entri.id);
    if (dariServer) return dariServer;
  }
  try {
    const contoh = await buatPdfContohJadwal(entri);
    await simpanPdf(entri.id, contoh);
    return contoh;
  } catch {
    return null;
  }
}
