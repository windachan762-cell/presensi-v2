"use client";

import { useEffect, useState } from "react";
import NamaSekolah from "../../components/NamaSekolah";
import Link from "next/link";
import AdminNav from "../../components/AdminNav";
import NotifBell from "../../components/NotifBell";
import ModeSwitch from "../../components/ModeSwitch";
import { hitungMenungguVerifikasi } from "../../lib/admin";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
} from "../../lib/admin-data";
import { bangunAntrean } from "../../lib/keamanan";
import "./admin.css";
import "./beranda.css";

function CapIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
      <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
      <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg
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

function ShieldIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3 5 5.6v5.2c0 4.5 3 7.7 7 9.2 4-1.5 7-4.7 7-9.2V5.6L12 3Z" />
      <circle cx="12" cy="10" r="2.1" />
      <path d="M8.6 16.4c.7-1.9 1.9-2.8 3.4-2.8s2.7.9 3.4 2.8" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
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
    </svg>
  );
}

function PersonCheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="10" cy="8" r="3.4" />
      <path d="M4.5 19.5c.6-3.1 2.7-4.7 5.5-4.7 1.2 0 2.3.3 3.2.9" />
      <path d="m15.5 17.5 2 2 3.8-4" />
    </svg>
  );
}

function CalendarClockIcon() {
  return (
    <svg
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
      <circle cx="12" cy="14.6" r="2.9" />
      <path d="M12 12.9v1.7l1.2.8" />
    </svg>
  );
}

function ClipboardClockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="4.5" width="14" height="16.5" rx="2" />
      <path d="M9.5 4.8V3h5v1.8" />
      <circle cx="12" cy="13" r="3.4" />
      <path d="M12 10.8V13l1.6 1" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

function ChecklistIcon() {
  return (
    <svg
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

function MoneyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.4" y="6" width="19.2" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.7" />
      <path d="M5.6 9.4h.01M18.4 14.6h.01" strokeWidth="2.4" />
    </svg>
  );
}

function GroupsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
      <path d="M16 5.4a3.2 3.2 0 0 1 0 5.9M17.8 15.3c1.5.7 2.4 2 2.7 4.2" />
    </svg>
  );
}

function UploadFileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3.5h8L19 8.5v12H6v-17Z" />
      <path d="M13.5 3.5v5.5H19" />
      <path d="M12 17.5v-6M9.6 13.9 12 11.5l2.4 2.4" />
    </svg>
  );
}

function ClipboardCheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4.5V3h6v1.5" />
      <path d="m9 14 2 2 4-4.5" />
    </svg>
  );
}

function BadgeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <circle cx="8.2" cy="10.6" r="1.9" />
      <path d="M5.4 16.6c.5-1.5 1.5-2.2 2.8-2.2s2.3.7 2.8 2.2" />
      <path d="M14.5 9.5h4M14.5 13h4" />
    </svg>
  );
}

function LockResetIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 9a8 8 0 0 1 13.6-3.4L20 7.5" />
      <path d="M20 3.8v3.7h-3.7" />
      <rect x="7.5" y="11" width="9" height="8" rx="1.8" />
      <path d="M9.8 11V9.4" />
      <circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 6.2C10.2 4.7 7.6 4.2 4 4.5v13.2c3.6-.3 6.2.2 8 1.7 1.8-1.5 4.4-2 8-1.7V4.5c-3.6-.3-6.2.2-8 1.7Z" />
      <path d="M12 6.2v13.2" />
    </svg>
  );
}

const MENU_CEPAT = [
  { label: "Verifikasi Presensi", href: "/admin/verifikasi", warna: "ab-ikon-mint", ikon: <ChecklistIcon /> },
  { label: "Kelola Gaji (2 Minggu)", href: "/admin/gaji", warna: "ab-ikon-peach", ikon: <MoneyIcon /> },
  { label: "Data Guru & Mapel", href: "/admin/data", warna: "ab-ikon-mint", ikon: <GroupsIcon /> },
  { label: "Upload Jadwal PDF", href: "/admin/jadwal", warna: "ab-ikon-pink", ikon: <UploadFileIcon /> },
  { label: "Atur Jadwal", href: "/admin/jadwal-guru", warna: "ab-ikon-mint", ikon: <CalendarClockIcon /> },
  { label: "Panduan", href: "/admin/pengaturan/pedoman", warna: "ab-ikon-mint", ikon: <BookIcon /> },
];

const TINDAKAN = [
  {
    judul: "Presensi Mengajar Ahmad Fauzi",
    sub: "SMA • Matematika (2 JP) • 07:15 WIB",
    href: "/admin/verifikasi",
    warna: "ab-ikon-peach",
    ikon: <ClipboardCheckIcon />,
  },
  {
    judul: "Pengajuan Guru Piket Siti Aminah",
    sub: "SMP • Pengganti Jadwal • 08:00 WIB",
    href: "/admin/verifikasi",
    warna: "ab-ikon-mint",
    ikon: <BadgeIcon />,
  },
  {
    judul: "Permintaan Ubah Kata Sandi",
    sub: "Ustadz Hendra • Guru SMP • 08:30 WIB",
    href: "/admin/data",
    warna: "ab-ikon-pink",
    ikon: <LockResetIcon />,
  },
];

