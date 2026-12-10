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
import { bacaNamaSekolahCermin, NAMA_SEKOLAH_BAWAAN } from "./nama-sekolah";
import { labelMetodePembayaran, type MetodePembayaran } from "./metode-pembayaran";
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
  /** Jenjang sesi ("SMP"/"SMA") bila tercatat; kosong = tak diketahui. */
  jenjang?: string;
  /** Tanggal sesi yyyy-mm-dd (pengelompokan per hari). */
  tanggalKey?: string;
  /** JP yang dibayar untuk sesi ini. */
  jp: number;
  tarif: number;
  jumlah: number;
}

export type KategoriPenyesuaianSlip = "tunjangan" | "bonus" | "potongan";

export interface EntriSlipPenyesuaian {
  /** Label siap cetak (labelPenyesuaian dari lib/pengaturan-honor). */
  label: string;
  arah: "tambah" | "kurang";
  nominal: number;
  /** Kategori eksplisit dari jenis katalog penyesuaian aslinya. */
  kategori?: KategoriPenyesuaianSlip;
}

/** Status pembayaran slip — dari record gaji-cair yang sama dengan
    halaman Honor & admin Gaji (statusCairGuru), bukan hitungan ulang. */
export interface StatusPembayaranSlip {
  status: "sudah-cair" | "belum-cair" | "tanpa-honor";
  /** Label tanggal/jam cair siap cetak; kosong bila tak tercatat. */
  tanggalCairLabel?: string;
  metode?: MetodePembayaran;
}

/** Yang TIDAK masuk total slip, ditampilkan agar guru tidak bertanya
    kenapa honornya kurang. Semua dari cakupan sesi yang sama. */
