"use client";

import { useEffect, useRef, useState } from "react";
import NamaSekolah from "../../components/NamaSekolah";
import LogoSekolah from "../../components/LogoSekolah";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  formatTanggalInput,
  liburBerjalanHariIni,
  type PeriodeLibur,
} from "../../lib/admin-lain";
import {
  identitasGuruBerjalan,
  sesiMilikSlug,
  type IdentitasGuru,
} from "../../lib/identitas-guru";
import {
  jadwalPerGuru,
  jamSelesaiDari,
  slugGuru,
  type EntriJadwalGuru,
} from "../../lib/jadwal-guru";
import {
  bacaPengaturanHonor,
  PENGATURAN_HONOR_BAWAAN,
} from "../../lib/pengaturan-honor";
import { hariIniWIB, NAMA_BULAN } from "../../lib/periode";
import {
  bacaIzin,
  parseTanggalId,
  sesiById,
  type PengajuanIzin,
} from "../../lib/izin";
import { kirimNotif } from "../../lib/notifikasi";
import { EVENT_SINKRON_SERVER } from "../../lib/sinkron-server";
import { mintaPopupHasil } from "../../lib/popup-hasil";
import {
  bacaSesi,
  buatIdSesi,
  formatUkuranFoto,
  periksaSelesaiOtomatis,
  prosesFotoBukti,
  sekarangWIB,
  sesiBerlangsung,
  sisaWaktuTeks,
  tambahSesi,
  ubahSesi,
  type HasilFotoBukti,
  type LokasiPresensi,
  type SesiPresensi,
} from "../../lib/sesi";
import { unggahFotoBukti } from "../../lib/foto-klien";
import KartuLokasi from "../../components/KartuLokasi";
import NotifBell from "../../components/NotifBell";
import "./presensi-sesi.css";

/* ---------- Ikon ---------- */

