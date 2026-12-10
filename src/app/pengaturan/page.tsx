"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ModalDaftar2FA,
  ModalNonaktif2FA,
  Saklar,
  useStatus2FA,
} from "../../components/PengaturanBersama";
import { useProfilAkun } from "../../lib/profil-akun";
import BarisIdentitasGuru from "../../components/BarisIdentitasGuru";
import JamWib from "../../components/JamWib";
import LogoSekolah from "../../components/LogoSekolah";
import AvatarAkun from "../../components/AvatarAkun";
import { akhiriSesiLogin, bacaTokenSesi } from "../../lib/sesi-login";
import { keluarDariServer } from "../../lib/auth-klien";
import ModeSwitch from "../../components/ModeSwitch";
import NotifBell from "../../components/NotifBell";

/* ---------- Ikon ---------- */

function CapIcon({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
      <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
      <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c.8-3.4 3.4-5 7-5s6.2 1.6 7 5" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2 5 5.8v5.4c0 4.5 3 7.6 7 9.3 4-1.7 7-4.8 7-9.3V5.8L12 3.2Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </svg>
  );
}

function DeviceIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="7" y="2.8" width="10" height="18.4" rx="2" />
      <path d="M10.8 18.6h2.4" />
    </svg>
  );
}

function BellRingIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 9.5a6 6 0 1 0-12 0c0 5-2.2 6.2-2.2 6.2h16.4S18 14.5 18 9.5" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
      <path d="M4.5 3.5a8 8 0 0 0-1.6 3M19.5 3.5a8 8 0 0 1 1.6 3" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.8" />
      <path d="M9.6 9.4A2.5 2.5 0 0 1 12 7.8c1.4 0 2.5 1 2.5 2.2 0 1.7-2.4 2-2.4 3.4" />
      <path d="M12 16.9h.01" strokeWidth="2.6" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M3.5 12h11" />
      <path d="m11 7.5 4.5 4.5L11 16.5" />
    </svg>
  );
}

function PenIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" />
    </svg>
  );
}

function ChecklistIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3.4" width="16" height="17.2" rx="2" />
      <path d="m8.2 12.4 2.4 2.4 4.6-5" />
      <path d="M8.4 6.8h7.2" strokeWidth="1.6" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.6 12a8.4 8.4 0 1 1 2.5 6" />
      <path d="M3.4 12.2 3.2 7.6M3.4 12.2l4.4.4" />
      <path d="M12 8v4.2l3 1.8" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4 11 8-7 8 7" />
      <path d="M6.5 9.5V20h11V9.5" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 3.2h13V21l-2.2-1.5L14.1 21l-2.1-1.5L9.9 21l-2.2-1.5L5.5 21V3.2Z" />
      <path d="M8.8 8h6.4M8.8 11.6h6.4" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.23.6.86 1 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09c-.65 0-1.28.4-1.51 1Z" />
    </svg>
  );
}

/* ---------- Halaman ---------- */