export interface BelumTermasukSlip {
  menungguSesi: number;
  /** Perkiraan JP sesi menunggu verifikasi. */
  menungguJp: number;
  ditolakSesi: number;
  /** Total JP hangus sesi Di-ACC yang tidak selesai. */
  jpHangus: number;
  sesiHangus: number;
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
  /** Kode guru untuk nomor slip (id dataset/slug); cadangan inisial. */
  kodeGuru?: string;
  /** Jabatan tampil, mis. "Kepala Sekolah" / "Guru Matematika". */
  jabatan?: string;
  /** Jenjang penugasan tampil, mis. "SMP & SMA". */
  jenjangPenugasan?: string;
  /** Nama sekolah dari pengaturan; kosong = baca cermin pengaturan. */
  namaSekolah?: string;
  statusPembayaran?: StatusPembayaranSlip;
  /** Selisih total bersih vs periode sebelumnya (Rp, bisa negatif). */
  selisihPeriodeLalu?: number | null;
  belumTermasuk?: BelumTermasukSlip;
  /** Jabatan penanda tangan "Mengetahui". */
  jabatanAdmin?: string;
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

/* ---------- Ringkasan berkelompok, nomor, kode verifikasi, cek silang ----------
   Logika murni (tanpa jsPDF/DOM) agar bisa diuji Node dan dipakai
   bersama halaman Honor. Satu sumber angka: subtotal A/B dan total
   bersih SELALU diturunkan dari baris sesi + penyesuaian di sini. */

export interface KelompokHonorSlip {
  jp: number;
  sesi: number;
  jumlah: number;
}

export interface RingkasanSlip {
  mengajarSmp: KelompokHonorSlip;
  mengajarSma: KelompokHonorSlip;
  /** Sesi mengajar tanpa jenjang tercatat (tidak dikarang jenjangnya). */
  mengajarLain: KelompokHonorSlip;
  piket: KelompokHonorSlip;
  tunjangan: EntriSlipPenyesuaian[];
  bonus: EntriSlipPenyesuaian[];
  potongan: EntriSlipPenyesuaian[];
  totalPenerimaan: number;
  totalPotongan: number;
  totalBersih: number;
  jpDibayar: number;
}

const kelompokKosong = (): KelompokHonorSlip => ({ jp: 0, sesi: 0, jumlah: 0 });

export function kategoriPenyesuaian(
  e: EntriSlipPenyesuaian,
): KategoriPenyesuaianSlip {
  if (e.kategori) return e.kategori;
  return e.arah === "kurang" ? "potongan" : "bonus";
}

export function ringkasanSlip(slip: DataSlip): RingkasanSlip {
  const r: RingkasanSlip = {
    mengajarSmp: kelompokKosong(),
    mengajarSma: kelompokKosong(),
    mengajarLain: kelompokKosong(),
    piket: kelompokKosong(),
    tunjangan: [],
    bonus: [],
    potongan: [],
    totalPenerimaan: 0,
    totalPotongan: 0,
    totalBersih: 0,
    jpDibayar: 0,
  };
  for (const b of slip.baris) {
    const k =
      b.jenis === "piket"
        ? r.piket
        : (b.jenjang ?? "").toUpperCase() === "SMP"
          ? r.mengajarSmp
          : (b.jenjang ?? "").toUpperCase() === "SMA"
            ? r.mengajarSma
            : r.mengajarLain;
    k.jp += b.jp;
    k.sesi += 1;
    k.jumlah += b.jumlah;
    r.jpDibayar += b.jp;
  }
  for (const e of slip.penyesuaian) {
    const kat = kategoriPenyesuaian(e);
    if (kat === "potongan") r.potongan.push(e);
    else if (kat === "tunjangan") r.tunjangan.push(e);
    else r.bonus.push(e);
  }
  const jumlahEntri = (daftar: EntriSlipPenyesuaian[]) =>
    daftar.reduce((s, e) => s + e.nominal, 0);
  r.totalPenerimaan =
    r.mengajarSmp.jumlah +
    r.mengajarSma.jumlah +
    r.mengajarLain.jumlah +
    r.piket.jumlah +
    jumlahEntri(r.tunjangan) +
    jumlahEntri(r.bonus);
  r.totalPotongan = jumlahEntri(r.potongan);
  r.totalBersih = r.totalPenerimaan - r.totalPotongan;
  return r;
}

/**
 * Cek silang angka slip. Melempar Error berpesan jelas bila ada yang
 * tidak konsisten — slip salah angka TIDAK BOLEH terbit; pemanggil
 * menampilkan pesan ini sebagai popup gagal.
 */
export function validasiDataSlip(slip: DataSlip): RingkasanSlip {
  const r = ringkasanSlip(slip);
  const gagal = (pesan: string): never => {
    throw new Error(`Angka slip tidak konsisten: ${pesan}`);
  };
  for (const b of slip.baris) {
    if (Math.abs(b.jumlah - b.jp * b.tarif) > 0.5) {
      gagal(
        `baris ${b.tanggalLabel} ${b.mapel} berjumlah ${rp(b.jumlah)}, ` +
          `seharusnya ${b.jp} JP × ${rp(b.tarif)}.`,
      );
    }
  }
  const jpMengajarBaris =
    r.mengajarSmp.jp + r.mengajarSma.jp + r.mengajarLain.jp;
  const honorMengajarBaris =
    r.mengajarSmp.jumlah + r.mengajarSma.jumlah + r.mengajarLain.jumlah;
  if (jpMengajarBaris !== slip.jpMengajar) {
    gagal(`JP mengajar ${slip.jpMengajar} tidak sama dengan jumlah baris sesi ${jpMengajarBaris}.`);
  }
  if (honorMengajarBaris !== slip.honorMengajar) {
    gagal(`honor mengajar ${rp(slip.honorMengajar)} tidak sama dengan jumlah baris sesi ${rp(honorMengajarBaris)}.`);
  }
  if (r.piket.jp !== slip.jpPiket) {
    gagal(`JP piket ${slip.jpPiket} tidak sama dengan jumlah baris piket ${r.piket.jp}.`);
  }
  if (r.piket.jumlah !== slip.honorPiket) {
    gagal(`honor piket ${rp(slip.honorPiket)} tidak sama dengan jumlah baris piket ${rp(r.piket.jumlah)}.`);
  }
  for (const e of slip.penyesuaian) {
    const kat = kategoriPenyesuaian(e);
    if (kat === "potongan" && e.arah !== "kurang") {
      gagal(`penyesuaian "${e.label}" berkategori potongan tetapi arahnya menambah.`);
    }
    if (kat !== "potongan" && e.arah !== "tambah") {
      gagal(`penyesuaian "${e.label}" berkategori ${kat} tetapi arahnya mengurangi.`);
    }
    if (!(e.nominal >= 0)) gagal(`penyesuaian "${e.label}" nominalnya negatif.`);
  }
  if (r.totalBersih !== slip.totalDiterima) {
    gagal(
      `total diterima ${rp(slip.totalDiterima)} tidak sama dengan ` +
        `penerimaan ${rp(r.totalPenerimaan)} − potongan ${rp(r.totalPotongan)} = ${rp(r.totalBersih)}.`,
    );
  }
  return r;
}

function kodeGuruSlip(slip: DataSlip): string {
  const mentah = (slip.kodeGuru ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 14);
  if (mentah) return mentah;
  const inisial = slip.namaGuru
    .split(",")[0]
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((k) => k[0].toUpperCase())
    .join("");
  return inisial || "GURU";
}

/** Nomor slip deterministik: SLIP/<tahun>/<bulan>/<kode guru>/<segmen>. */
export function nomorSlip(slip: DataSlip): string {
  const kode = kodeGuruSlip(slip);
  if (slip.periodeGajian) {
    const [y, m] = slip.periodeGajian.dari.split("-");
    const segmen = slip.periodeGajian.kunci.replace(/[^0-9A-Za-z]+/g, "");
    return `SLIP/${y}/${m}/${kode}/${segmen}`;
  }
  const tanggal =
    slip.baris.find((b) => b.tanggalKey)?.tanggalKey ?? hariIniWIB();
  const [y, m, d] = tanggal.split("-");
  return `SLIP/${y}/${m}/${kode}/H${d}`;
}

/** Kode verifikasi pendek dari isi slip (hash FNV-1a non-kriptografis):
    berubah bila nomor/nama/periode/total/JP diubah. */
export function kodeVerifikasiSlip(slip: DataSlip): string {
  const bahan = [
    nomorSlip(slip),
    slip.namaGuru,
    slip.periodeLabel,
    String(slip.totalDiterima),
    String(slip.jpMengajar + slip.jpPiket),
    String(slip.baris.length),
  ].join("|");
  let h = 0x811c9dc5;
  for (let i = 0; i < bahan.length; i++) {
    h ^= bahan.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  let h2 = 0x01000193;
  for (let i = bahan.length - 1; i >= 0; i--) {
    h2 ^= bahan.charCodeAt(i) * 31;
    h2 = Math.imul(h2, 0x811c9dc5) >>> 0;
  }
  const a = h.toString(36).toUpperCase().padStart(4, "0").slice(-4);
  const b = h2.toString(36).toUpperCase().padStart(4, "0").slice(-4);
  return `${a}-${b}`;
}

/** Ringkasan "belum termasuk" dari sesi cakupan yang sama. */
export function hitungBelumTermasuk(sesi: SesiPresensi[]): BelumTermasukSlip {
  const hasil: BelumTermasukSlip = {
    menungguSesi: 0,
    menungguJp: 0,
    ditolakSesi: 0,
    jpHangus: 0,
    sesiHangus: 0,
  };
  for (const s of sesi) {
    if (s.statusVerifikasi === "menunggu") {
      hasil.menungguSesi += 1;
      hasil.menungguJp += jpEfektifSesi(s);
    } else if (s.statusVerifikasi === "tolak") {
      hasil.ditolakSesi += 1;
    } else if (s.hasilBeku && s.hasilBeku.jpHangus > 0) {
      hasil.jpHangus += s.hasilBeku.jpHangus;
      hasil.sesiHangus += 1;
    }
  }
  return hasil;
}

export function adaBelumTermasuk(b?: BelumTermasukSlip): boolean {
  return Boolean(
    b && (b.menungguSesi > 0 || b.ditolakSesi > 0 || b.jpHangus > 0),
  );
}

async function bangunDokumenSlip(
  slip: DataSlip
): Promise<{ doc: DokumenPdf; namaBerkas: string }> {
  /* Cek silang dulu: slip salah angka tidak boleh terbit. */
  const ringkas = validasiDataSlip(slip);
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
  const garis = (yy: number, warna: [number, number, number], tebal = 0.5) => {
    doc.setDrawColor(...warna);
    doc.setLineWidth(tebal);
    doc.line(x0, yy, xEnd, yy);
  };
  const halamanBaru = (lanjutan = true) => {
    doc.addPage();
    y = MARGIN;
    if (lanjutan) {
      doc.setTextColor(...MUTED);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      teks(`Slip Gaji Guru — ${slip.namaGuru} (lanjutan)`, x0, y + 9);
      doc.setTextColor(...INK);
      y += 18;
    }
  };

  /* ---------- Kepala surat: logo + nama sekolah dari pengaturan ---------- */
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
        let wKop = 38;
        let hKop = 38;
        if (dim && dim.w > 0 && dim.h > 0) {
          const skala = Math.min(38 / dim.w, 38 / dim.h);
          wKop = Math.max(1, Math.round(dim.w * skala * 100) / 100);
          hKop = Math.max(1, Math.round(dim.h * skala * 100) / 100);
        }
        doc.addImage(logoKop, formatKop, x0, y - 2 + (38 - hKop) / 2, wKop, hKop);
        geserKop = 48;
      } catch {
        geserKop = 0;
      }
    }
  }
  const namaSekolah = (slip.namaSekolah ?? "").trim() || bacaNamaSekolahCermin();
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  teks(namaSekolah, x0 + geserKop, y + 12);
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const subKop =
    namaSekolah !== NAMA_SEKOLAH_BAWAAN
      ? `${NAMA_SEKOLAH_BAWAAN} · Aplikasi Presensi & Gaji Guru`
      : "Aplikasi Presensi & Gaji Guru";
  teks(subKop, x0 + geserKop, y + 27);
  y += 40;
  garis(y, TEAL, 1.8);
  y += 26;

  /* ---------- Judul, periode, nomor slip ---------- */
  doc.setTextColor(...TEAL_DEEP);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  teks("SLIP GAJI GURU", x0 + CONTENT_W / 2, y, { align: "center" });
  y += 16;
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  teks(
    `${
      slip.modeLabel === "Periode Gajian"
        ? slip.periodeLabel
        : `Periode ${slip.modeLabel} — ${slip.periodeLabel}`
    } · No. ${nomorSlip(slip)}`,
    x0 + CONTENT_W / 2,
    y,
    { align: "center" }
  );
  y += 18;

  /* ---------- Kotak hero: total bersih + stempel status ---------- */
  const heroH = 62;
  doc.setFillColor(...SHADE);
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.7);
  doc.roundedRect(x0, y, CONTENT_W, heroH, 8, 8, "FD");
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  teks("TOTAL BERSIH DITERIMA", x0 + 14, y + 17);
  doc.setTextColor(...INK);
  doc.setFontSize(21);
  teks(rp(slip.totalDiterima), x0 + 14, y + 40);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  const subHero: string[] = [`${ringkas.jpDibayar} JP dibayar`];
  if (slip.selisihPeriodeLalu != null && slip.selisihPeriodeLalu !== 0) {
    const s = slip.selisihPeriodeLalu;
    subHero.push(
      `${s > 0 ? "Naik" : "Turun"} ${rp(Math.abs(s))} dari periode lalu`,
    );
  }
  teks(subHero.join(" · "), x0 + 14, y + 54);

  const status: StatusPembayaranSlip["status"] | null =
    slip.totalDiterima <= 0
      ? "tanpa-honor"
      : (slip.statusPembayaran?.status ?? null);
  if (status) {
    const label =
      status === "sudah-cair"
        ? "SUDAH CAIR"
        : status === "tanpa-honor"
          ? "TANPA HONOR"
          : "BELUM CAIR";
    const warna: [number, number, number] =
      status === "sudah-cair"
        ? TEAL_DEEP
        : status === "tanpa-honor"
          ? MUTED
          : [154, 92, 18];
    const sub: string[] = [];
    if (status === "sudah-cair") {
      if (slip.statusPembayaran?.tanggalCairLabel) {
        sub.push(slip.statusPembayaran.tanggalCairLabel);
      }
      if (slip.statusPembayaran?.metode) {
        sub.push(
          slip.statusPembayaran.metode === "transfer" ? "Transfer" : "Tunai",
        );
      }
    } else if (status === "belum-cair" && slip.statusPembayaran?.metode) {
      sub.push(labelMetodePembayaran(slip.statusPembayaran.metode));
    }
    const stampW = 132;
    const stampX = xEnd - stampW - 12;
    doc.setDrawColor(...warna);
    doc.setLineWidth(1.6);
    doc.roundedRect(stampX, y + 10, stampW, heroH - 20, 7, 7, "D");
    doc.setTextColor(...warna);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    teks(label, stampX + stampW / 2, y + (sub.length ? 30 : 37), {
      align: "center",
    });
    if (sub.length) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      teks(sub.join(" · "), stampX + stampW / 2, y + 44, { align: "center" });
    }
    doc.setTextColor(...INK);
  }
  y += heroH + 16;

  /* ---------- Identitas guru (tanpa duplikasi periode/mode) ---------- */
  const identitas: [string, string][] = [
    ["Nama Guru", slip.namaGuru],
    ["NIP", slip.nip && slip.nip !== "-" ? slip.nip : "—"],
  ];
  if (slip.jabatan) identitas.push(["Jabatan", slip.jabatan]);
  if (slip.jenjangPenugasan) {
    identitas.push(["Jenjang", slip.jenjangPenugasan]);
  }
  identitas.push(["Tarif per JP", rp(slip.tarif)]);
  identitas.push(["Tanggal Terbit", slip.tanggalCetak]);
  const halfW = (CONTENT_W - 18) / 2;
  const colX = [x0, x0 + halfW + 18];
  const LABEL_W = 82;
  for (let i = 0; i < identitas.length; i += 2) {
    const row = identitas.slice(i, i + 2);
    let rowH = 13;
    doc.setFontSize(9.5);
    for (const [, nilai] of row) {
      doc.setFont("helvetica", "bold");
      const h = doc.splitTextToSize(nilai, halfW - LABEL_W - 4).length * 11;
      rowH = Math.max(rowH, h);
    }
    row.forEach(([label, nilai], c) => {
      doc.setTextColor(...MUTED);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      teks(label, colX[c], y + 9);
      doc.setTextColor(...INK);
      doc.setFont("helvetica", "bold");
      doc
        .splitTextToSize(nilai, halfW - LABEL_W - 4)
        .forEach((ln: string, li: number) =>
          teks(ln, colX[c] + LABEL_W + 4, y + 9 + li * 11),
        );
      doc.setDrawColor(...HAIR);
      doc.setLineWidth(0.5);
      doc.line(colX[c], y + rowH + 3, colX[c] + halfW, y + rowH + 3);
    });
    y += rowH + 7;
  }
  y += 8;

  /* ---------- A. Penerimaan / B. Potongan / Total Bersih ---------- */
  interface BarisRingkasan {
    label: string;
    sub?: string;
    nilai: string;
    tebal?: boolean;
  }
  const barisA: BarisRingkasan[] = [];
  const tambahKelompok = (
    label: string,
    k: KelompokHonorSlip,
    selalu = false,
  ) => {
    if (k.sesi === 0 && !selalu) return;
    barisA.push({
      label,
      sub: `${k.jp} JP dari ${k.sesi} sesi Di-ACC`,
      nilai: rp(k.jumlah),
    });
  };
  tambahKelompok("Honor Mengajar SMP", ringkas.mengajarSmp);
  tambahKelompok("Honor Mengajar SMA", ringkas.mengajarSma);
  tambahKelompok("Honor Mengajar", ringkas.mengajarLain);
  /* Baris piket SELALU tampil walau 0 (aturan lama). */
  tambahKelompok("Honor Guru Piket", ringkas.piket, true);
  for (const e of ringkas.tunjangan) {
    barisA.push({ label: e.label, nilai: rp(e.nominal) });
  }
  for (const e of ringkas.bonus) {
    barisA.push({ label: e.label, nilai: rp(e.nominal) });
  }
  const barisB: BarisRingkasan[] =
    ringkas.potongan.length > 0
      ? ringkas.potongan.map((e) => ({
          label: e.label,
          nilai: `- ${rp(e.nominal)}`,
        }))
      : [{ label: "Tidak ada potongan", nilai: rp(0) }];

  const tinggiBaris = (b: BarisRingkasan) => (b.sub ? 27 : 19);
  const estAB =
    22 +
    barisA.reduce((s, b) => s + tinggiBaris(b), 0) +
    24 +
    22 +
    barisB.reduce((s, b) => s + tinggiBaris(b), 0) +
    24 +
    58;
  if (y + estAB > BOTTOM) halamanBaru();

  const judulKelompok = (judul: string) => {
    doc.setTextColor(...TEAL_DEEP);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    teks(judul, x0, y + 11);
    y += 18;
    garis(y, LINE, 0.7);
    y += 4;
  };
  const tulisBaris = (b: BarisRingkasan) => {
    doc.setTextColor(...INK);
    doc.setFont("helvetica", b.tebal ? "bold" : "normal");
    doc.setFontSize(10);
    teks(b.label, x0 + 2, y + 13);
    teks(b.nilai, xEnd - 2, y + 13, { align: "right" });
    if (b.sub) {
      doc.setTextColor(...MUTED);
      doc.setFontSize(8.5);
      teks(b.sub, x0 + 2, y + 24);
      doc.setTextColor(...INK);
    }
    y += tinggiBaris(b);
    garis(y, HAIR, 0.5);
  };

  judulKelompok("A. PENERIMAAN");
  barisA.forEach(tulisBaris);
  tulisBaris({
    label: "Total Penerimaan",
    nilai: rp(ringkas.totalPenerimaan),
    tebal: true,
  });
  y += 10;
  judulKelompok("B. POTONGAN");
  barisB.forEach(tulisBaris);
  tulisBaris({
    label: "Total Potongan",
    nilai: `- ${rp(ringkas.totalPotongan)}`,
    tebal: true,
  });
  y += 12;

  /* Pita total bersih + terbilang (keep-together). */
  doc.setFillColor(...TEAL);
  doc.roundedRect(x0, y, CONTENT_W, 34, 7, 7, "F");
  doc.setTextColor(...WHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  teks("TOTAL BERSIH (A - B)", x0 + 14, y + 21.5);
  doc.setFontSize(15);
  teks(rp(ringkas.totalBersih), xEnd - 14, y + 22, { align: "right" });
  doc.setTextColor(...INK);
  y += 44;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9.5);
  const terbLines = doc.splitTextToSize(
    `Terbilang: ${terbilang(slip.totalDiterima)} rupiah.`,
    CONTENT_W,
  );
  terbLines.forEach((ln: string, i: number) => teks(ln, x0, y + 9 + i * 11.5));
  y += terbLines.length * 11.5 + 8;
  if (slip.mode === "harian") {
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    teks(
      "Slip harian: tunjangan jabatan, bonus, dan potongan dihitung pada slip periode/bulanan.",
      x0,
      y + 8,
    );
    doc.setTextColor(...INK);
    y += 14;
  }
  y += 10;

  /* ---------- Rincian sesi dibayar, berkelompok per hari ---------- */
  if (y + 70 > BOTTOM) halamanBaru();
  doc.setTextColor(...TEAL_DEEP);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  teks("RINCIAN SESI DIBAYAR", x0, y + 11);
  y += 18;

  const tarifCampuran = new Set(slip.baris.map((b) => b.tarif)).size > 1;
  const COLS: { title: string; w: number; align: "left" | "center" | "right" }[] =
    tarifCampuran
      ? [
          { title: "No", w: 26, align: "center" },
          { title: "Tanggal", w: 88, align: "left" },
          { title: "Jam", w: 58, align: "center" },
          { title: "Mapel · Kelas", w: 168, align: "left" },
          { title: "JP", w: 28, align: "center" },
          { title: "Tarif (Rp)", w: 62, align: "right" },
          { title: "Jumlah (Rp)", w: 85, align: "right" },
        ]
      : [
          { title: "No", w: 28, align: "center" },
          { title: "Tanggal", w: 94, align: "left" },
          { title: "Jam", w: 62, align: "center" },
          { title: "Mapel · Kelas", w: 211, align: "left" },
          { title: "JP", w: 32, align: "center" },
          { title: "Jumlah (Rp)", w: 88, align: "right" },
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
      const tx =
        col.align === "right"
          ? cx + col.w - 5
          : col.align === "left"
            ? cx + 5
            : cx + col.w / 2;
      teks(col.title, tx, yy + 13.5, {
        align: col.align === "center" ? "center" : col.align,
      });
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
      { align: "center" },
    );
    doc.setTextColor(...INK);
    gridRow(y, rowH);
    y += rowH;
  }

  const kunciHari = (b: BarisSlip) => b.tanggalKey ?? b.tanggalLabel;
  const banyakHari = new Set(slip.baris.map(kunciHari)).size > 1;
  let subtotalHari = { jp: 0, jumlah: 0, kunci: "", label: "" };
  const tulisSubtotalHari = () => {
    if (!banyakHari || subtotalHari.label === "") return;
    const rowH = 20;
    if (y + rowH > BOTTOM) {
      halamanBaru();
      y = headerRow(y);
    }
    doc.setFillColor(...SHADE);
    doc.rect(x0, y, CONTENT_W, rowH, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    teks(`Subtotal ${subtotalHari.label}`, x0 + COLS[0].w + 5, y + 13.5);
    const jpX =
      x0 + COLS.slice(0, 4).reduce((s, c) => s + c.w, 0) + COLS[4].w / 2;
    teks(String(subtotalHari.jp), jpX, y + 13.5, { align: "center" });
    teks(angka(subtotalHari.jumlah), xEnd - 5, y + 13.5, { align: "right" });
    gridRow(y, rowH);
    y += rowH;
    subtotalHari = { jp: 0, jumlah: 0, kunci: "", label: "" };
  };

  slip.baris.forEach((r, idx) => {
    if (banyakHari && subtotalHari.kunci !== "" && kunciHari(r) !== subtotalHari.kunci) {
      tulisSubtotalHari();
    }
    if (subtotalHari.kunci === "") {
      subtotalHari.kunci = kunciHari(r);
      subtotalHari.label = r.tanggalLabel;
    }
    subtotalHari.jp += r.jp;
    subtotalHari.jumlah += r.jumlah;

    const mapelTampil = r.jenis === "piket" ? `[Piket] ${r.mapel}` : r.mapel;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    const mapelLines = doc.splitTextToSize(mapelTampil, COLS[MAPEL_COL].w - 8);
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
      halamanBaru();
      y = headerRow(y);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(...SHADE);
      doc.rect(x0, y, CONTENT_W, rowH, "F");
    }
    const cells: { text: string; bold?: boolean }[] = tarifCampuran
      ? [
          { text: String(idx + 1) },
          { text: r.tanggalLabel },
          { text: r.jamLabel },
          { text: mapelTampil, bold: true },
          { text: String(r.jp) },
          { text: angka(r.tarif) },
          { text: angka(r.jumlah), bold: true },
        ]
      : [
          { text: String(idx + 1) },
          { text: r.tanggalLabel },
          { text: r.jamLabel },
          { text: mapelTampil, bold: true },
          { text: String(r.jp) },
          { text: angka(r.jumlah), bold: true },
        ];
    let cx = x0;
    cells.forEach((cell, i) => {
      const col = COLS[i];
      doc.setFont("helvetica", cell.bold ? "bold" : "normal");
      doc.setFontSize(8.5);
      if (i === MAPEL_COL) {
        mapelLines.forEach((ln: string, li: number) =>
          teks(ln, cx + 5, y + 13 + li * 10.5),
        );
      } else if (i === 1) {
        tglLines.forEach((ln: string, li: number) =>
          teks(ln, cx + 5, y + 13 + li * 10.5),
        );
      } else if (col.align === "right") {
        teks(cell.text, cx + col.w - 5, y + 13, { align: "right" });
      } else if (col.align === "center") {
        teks(cell.text, cx + col.w / 2, y + 13, { align: "center" });
      } else {
        teks(cell.text, cx + 5, y + 13);
      }
      cx += col.w;
    });
    if (ketLines.length) {
      const mapelX = x0 + COLS.slice(0, MAPEL_COL).reduce((s, c) => s + c.w, 0);
      doc.setTextColor(...MUTED);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.8);
      ketLines.forEach((ln: string, li: number) =>
        teks(ln, mapelX + 5, y + 14.5 + hMapel + li * 9.5),
      );
      doc.setTextColor(...INK);
    }
    gridRow(y, rowH);
    y += rowH;
  });
  tulisSubtotalHari();
  y += 16;

  /* ---------- Kotak "Belum termasuk slip ini" ---------- */
  if (adaBelumTermasuk(slip.belumTermasuk)) {
    const b = slip.belumTermasuk!;
    const kalimat: string[] = [];
    if (b.menungguSesi > 0) {
      kalimat.push(
        `${b.menungguSesi} sesi menunggu verifikasi Admin Sekolah (perkiraan ${b.menungguJp} JP)`,
      );
    }
    if (b.ditolakSesi > 0) {
      kalimat.push(`${b.ditolakSesi} sesi ditolak verifikasi`);
    }
    if (b.jpHangus > 0) {
      kalimat.push(
        `${b.jpHangus} JP hangus dari ${b.sesiHangus} sesi tidak selesai melewati toleransi`,
      );
    }
    const isi = `Belum termasuk slip ini: ${kalimat.join("; ")}. Semuanya tidak masuk total di atas.`;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(isi, CONTENT_W - 24);
    const boxH = lines.length * 12 + 16;
    if (y + boxH + 120 > BOTTOM) halamanBaru();
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.8);
    doc.setLineDashPattern([4, 3], 0);
    doc.roundedRect(x0, y, CONTENT_W, boxH, 7, 7, "D");
    doc.setLineDashPattern([], 0);
    doc.setTextColor(...MUTED);
    lines.forEach((ln: string, i: number) => teks(ln, x0 + 12, y + 17 + i * 12));
    doc.setTextColor(...INK);
    y += boxH + 22;
  }

  /* ---------- Tanda tangan ---------- */
  if (y + 118 > BOTTOM) halamanBaru();
  const signW = 215;
  const leftX = x0;
  const rightX = xEnd - signW;
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  teks("Guru Penerima,", leftX, y + 9);
  teks(slip.tanggalCetak, rightX, y + 9);
  teks("Mengetahui,", rightX, y + 22);
  const nameY = y + 78;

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
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (slip.jabatan) teks(slip.jabatan, leftX, nameY + 22);
  teks(
    slip.jabatanAdmin ??
      (slip.namaAdmin === "Admin Sekolah" ? "Admin Sekolah" : "Kepala Sekolah"),
    rightX,
    nameY + 22,
  );
  doc.setTextColor(...INK);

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
    garis(PAGE_H - 38, HAIR, 0.5);
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    teks(
      "Dokumen elektronik — dibuat otomatis oleh aplikasi Presensi & Gaji Guru · Hanya sesi berstatus Di-ACC yang tercantum dan dihitung.",
      x0 + CONTENT_W / 2,
      PAGE_H - 27,
      { align: "center" },
    );
    teks(
      `No. ${nomorSlip(slip)} · Kode verifikasi ${kodeVerifikasiSlip(slip)} · Dicetak ${sekarang} WIB · Halaman ${i} dari ${jumlahHalaman}`,
      x0 + CONTENT_W / 2,
      PAGE_H - 16,
      { align: "center" },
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
  kodeGuru?: string;
  /** Email guru pemilik slip — kunci TTD guru per akun. */
  emailGuru?: string;
  jabatan?: string;
  jenjangPenugasan?: string;
  namaSekolah?: string;
  /** Tunjangan jabatan periode ini (di luar entri penyesuaian). */
  tunjanganJabatan?: { nominal: number; namaJabatan?: string | null };
  statusPembayaran?: StatusPembayaranSlip;
  selisihPeriodeLalu?: number | null;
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
      jenjang: s.jenjang,
      tanggalKey: s.tanggal,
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
    ? [
        ...(arg.tunjanganJabatan && arg.tunjanganJabatan.nominal > 0
          ? [
              {
                label: `Tunjangan Jabatan${
                  arg.tunjanganJabatan.namaJabatan
                    ? ` — ${arg.tunjanganJabatan.namaJabatan}`
                    : ""
                }`,
                arah: "tambah" as const,
                nominal: arg.tunjanganJabatan.nominal,
                kategori: "tunjangan" as const,
              },
            ]
          : []),
        ...arg.penyesuaian.map((p) => {
          const kategori: KategoriPenyesuaianSlip =
            p.jenisId === "builtin-tunjangan"
              ? "tunjangan"
              : p.jenis === "potongan"
                ? "potongan"
                : "bonus";
          return {
            label:
              kategori === "tunjangan"
                ? p.alasan.trim() && p.alasan.trim() !== "Tunjangan Jabatan"
                  ? `Tunjangan Jabatan — ${p.alasan.trim()}`
                  : "Tunjangan Jabatan"
                : labelPenyesuaian(p),
            arah:
              p.jenis === "potongan"
                ? ("kurang" as const)
                : ("tambah" as const),
            nominal: p.nominal,
            kategori,
          };
        }),
      ]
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
    const g = bacaTtdGuru(arg.emailGuru);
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
    kodeGuru: arg.kodeGuru,
    jabatan: arg.jabatan,
    jenjangPenugasan: arg.jenjangPenugasan,
    namaSekolah: arg.namaSekolah,
    statusPembayaran: arg.statusPembayaran,
    selisihPeriodeLalu: arg.selisihPeriodeLalu,
    belumTermasuk: hitungBelumTermasuk(arg.sesi),
    totalDiterima: honorMengajar + honorPiket + totalPenyesuaian,
    tanggalCetak: `${cd} ${NAMA_BULAN[cm - 1]} ${cy}`,
    ttdGuru,
    ttdAdmin,
    namaAdmin,
  };
  validasiDataSlip(data);
  return data;
}