function CapOutlineIcon() {
  return (
    <svg width={24} height={24}
      className="j-cap-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3.8 22 8.8 12 13.8 2 8.8 12 3.8Z" />
      <path d="M6 11.3v4c0 1.6 2.7 2.9 6 2.9s6-1.3 6-2.9v-4" />
      <path d="M22 8.8v5" />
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

function MengajarIcon() {
  return (
    <svg width={22} height={22}
      className="p-switch-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="13.5" height="10" rx="1.6" />
      <path d="M6.5 8h6M6.5 11h4" />
      <circle cx="19" cy="9.5" r="2.1" />
      <path d="M15.9 20c.5-2 1.6-3 3.1-3s2.6 1 3.1 3" />
      <path d="M9.7 14v3.2" />
    </svg>
  );
}

function IdCardIcon({ className = "p-switch-icon" }: { className?: string }) {
  return (
    <svg width={22} height={22}
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.6" y="4.6" width="18.8" height="14.8" rx="2" />
      <circle cx="8.6" cy="10.4" r="2" />
      <path d="M5.2 16.8c.6-1.9 1.8-2.8 3.4-2.8s2.8.9 3.4 2.8" />
      <path d="M15.4 9.4h3.4M15.4 12.8h3.4" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width={28} height={28}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 8h2.2l1.7-2.6a1 1 0 0 1 .84-.45h6.52a1 1 0 0 1 .84.45L17.8 8H20a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8Z" />
      <circle cx="12" cy="13.2" r="3.4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width={16} height={16}
      className="ps-lock-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={18} height={18}
      className="ps-cal-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.4" y="5" width="17.2" height="15.6" rx="2" />
      <path d="M3.4 9.6h17.2M8 3v4M16 3v4" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width={20} height={20}
      className="ps-chevron-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width={20} height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width={16} height={16}
      className="ps-sesi-check"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width={20} height={20}
      className="p-info-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21s-6.8-5.6-6.8-10.4a6.8 6.8 0 1 1 13.6 0C18.8 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.2" r="2.5" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width={20} height={20}
      className="p-info-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width={23} height={23}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 3 10.2 13.8" />
      <path d="M21 3 14.4 21l-4.2-7.2L3 9.6 21 3Z" />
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
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m4 11 8-7 8 7" />
      <path d="M6.5 9.5V20h11V9.5" />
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

/* ---------- Turunan hari dari tanggal ---------- */

const NAMA_HARI_DARI_GETDAY = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

/** Nama hari dari tanggal "yyyy-mm-dd"; null bila tanggal tidak sah.
    Dibangun dari komponen lokal agar tidak bergeser zona waktu. */
function namaHariDariTanggal(tanggal: string): string | null {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
  if (!cocok) return null;
  const d = new Date(Number(cocok[1]), Number(cocok[2]) - 1, Number(cocok[3]));
  if (Number.isNaN(d.getTime())) return null;
  return NAMA_HARI_DARI_GETDAY[d.getDay()] ?? null;
}

/** "HH.MM" -> total menit sejak tengah malam. */
function jamKeMenit(jam: string): number {
  const [j = "0", m = "0"] = jam.split(".");
  return Number(j) * 60 + Number(m);
}

/* ---------- Status pintar JP hari ini ---------- */

type StatusJp = "sekarang" | "nanti" | "selesai" | "tidak-masuk" | "tidak-mengajar";

const LABEL_STATUS_JP: Record<StatusJp, string> = {
  sekarang: "Sekarang",
  nanti: "Nanti",
  selesai: "Selesai",
  "tidak-masuk": "Tidak Masuk",
  "tidak-mengajar": "Tidak Mengajar",
};

function LencanaStatusJp({ status }: { status: StatusJp }) {
  return (
    <span className={`ps-status ps-status-${status}`}>
      {LABEL_STATUS_JP[status]}
    </span>
  );
}

/** Pengajuan izin tersimpan bisa membawa keputusan Admin Sekolah. */
type IzinTersimpan = PengajuanIzin & { status?: string };

/** "2026-12-08" -> "Selasa, 8 Desember 2026" (nama hari + bulan penuh). */
function labelTanggalPanjang(tanggal: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
  const hari = namaHariDariTanggal(tanggal);
  if (!cocok || !hari) return tanggal;
  return `${hari}, ${Number(cocok[3])} ${NAMA_BULAN[Number(cocok[2]) - 1]} ${cocok[1]}`;
}

export default function PresensiPage() {
  const router = useRouter();
  const [tanggal, setTanggal] = useState(() => hariIniWIB());
  /* Seluruh jadwal guru yang masuk (dari Setting Jadwal Guru admin);
     null = belum dimuat dari penyimpanan perangkat. */
  const [jadwalSaya, setJadwalSaya] = useState<EntriJadwalGuru[] | null>(
    null
  );
  const [idTerpilih, setIdTerpilih] = useState<string | null>(null);
  const [materi, setMateri] = useState("");
  const [menitPerJp, setMenitPerJp] = useState(
    PENGATURAN_HONOR_BAWAAN.menitPerJp
  );
  const [foto, setFoto] = useState<HasilFotoBukti | null>(null);
  const [memprosesFoto, setMemprosesFoto] = useState(false);
  const [galat, setGalatMentah] = useState("");
  /* Setiap galat proses (foto gagal diproses, kirim presensi
     ditolak pengaman) juga tampil sebagai popup hasil beserta
     penyebabnya — permintaan user: setiap proses ada popup
     berhasil/gagal + penyebab. Membersihkan galat ("") tidak
     memunculkan popup. */
  function setGalat(teks: string) {
    setGalatMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Proses Gagal", pesan: teks });
    }
  }
  const fileRef = useRef<HTMLInputElement>(null);
  /* Titik lokasi realtime terbaru dari KartuLokasi; null bila izin
     ditolak / perangkat tidak mendukung (presensi tetap terkirim). */
  const lokasiRef = useRef<LokasiPresensi | null>(null);
  /* Status lokasi NYATA untuk kotak info foto: true hanya setelah GPS
     benar-benar memberi titik — teks tidak mengklaim lokasi sekolah. */
  const [lokasiTersedia, setLokasiTersedia] = useState(false);
  const [liburAktif, setLiburAktif] = useState<PeriodeLibur | null>(null);
  const [sesiAktif, setSesiAktif] = useState<SesiPresensi | null>(null);
  const [jamSekarang, setJamSekarang] = useState("");
  /* Menit WIB sekarang sejak tengah malam; null = belum diketahui.
     Dipakai pengaman jadwal lewat (Tidak Masuk). */
  const [menitSekarang, setMenitSekarang] = useState<number | null>(null);
  /* Pengajuan izin guru tersimpan (untuk status "Tidak Mengajar"). */
  const [izinTersimpan, setIzinTersimpan] = useState<IzinTersimpan | null>(
    null
  );
  /* Catatan sesi mengajar guru ini pada tanggal terkunci (hari ini). */
  const [sesiHariIni, setSesiHariIni] = useState<SesiPresensi[]>([]);
  /* Identitas guru berjalan dari AKUN SESI efektif (F1) — dummy ATAU
     dataset; semua cakupan jadwal & sesi halaman ini memakai slug-nya. */
  const [identitas, setIdentitas] = useState<IdentitasGuru | null>(null);
  /* Daftar status JP hari ini (modal) sedang terbuka. */
  const [daftarTerbuka, setDaftarTerbuka] = useState(false);

  /* Muat keadaan: sesi otomatis yang lewat jam, penjaga satu sesi
     aktif, penegakan libur, menit per JP dari Pengaturan Honor, dan
     jadwal mengajar guru dari pengaturan Admin Sekolah. */
  useEffect(() => {
    /* Muat ulang sesudah tarikan server selesai: perangkat baru
       semula membaca cermin kosong dan menyatakan "tidak ada
       jadwal" sampai halaman dimuat ulang manual. Muat ulang ini
       tidak menyentuh materi/foto yang sedang diisi. */
    const muat = () => {
    /* Identitas dari sesi efektif (F1): guru dataset melihat jadwal
       & sesi MILIKNYA; guru dummy tetap melihat miliknya. */
    const idt = identitasGuruBerjalan();
    setIdentitas(idt);
    periksaSelesaiOtomatis();
    const berjalan = sesiBerlangsung();
    setSesiAktif(
      berjalan && sesiMilikSlug(berjalan, idt.slug) ? berjalan : null,
    );
    setLiburAktif(liburBerjalanHariIni());
    setMenitPerJp(bacaPengaturanHonor().menitPerJp);
    const kini = sekarangWIB();
    setJamSekarang(kini.jam);
    setMenitSekarang(kini.menit);
    setIzinTersimpan(bacaIzin() as IzinTersimpan | null);
    setSesiHariIni(
      bacaSesi().filter(
        (s) =>
          s.tanggal === kini.tanggal &&
          s.jenis === "mengajar" &&
          sesiMilikSlug(s, idt.slug)
      )
    );
    setJadwalSaya(jadwalPerGuru(idt.slug));
    };
    muat();
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, muat);
  }, []);

  /* Jam info pada kotak foto mengikuti waktu WIB terbaru; status
     jadwal lewat (Tidak Masuk) dievaluasi ulang tiap 30 detik, dan
     tanggal terkunci ikut bergeser bila hari berganti saat halaman
     terbuka. */
  useEffect(() => {
    const t = setInterval(() => {
      const kini = sekarangWIB();
      setJamSekarang(kini.jam);
      setMenitSekarang(kini.menit);
      setTanggal((lama) => (lama === kini.tanggal ? lama : kini.tanggal));
      /* Jaga identitas state tetap bila isi izin tidak berubah, agar
         efek pilihan bawaan tidak menimpa pilihan manual guru. */
      setIzinTersimpan((lama) => {
        const baru = bacaIzin() as IzinTersimpan | null;
        return JSON.stringify(lama) === JSON.stringify(baru) ? lama : baru;
      });
      setSesiHariIni(
        bacaSesi().filter(
          (s) =>
            s.tanggal === kini.tanggal &&
            s.jenis === "mengajar" &&
            sesiMilikSlug(s, identitasGuruBerjalan().slug)
        )
      );
    }, 30000);
    return () => clearInterval(t);
  }, []);

  /* Modal daftar status JP: tutup dengan tombol Escape. */
  useEffect(() => {
    if (!daftarTerbuka) return;
    const tangani = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDaftarTerbuka(false);
    };
    window.addEventListener("keydown", tangani);
    return () => window.removeEventListener("keydown", tangani);
  }, [daftarTerbuka]);

  const hari = namaHariDariTanggal(tanggal);
  const entriHariIni =
    jadwalSaya && hari
      ? jadwalSaya.filter((e) => e.hari === hari)
      : [];

  /* Pengaman pintar: entri LEWAT bila jam WIB sekarang sudah mencapai
     jam selesai rencana — jamSelesai yang tersimpan di Setting Jadwal
     Guru (turunan lama jamMulai + JP x menit per JP hanya cadangan
     untuk entri lama). Entri lewat ditandai "Tidak Masuk" dan tidak
     bisa dipilih/dikirim. */
  const entriLewat = (e: EntriJadwalGuru, menit: number | null): boolean =>
    menit !== null && menit >= jamKeMenit(jamSelesaiDari(e, menitPerJp));

  /* Entri TERTUTUP ("Tidak Mengajar") bila hari ini libur sekolah, atau
     ada pengajuan izin guru ini yang sudah Di-ACC mencakup sesi ini:
     mode "hari" menutup semua sesi pada rentang tanggalnya; mode "jp"
     menutup sesi yang dipilih (dicocokkan jam mulai + mapel dari
     katalog sesi izin). */
  const izinMencakup = (e: EntriJadwalGuru): boolean => {
    const iz = izinTersimpan;
    if (!iz || iz.status !== "Di-ACC") return false;
    if (!identitas || slugGuru(iz.guru) !== identitas.slug) return false;
    const mulai = parseTanggalId(iz.mulai);
    const selesai = parseTanggalId(iz.selesai);
    if (!mulai || !selesai) return false;
    const [ty, tm, td] = tanggal.split("-").map(Number);
    const tgl = new Date(ty, (tm ?? 1) - 1, td ?? 1);
    if (tgl.getTime() < mulai.getTime() || tgl.getTime() > selesai.getTime())
      return false;
    if (iz.mode === "hari") return true;
    return iz.sesiIds.some((id) => {
      const s = sesiById(id);
      if (!s) return false;
      const jamMulaiIzin = s.jam.split(/[–-]/)[0]?.trim().replace(":", ".");
      return (
        jamMulaiIzin === e.jamMulai &&
        s.mapel.trim().toLowerCase() === e.mapel.trim().toLowerCase()
      );
    });
  };
  const entriTertutup = (e: EntriJadwalGuru): boolean =>
    Boolean(liburAktif) || izinMencakup(e);

  /* Guru punya catatan sesi untuk entri ini pada hari ini. */
  const punyaSesi = (e: EntriJadwalGuru): boolean =>
    sesiHariIni.some((s) => s.jamMulai === e.jamMulai && s.mapel === e.mapel);

  /* Catatan sesi guru ini untuk entri ini pada hari ini (bila ada). */
  const sesiUntuk = (e: EntriJadwalGuru): SesiPresensi | undefined =>
    sesiHariIni.find((s) => s.jamMulai === e.jamMulai && s.mapel === e.mapel);

  /* Status pintar satu entri dari jam WIB berjalan. "Tidak Mengajar"
     mengalahkan status waktu lainnya. Entri yang punya sesi TIDAK
     otomatis "Selesai": sesi yang sudah berakhir (statusSesi record
     bukan "berlangsung") memang selesai, tetapi sesi yang masih
     berlangsung mengikuti jam — "Sekarang" selama jam mengajarnya
     berjalan dan "Nanti" sebelum jam mulainya (data lama). */
  const statusEntri = (e: EntriJadwalGuru, menit: number | null): StatusJp => {
    if (entriTertutup(e)) return "tidak-mengajar";
    const sesi = sesiUntuk(e);
    if (sesi && sesi.statusSesi !== "berlangsung") return "selesai";
    if (menit === null) return "nanti";
    const mulai = jamKeMenit(e.jamMulai);
    const selesai = jamKeMenit(jamSelesaiDari(e, menitPerJp));
    if (menit < mulai) return "nanti";
    if (menit < selesai) return "sekarang";
    return sesi ? "selesai" : "tidak-masuk";
  };

  /* Presensi HANYA bisa dikirim untuk entri yang sedang berlangsung
     ("Sekarang"): entri "Nanti" yang belum mulai, entri lewat, entri
     tertutup, dan entri yang sudah punya sesi semuanya tidak tersedia. */
  const entriTersedia = entriHariIni.filter(
    (e) => statusEntri(e, menitSekarang) === "sekarang" && !punyaSesi(e)
  );

  /* Entri "Nanti" paling dekat — untuk keterangan kapan presensi
     berikutnya bisa dikirim. */
  const entriBelumMulai = entriHariIni
    .filter((e) => statusEntri(e, menitSekarang) === "nanti")
    .sort((a, b) => jamKeMenit(a.jamMulai) - jamKeMenit(b.jamMulai))[0];
  const semuaLewat =
    entriHariIni.length > 0 &&
    entriTersedia.length === 0 &&
    entriHariIni.every((e) => entriLewat(e, menitSekarang));
  const semuaTertutup =
    entriHariIni.length > 0 &&
    entriHariIni.every((e) => entriTertutup(e));
  const entriTerpilih =
    entriTersedia.find((e) => e.id === idTerpilih) ??
    entriTersedia[0] ??
    null;
  const jamSelesaiRencana = entriTerpilih
    ? jamSelesaiDari(entriTerpilih, menitPerJp)
    : "";

  /* Pilihan bawaan: entri yang sedang berlangsung ("Sekarang") dan
     belum punya sesi, yang jam mulainya paling dekat dengan jam WIB
     sekarang. */
  useEffect(() => {
    if (!jadwalSaya || !hari) {
      setIdTerpilih(null);
      return;
    }
    const kini = sekarangWIB();
    const tersedia = jadwalSaya
      .filter((e) => e.hari === hari)
      .filter(
        (e) => statusEntri(e, kini.menit) === "sekarang" && !punyaSesi(e)
      );
    if (tersedia.length === 0) {
      setIdTerpilih(null);
      return;
    }
    let terbaik = tersedia[0];
    let jarakTerbaik = Math.abs(jamKeMenit(terbaik.jamMulai) - kini.menit);
    for (const e of tersedia.slice(1)) {
      const jarak = Math.abs(jamKeMenit(e.jamMulai) - kini.menit);
      if (jarak < jarakTerbaik) {
        terbaik = e;
        jarakTerbaik = jarak;
      }
    }
    setIdTerpilih(terbaik.id);
    // entriLewat/entriTertutup/punyaSesi bergantung pada menitPerJp,
    // liburAktif, izinTersimpan & sesiHariIni (stabil per muat halaman)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jadwalSaya, hari, menitPerJp, liburAktif, izinTersimpan, sesiHariIni]);

  async function ambilFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const berkas = e.target.files?.[0];
    e.target.value = "";
    if (!berkas) return;
    setMemprosesFoto(true);
    setGalat("");
    try {
      const hasil = await prosesFotoBukti(
        berkas,
        identitas?.nama ?? identitasGuruBerjalan().nama,
      );
      if (!hasil.dataUrl) {
        setGalat("Foto tidak dapat diproses. Silakan ambil ulang.");
        return;
      }
      setFoto(hasil);
    } catch {
      setGalat("Foto tidak dapat diproses. Silakan ambil ulang.");
    } finally {
      setMemprosesFoto(false);
    }
  }

  function kirim() {
    if (liburAktif || sesiAktif || !entriTerpilih) return;
    /* Periksa ulang pengaman tepat saat kirim: presensi hanya sah
       saat jam mengajar SEDANG berlangsung — entri yang belum mulai
       ("Nanti") maupun yang baru saja lewat sama-sama ditolak, walau
       statusnya berubah antara memilih dan menekan Kirim. */
    if (sekarangWIB().menit < jamKeMenit(entriTerpilih.jamMulai)) {
      setGalat(
        `Presensi hanya bisa dikirim saat jam mengajar berlangsung (mulai ${entriTerpilih.jamMulai}).`
      );
      return;
    }
    if (entriLewat(entriTerpilih, sekarangWIB().menit)) {
      setGalat("Jadwal ini sudah lewat dan ditandai Tidak Masuk.");
      return;
    }
    if (entriTertutup(entriTerpilih)) {
      setGalat(
        "Jadwal ini ditandai Tidak Mengajar dan tidak bisa dipakai presensi."
      );
      return;
    }
    if (punyaSesi(entriTerpilih)) {
      setGalat("Jadwal ini sudah Anda presensi hari ini.");
      return;
    }
    if (!materi.trim()) {
      setGalat("Materi yang diajarkan wajib diisi terlebih dahulu.");
      return;
    }
    if (!foto) {
      setGalat("Foto bukti wajib diambil dari kamera terlebih dahulu.");
      return;
    }
    const sekarangIso = new Date().toISOString();
    const sesiBaru = tambahSesi({
      id: buatIdSesi(tanggal),
      guruNama: identitas?.nama ?? identitasGuruBerjalan().nama,
      jenis: "mengajar",
      mapel: entriTerpilih.mapel,
      jenjang: entriTerpilih.jenjang,
      kelas: entriTerpilih.kelas,
      ruang: entriTerpilih.ruang,
      materi: materi.trim(),
      tanggal,
      jamMulai: entriTerpilih.jamMulai,
      jamSelesai: jamSelesaiRencana,
      jpRencana: entriTerpilih.jp,
      fotoDataUrl: foto.dataUrl,
      fotoNama: foto.nama,
      lokasi: lokasiRef.current ?? null,
      statusSesi: "berlangsung",
      menitPerJp,
      dibuatPada: sekarangIso,
      diajukanPada: sekarangIso,
    });
    /* Unggah foto bukti ke server (Turso) di latar belakang: berhasil →
       fotoId tercatat pada sesi; gagal → presensi tetap sah dan foto
       lokal (fotoDataUrl) tetap menjadi cadangan tampilan. */
    void unggahFotoBukti(sesiBaru.id, foto.dataUrl).then((fotoId) => {
      if (fotoId) ubahSesi(sesiBaru.id, { fotoId });
    });
    kirimNotif(
      { tipe: "peran", peran: "admin" },
      "presensi",
      `Presensi masuk — ${identitas?.nama ?? identitasGuruBerjalan().nama}`,
      `${entriTerpilih.mapel} · Kelas ${entriTerpilih.kelas} · ${entriTerpilih.jamMulai}–${jamSelesaiRencana} WIB (${entriTerpilih.jp} JP)`,
      { tautan: "/admin/verifikasi", kunciEntitas: `sesi:${sesiBaru.id}`, peristiwa: "presensi-masuk" }
    );
    mintaPopupHasil({
      sukses: true,
      judul: "Presensi Terkirim",
      pesan: `${entriTerpilih.mapel} · Kelas ${entriTerpilih.kelas} · ${entriTerpilih.jamMulai}–${jamSelesaiRencana} WIB (${entriTerpilih.jp} JP). Sesi mengajar dimulai dan menunggu verifikasi Admin Sekolah.`,
    });
    router.push("/beranda");
  }

  return (
    <main className="b-page">
      <header className="b-header">
        <div className="b-header-inner">
          <div className="p-brand">
            <LogoSekolah kelasImg="j-cap-icon">
              <CapOutlineIcon />
            </LogoSekolah>
            <div className="p-head-text">
              <h1 className="p-title">Presensi Mengajar</h1>
              <p className="p-subtitle"><NamaSekolah /></p>
            </div>
          </div>
          <NotifBell />
        </div>
      </header>

      <div className="b-content">
        {liburAktif && (
          <div className="libur-banner" role="alert">
            Sekolah sedang libur: {liburAktif.keterangan} (
            {formatTanggalInput(liburAktif.mulai)} –{" "}
            {formatTanggalInput(liburAktif.selesai)}). Presensi baru tidak
            dapat dikirim.
          </div>
        )}

        <div className="p-switch" role="tablist" aria-label="Mode presensi">
          <button
            type="button"
            role="tab"
            aria-selected={true}
            className="p-switch-btn active"
          >
            <MengajarIcon />
            Mengajar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            className="p-switch-btn"
            onClick={() => router.push("/piket")}
          >
            <IdCardIcon />
            Piket
          </button>
        </div>

        {sesiAktif ? (
          <>
            <div className="libur-banner" role="alert">
              Ada sesi yang sedang berlangsung — selesaikan dulu sesi itu.
            </div>
            <section className="p-card">
              <h2 className="ps-lock-title">Sesi Sedang Berlangsung</h2>
              <p className="ps-lock-line">
                <strong>
                  {sesiAktif.mapel} · Kelas {sesiAktif.kelas ?? "-"}{" "}
                  {sesiAktif.jenjang ?? ""}
                </strong>
                <br />
                {sesiAktif.jamMulai} – {sesiAktif.jamSelesai} WIB ·{" "}
                {sesiAktif.jpRencana} JP · {sisaWaktuTeks(sesiAktif)}
              </p>
              <Link href="/beranda" className="p-submit ps-link-submit">
                Ke Beranda untuk Menyelesaikan
              </Link>
            </section>
          </>
        ) : (
          <>
            <section className="p-card">
              <span className="p-label" id="p-tanggal-label">
                Tanggal Mengajar
              </span>
              <div
                className="ps-tanggal-terkunci"
                role="note"
                aria-labelledby="p-tanggal-label"
              >
                <CalendarIcon />
                <span className="ps-tanggal-teks">
                  {labelTanggalPanjang(tanggal)}
                </span>
                <LockIcon />
              </div>
              <p className="ps-hint">
                Tanggal terkunci — presensi hanya untuk hari ini.
              </p>

              {jadwalSaya === null ? (
                <p className="ps-hint ps-jadwal-muat">
                  Memuat jadwal mengajar dari pengaturan Admin Sekolah…
                </p>
              ) : entriHariIni.length === 0 ? (
                <div className="ps-kosong" role="note">
                  <p>
                    {`Tidak ada jadwal mengajar pada ${hari ?? "hari yang dipilih"} menurut pengaturan Admin Sekolah. Hubungi Admin Sekolah bila ada perubahan jadwal.`}
                  </p>
                </div>
              ) : (
                <>
                  <div className="p-field-group">
                    <button
                      type="button"
                      className="ps-jadwal-head"
                      onClick={() => setDaftarTerbuka(true)}
                      aria-haspopup="dialog"
                    >
                      <span className="p-label" id="p-jadwal-label">
                        Jadwal Mengajar Hari Ini
                      </span>
                      <span className="ps-jadwal-buka">
                        Lihat Status JP
                        <ChevronIcon />
                      </span>
                    </button>
                    <div
                      className="ps-sesi-list"
                      role="radiogroup"
                      aria-labelledby="p-jadwal-label"
                    >
                      {entriHariIni.map((e) => {
                        const status = statusEntri(e, menitSekarang);
                        const sudah = punyaSesi(e);
                        /* Nonaktif = belum mulai ("Nanti" — presensi
                           hanya saat jam mengajar berlangsung), sudah
                           lewat jam selesai, tertutup (Tidak Mengajar),
                           ATAU sudah punya sesi hari ini — presensi
                           ganda untuk jadwal yang sama tidak bisa
                           dipilih lagi. */
                        const belumMulai =
                          menitSekarang !== null &&
                          menitSekarang < jamKeMenit(e.jamMulai);
                        const nonaktif =
                          belumMulai ||
                          entriLewat(e, menitSekarang) ||
                          entriTertutup(e) ||
                          sudah;
                        const aktif = !nonaktif && entriTerpilih?.id === e.id;
                        return (
                          <button
                            key={e.id}
                            type="button"
                            role="radio"
                            aria-checked={aktif}
                            aria-disabled={nonaktif}
                            disabled={nonaktif}
                            className={`ps-sesi-card${aktif ? " aktif" : ""}${nonaktif ? " lewat" : ""}`}
                            onClick={() => {
                              if (!nonaktif) setIdTerpilih(e.id);
                            }}
                          >
                            <span className="ps-sesi-main">
                              <span className="ps-sesi-jam">
                                {e.jamMulai} WIB
                              </span>
                              <span className="ps-sesi-detail">
                                {e.mapel} · Kelas {e.kelas} · {e.ruang}
                              </span>
                            </span>
                            <span className="ps-sesi-sisi">
                              <span className="ps-sesi-sisi-atas">
                                <span className="ps-sesi-jp">{e.jp} JP</span>
                                {aktif && <CheckIcon />}
                              </span>
                              <LencanaStatusJp status={status} />
                              {sudah && (
                                <span className="ps-status ps-status-sudah">
                                  Sudah Presensi
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {semuaLewat && (
                      <p className="ps-semua-lewat" role="note">
                        Semua jadwal mengajar hari ini sudah lewat dan
                        ditandai Tidak Masuk.
                      </p>
                    )}
                    {semuaTertutup && (
                      <p className="ps-semua-lewat" role="note">
                        Semua jadwal mengajar hari ini ditandai Tidak
                        Mengajar (libur sekolah atau izin yang Di-ACC).
                      </p>
                    )}
                    {entriBelumMulai && (
                      <p className="ps-semua-lewat" role="note">
                        Presensi untuk jadwal {entriBelumMulai.mapel}{" "}
                        berikutnya dapat dikirim mulai pukul{" "}
                        {entriBelumMulai.jamMulai} WIB — presensi hanya bisa
                        dikirim saat jam mengajar sedang berlangsung.
                      </p>
                    )}
                  </div>

                  {entriTerpilih && (
                    <div className="ps-panel" aria-label="Ringkasan sesi terpilih">
                      <span className="ps-auto-badge">
                        <LockIcon />
                        Terisi otomatis dari jadwal admin
                      </span>
                      <dl className="ps-panel-list">
                        <div className="ps-panel-row">
                          <dt>Mata Pelajaran</dt>
                          <dd>
                            {entriTerpilih.jenjang} — {entriTerpilih.mapel}
                          </dd>
                        </div>
                        <div className="ps-panel-row">
                          <dt>Kelas</dt>
                          <dd>Kelas {entriTerpilih.kelas}</dd>
                        </div>
                        <div className="ps-panel-row">
                          <dt>Ruang</dt>
                          <dd>{entriTerpilih.ruang}</dd>
                        </div>
                        <div className="ps-panel-row">
                          <dt>Jam Mulai</dt>
                          <dd>{entriTerpilih.jamMulai} WIB</dd>
                        </div>
                        <div className="ps-panel-row">
                          <dt>Jumlah JP</dt>
                          <dd>{entriTerpilih.jp} JP</dd>
                        </div>
                        <div className="ps-panel-row">
                          <dt>Jam Selesai</dt>
                          <dd>{jamSelesaiRencana} WIB</dd>
                        </div>
                      </dl>
                      <p className="ps-hint">
                        Jam selesai dan jumlah JP mengikuti jadwal Admin
                        Sekolah — JP dihitung otomatis dari rentang jam
                        mengajar.
                      </p>
                    </div>
                  )}
                </>
              )}
            </section>

            {entriTerpilih && (
              <section className="p-card">
                <label className="p-label" htmlFor="p-materi">
                  Materi yang Diajarkan
                </label>
                <div className="p-select-wrap">
                  <input
                    id="p-materi"
                    type="text"
                    className="p-input"
                    placeholder="Tuliskan materi yang diajarkan hari ini..."
                    value={materi}
                    onChange={(e) => setMateri(e.target.value)}
                  />
                </div>
                <p className="ps-hint">
                  Hanya materi dan foto bukti yang perlu Anda isi — waktu,
                  tempat, kelas, dan jumlah JP mengikuti jadwal dari Admin
                  Sekolah.
                </p>
              </section>
            )}

            <section className="p-card">
              <div className="p-photo-head">
                <h2 className="p-photo-title">
                  <CameraIcon />
                  Foto Bukti Kehadiran
                </h2>
                {foto && <span className="p-verified-pill">Terverifikasi</span>}
              </div>

              {foto ? (
                <>
                  <div className="p-photo-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="p-photo"
                      src={foto.dataUrl}
                      alt="Foto bukti kehadiran di kelas"
                    />
                    <button
                      type="button"
                      className="p-retake"
                      onClick={() => fileRef.current?.click()}
                    >
                      <CameraIcon />
                      Ganti Foto
                    </button>
                  </div>
                  <p className="ps-foto-nama">{foto.nama}</p>
                  <p className="ps-foto-chip">
                    Foto terkompresi · {formatUkuranFoto(foto.ukuranHasil)}
                    {foto.ukuranAsli > 0
                      ? ` (dari ${formatUkuranFoto(foto.ukuranAsli)})`
                      : ""}
                  </p>
                  <div className="p-info-box">
                    <p className="p-info-row p-info-row-bold">
                      <PinIcon />
                      {lokasiTersedia
                        ? "Lokasi tercatat otomatis dari GPS perangkat"
                        : "Lokasi GPS belum terdeteksi"}
                    </p>
                    <p className="p-info-row">
                      <ClockIcon />
                      {jamSekarang} WIB ·{" "}
                      {lokasiTersedia
                        ? "Lokasi tersimpan bersama presensi"
                        : "Aktifkan izin lokasi agar lokasi ikut tercatat"}
                    </p>
                  </div>
                </>
              ) : (
                <div className="ps-photo-empty">
                  <CameraIcon />
                  <p>
                    Foto bukti wajib diambil menggunakan kamera. Foto akan
                    dikompresi otomatis dan diberi nama berkas baku.
                  </p>
                  <button
                    type="button"
                    className="ps-photo-btn"
                    onClick={() => fileRef.current?.click()}
                    disabled={memprosesFoto}
                  >
                    <CameraIcon />
                    {memprosesFoto ? "Memproses Foto…" : "Ambil Foto"}
                  </button>
                </div>
              )}

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="p-file-input"
                aria-label="Ambil foto bukti dari kamera"
                onChange={ambilFoto}
              />
            </section>

            <KartuLokasi
              onBerubah={(lok) => {
                lokasiRef.current = lok;
                setLokasiTersedia(Boolean(lok));
              }}
            />

            {galat && (
              <p className="ps-galat" role="alert">
                {galat}
              </p>
            )}

            <button
              type="button"
              className="p-submit"
              onClick={kirim}
              disabled={
                Boolean(liburAktif) || memprosesFoto || !entriTerpilih
              }
            >
              <SendIcon />
              Kirim Presensi
            </button>
          </>
        )}

        {daftarTerbuka && (
          <div
            className="ps-sheet-overlay"
            role="presentation"
            onClick={() => setDaftarTerbuka(false)}
          >
            <div
              className="ps-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ps-sheet-judul"
              onClick={(ev) => ev.stopPropagation()}
            >
              <div className="ps-sheet-head">
                <div>
                  <h2 className="ps-sheet-judul" id="ps-sheet-judul">
                    Status JP Hari Ini
                  </h2>
                  <p className="ps-sheet-sub">
                    {labelTanggalPanjang(tanggal)}
                  </p>
                </div>
                <button
                  type="button"
                  className="ps-sheet-x"
                  onClick={() => setDaftarTerbuka(false)}
                  aria-label="Tutup daftar status JP"
                >
                  <CloseIcon />
                </button>
              </div>
              {entriHariIni.length === 0 ? (
                <p className="ps-hint">
                  Tidak ada jadwal mengajar hari ini menurut pengaturan
                  Admin Sekolah.
                </p>
              ) : (
                <ul className="ps-sheet-list">
                  {entriHariIni.map((e) => {
                    const status = statusEntri(e, menitSekarang);
                    const selesai = jamSelesaiDari(e, menitPerJp);
                    return (
                      <li key={e.id} className="ps-sheet-item">
                        <div className="ps-sheet-item-main">
                          <span className="ps-sheet-jam">
                            {e.jamMulai} – {selesai} WIB
                          </span>
                          <span className="ps-sheet-detail">
                            {e.mapel} · Kelas {e.kelas} · {e.ruang}
                          </span>
                        </div>
                        <div className="ps-sheet-item-sisi">
                          <span className="ps-sesi-jp">{e.jp} JP</span>
                          <LencanaStatusJp status={status} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="ps-hint">
                Status dihitung dari jam WIB berjalan dan diperbarui
                otomatis. Presensi hanya bisa dikirim untuk jadwal
                berstatus Sekarang — jadwal Nanti, Tidak Masuk, atau
                Tidak Mengajar tidak bisa dipakai presensi.
              </p>
            </div>
          </div>
        )}
      </div>

      <nav className="b-nav" aria-label="Navigasi utama">
        <div className="b-nav-inner">
          <button type="button" className="b-nav-item b-nav-active" aria-current="page">
            <span className="b-nav-oval">
              <ChecklistIcon />
              <span>Presensi</span>
            </span>
          </button>
          <Link href="/riwayat" className="b-nav-item">
            <HistoryIcon />
            <span>Riwayat</span>
          </Link>
          <Link href="/beranda" className="b-nav-item">
            <HomeIcon />
            <span>Beranda</span>
          </Link>
          <Link href="/honor" className="b-nav-item">
            <ReceiptIcon />
            <span>Honor</span>
          </Link>
          <Link href="/pengaturan" className="b-nav-item">
            <GearIcon />
            <span>Pengaturan</span>
          </Link>
        </div>
      </nav>
    </main>
  );
}
