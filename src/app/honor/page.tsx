"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AvatarAkun from "../../components/AvatarAkun";
import LogoSekolah from "../../components/LogoSekolah";
import { useProfilAkun } from "../../lib/profil-akun";
import BarisIdentitasGuru from "../../components/BarisIdentitasGuru";
import { identitasGuruBerjalan } from "../../lib/identitas-guru";
import {
  bacaSesiGabungan,
  saringSesiAccGuru,
} from "../../lib/sesi-tampil";
import {
  NAMA_BULAN,
  NAMA_BULAN_SINGKAT,
  bacaJangkar,
  bacaModeGajian,
  batasBulanNavigasi,
  daftarPeriode,
  hariIniWIB,
  periodeBerjalan,
  periodeDariKunci,
  statusPeriode,
  tambahHari,
  type ModeGajian,
  type PeriodeGajian,
  type StatusPeriode,
} from "../../lib/periode";
import {
  bacaPengaturanHonor,
  bacaPenyesuaianGuru,
  bacaPenyesuaianPeriode,
  formatRp,
  labelPenyesuaian,
  type PenyesuaianGuru,
} from "../../lib/pengaturan-honor";
import { jpEfektifSesi, type SesiPresensi } from "../../lib/sesi";
import { slugGuru } from "../../lib/jadwal-guru";
import {
  gabungGuru,
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
} from "../../lib/admin-data";
import {
  bacaJabatan,
  bacaPenugasanJabatan,
  tunjanganJabatanGuru,
} from "../../lib/jabatan";
import {
  adaBelumTermasuk,
  hitungBelumTermasuk,
  type DataSlip,
  type ModeSlip,
} from "../../lib/slip-pdf";
import { mintaPopupHasil } from "../../lib/popup-hasil";
import {
  bacaTtdGuru,
  penandaTanganMengetahui,
  tarikTtdSekali,
} from "../../lib/ttd";
import { useMetodePembayaran } from "../../components/MetodePembayaran";
import {
  labelMetodePembayaran,
  subteksMetodePembayaran,
} from "../../lib/metode-pembayaran";
import PdfViewer from "../../components/PdfViewer";
import NotifBell from "../../components/NotifBell";
import {
  bacaCatatanCair,
  bacaIdCair,
  statusCairGuru,
  type CatatanCair,
} from "../../lib/admin-gaji";
import { EVENT_SINKRON_SERVER } from "../../lib/sinkron-server";
import { bacaDaftarIzin } from "../../lib/izin";

/**
 * Id guru yang sedang masuk = slug nama AKUN SESI EFEKTIF (F1) —
 * dummy ATAU dataset; HARUS sama dengan guruId yang ditulis Admin
 * Sekolah pada penyesuaian (pola Honor & Penyesuaian admin memakai
 * slugGuru(nama)), agar penyesuaian guru ini terbaca. Dulu konstanta
 * ini memakai nama guru DUMMY sehingga guru dataset mewarisi honor,
 * penyesuaian, dan slip guru dummy.
 */

/* ---------- Ikon ---------- */

function CapIcon({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
      <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
      <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width={26} height={26}
      className="b-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 9.5a6 6 0 1 0-12 0c0 5-2.2 6.2-2.2 6.2h16.4S18 14.5 18 9.5" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={22} height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
      <path d="M3.6 9.8h16.8" />
      <path d="M8 2.8V6M16 2.8V6" />
      <path d="M7.2 13h.01M12 13h.01M16.8 13h.01M7.2 16.6h.01M12 16.6h.01" strokeWidth="2.4" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width={19} height={19}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width={19} height={19}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </svg>
  );
}

function BankIcon() {
  return (
    <svg width={16} height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 9 12 4l8.5 5" />
      <path d="M4.5 9v9M9.5 9v9M14.5 9v9M19.5 9v9" />
      <path d="M3 20.5h18" />
    </svg>
  );
}

function TunaiIcon() {
  return (
    <svg width={16} height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.8" />
      <path d="M6 9.2h.01M18 14.8h.01" strokeWidth="2.6" />
    </svg>
  );
}

