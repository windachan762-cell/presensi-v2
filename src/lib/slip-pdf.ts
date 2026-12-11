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
import { bacaKopSekolahCermin } from "./nama-sekolah";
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

/** Masker lingkaran untuk logo kop: gambar dipaskan utuh (contain)
    ke kanvas persegi lalu dipotong lingkaran; null bila kanvas tidak
    tersedia (mis. uji Node) — pemanggil memakai gambar asli. */
function maskerBulatGambar(dataUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const SISI = 256;
        const canvas = document.createElement("canvas");
        canvas.width = SISI;
        canvas.height = SISI;
        const ctx = canvas.getContext("2d");
        if (!ctx || img.naturalWidth === 0) {
          resolve(null);
          return;
        }
        ctx.beginPath();
        ctx.arc(SISI / 2, SISI / 2, SISI / 2, 0, Math.PI * 2);
        ctx.clip();
        const skala = Math.min(SISI / img.naturalWidth, SISI / img.naturalHeight);
        const w = img.naturalWidth * skala;
        const h = img.naturalHeight * skala;
        ctx.drawImage(img, (SISI - w) / 2, (SISI - h) / 2, w, h);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

/* ---------- Pembangkit PDF ---------- */

const TEAL: [number, number, number] = [13, 110, 92];
const LINE: [number, number, number] = [209, 215, 211];
const HAIR: [number, number, number] = [226, 230, 227];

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

  /* Rancangan dokumen resmi (mockup disetujui user 2026-12-11):
     kop surat berlogo + garis kop ganda, judul serif berjarak,
     tabel akuntansi hairline, total bersih bergaris ganda tanpa
     isian warna, stempel kotak miring berbingkai ganda. Data &
     logika angka tidak berubah dari rancangan sebelumnya. */
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 46;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const BOTTOM = PAGE_H - 54;
  const x0 = MARGIN;
  const xEnd = PAGE_W - MARGIN;
  const tengah = x0 + CONTENT_W / 2;
  let y = 32;

  const HITAM: [number, number, number] = [20, 20, 20];
  const ABU: [number, number, number] = [105, 105, 105];
  const HAIRLINE: [number, number, number] = [205, 205, 205];
  const HIJAU: [number, number, number] = [10, 95, 69];
  const COKELAT: [number, number, number] = [154, 92, 18];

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
  /* Lebar VISUAL teks pada font/ukuran aktif. TERBUKTI (uji Node
     jsPDF): getTextWidth() MENGABAIKAN charSpace pada font standar
     (times/helvetica) — dan align:"center" jsPDF memakai lebar
     yang sama, sehingga teks berjarak huruf yang ditengahkan
     bergeser ke kanan separuh total jarak hurufnya (kop yayasan
     menceng ±39pt; laporan user 2026-12-11). Lebar visual yang
     benar = lebar glyph + charSpace di ANTAR huruf (jarak sesudah
     huruf terakhir tidak terlihat). */
  const lebarVisualTeks = (t: string, charSpace = 0): number =>
    doc.getTextWidth(t) + charSpace * Math.max(0, t.length - 1);
  /* Teks tengah PRESISI: diletakkan rata-kiri dari
     cx − lebarVisual/2 sehingga pusat visual teks tepat di cx. */
  const teksTengahPresisi = (
    t: string,
    cx: number,
    yy: number,
    charSpace = 0
  ): number => {
    const lebarVisual = lebarVisualTeks(t, charSpace);
    doc.setCharSpace(charSpace);
    doc.text(t, cx - lebarVisual / 2, yy, { align: "left" });
    doc.setCharSpace(0);
    return lebarVisual;
  };
  const garis = (
    yy: number,
    warna: [number, number, number],
    tebal = 0.5,
    dari = x0,
    sampai = xEnd
  ) => {
    doc.setDrawColor(...warna);
    doc.setLineWidth(tebal);
    doc.line(dari, yy, sampai, yy);
  };
  const halamanBaru = (lanjutan = true) => {
    doc.addPage();
    y = MARGIN;
    if (lanjutan) {
      doc.setTextColor(...ABU);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      teks(`Slip Gaji Guru — ${slip.namaGuru} (lanjutan)`, x0, y + 9);
      doc.setTextColor(...HITAM);
      y += 22;
    }
  };

  /* ---------- Kop surat: logo + yayasan + sekolah + alamat ----------
     Identitas kop dari setelan admin (lib/nama-sekolah); nama utama
     slip (bila pemanggil memberikannya) menang atas cermin. */
  const kop = bacaKopSekolahCermin();
  const namaSekolah = (slip.namaSekolah ?? "").trim() || kop.nama;
  const logoKop = bacaLogoSekolahCermin();
  const KOTAK_LOGO = 58;
  const CELAH_LOGO = 14;
  let logoTampil = false;
  if (logoKop) {
    const formatKop = logoKop.startsWith("data:image/jpeg")
      ? "JPEG"
      : logoKop.startsWith("data:image/png")
        ? "PNG"
        : null;
    if (formatKop) {
      try {
        /* Logo dipaskan bulat sempurna: masker lingkaran di kanvas
           agar sudut latar berkas logo tidak tampil kotak. */
        const logoBulat = await maskerBulatGambar(logoKop);
        const sumberLogo = logoBulat ?? logoKop;
        const formatSumber = logoBulat ? "PNG" : formatKop;
        const dim = await dimensiGambar(sumberLogo);
        let wKop = KOTAK_LOGO;
        let hKop = KOTAK_LOGO;
        if (dim && dim.w > 0 && dim.h > 0) {
          const skala = Math.min(KOTAK_LOGO / dim.w, KOTAK_LOGO / dim.h);
          wKop = Math.max(1, Math.round(dim.w * skala * 100) / 100);
          hKop = Math.max(1, Math.round(dim.h * skala * 100) / 100);
        }
        doc.addImage(
          sumberLogo,
          formatSumber,
          x0 + (KOTAK_LOGO - wKop) / 2,
          y + (KOTAK_LOGO - hKop) / 2,
          wKop,
          hKop
        );
        logoTampil = true;
      } catch {
        /* logo rusak — kop tetap rapi tanpa gambar */
      }
    }
  }
  /* Sumbu tengah kop: tepat di tengah AREA TEKS — bila logo
     tampil, area itu mulai sesudah kotak logo + celah; tanpa logo,
     tengah halaman isi. Semua baris kop memakai sumbu yang sama
     persis, jadi tidak ada baris yang menceng dari baris lain. */
  const kopKiri = logoTampil ? x0 + KOTAK_LOGO + CELAH_LOGO : x0;
  const kopCx = (kopKiri + xEnd) / 2;
  const kopLebarMaks = xEnd - kopKiri;
  let yKop = y + 15;
  if (kop.yayasan) {
    doc.setTextColor(...HITAM);
    doc.setFont("times", "normal");
    /* Jarak huruf yayasan disusutkan bertahap bila nama yayasan
       panjang, agar tidak menabrak logo/margin. */
    let ukuranYayasan = 11.5;
    let jarakYayasan = 3.4;
    doc.setFontSize(ukuranYayasan);
    while (
      lebarVisualTeks(kop.yayasan.toUpperCase(), jarakYayasan) >
        kopLebarMaks &&
      jarakYayasan > 0.6
    ) {
      jarakYayasan = Math.round((jarakYayasan - 0.4) * 10) / 10;
    }
    while (
      lebarVisualTeks(kop.yayasan.toUpperCase(), jarakYayasan) >
        kopLebarMaks &&
      ukuranYayasan > 8.5
    ) {
      ukuranYayasan -= 0.5;
      doc.setFontSize(ukuranYayasan);
    }
    teksTengahPresisi(kop.yayasan.toUpperCase(), kopCx, yKop, jarakYayasan);
    yKop += 24;
  }
  doc.setTextColor(...HITAM);
  doc.setFont("times", "bold");
  let ukuranSekolah = 20;
  doc.setFontSize(ukuranSekolah);
  while (
    ukuranSekolah > 12 &&
    lebarVisualTeks(namaSekolah.toUpperCase()) > kopLebarMaks
  ) {
    ukuranSekolah -= 1;
    doc.setFontSize(ukuranSekolah);
  }
  teksTengahPresisi(namaSekolah.toUpperCase(), kopCx, yKop);
  yKop += 15;
  doc.setTextColor(...ABU);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (kop.alamat) {
    teksTengahPresisi(kop.alamat, kopCx, yKop);
    yKop += 12.5;
  }
  doc.setFontSize(8.5);
  teksTengahPresisi(
    "Presensi & Gaji Guru — dokumen diterbitkan dari aplikasi sekolah",
    kopCx,
    yKop
  );
  y = Math.max(y + 60, yKop + 5);
  /* Garis kop ganda tebal–tipis khas surat resmi. */
  garis(y, HITAM, 2.4);
  garis(y + 4.5, HIJAU, 0.9);
  y += 24;

  /* ---------- Judul, periode, nomor slip ---------- */
  doc.setTextColor(...HITAM);
  doc.setFont("times", "bold");
  doc.setFontSize(17);
  teksTengahPresisi("SLIP GAJI GURU", tengah, y, 4.5);
  y += 17;
  doc.setTextColor(...ABU);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  teks(
    `${
      slip.modeLabel === "Periode Gajian"
        ? `Periode Gajian ${slip.periodeLabel}`
        : `Periode ${slip.modeLabel} — ${slip.periodeLabel}`
    }  ·  Nomor ${nomorSlip(slip)}`,
    tengah,
    y,
    { align: "center" }
  );
  y += 18;

  /* ---------- Identitas guru: label : nilai dua kolom polos ---------- */
  const kolomKiri: [string, string][] = [["Nama Guru", slip.namaGuru]];
  if (slip.jabatan) kolomKiri.push(["Jabatan", slip.jabatan]);
  if (slip.jenjangPenugasan) kolomKiri.push(["Jenjang", slip.jenjangPenugasan]);
  const kolomKanan: [string, string][] = [
    ["NIP", slip.nip && slip.nip !== "-" ? slip.nip : "—"],
    ["Tarif per JP", rp(slip.tarif)],
    ["Tanggal Terbit", slip.tanggalCetak],
  ];
  const halfW = (CONTENT_W - 24) / 2;
  const colX = [x0, x0 + halfW + 24];
  const LABEL_W = 80;
  const barisIdentitas = Math.max(kolomKiri.length, kolomKanan.length);
  for (let i = 0; i < barisIdentitas; i++) {
    let rowH = 13.5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    for (const kolom of [kolomKiri, kolomKanan]) {
      const nilai = kolom[i]?.[1];
      if (nilai) {
        rowH = Math.max(
          rowH,
          doc.splitTextToSize(nilai, halfW - LABEL_W - 4).length * 11.5 + 3.5
        );
      }
    }
    [kolomKiri, kolomKanan].forEach((kolom, c) => {
      const pasangan = kolom[i];
      if (!pasangan) return;
      const [label, nilai] = pasangan;
      doc.setTextColor(...ABU);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      teks(label, colX[c], y + 10);
      doc.setTextColor(...HITAM);
      doc.setFont("helvetica", "bold");
      doc
        .splitTextToSize(nilai, halfW - LABEL_W - 4)
        .forEach((ln: string, li: number) =>
          teks(ln, colX[c] + LABEL_W + 4, y + 10 + li * 11.5)
        );
    });
    y += rowH;
  }
  y += 7;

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
    selalu = false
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

  const TINGGI_BARIS = 15.5;
  const estAB =
    24 +
    (barisA.length + 1) * TINGGI_BARIS +
    14 +
    24 +
    (barisB.length + 1) * TINGGI_BARIS +
    96;
  if (y + estAB > BOTTOM) halamanBaru();

  const judulKelompok = (judul: string) => {
    doc.setTextColor(...HITAM);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setCharSpace(0.6);
    teks(judul, x0, y + 11);
    doc.setCharSpace(0);
    y += 14;
    garis(y, HITAM, 1.1);
    y += 2;
  };
  const tulisBaris = (b: BarisRingkasan) => {
    doc.setTextColor(...HITAM);
    doc.setFont("helvetica", b.tebal ? "bold" : "normal");
    doc.setFontSize(10);
    teks(b.label, x0 + 2, y + 12);
    if (b.sub) {
      doc.setTextColor(...ABU);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      teks(b.sub, x0 + 258, y + 12);
      doc.setTextColor(...HITAM);
      doc.setFont("helvetica", b.tebal ? "bold" : "normal");
      doc.setFontSize(10);
    }
    teks(b.nilai, xEnd - 2, y + 12, { align: "right" });
    y += TINGGI_BARIS;
    garis(y, HAIRLINE, 0.5);
  };

  judulKelompok("A.  PENERIMAAN");
  barisA.forEach(tulisBaris);
  tulisBaris({
    label: "Total Penerimaan",
    nilai: rp(ringkas.totalPenerimaan),
    tebal: true,
  });
  y += 7;
  judulKelompok("B.  POTONGAN");
  barisB.forEach(tulisBaris);
  tulisBaris({
    label: "Total Potongan",
    nilai: `- ${rp(ringkas.totalPotongan)}`,
    tebal: true,
  });
  y += 6;

  /* Total bersih: garis ganda akuntansi, tanpa isian warna. */
  garis(y, HITAM, 0.7);
  y += 24;
  doc.setTextColor(...HITAM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  teks("TOTAL BERSIH DITERIMA  (A - B)", x0 + 2, y);
  doc.setFont("times", "bold");
  doc.setFontSize(17);
  teks(rp(ringkas.totalBersih), xEnd - 2, y, { align: "right" });
  y += 7;
  garis(y, HITAM, 2.2);
  garis(y + 3.5, HITAM, 0.7);
  y += 17;

  /* Terbilang miring serif di kiri; stempel status di kanan. */
  doc.setFont("times", "italic");
  doc.setFontSize(10.5);
  doc.setTextColor(...HITAM);
  const terbLines = doc.splitTextToSize(
    `Terbilang: ${terbilang(slip.totalDiterima)} rupiah.`,
    CONTENT_W - 185
  );
  terbLines.forEach((ln: string, i: number) => teks(ln, x0 + 2, y + i * 13));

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
    const warna =
      status === "sudah-cair" ? HIJAU : status === "tanpa-honor" ? ABU : COKELAT;
    const sub: string[] = [];
    if (status === "sudah-cair") {
      if (slip.statusPembayaran?.tanggalCairLabel) {
        sub.push(slip.statusPembayaran.tanggalCairLabel);
      }
      if (slip.statusPembayaran?.metode) {
        sub.push(
          slip.statusPembayaran.metode === "transfer" ? "Transfer" : "Tunai"
        );
      }
    } else if (status === "belum-cair" && slip.statusPembayaran?.metode) {
      sub.push(labelMetodePembayaran(slip.statusPembayaran.metode));
    }
    /* Stempel kotak miring berbingkai ganda, menimpa ruang kosong di
       samping terbilang (tidak menutupi angka total). */
    const lebarStempel = 156;
    const tinggiStempel = sub.length ? 46 : 38;
    const cxStempel = xEnd - lebarStempel / 2 - 4;
    const cyStempel = y + 8;
    const sudut = (-4 * Math.PI) / 180;
    const putar = (dx: number, dy: number): [number, number] => [
      cxStempel + dx * Math.cos(sudut) - dy * Math.sin(sudut),
      cyStempel + dx * Math.sin(sudut) + dy * Math.cos(sudut),
    ];
    const kotakMiring = (inset: number, tebal: number) => {
      const hw = lebarStempel / 2 - inset;
      const hh = tinggiStempel / 2 - inset;
      const sudutKotak = [
        putar(-hw, -hh),
        putar(hw, -hh),
        putar(hw, hh),
        putar(-hw, hh),
      ];
      doc.setDrawColor(...warna);
      doc.setLineWidth(tebal);
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = sudutKotak[i];
        const [bx, by] = sudutKotak[(i + 1) % 4];
        doc.line(ax, ay, bx, by);
      }
    };
    kotakMiring(0, 1.7);
    kotakMiring(3.5, 0.7);
    /* Teks stempel diletakkan dari titik awal hasil hitung lebar
       visual (bukan align center) agar pusatnya tepat di pusat
       kotak miring, termasuk jarak huruf label. Arah garis dasar
       mengikuti sudut kotak (sudut, y ke bawah). */
    const teksStempelPresisi = (
      t: string,
      dy: number,
      charSpace: number
    ) => {
      const wVis = lebarVisualTeks(t, charSpace);
      const [px, py] = putar(-wVis / 2, dy);
      doc.setCharSpace(charSpace);
      doc.text(t, px, py, { align: "left", angle: 4 });
      doc.setCharSpace(0);
    };
    doc.setTextColor(...warna);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13.5);
    teksStempelPresisi(label, sub.length ? -1 : 4.5, 1.2);
    if (sub.length) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      teksStempelPresisi(sub.join(" · "), 13, 0);
    }
    doc.setTextColor(...HITAM);
  }
  y += Math.max(terbLines.length * 13, 27) + 2;
  if (slip.selisihPeriodeLalu != null && slip.selisihPeriodeLalu !== 0) {
    const s = slip.selisihPeriodeLalu;
    doc.setTextColor(...ABU);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    teks(
      `${s > 0 ? "Naik" : "Turun"} ${rp(Math.abs(s))} dari periode lalu · ${ringkas.jpDibayar} JP dibayar.`,
      x0 + 2,
      y
    );
    doc.setTextColor(...HITAM);
    y += 13;
  }
  if (slip.mode === "harian") {
    doc.setTextColor(...ABU);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    teks(
      "Slip harian: tunjangan jabatan, bonus, dan potongan dihitung pada slip periode/bulanan.",
      x0 + 2,
      y
    );
    doc.setTextColor(...HITAM);
    y += 13;
  }
  y += 7;

  /* ---------- Rincian sesi dibayar: kepala tanpa isian warna ---------- */
  if (y + 76 > BOTTOM) halamanBaru();
  doc.setTextColor(...HITAM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setCharSpace(0.6);
  teks("RINCIAN SESI DIBAYAR", x0, y + 11);
  doc.setCharSpace(0);
  y += 15;

  const tarifCampuran = new Set(slip.baris.map((b) => b.tarif)).size > 1;
  const COLS: { title: string; w: number; align: "left" | "center" | "right" }[] =
    tarifCampuran
      ? [
          { title: "No", w: 26, align: "left" },
          { title: "Tanggal", w: 100, align: "left" },
          { title: "Jam", w: 80, align: "left" },
          { title: "Mata Pelajaran · Kelas", w: 119, align: "left" },
          { title: "JP", w: 30, align: "center" },
          { title: "Tarif (Rp)", w: 62, align: "right" },
          { title: "Jumlah (Rp)", w: 86, align: "right" },
        ]
      : [
          { title: "No", w: 28, align: "left" },
          { title: "Tanggal", w: 106, align: "left" },
          { title: "Jam", w: 84, align: "left" },
          { title: "Mata Pelajaran · Kelas", w: 163, align: "left" },
          { title: "JP", w: 34, align: "center" },
          { title: "Jumlah (Rp)", w: 88, align: "right" },
        ];
  const MAPEL_COL = 3;
  const headerRow = (yy: number): number => {
    doc.setTextColor(...HITAM);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    let cx = x0;
    for (const col of COLS) {
      const tx =
        col.align === "right"
          ? cx + col.w - 2
          : col.align === "center"
            ? cx + col.w / 2
            : cx + 2;
      teks(col.title, tx, yy + 10, {
        align: col.align === "center" ? "center" : col.align,
      });
      cx += col.w;
    }
    garis(yy + 15, HITAM, 1.1);
    return yy + 17;
  };

  y = headerRow(y);
  if (slip.baris.length === 0) {
    doc.setTextColor(...ABU);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9.5);
    teks(
      "Belum ada sesi yang disetujui (Di-ACC) pada periode ini.",
      x0 + 2,
      y + 15
    );
    doc.setTextColor(...HITAM);
    y += 22;
    garis(y, HAIRLINE, 0.5);
  }

  slip.baris.forEach((r, idx) => {
    const mapelTampil = r.jenis === "piket" ? `[Piket] ${r.mapel}` : r.mapel;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const mapelLines = doc.splitTextToSize(mapelTampil, COLS[MAPEL_COL].w - 8);
    const hMapel = mapelLines.length * 11;
    doc.setFontSize(8);
    const ketLines = r.keterangan
      ? doc.splitTextToSize(r.keterangan, COLS[MAPEL_COL].w - 8)
      : [];
    const hKet = ketLines.length * 10;
    doc.setFontSize(9);
    const tglLines = doc.splitTextToSize(r.tanggalLabel, COLS[1].w - 8);
    const hTgl = tglLines.length * 11;
    const rowH =
      Math.max(hMapel + (ketLines.length ? hKet + 1 : 0), hTgl, 11) + 5;

    if (y + rowH > BOTTOM) {
      halamanBaru();
      y = headerRow(y);
    }
    const cells: string[] = tarifCampuran
      ? [
          String(idx + 1),
          r.tanggalLabel,
          r.jamLabel,
          mapelTampil,
          String(r.jp),
          angka(r.tarif),
          angka(r.jumlah),
        ]
      : [
          String(idx + 1),
          r.tanggalLabel,
          r.jamLabel,
          mapelTampil,
          String(r.jp),
          angka(r.jumlah),
        ];
    let cx = x0;
    cells.forEach((cell, i) => {
      const col = COLS[i];
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...HITAM);
      if (i === MAPEL_COL) {
        mapelLines.forEach((ln: string, li: number) =>
          teks(ln, cx + 2, y + 13 + li * 11)
        );
      } else if (i === 1) {
        tglLines.forEach((ln: string, li: number) =>
          teks(ln, cx + 2, y + 13 + li * 11)
        );
      } else if (col.align === "right") {
        teks(cell, cx + col.w - 2, y + 13, { align: "right" });
      } else if (col.align === "center") {
        teks(cell, cx + col.w / 2, y + 13, { align: "center" });
      } else {
        teks(cell, cx + 2, y + 13);
      }
      cx += col.w;
    });
    if (ketLines.length) {
      const mapelX = x0 + COLS.slice(0, MAPEL_COL).reduce((s, c) => s + c.w, 0);
      doc.setTextColor(...ABU);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      ketLines.forEach((ln: string, li: number) =>
        teks(ln, mapelX + 2, y + 14 + hMapel + li * 10)
      );
      doc.setTextColor(...HITAM);
    }
    y += rowH;
    garis(y, HAIRLINE, 0.5);
  });
  y += 5;

  /* ---------- Belum termasuk: catatan kaki miring ---------- */
  if (adaBelumTermasuk(slip.belumTermasuk)) {
    const b = slip.belumTermasuk!;
    const kalimat: string[] = [];
    if (b.menungguSesi > 0) {
      kalimat.push(
        `${b.menungguSesi} sesi menunggu verifikasi Admin Sekolah (perkiraan ${b.menungguJp} JP)`
      );
    }
    if (b.ditolakSesi > 0) {
      kalimat.push(`${b.ditolakSesi} sesi ditolak verifikasi`);
    }
    if (b.jpHangus > 0) {
      kalimat.push(
        `${b.jpHangus} JP hangus dari ${b.sesiHangus} sesi tidak selesai melewati toleransi`
      );
    }
    const isi = `Catatan: belum termasuk slip ini — ${kalimat.join("; ")}. Semuanya tidak masuk total di atas.`;
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(...ABU);
    const lines = doc.splitTextToSize(isi, CONTENT_W - 4);
    if (y + lines.length * 12 + 118 > BOTTOM) halamanBaru();
    lines.forEach((ln: string, i: number) => teks(ln, x0 + 2, y + 10 + i * 12));
    doc.setTextColor(...HITAM);
    y += lines.length * 12 + 14;
  }

  /* ---------- Tanda tangan ---------- */
  if (y + 110 > BOTTOM) halamanBaru();
  const signW = 215;
  const leftX = x0 + 2;
  const rightX = xEnd - signW;
  /* Kota tanda tangan dari segmen terakhir alamat kop yang bukan
     nama provinsi; tanpa alamat, tanggal saja. */
  const PROVINSI = ["jawa timur", "jawa tengah", "jawa barat"];
  const segmenKota = kop.alamat
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !PROVINSI.includes(s.toLowerCase()))
    .pop()
    ?.replace(/^kabupaten\s+/i, "")
    .replace(/^kota\s+/i, "");
  const kotaTtd =
    segmenKota && segmenKota.length <= 30 ? `${segmenKota}, ` : "";
  doc.setTextColor(...HITAM);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  teks("Guru Penerima,", leftX, y + 10);
  teks(`${kotaTtd}${slip.tanggalCetak}`, rightX, y + 10);
  teks("Mengetahui,", rightX, y + 24);
  teks(
    slip.jabatanAdmin ??
      (slip.namaAdmin === "Admin Sekolah" ? "Admin Sekolah" : "Kepala Sekolah"),
    rightX,
    y + 38
  );
  const nameY = y + 82;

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
      doc.addImage(dataUrl, format, x, nameY - 8 - h, w, h);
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
  /* Nama bergaris bawah seperti dokumen resmi. */
  garis(nameY + 12, HITAM, 0.7, leftX, leftX + doc.getTextWidth(slip.namaGuru));
  garis(nameY + 12, HITAM, 0.7, rightX, rightX + doc.getTextWidth(slip.namaAdmin));
  doc.setTextColor(...ABU);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (slip.jabatan) teks(slip.jabatan, leftX, nameY + 25);
  teks(
    slip.jabatanAdmin ??
      (slip.namaAdmin === "Admin Sekolah" ? "Admin Sekolah" : "Kepala Sekolah"),
    rightX,
    nameY + 25
  );
  doc.setTextColor(...HITAM);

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
    garis(PAGE_H - 40, HAIRLINE, 0.5);
    doc.setTextColor(...ABU);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    teks(
      "Dokumen elektronik — dibuat otomatis oleh aplikasi Presensi & Gaji Guru. Hanya sesi berstatus Di-ACC yang tercantum dan dihitung.",
      tengah,
      PAGE_H - 28,
      { align: "center" }
    );
    teks(
      `Nomor ${nomorSlip(slip)}  ·  Kode verifikasi ${kodeVerifikasiSlip(slip)}  ·  Dicetak ${sekarang} WIB  ·  Halaman ${i} dari ${jumlahHalaman}`,
      tengah,
      PAGE_H - 17,
      { align: "center" }
    );
  }

  const namaBerkas = namaBerkasUntukSlip(slip);
  return { doc, namaBerkas };
}

async function unduhSlipPdfInti(slip: DataSlip): Promise<void> {
  const { doc, namaBerkas } = await bangunDokumenSlip(slip);
  /* Satu jalur unduhan bersama: di APK berkas disimpan jembatan
     native ke folder Download (URL blob tidak bisa diambil
     DownloadManager — akar "unduhan gagal" di APK); di peramban
     biasa jangkar <a download>. Kegagalan dilempar berpesan
     spesifik ke pemanggil untuk popup hasil. */
  const { unduhBerkas } = await import("./unduh-berkas");
  await unduhBerkas(doc.output("blob"), namaBerkas);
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