export default function PengaturanPage() {
  const router = useRouter();
  const {
    status,
    perluPenyiapan,
    modal,
    tutupModal,
    alihkan,
    konfirmasiNonaktif,
    selesaiPenyiapan,
  } = useStatus2FA();
  const profil = useProfilAkun();
  const [modalKeluar, setModalKeluar] = useState(false);
  const [sedangKeluar, setSedangKeluar] = useState(false);

  useEffect(() => {
    if (!sedangKeluar) return;
    const t = window.setTimeout(() => {
      // Akhiri sesi resmi: cabut sesi di server (Tahap B) +
      // bersihkan sesi lokal.
      const tokenKeluar = bacaTokenSesi();
      if (tokenKeluar) void keluarDariServer(tokenKeluar);
      akhiriSesiLogin("keluar");
      router.push("/");
    }, 900);
    return () => window.clearTimeout(t);
  }, [sedangKeluar, router]);

  if (sedangKeluar) {
    return (
      <main
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 100,
          background: "#f6f8f7",
          display: "grid",
          placeItems: "center",
          color: "#0a5f45",
          fontWeight: 700,
          fontSize: "clamp(17px, 5vw, 21px)",
        }}
        role="status"
      >
        Sedang keluar…
      </main>
    );
  }

  return (
    <main className="s-page">
      <header className="b-header">
        <div className="b-header-inner">
          <div className="b-brand">
            <span className="b-brand-box">
              <LogoSekolah>
                <CapIcon />
              </LogoSekolah>
            </span>
            <span className="s-header-title">Pengaturan</span>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </div>
      </header>

      <div className="s-content">
        <section className="s-profile-card">
          <AvatarAkun
            foto={profil.siap ? profil.foto : null}
            inisial={profil.siap ? profil.inisial : "…"}
            nama={profil.nama}
            kelasImg="s-avatar-img"
            kelasInisial="s-avatar"
          />
          <div className="s-profile-text">
            <h1 className="s-profile-name">
              {profil.siap ? profil.nama : "Memuat…"}
            </h1>
            <p className="s-profile-nip">
              NIP: {profil.siap ? (profil.nip ?? "—") : "—"}
            </p>
            <BarisIdentitasGuru profil={profil} />
            <div className="s-profile-jam">
              <JamWib />
            </div>
          </div>
        </section>

        <section className="s-menu-card">
          <Link href="/pengaturan/informasi" className="s-menu-row">
            <span className="s-menu-box">
              <PersonIcon />
            </span>
            <span className="s-menu-label">Informasi Pribadi &amp; Mata Pelajaran</span>
            <span className="s-menu-kanan">
              <ChevronIcon />
            </span>
          </Link>

          <div
            className="s-menu-row s-menu-row-btn"
            role="link"
            tabIndex={0}
            onClick={() => router.push("/pengaturan/keamanan")}
            onKeyDown={(e) => {
              if (e.key === "Enter") router.push("/pengaturan/keamanan");
            }}
          >
            <span className="s-menu-box">
              <ShieldIcon />
            </span>
            <span className="s-menu-label">
              Keamanan Akun &amp; Verifikasi 2FA
              <span className={`s-menu-sub${status === "nonaktif" ? " s-menu-sub-off" : ""}`}>
                {status === "aktif"
                  ? "Aktif"
                  : perluPenyiapan
                    ? "Nonaktif · Penyiapan belum selesai"
                    : "Nonaktif"}
              </span>
            </span>
            <span className="s-menu-kanan">
              <Saklar aktif={status === "aktif"} onKlik={alihkan} label="Autentikasi Dua Faktor (2FA)" />
            </span>
          </div>

          <Link
            href="/pengaturan/keamanan#riwayat-perangkat"
            className="s-menu-row"
          >
            <span className="s-menu-box">
              <DeviceIcon />
            </span>
            <span className="s-menu-label">
              Riwayat Perangkat
              <span className="s-menu-sub-netral">
                Perangkat &amp; waktu masuk terakhir akun Anda
              </span>
            </span>
            <span className="s-menu-kanan">
              <ChevronIcon />
            </span>
          </Link>

          <Link href="/pengaturan/notifikasi" className="s-menu-row">
            <span className="s-menu-box">
              <BellRingIcon />
            </span>
            <span className="s-menu-label">
              Notifikasi
              <span className="s-menu-sub-netral">
                Aktif/nonaktif per kategori untuk akun Anda
              </span>
            </span>
            <span className="s-menu-kanan">
              <ChevronIcon />
            </span>
          </Link>

          <Link href="/pengaturan/bantuan" className="s-menu-row">
            <span className="s-menu-box">
              <HelpIcon />
            </span>
            <span className="s-menu-label">Bantuan &amp; Panduan Aplikasi</span>
            <span className="s-menu-kanan">
              <ChevronIcon />
            </span>
          </Link>

          <Link href="/pengaturan/ttd" className="s-menu-row">
            <span className="s-menu-box">
              <PenIcon />
            </span>
            <span className="s-menu-label">TTD Digital</span>
            <span className="s-menu-kanan">
              <ChevronIcon />
            </span>
          </Link>
        </section>

        <button
          type="button"
          className="s-logout-btn"
          style={{ width: "100%", border: "none", cursor: "pointer", font: "inherit" }}
          onClick={() => setModalKeluar(true)}
        >
          <LogoutIcon />
          Keluar Akun
        </button>
      </div>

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
          <Link href="/honor" className="b-nav-item">
            <ReceiptIcon />
            <span>Honor</span>
          </Link>
          <span className="b-nav-item b-nav-active" aria-current="page">
            <span className="s-nav-pill">
              <GearIcon />
              <span>Pengaturan</span>
            </span>
          </span>
        </div>
      </nav>

      <ModalNonaktif2FA
        terbuka={modal === "nonaktif"}
        onBatal={tutupModal}
        onKonfirmasi={konfirmasiNonaktif}
      />
      <ModalDaftar2FA
        terbuka={modal === "daftar" || modal === "atur-ulang"}
        mode={modal === "atur-ulang" ? "atur-ulang" : "daftar"}
        onBatal={tutupModal}
        onSelesai={selesaiPenyiapan}
      />

      {modalKeluar && (
        <div
          className="s-modal-backdrop"
          onClick={() => setModalKeluar(false)}
          role="presentation"
        >
          <div
            className="s-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="keluar-judul"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="s-modal-title" id="keluar-judul" style={{ marginTop: 0 }}>
              Keluar dari akun?
            </h2>
            <p className="s-modal-text">
              Anda akan keluar dari akun guru ini dan kembali ke halaman
              masuk. Sesi di perangkat ini akan diakhiri.
            </p>
            <button
              type="button"
              className="s-btn-danger"
              onClick={() => {
                setModalKeluar(false);
                setSedangKeluar(true);
              }}
            >
              Ya, Keluar
            </button>
            <button
              type="button"
              className="s-btn-ghost"
              onClick={() => setModalKeluar(false)}
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