function PlusCircleIcon() {
  return (
    <svg width={25} height={25}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

function MinusCircleIcon() {
  return (
    <svg width={25} height={25}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.8" />
      <path d="M8 12h8" />
    </svg>
  );
}

function NotebookIcon() {
  return (
    <svg width={25} height={25}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3.5h12.5V20a.5.5 0 0 1-.5.5H6z" />
      <path d="M6 3.5V20.5" />
      <path d="M3.8 7h2.2M3.8 11h2.2M3.8 15h2.2" />
      <path d="M9.8 8h5.4M9.8 11.6h5.4" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width={24} height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3.5v10.5" />
      <path d="m6.8 9.6 5.2 5.2 5.2-5.2" />
      <path d="M4 19.5h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width={22} height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width={22} height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 12S6 5.2 12 5.2 21.5 12 21.5 12 18 18.8 12 18.8 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function ChecklistIcon() {
  return (
    <svg width={24} height={24}
      className="b-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="3.4" width="16" height="17.2" rx="2" />
      <path d="m8.2 12.4 2.4 2.4 4.6-5" />
      <path d="M8.4 6.8h7.2" strokeWidth="1.6" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg width={24} height={24}
      className="b-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.6 12a8.4 8.4 0 1 1 2.5 6" />
      <path d="M3.4 12.2 3.2 7.6M3.4 12.2l4.4.4" />
      <path d="M12 8v4.2l3 1.8" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg width={24} height={24}
      className="b-icon"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 3.2 2.8 11.4h2.7v8.4a1 1 0 0 0 1 1h4v-6h3v6h4a1 1 0 0 0 1-1v-8.4h2.7L12 3.2Z" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg width={24} height={24}
      className="b-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5.5 3.2h13V21l-2.2-1.5L14.1 21l-2.1-1.5L9.9 21l-2.2-1.5L5.5 21V3.2Z" />
      <path d="M8.8 8h6.4M8.8 11.6h6.4" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg width={24} height={24}
      className="b-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.23.6.86 1 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09c-.65 0-1.28.4-1.51 1Z" />
    </svg>
  );
}

/* ---------- Format tanggal (kalender, tanpa konversi zona) ---------- */

const NAMA_HARI = [
  "Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu",
];
const NAMA_HARI_SINGKAT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function bagian(ymd: string): { y: number; m: number; d: number } {
  const [y, m, d] = ymd.split("-").map(Number);
  return { y, m, d };
}

function indeksHari(ymd: string): number {
  const { y, m, d } = bagian(ymd);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** "Senin, 14 Desember 2026" */
function tanggalPanjang(ymd: string): string {
  const { y, m, d } = bagian(ymd);
  return `${NAMA_HARI[indeksHari(ymd)]}, ${d} ${NAMA_BULAN[m - 1]} ${y}`;
}

/** "Sen, 14 Des 2026" */
function tanggalSingkat(ymd: string): string {
  const { y, m, d } = bagian(ymd);
  return `${NAMA_HARI_SINGKAT[indeksHari(ymd)]}, ${d} ${NAMA_BULAN_SINGKAT[m - 1]} ${y}`;
}

/** "14 Des 2026" */
function tanggalTanpaHari(ymd: string): string {
  const { y, m, d } = bagian(ymd);
  return `${d} ${NAMA_BULAN_SINGKAT[m - 1]} ${y}`;
}

/** "14 Desember 2026" */
function tanggalBulanPanjang(ymd: string): string {
  const { y, m, d } = bagian(ymd);
  return `${d} ${NAMA_BULAN[m - 1]} ${y}`;
}

/**
 * Sesi Di-ACC milik guru SESI ini dalam rentang [dari, sampai) —
 * delegasi ke saringan SUMBER TUNGGAL lib/sesi-tampil (F1+F5):
 * daftar yang sama dipakai Beranda & Riwayat, disaring dengan slug
 * guru berjalan. Sesi contoh lama (bertanggal tetap, milik guru
 * dummy) DIHAPUS: guru tanpa sesi Di-ACC pada periode ini mendapat
 * keadaan kosong yang jujur, bukan honor guru lain.
 */
function sesiEfektif(
  semua: SesiPresensi[],
  dari: string,
  sampai: string,
  slug: string
): SesiPresensi[] {
  if (!slug) return [];
  return saringSesiAccGuru(semua, slug, dari, sampai);
}

/* ---------- Hitungan honor ---------- */

interface BarisHonor {
  sesi: SesiPresensi;
  jp: number;
  tarif: number;
  nominal: number;
}

interface KelompokJenjang {
  jp: number;
  sesi: number;
  nominal: number;
}

interface HitunganHonor {
  baris: BarisHonor[];
  jpMengajar: number;
  honorMengajar: number;
  mengajarSmp: KelompokJenjang;
  mengajarSma: KelompokJenjang;
  mengajarLain: KelompokJenjang;
  jpPiket: number;
  honorPiket: number;
  tunjanganJabatan: number;
  bonus: PenyesuaianGuru[];
  potongan: PenyesuaianGuru[];
  totalBonus: number;
  totalPotongan: number;
  totalPenerimaan: number;
  totalBersih: number;
}

/** Total SELALU dihitung dari komponen (sesi + penyesuaian), tidak hardcoded. */
function hitungHonor(
  sesi: SesiPresensi[],
  penyesuaian: PenyesuaianGuru[],
  tarif: number,
  tunjanganJabatan = 0
): HitunganHonor {
  /* Tarif per sesi: tarif BEKU sesi menang (sama dengan slip admin &
     Keterangan Gaji) — halaman ini dulu memakai tarif berjalan untuk
     semua sesi sehingga bisa beda angka dari slip sesudah tarif
     diubah admin. */
  const baris = sesi.map((s) => {
    const jp = jpEfektifSesi(s);
    const tarifSesi =
      typeof s.hasilBeku?.tarifJp === "number" && s.hasilBeku.tarifJp > 0
        ? s.hasilBeku.tarifJp
        : tarif;
    return { sesi: s, jp, tarif: tarifSesi, nominal: jp * tarifSesi };
  });
  let jpMengajar = 0;
  let jpPiket = 0;
  let honorMengajar = 0;
  let honorPiket = 0;
  const kosong = (): KelompokJenjang => ({ jp: 0, sesi: 0, nominal: 0 });
  const mengajarSmp = kosong();
  const mengajarSma = kosong();
  const mengajarLain = kosong();
  for (const b of baris) {
    if (b.sesi.jenis === "piket") {
      jpPiket += b.jp;
      honorPiket += b.nominal;
    } else {
      jpMengajar += b.jp;
      honorMengajar += b.nominal;
      const jenjang = (b.sesi.jenjang ?? "").toUpperCase();
      const k =
        jenjang === "SMP"
          ? mengajarSmp
          : jenjang === "SMA"
            ? mengajarSma
            : mengajarLain;
      k.jp += b.jp;
      k.sesi += 1;
      k.nominal += b.nominal;
    }
  }
  const bonus = penyesuaian.filter((p) => p.jenis === "bonus");
  const potongan = penyesuaian.filter((p) => p.jenis === "potongan");
  const totalBonus = bonus.reduce((s, p) => s + p.nominal, 0);
  const totalPotongan = potongan.reduce((s, p) => s + p.nominal, 0);
  const totalPenerimaan =
    honorMengajar + honorPiket + tunjanganJabatan + totalBonus;
  return {
    baris,
    jpMengajar,
    honorMengajar,
    mengajarSmp,
    mengajarSma,
    mengajarLain,
    jpPiket,
    honorPiket,
    tunjanganJabatan,
    bonus,
    potongan,
    totalBonus,
    totalPotongan,
    totalPenerimaan,
    totalBersih: totalPenerimaan - totalPotongan,
  };
}

/* ---------- Chip status periode ---------- */

function kelasChip(status: StatusPeriode): string {
  if (status === "Sedang Berjalan") return "h-chip h-chip-run";
  if (status === "Akan Datang") return "h-chip h-chip-datang";
  return "h-chip h-chip-arsip";
}

/* ---------- Halaman ---------- */

export default function HonorPage() {
  const profil = useProfilAkun();
  /* Metode pembayaran dari setelan server (Admin Sekolah →
     Honor & Penyesuaian); bawaan "tunai" → "Pembayaran Tunai". */
  const metodePembayaran = useMetodePembayaran();
  /* Slug guru sesi efektif (F1) — kunci penyesuaian & saringan sesi. */
  const [guruId, setGuruId] = useState("");
  /** Id dataset guru sesi (kunci record gaji-cair admin). */
  const [idDataset, setIdDataset] = useState<string | null>(null);
  /** Bendera + catatan pencairan periode terpilih (dari admin). */
  const [cairPeriode, setCairPeriode] = useState<{
    kunci: string;
    idCair: string[];
    catatan: Record<string, CatatanCair>;
  }>({ kunci: "", idCair: [], catatan: {} });
  const [siap, setSiap] = useState(false);
  const [mode, setMode] = useState<ModeGajian>("2minggu");
  const [jangkar, setJangkar] = useState("2026-12-07");
  /* Tanggal data nyata milik guru ini (sesi/penyesuaian/izin) —
     penentu batas bawah daftar periode, termasuk hasil pulihkan. */
  const [tanggalData, setTanggalData] = useState<string[]>([]);
  const [kunciPeriode, setKunciPeriode] = useState("");
  const [semuaSesi, setSemuaSesi] = useState<SesiPresensi[]>([]);
  const [tunjangan, setTunjangan] = useState<{
    nama: string | null;
    nominal: number;
  }>({ nama: null, nominal: 0 });
  const [tarif, setTarif] = useState(100000);
  const [sheetPeriode, setSheetPeriode] = useState(false);
  const [sheetPenyesuaian, setSheetPenyesuaian] = useState<
    "bonus" | "potongan" | null
  >(null);
  const [modeSlip, setModeSlip] = useState<ModeSlip>("periode");
  const [tanggalHarian, setTanggalHarian] = useState("");

  const [kunciBulanSlip, setKunciBulanSlip] = useState("");
  const [mengunduh, setMengunduh] = useState(false);
  const [membagikan, setMembagikan] = useState(false);
  const [errorUnduh, setErrorUnduh] = useState("");
  const [menyiapkanPratinjau, setMenyiapkanPratinjau] = useState(false);
  const [pratinjauSlip, setPratinjauSlip] = useState<{
    blob: Blob;
    nama: string;
  } | null>(null);

  /* Daftar periode mentok batas navigasi (jangkar/data nyata) —
     turunan state agar realtime/pulihkan data langsung menyesuaikan
     tanpa lompatan pilihan yang masih sah. */
  const batas = useMemo(
    () => batasBulanNavigasi(tanggalData, jangkar),
    [tanggalData, jangkar],
  );
  const daftar = useMemo(
    () => daftarPeriode(mode, jangkar, hariIniWIB(), tanggalData),
    [mode, jangkar, tanggalData],
  );
  const daftarBulanSlip = useMemo(
    () => daftarPeriode("bulan", jangkar, hariIniWIB(), tanggalData),
    [jangkar, tanggalData],
  );

  useEffect(() => {
    /* Tarik setelan TTD sejak halaman dimuat agar cermin siap
       sebelum slip dibangun (balapan unduh pertama). */
    tarikTtdSekali();
    let pertama = true;
    const muat = () => {
      const m = bacaModeGajian();
      const j = bacaJangkar();
      setMode(m);
      setJangkar(j);
      /* Identitas sesi efektif (F1) + daftar gabungan yang sama dengan
         Riwayat/Beranda (sumber tunggal F5). */
      const identitas = identitasGuruBerjalan();
      setGuruId(identitas.slug);
      const sesi = bacaSesiGabungan();
      setSemuaSesi(sesi);
      const tanggal = [
        ...sesi
          .filter((x) => slugGuru(x.guruNama) === identitas.slug)
          .map((x) => x.tanggal),
        ...bacaPenyesuaianGuru(identitas.slug).map((x) => x.tanggal),
        ...bacaDaftarIzin()
          .filter(
            (x) =>
              typeof x.guru === "string" &&
              slugGuru(x.guru) === identitas.slug,
          )
          .map((x) => x.mulai),
      ];
      setTanggalData(tanggal);
      /* Tunjangan jabatan — aturan tunggal lib/jabatan
         (tunjanganJabatanGuru), sama persis dengan Rekap DH & Gaji. */
      const dataset = gabungGuru(
        bacaGuruTambahan(),
        bacaGuruEdit(),
        bacaGuruTerhapus()
      );
      const ga = dataset.find((g) => slugGuru(g.nama) === identitas.slug);
      setIdDataset(ga?.id ?? null);
      const hasilTunjangan = tunjanganJabatanGuru(
        ga ?? { nama: identitas.nama, tunjanganJabatan: 0 },
        bacaJabatan(),
        bacaPenugasanJabatan(),
      );
      setTunjangan({
        nama: hasilTunjangan.jabatan?.nama ?? null,
        nominal: hasilTunjangan.nominal,
      });
      setTarif(bacaPengaturanHonor().tarifJp);
      if (pertama) {
        const d = daftarPeriode(m, j, hariIniWIB(), tanggal);
        const berjalan = periodeBerjalan(m, j) ?? d[0];
        setKunciPeriode(berjalan ? berjalan.kunci : "");
        setTanggalHarian(hariIniWIB());
        const db = daftarPeriode("bulan", j, hariIniWIB(), tanggal);
        const bulanBerjalan =
          periodeBerjalan("bulan", j) ?? db[db.length - 1];
        setKunciBulanSlip(bulanBerjalan ? bulanBerjalan.kunci : "");
        pertama = false;
      }
      setSiap(true);
    };
    muat();
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, muat);
  }, []);

  /* Pilihan periode tidak pernah keluar daftar mentok walau data/
     setelan berubah di tengah jalan: jepit ke periode berjalan
     (atau terdekat yang sah), tanpa menggeser pilihan yang sah. */
  useEffect(() => {
    if (!siap || daftar.length === 0) return;
    if (!daftar.some((x) => x.kunci === kunciPeriode)) {
      const berjalan = periodeBerjalan(mode, jangkar);
      const tujuan =
        (berjalan && daftar.find((x) => x.kunci === berjalan.kunci)) ||
        daftar[daftar.length - 1];
      if (tujuan && tujuan.kunci !== kunciPeriode) {
        setKunciPeriode(tujuan.kunci);
      }
    }
  }, [siap, daftar, kunciPeriode, mode, jangkar]);
  useEffect(() => {
    if (!siap || daftarBulanSlip.length === 0) return;
    if (!daftarBulanSlip.some((x) => x.kunci === kunciBulanSlip)) {
      const berjalan = periodeBerjalan("bulan", jangkar);
      const tujuan =
        (berjalan &&
          daftarBulanSlip.find((x) => x.kunci === berjalan.kunci)) ||
        daftarBulanSlip[daftarBulanSlip.length - 1];
      if (tujuan && tujuan.kunci !== kunciBulanSlip) {
        setKunciBulanSlip(tujuan.kunci);
      }
    }
  }, [siap, daftarBulanSlip, kunciBulanSlip, jangkar]);

  /* Tutup sheet dengan Escape. */
  useEffect(() => {
    if (!sheetPeriode && !sheetPenyesuaian) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSheetPeriode(false);
        setSheetPenyesuaian(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetPeriode, sheetPenyesuaian]);

  const periode = useMemo<PeriodeGajian | null>(() => {
    if (!siap) return null;
    return (
      periodeDariKunci(kunciPeriode, mode, jangkar) ??
      periodeBerjalan(mode, jangkar) ??
      daftar[0] ??
      null
    );
  }, [siap, kunciPeriode, mode, jangkar, daftar]);

  const penyesuaian = useMemo<PenyesuaianGuru[]>(() => {
    if (!siap || !periode || !guruId) return [];
    return bacaPenyesuaianPeriode(guruId, periode.dari, periode.sampai);
  }, [siap, periode, guruId]);

  const hitungan = useMemo<HitunganHonor | null>(() => {
    if (!siap || !periode) return null;
    return hitungHonor(
      sesiEfektif(semuaSesi, periode.dari, periode.sampai, guruId),
      penyesuaian,
      tarif,
      tunjangan.nominal
    );
  }, [siap, periode, semuaSesi, penyesuaian, tarif, tunjangan, guruId]);

  /* Kelompok sheet pemilih periode 2 minggu: Tahun → Bulan mulai. */
  const grupSheet = useMemo(() => {
    const perTahun = new Map<
      number,
      Map<number, PeriodeGajian[]>
    >();
    for (const p of daftar) {
      const { y, m } = bagian(p.dari);
      if (!perTahun.has(y)) perTahun.set(y, new Map());
      const perBulan = perTahun.get(y)!;
      if (!perBulan.has(m)) perBulan.set(m, []);
      perBulan.get(m)!.push(p);
    }
    return Array.from(perTahun.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([tahun, perBulan]) => ({
        tahun,
        bulan: Array.from(perBulan.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([bln, items]) => ({ nama: NAMA_BULAN[bln - 1], items })),
      }));
  }, [daftar]);

  const indeksPeriode = periode
    ? daftar.findIndex((p) => p.kunci === periode.kunci)
    : -1;
  const periodeSebelum = indeksPeriode > 0 ? daftar[indeksPeriode - 1] : null;
  const periodeSesudah =
    indeksPeriode >= 0 && indeksPeriode < daftar.length - 1
      ? daftar[indeksPeriode + 1]
      : null;

  const status = periode ? statusPeriode(periode) : null;

  /* Status pencairan periode terpilih — record gaji-cair yang
     sama dengan yang ditulis tombol Cairkan admin. Dimuat ulang
     saat periode berganti dan setiap tarikan server selesai,
     agar pencairan admin tampil tanpa memuat ulang halaman. */
  useEffect(() => {
    if (!periode) return;
    const kunci = periode.kunci;
    const muat = () =>
      setCairPeriode({
        kunci,
        idCair: bacaIdCair(kunci),
        catatan: bacaCatatanCair(kunci),
      });
    muat();
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, muat);
  }, [periode?.kunci]); // eslint-disable-line react-hooks/exhaustive-deps

  const catatanSaya =
    idDataset && cairPeriode.kunci === periode?.kunci
      ? cairPeriode.catatan[idDataset]
      : undefined;
  const statusCairSaya =
    hitungan && periode
      ? statusCairGuru(
          hitungan.totalBersih,
          Boolean(
            idDataset &&
              cairPeriode.kunci === periode.kunci &&
              cairPeriode.idCair.includes(idDataset),
          ),
          catatanSaya?.nominal,
        )
      : null;
  const waktuCairTampil = catatanSaya?.waktu
    ? new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(catatanSaya.waktu)) + " WIB"
    : null;

  /* Susun DataSlip sesuai mode slip & pilihan periode saat ini.
     Dipakai bersama oleh tombol Unduh dan Pratinjau; melempar Error
     berpesan jelas bila data tidak tersedia. */
  function bangunDataSlip(): DataSlip {
    if (!periode) {
      throw new Error("Periode slip belum dipilih.");
    }
    {
      let dari: string;
      let sampai: string;
      let modeLabel: string;
      let periodeLabel: string;
      let periodeBerkas: string;
      let periodeSlip: PeriodeGajian | undefined;
      let ambilPenyesuaian: boolean;
      if (modeSlip === "harian") {
        dari = tanggalHarian || hariIniWIB();
        sampai = tambahHari(dari, 1);
        modeLabel = "Harian";
        periodeLabel = tanggalPanjang(dari);
        periodeBerkas = tanggalTanpaHari(dari);
        ambilPenyesuaian = false;
      } else if (modeSlip === "bulanan") {
        const pb =
          periodeDariKunci(kunciBulanSlip, "bulan", jangkar) ??
          periodeBerjalan("bulan", jangkar);
        if (!pb) {
          throw new Error("Periode bulanan untuk slip tidak tersedia.");
        }
        dari = pb.dari;
        sampai = pb.sampai;
        modeLabel = "Bulanan";
        periodeLabel = pb.label;
        periodeBerkas = pb.label;
        periodeSlip = pb;
        ambilPenyesuaian = true;
      } else {
        dari = periode.dari;
        sampai = periode.sampai;
        modeLabel = periode.mode === "2minggu" ? "Per 2 Minggu" : "Bulanan";
        periodeLabel = periode.label;
        periodeBerkas = periode.label;
        periodeSlip = periode;
        ambilPenyesuaian = true;
      }

      const sesiRange = sesiEfektif(semuaSesi, dari, sampai, guruId);
      const sesiCakupan = semuaSesi.filter(
        (s) =>
          slugGuru(s.guruNama) === guruId &&
          s.tanggal >= dari &&
          s.tanggal < sampai
      );
      const adj = ambilPenyesuaian
        ? bacaPenyesuaianPeriode(guruId, dari, sampai)
        : [];
      const hit = hitungHonor(
        sesiRange,
        adj,
        tarif,
        ambilPenyesuaian ? tunjangan.nominal : 0
      );

      let ttdGuru: string | null = null;
      let ttdAdmin: string | null = null;
      let namaAdmin = "Admin Sekolah";
      try {
        // Blok kanan "Mengetahui" = Kepala Sekolah (lib/ttd).
        const g = bacaTtdGuru();
        if (g && g.startsWith("data:image/")) ttdGuru = g;
        const penanda = penandaTanganMengetahui();
        namaAdmin = penanda.nama;
        ttdAdmin = penanda.ttd;
      } catch {
        /* abaikan — kolom TTD dikosongkan */
      }

      /* Status pembayaran hanya untuk slip periode yang sama dengan
         periode terpilih (record gaji-cair terikat kunci periode itu);
         mode lain tidak mengarang status. */
      const statusPembayaran =
        periodeSlip && periode && periodeSlip.kunci === periode.kunci && statusCairSaya
          ? {
              status: statusCairSaya,
              tanggalCairLabel: waktuCairTampil ?? undefined,
              metode: metodePembayaran,
            }
          : undefined;
      let selisihPeriodeLalu: number | null = null;
      if (modeSlip === "periode" && periodeSebelum) {
        const hitLalu = hitungHonor(
          sesiEfektif(semuaSesi, periodeSebelum.dari, periodeSebelum.sampai, guruId),
          bacaPenyesuaianPeriode(guruId, periodeSebelum.dari, periodeSebelum.sampai),
          tarif,
          tunjangan.nominal
        );
        selisihPeriodeLalu = hit.totalBersih - hitLalu.totalBersih;
      }
      const mapelUtama = Array.from(
        new Set(profil.penugasan.map((x) => x.mapel))
      )[0];
      const jenjangPenugasan = Array.from(
        new Set(profil.penugasan.map((x) => x.jenjang))
      ).join(" & ");

      const data: DataSlip = {
        mode: modeSlip,
        modeLabel,
        periodeLabel,
        periodeBerkas,
        periodeGajian: periodeSlip,
        namaGuru: profil.nama,
        nip: profil.nip ?? "-",
        tarif,
        kodeGuru: idDataset ?? guruId,
        jabatan:
          tunjangan.nama ??
          profil.jabatan ??
          (mapelUtama ? `Guru ${mapelUtama}` : undefined),
        jenjangPenugasan: jenjangPenugasan || undefined,
        statusPembayaran,
        selisihPeriodeLalu,
        belumTermasuk: hitungBelumTermasuk(sesiCakupan),
        baris: hit.baris.map((b) => {
          const bagianKet: string[] = [];
          if (b.sesi.jenis === "piket" && b.sesi.menggantikan) {
            bagianKet.push(`Menggantikan: ${b.sesi.menggantikan}.`);
          }
          const beku = b.sesi.hasilBeku;
          if (beku && (beku.jpHangus > 0 || beku.bonusToleransi)) {
            bagianKet.push(beku.keterangan);
          }
          return {
            tanggalLabel: tanggalSingkat(b.sesi.tanggal),
            jamLabel: `${b.sesi.jamMulai} – ${b.sesi.jamSelesai}`,
            mapel: b.sesi.kelas
              ? `${b.sesi.mapel} · ${b.sesi.kelas}`
              : b.sesi.mapel,
            keterangan: bagianKet.join(" "),
            jenis: b.sesi.jenis,
            jenjang: b.sesi.jenjang,
            tanggalKey: b.sesi.tanggal,
            jp: b.jp,
            tarif: b.tarif,
            jumlah: b.nominal,
          };
        }),
        jpMengajar: hit.jpMengajar,
        honorMengajar: hit.honorMengajar,
        jpPiket: hit.jpPiket,
        honorPiket: hit.honorPiket,
        penyesuaian: [
          ...(ambilPenyesuaian && hit.tunjanganJabatan > 0
            ? [
                {
                  label: `Tunjangan Jabatan${
                    tunjangan.nama ? ` — ${tunjangan.nama}` : ""
                  }`,
                  arah: "tambah" as const,
                  nominal: hit.tunjanganJabatan,
                  kategori: "tunjangan" as const,
                },
              ]
            : []),
          ...hit.bonus.map((p) => ({
            label:
              p.jenisId === "builtin-tunjangan"
                ? p.alasan.trim() && p.alasan.trim() !== "Tunjangan Jabatan"
                  ? `Tunjangan Jabatan — ${p.alasan.trim()}`
                  : "Tunjangan Jabatan"
                : labelPenyesuaian(p),
            arah: "tambah" as const,
            nominal: p.nominal,
            kategori:
              p.jenisId === "builtin-tunjangan"
                ? ("tunjangan" as const)
                : ("bonus" as const),
          })),
          ...hit.potongan.map((p) => ({
            label: labelPenyesuaian(p),
            arah: "kurang" as const,
            nominal: p.nominal,
            kategori: "potongan" as const,
          })),
        ],
        totalDiterima: hit.totalBersih,
        tanggalCetak: tanggalBulanPanjang(hariIniWIB()),
        ttdGuru,
        ttdAdmin,
        namaAdmin,
      };

      return data;
    }
  }

  async function unduhSlip() {
    if (!periode || mengunduh) return;
    setMengunduh(true);
    setErrorUnduh("");
    try {
      const data = bangunDataSlip();
      const { unduhSlipPdf } = await import("../../lib/slip-pdf");
      await unduhSlipPdf(data);
      mintaPopupHasil({
        sukses: true,
        judul: "Slip Gaji Terunduh",
        pesan: `Slip gaji ${data.namaGuru} periode ${data.periodeLabel ?? data.periodeBerkas} berhasil dibuat dan diunduh.`,
      });
    } catch (e) {
      // Kegagalan TIDAK boleh senyap: tampilkan sebab singkatnya di
      // halaman (dulu handler ini hanya try/finally — error apa pun
      // menjadi unhandled rejection dan klik terlihat tak merespons).
      const sebab =
        e instanceof Error && e.message
          ? e.message
          : "Terjadi kesalahan tak terduga.";
      setErrorUnduh(`Slip PDF gagal dibuat — ${sebab} Coba lagi.`);
      mintaPopupHasil({
        sukses: false,
        judul: "Slip Gaji Gagal Dibuat",
        pesan: sebab,
      });
    } finally {
      setMengunduh(false);
    }
  }

  /* Pratinjau slip: blob PDF yang sama dengan hasil unduh, dibuka di
     penampil PDF (PdfViewer) — di dalamnya tetap ada tombol unduh. */
  async function bukaPratinjauSlip() {
    if (!periode || menyiapkanPratinjau) return;
    setMenyiapkanPratinjau(true);
    setErrorUnduh("");
    try {
      const data = bangunDataSlip();
      const { buatBlobSlipPdf, namaBerkasUntukSlip } = await import(
        "../../lib/slip-pdf"
      );
      const blob = await buatBlobSlipPdf(data);
      setPratinjauSlip({
        blob,
        nama: namaBerkasUntukSlip(data),
      });
    } catch (e) {
      const sebab =
        e instanceof Error && e.message
          ? e.message
          : "Terjadi kesalahan tak terduga.";
      setErrorUnduh(`Pratinjau slip gagal dibuat — ${sebab} Coba lagi.`);
    } finally {
      setMenyiapkanPratinjau(false);
    }
  }

  /* Bagikan slip PDF lewat Web Share API bila perangkat mendukung
     berbagi berkas; bila tidak, jatuh ke unduhan biasa. */
  async function bagikanSlip() {
    if (!periode || membagikan) return;
    setMembagikan(true);
    setErrorUnduh("");
    try {
      const data = bangunDataSlip();
      const { buatBlobSlipPdf, namaBerkasUntukSlip, unduhSlipPdf } =
        await import("../../lib/slip-pdf");
      const blob = await buatBlobSlipPdf(data);
      const berkas = new File([blob], namaBerkasUntukSlip(data), {
        type: "application/pdf",
      });
      const nav = navigator as Navigator & {
        canShare?: (d: { files: File[] }) => boolean;
        share?: (d: { files: File[]; title: string; text: string }) => Promise<void>;
      };
      if (nav.share && nav.canShare?.({ files: [berkas] })) {
        await nav.share({
          files: [berkas],
          title: `Slip Gaji ${data.namaGuru}`,
          text: `Slip gaji periode ${data.periodeLabel}`,
        });
      } else {
        await unduhSlipPdf(data);
        mintaPopupHasil({
          sukses: true,
          judul: "Slip Gaji Terunduh",
          pesan:
            "Perangkat ini tidak mendukung berbagi berkas, jadi slip diunduh sebagai PDF.",
        });
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      const sebab =
        e instanceof Error && e.message
          ? e.message
          : "Terjadi kesalahan tak terduga.";
      setErrorUnduh(`Slip PDF gagal dibagikan — ${sebab} Coba lagi.`);
      mintaPopupHasil({
        sukses: false,
        judul: "Slip Gaji Gagal Dibagikan",
        pesan: sebab,
      });
    } finally {
      setMembagikan(false);
    }
  }

  const entriSheet =
    sheetPenyesuaian === "bonus"
      ? hitungan?.bonus ?? []
      : sheetPenyesuaian === "potongan"
        ? hitungan?.potongan ?? []
        : [];

  return (
    <main className="b-page">
      <header className="b-header">
        <div className="b-header-inner">
          <div className="b-brand">
            <span className="b-brand-box">
              <LogoSekolah>
                <CapIcon />
              </LogoSekolah>
            </span>
            <span className="b-brand-name">Slip Honor &amp; Gaji</span>
          </div>
          <NotifBell />
        </div>
      </header>

      <div className="b-content">
        {!siap || !periode || !hitungan || !status ? (
          <section className="h-card h-card-first">
            <p className="h-empty">Memuat honor…</p>
          </section>
        ) : (
          <>
            {/* Kartu periode */}
            <section className="h-card h-card-first">
              <div className="h-period-head">
                <span className="h-cal-box">
                  <CalendarIcon />
                </span>
                <span className="h-period-label">Periode Penggajian</span>
                <span
                  className={`h-status-pill${status === "Sedang Berjalan" ? "" : " h-status-peach"}`}
                >
                  <span className="h-status-dot" aria-hidden="true" />
                  {status}
                </span>
              </div>

              <div className="h-month-bar">
                <button
                  type="button"
                  className="h-month-arrow"
                  aria-label="Periode sebelumnya"
                  disabled={!periodeSebelum}
                  onClick={() =>
                    periodeSebelum && setKunciPeriode(periodeSebelum.kunci)
                  }
                >
                  <ChevronLeftIcon />
                </button>
                <span className="h-month-text">{periode.label}</span>
                <button
                  type="button"
                  className="h-month-arrow"
                  aria-label="Periode berikutnya"
                  disabled={!periodeSesudah}
                  onClick={() =>
                    periodeSesudah && setKunciPeriode(periodeSesudah.kunci)
                  }
                >
                  <ChevronRightIcon />
                </button>
              </div>

              {mode === "bulan" ? (
                <select
                  className="h-select"
                  aria-label="Pilih bulan periode"
                  value={periode.kunci}
                  onChange={(e) => setKunciPeriode(e.target.value)}
                >
                  {daftar.map((p) => (
                    <option key={p.kunci} value={p.kunci}>
                      {p.label} · {statusPeriode(p)}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  className="h-pick-btn"
                  onClick={() => setSheetPeriode(true)}
                >
                  <span className="h-pick-btn-icon">
                    <CalendarIcon />
                  </span>
                  Pilih Periode
                  <span className="h-pick-btn-chevron">
                    <ChevronRightIcon />
                  </span>
                </button>
              )}
            </section>

            {/* Kartu guru */}
            <section className="h-card h-teacher-card">
              <AvatarAkun
                foto={profil.foto}
                inisial={profil.inisial}
                nama={profil.nama}
                kelasImg="h-avatar-img"
                kelasInisial="h-avatar"
              />
              <div className="h-teacher-text">
                <p className="h-teacher-name">{profil.nama}</p>
                <BarisIdentitasGuru profil={profil} rapat />
              </div>
            </section>

            {/* Kartu total — pil & subteks metode mengikuti setelan
                server Metode Pembayaran (bawaan: Pembayaran Tunai). */}
            <section className="h-total-card">
              <div className="h-total-top">
                <span className="h-total-label">Total Gaji &amp; Honor Bersih</span>
                <span className="h-bank-pill">
                  {metodePembayaran === "transfer" ? (
                    <BankIcon />
                  ) : (
                    <TunaiIcon />
                  )}
                  {labelMetodePembayaran(metodePembayaran)}
                </span>
              </div>
              <p className="h-total-amount">{formatRp(hitungan.totalBersih)}</p>
              <p className="h-total-sub">
                {subteksMetodePembayaran(metodePembayaran)} •{" "}
                {hitungan.jpMengajar} JP Mengajar + {hitungan.jpPiket} JP
                Piket terverifikasi
              </p>
            </section>

            {/* Status pencairan periode terpilih (efek tombol
                Cairkan admin; aturan Rp0 yang sama). */}
            {statusCairSaya && (
              <section
                className={`h-cair-kartu h-cair-${statusCairSaya}`}
                aria-label="Status pencairan honor periode ini"
              >
                <span className="h-cair-judul">
                  {statusCairSaya === "sudah-cair"
                    ? "Sudah Cair"
                    : statusCairSaya === "tanpa-honor"
                      ? "Belum Ada Honor"
                      : "Belum Cair"}
                </span>
                <span className="h-cair-isi">
                  {statusCairSaya === "sudah-cair"
                    ? `Honor periode ini sudah dicairkan: ${formatRp(catatanSaya?.nominal ?? hitungan.totalBersih)}${waktuCairTampil ? ` • ${waktuCairTampil}` : ""}.`
                    : statusCairSaya === "tanpa-honor"
                      ? "Belum ada honor pada periode ini."
                      : "Honor periode ini belum dicairkan oleh Admin Sekolah."}
                </span>
              </section>
            )}

            {/* Rincian Penerimaan */}
            <section className="h-card">
              <div className="h-detail-head">
                <span className="h-detail-title">
                  <span className="h-detail-icon h-detail-icon-plus">
                    <PlusCircleIcon />
                  </span>
                  Rincian Penerimaan
                </span>
                <span className="h-detail-total h-detail-total-green">
                  {formatRp(hitungan.totalPenerimaan)}
                </span>
              </div>
              {(
                [
                  ["Honor Mengajar SMP", hitungan.mengajarSmp],
                  ["Honor Mengajar SMA", hitungan.mengajarSma],
                  ["Honor Mengajar", hitungan.mengajarLain],
                ] as const
              )
                .filter(([, k]) => k.sesi > 0)
                .map(([label, k]) => (
                  <div className="h-row" key={label}>
                    <span className="h-row-label">
                      {label} ({k.jp} JP · {k.sesi} sesi Di-ACC)
                    </span>
                    <span className="h-row-amount">{formatRp(k.nominal)}</span>
                  </div>
                ))}
              {hitungan.jpMengajar === 0 && (
                <div className="h-row">
                  <span className="h-row-label">Honor Mengajar (0 JP)</span>
                  <span className="h-row-amount">{formatRp(0)}</span>
                </div>
              )}
              <div className="h-row">
                <span className="h-row-label">
                  Honor Guru Piket ({hitungan.jpPiket} JP × {formatRp(tarif)})
                </span>
                <span className="h-row-amount">
                  {formatRp(hitungan.honorPiket)}
                </span>
              </div>
              {hitungan.tunjanganJabatan > 0 && (
                <div className="h-row">
                  <span className="h-row-label">
                    Tunjangan Jabatan
                    {tunjangan.nama ? ` (${tunjangan.nama})` : ""}
                  </span>
                  <span className="h-row-amount">
                    {formatRp(hitungan.tunjanganJabatan)}
                  </span>
                </div>
              )}
              {hitungan.bonus.length > 0 && (
                <button
                  type="button"
                  className="h-row h-row-btn"
                  onClick={() => setSheetPenyesuaian("bonus")}
                >
                  <span className="h-row-label">
                    Bonus ({hitungan.bonus.length} entri)
                  </span>
                  <span className="h-row-amount">
                    + {formatRp(hitungan.totalBonus)}
                    <span className="h-row-chevron">
                      <ChevronRightIcon />
                    </span>
                  </span>
                </button>
              )}
            </section>

            {/* Rincian Potongan */}
            <section className="h-card">
              <div className="h-detail-head">
                <span className="h-detail-title">
                  <span className="h-detail-icon h-detail-icon-minus">
                    <MinusCircleIcon />
                  </span>
                  Rincian Potongan
                </span>
                <span className="h-detail-total h-detail-total-red">
                  - {formatRp(hitungan.totalPotongan)}
                </span>
              </div>
              {hitungan.potongan.length > 0 ? (
                <button
                  type="button"
                  className="h-row h-row-btn"
                  onClick={() => setSheetPenyesuaian("potongan")}
                >
                  <span className="h-row-label">
                    Pengurangan Gaji ({hitungan.potongan.length} entri)
                  </span>
                  <span className="h-row-amount h-row-amount-red">
                    - {formatRp(hitungan.totalPotongan)}
                    <span className="h-row-chevron">
                      <ChevronRightIcon />
                    </span>
                  </span>
                </button>
              ) : (
                <div className="h-row">
                  <span className="h-row-label">Pengurangan Gaji</span>
                  <span className="h-row-amount h-row-amount-red">
                    - {formatRp(0)}
                  </span>
                </div>
              )}
            </section>

            {/* Belum termasuk — sesi yang tidak masuk total, dengan alasannya */}
            {(() => {
              const belum = hitungBelumTermasuk(
                semuaSesi.filter(
                  (s) =>
                    slugGuru(s.guruNama) === guruId &&
                    s.tanggal >= periode.dari &&
                    s.tanggal < periode.sampai
                )
              );
              if (!adaBelumTermasuk(belum)) return null;
              const kalimat: string[] = [];
              if (belum.menungguSesi > 0)
                kalimat.push(
                  `${belum.menungguSesi} sesi menunggu verifikasi Admin Sekolah (perkiraan ${belum.menungguJp} JP)`
                );
              if (belum.ditolakSesi > 0)
                kalimat.push(`${belum.ditolakSesi} sesi ditolak verifikasi`);
              if (belum.jpHangus > 0)
                kalimat.push(
                  `${belum.jpHangus} JP hangus dari ${belum.sesiHangus} sesi tidak selesai melewati toleransi`
                );
              return (
                <section className="h-belum-kartu" aria-label="Belum termasuk honor periode ini">
                  <span className="h-belum-judul">Belum Termasuk Periode Ini</span>
                  <span className="h-belum-isi">
                    {kalimat.join("; ")}. Semuanya tidak masuk total di atas.
                  </span>
                </section>
              );
            })()}

            {/* Daftar sesi */}
            <section className="h-card">
              <div className="h-detail-head">
                <span className="h-detail-title">
                  <span className="h-detail-icon h-detail-icon-note">
                    <NotebookIcon />
                  </span>
                  Daftar Sesi Honor Dihitung
                </span>
                <span className="h-session-count">
                  {hitungan.baris.length} Sesi
                </span>
              </div>
              {hitungan.baris.length === 0 ? (
                <p className="h-empty">
                  Belum ada sesi yang disetujui (Di-ACC) pada periode ini.
                </p>
              ) : (
                hitungan.baris.map((b) => (
                  <div className="h-session-row" key={b.sesi.id}>
                    <div className="h-session-text">
                      <p className="h-session-title">
                        {b.sesi.jenis === "piket" ? "Piket " : ""}
                        {b.sesi.mapel}
                        {b.sesi.kelas ? ` • ${b.sesi.kelas}` : ""}
                      </p>
                      <p className="h-session-sub">
                        {tanggalSingkat(b.sesi.tanggal)} • {b.jp} JP
                        {b.sesi.jenis === "piket" && b.sesi.menggantikan
                          ? ` • Menggantikan ${b.sesi.menggantikan}`
                          : ""}
                      </p>
                    </div>
                    <div className="h-session-right">
                      <p className="h-session-amount">
                        {formatRp(b.nominal)}
                      </p>
                      <span className="h-acc-pill">Di-ACC</span>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Mode slip */}
            <section className="h-card">
              <div className="h-detail-head">
                <span className="h-detail-title">
                  <span className="h-detail-icon h-detail-icon-note">
                    <DownloadIcon />
                  </span>
                  Mode Slip
                </span>
              </div>
              <div
                className="h-period-pills"
                role="tablist"
                aria-label="Pilih mode slip"
              >
                {(
                  [
                    ["harian", "Harian"],
                    ["periode", "Periode"],
                    ["bulanan", "Bulanan"],
                  ] as [ModeSlip, string][]
                ).map(([nilai, label]) => (
                  <button
                    key={nilai}
                    type="button"
                    role="tab"
                    aria-selected={modeSlip === nilai}
                    className={`h-period-pill${modeSlip === nilai ? " active" : ""}`}
                    onClick={() => setModeSlip(nilai)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {modeSlip === "harian" && (
                <label className="h-field">
                  <span className="h-field-label">Tanggal slip</span>
                  <input
                    type="date"
                    className="h-input"
                    value={tanggalHarian}
                    min={
                      batas.tanggalBawah < hariIniWIB()
                        ? batas.tanggalBawah
                        : hariIniWIB()
                    }
                    max={hariIniWIB()}
                    onChange={(e) => {
                      const v = e.target.value;
                      const bawah =
                        batas.tanggalBawah < hariIniWIB()
                          ? batas.tanggalBawah
                          : hariIniWIB();
                      setTanggalHarian(
                        v && v < bawah
                          ? bawah
                          : v && v > hariIniWIB()
                            ? hariIniWIB()
                            : v,
                      );
                    }}
                  />
                </label>
              )}
              {modeSlip === "bulanan" && (
                <label className="h-field">
                  <span className="h-field-label">Bulan slip</span>
                  <select
                    className="h-select h-select-inline"
                    value={kunciBulanSlip}
                    onChange={(e) => setKunciBulanSlip(e.target.value)}
                  >
                    {daftarBulanSlip.map((p) => (
                      <option key={p.kunci} value={p.kunci}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {modeSlip === "periode" && (
                <p className="h-slip-note">
                  Mengikuti periode terpilih: {periode.label}.
                </p>
              )}
            </section>

            {/* Pesan error unduh — kegagalan tidak boleh senyap */}
            {errorUnduh && (
              <p className="form-error" role="alert">
                {errorUnduh}
              </p>
            )}

            {/* Tombol unduh — PDF sungguhan dibuat di klien (jsPDF) */}
            <button
              type="button"
              className="h-download-btn"
              onClick={unduhSlip}
              disabled={mengunduh}
            >
              <DownloadIcon />
              {mengunduh
                ? "Menyiapkan PDF…"
                : "Unduh Slip Honor & Gaji (PDF)"}
            </button>

            {/* Pratinjau slip di penampil PDF sebelum mengunduh */}
            <button
              type="button"
              className="h-preview-btn"
              onClick={bukaPratinjauSlip}
              disabled={menyiapkanPratinjau}
            >
              <EyeIcon />
              {menyiapkanPratinjau ? "Menyiapkan Pratinjau…" : "Pratinjau Slip"}
            </button>

            {/* Bagikan slip PDF (Web Share; cadangan unduh) */}
            <button
              type="button"
              className="h-share-btn"
              onClick={bagikanSlip}
              disabled={membagikan}
            >
              <DownloadIcon />
              {membagikan ? "Menyiapkan Berkas…" : "Bagikan Slip (PDF)"}
            </button>
          </>
        )}
      </div>

      {/* Sheet pemilih periode (mode 2 minggu): Tahun → Bulan mulai */}
      {sheetPeriode && periode && (
        <div
          className="h-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Pilih periode gajian"
          onClick={() => setSheetPeriode(false)}
        >
          <div className="h-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="h-sheet-head">
              <span className="h-sheet-title">Pilih Periode Gajian</span>
              <button
                type="button"
                className="h-sheet-close"
                aria-label="Tutup"
                onClick={() => setSheetPeriode(false)}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="h-sheet-body">
              {grupSheet.map((g) => (
                <div key={g.tahun}>
                  <p className="h-sheet-year">{g.tahun}</p>
                  {g.bulan.map((b) => (
                    <div key={b.nama}>
                      <p className="h-sheet-month">{b.nama}</p>
                      {b.items.map((p) => {
                        const st = statusPeriode(p);
                        return (
                          <button
                            key={p.kunci}
                            type="button"
                            className={`h-period-row${p.kunci === periode.kunci ? " active" : ""}`}
                            onClick={() => {
                              setKunciPeriode(p.kunci);
                              setSheetPeriode(false);
                            }}
                          >
                            <span className="h-period-row-label">{p.label}</span>
                            <span className={kelasChip(st)}>{st}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sheet rincian penyesuaian per entri */}
      {sheetPenyesuaian && (
        <div
          className="h-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={
            sheetPenyesuaian === "bonus"
              ? "Rincian Bonus"
              : "Rincian Pengurangan Gaji"
          }
          onClick={() => setSheetPenyesuaian(null)}
        >
          <div className="h-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="h-sheet-head">
              <span className="h-sheet-title">
                {sheetPenyesuaian === "bonus"
                  ? "Rincian Bonus"
                  : "Rincian Pengurangan Gaji"}
              </span>
              <button
                type="button"
                className="h-sheet-close"
                aria-label="Tutup"
                onClick={() => setSheetPenyesuaian(null)}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="h-sheet-body">
              {entriSheet.map((p) => (
                <div className="h-adj-row" key={p.id}>
                  <div className="h-adj-text">
                    <p className="h-adj-label">{labelPenyesuaian(p)}</p>
                    <p className="h-adj-sub">
                      {tanggalBulanPanjang(p.tanggal)}
                    </p>
                  </div>
                  <span
                    className={`h-adj-amount${p.jenis === "potongan" ? " h-adj-amount-red" : ""}`}
                  >
                    {p.jenis === "potongan" ? "- " : "+ "}
                    {formatRp(p.nominal)}
                  </span>
                </div>
              ))}
              {entriSheet.length === 0 && (
                <p className="h-empty">Tidak ada entri pada periode ini.</p>
              )}
            </div>
          </div>
        </div>
      )}

      <nav className="b-nav" aria-label="Navigasi utama">
        <div className="b-nav-inner">
          <Link href="/presensi" className="b-nav-item">
            <ChecklistIcon />
            <span>Presensi</span>
          </Link>
          <Link href="/riwayat" className="b-nav-item">
            <HistoryIcon />
            <span>Riwayat</span>
          </Link>
          <Link href="/beranda" className="b-nav-item">
            <HomeIcon />
            <span>Beranda</span>
          </Link>
          <button
            type="button"
            className="b-nav-item b-nav-active"
            aria-current="page"
          >
            <span className="b-nav-oval">
              <ReceiptIcon />
              <span>Honor</span>
            </span>
          </button>
          <Link href="/pengaturan" className="b-nav-item">
            <GearIcon />
            <span>Pengaturan</span>
          </Link>
        </div>
      </nav>

      {pratinjauSlip && (
        <PdfViewer
          judul={`Slip Honor & Gaji — ${periode?.label ?? ""}`}
          namaUnduh={pratinjauSlip.nama}
          sumber={pratinjauSlip.blob}
          onClose={() => setPratinjauSlip(null)}
        />
      )}
    </main>
  );
}