export default function BerandaAdminPage() {
  // Statistik mulai dari keadaan memuat (null) agar angka contoh tidak
  // berkedip sebelum data nyata dibaca dari penyimpanan.
  const [menunggu, setMenunggu] = useState<number | null>(null);
  const [guruAktif, setGuruAktif] = useState<number | null>(null);
  const [pengajuanSandi, setPengajuanSandi] = useState<number | null>(null);

  useEffect(() => {
    setMenunggu(hitungMenungguVerifikasi());
    // Guru Aktif: hanya guru aktif===true, yang terhapus dikeluarkan
    // (gabungGuru menerima daftar tombstone terhapus).
    setGuruAktif(
      gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus()).filter(
        (g) => g.aktif === true,
      ).length,
    );
    // Pengajuan Sandi: dari antrean keamanan nyata (reset + ubah + lupa).
    setPengajuanSandi(bangunAntrean().length);
  }, []);

  return (
    <div className="a-shell">
      <header className="a-header">
        <div className="a-logo">
          <CapIcon />
        </div>
        <div>
          <h1><NamaSekolah /></h1>
          <span className="a-pill a-pill-peach">Admin Sekolah</span>
        </div>
        <div className="ms-wadah">
          <ModeSwitch />
          <NotifBell />
        </div>
      </header>

      <section className="ab-hero" aria-label="Sapaan Admin">
        <div className="ab-hero-teks">
          <p className="ab-hero-kecil">SMP &amp; SMA Iqomatur Risalah</p>
          <h2>Assalamu&apos;alaikum, Admin Sekolah</h2>
          <div className="ab-hero-tanggal">
            <CalendarIcon />
            <span>Senin, 7 Desember 2026</span>
          </div>
        </div>
        <div className="ab-hero-ikon">
          <ShieldIcon />
        </div>
      </section>

      <h3 className="a-judul-seksi">
        Ringkasan Harian
        <span className="a-kanan" style={{ color: "#5b6b66" }}>
          Hari Ini
        </span>
      </h3>
      <div className="ab-stat-grid">
        <Link href="/admin/data" className="ab-stat">
          <div className="ab-stat-atas">
            <span className="ab-ikon-kotak ab-ikon-mint">
              <PersonCheckIcon />
            </span>
          </div>
          <p className="ab-stat-angka">{guruAktif ?? "…"}</p>
          <p className="ab-stat-label">Guru Aktif</p>
        </Link>
        <Link href="/admin/verifikasi" className="ab-stat ab-stat-oranye">
          <div className="ab-stat-atas">
            <span className="ab-ikon-kotak ab-ikon-peach">
              <ClipboardClockIcon />
            </span>
            <span className="ab-stat-titik" />
          </div>
          <p className="ab-stat-angka ab-stat-angka-oranye">{menunggu ?? "…"}</p>
          <p className="ab-stat-label ab-stat-label-oranye">Menunggu Verifikasi</p>
        </Link>
        <Link href="/admin/pengajuan-sandi" className="ab-stat">
          <div className="ab-stat-atas">
            <span className="ab-ikon-kotak ab-ikon-abu">
              <LockResetIcon />
            </span>
          </div>
          <p className="ab-stat-angka ab-stat-angka-gelap">{pengajuanSandi ?? "…"}</p>
          <p className="ab-stat-label">Pengajuan Sandi</p>
        </Link>
      </div>

      <h3 className="a-judul-seksi">Menu Akses Cepat Admin</h3>
      <div className="ab-menu-grid">
        {MENU_CEPAT.map((m) => (
          <Link key={m.href} href={m.href} className="ab-ubin">
            <span className={`ab-ikon-kotak ab-ikon-besar ${m.warna}`}>{m.ikon}</span>
            <span className="ab-ubin-label">{m.label}</span>
          </Link>
        ))}
      </div>
      <Link href="/admin/riwayat" className="ab-ubin ab-ubin-lebar">
        <span className="ab-ikon-kotak ab-ikon-besar ab-ikon-mint">
          <HistoryIcon />
        </span>
        <span className="ab-ubin-teks">
          <span className="ab-ubin-label">Riwayat Semua Guru</span>
          <span className="ab-ubin-sub">Seluruh riwayat presensi per guru</span>
        </span>
      </Link>

      <h3 className="a-judul-seksi">
        Perlu Tindakan Segera
        <Link className="a-kanan" href="/admin/pengajuan" style={{ textDecoration: "none" }}>
          Lihat Semua
        </Link>
      </h3>
      <div className="a-card ab-tindakan">
        {TINDAKAN.map((t) => (
          <div className="ab-baris" key={t.judul}>
            <span className={`ab-ikon-kotak ab-ikon-besar ${t.warna}`}>{t.ikon}</span>
            <div className="ab-baris-teks">
              <p className="ab-baris-judul">{t.judul}</p>
              <p className="ab-baris-sub">{t.sub}</p>
            </div>
            <Link href={t.href} className="a-btn a-btn-outline ab-btn-tinjau">
              Tinjau
            </Link>
          </div>
        ))}
      </div>

      <AdminNav aktif="beranda" />
    </div>
  );
}
