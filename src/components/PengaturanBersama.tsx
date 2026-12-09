"use client";

import { useCallback, useEffect, useState } from "react";
import { verifikasiSandiBerjalan } from "../lib/dummy";
import { bacaStatus2FA, simpanStatus2FA } from "../lib/pengaturan";

/* ---------- Ikon bersama ---------- */

export function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function ShieldWarnIcon() {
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
      <path d="M12 3.2 5 5.8v5.4c0 4.5 3 7.6 7 9.3 4-1.7 7-4.8 7-9.3V5.8L12 3.2Z" />
      <path d="M12 8.2v4" strokeWidth="2.2" />
      <path d="M12 15.4h.01" strokeWidth="2.6" />
    </svg>
  );
}

export function LockIcon() {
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
      <rect x="5" y="10.6" width="14" height="9.6" rx="2" />
      <path d="M8 10.6V7.8a4 4 0 0 1 8 0v2.8" />
      <path d="M12 14.8v1.8" strokeWidth="2.2" />
    </svg>
  );
}

export function EyeIcon({ terbuka }: { terbuka: boolean }) {
  return terbuka ? (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 12S6 5.6 12 5.6 21.5 12 21.5 12 18 18.4 12 18.4 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 4l16 16" />
      <path d="M10.6 6.1A9.4 9.4 0 0 1 12 6c6 0 9.5 6 9.5 6a17.6 17.6 0 0 1-2.7 3.4M6.3 8.5A16.9 16.9 0 0 0 2.5 12s3.5 6 9.5 6c1.2 0 2.3-.2 3.3-.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

export function IdCardSmallIcon() {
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
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 15.5v-.9c0-1.2 1-2 2.4-2s2.4.8 2.4 2v.9" />
      <circle cx="9.4" cy="9.8" r="1.4" />
      <path d="M15.5 9.5H18M15.5 12.5H18" />
    </svg>
  );
}

/* ---------- Kepala subhalaman (panah kembali + judul tengah) ---------- */

export function ArrowLeftIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

export function SubHeader({
  judul,
  sub,
  kanan,
  onKembali,
}: {
  judul: string;
  sub?: string;
  kanan?: React.ReactNode;
  onKembali: () => void;
}) {
  return (
    <header className="s-subheader">
      <button
        type="button"
        className="s-back-btn"
        aria-label="Kembali"
        onClick={onKembali}
      >
        <ArrowLeftIcon />
      </button>
      <div className="s-subheader-text">
        <h1 className="s-subheader-title">{judul}</h1>
        {sub ? <p className="s-subheader-sub">{sub}</p> : null}
      </div>
      <div className="s-subheader-kanan">{kanan}</div>
    </header>
  );
}

/* ---------- Saklar ---------- */

export function Saklar({
  aktif,
  onKlik,
  label,
}: {
  aktif: boolean;
  onKlik: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={aktif}
      aria-label={label}
      className={`s-switch${aktif ? " s-switch-on" : ""}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onKlik();
      }}
    >
      <span className="s-switch-knob" aria-hidden="true" />
    </button>
  );
}

/* ---------- Status 2FA bersama (halaman Pengaturan + Keamanan) ---------- */

export function useStatus2FA() {
  const [aktif, setAktif] = useState(true);
  const [modalTerbuka, setModalTerbuka] = useState(false);

  useEffect(() => {
    setAktif(bacaStatus2FA());
  }, []);

  const alihkan = useCallback(() => {
    if (aktif) {
      /* Mematikan wajib konfirmasi kata sandi lewat modal. */
      setModalTerbuka(true);
    } else {
      /* Menyalakan langsung aktif tanpa modal. */
      simpanStatus2FA(true);
      setAktif(true);
    }
  }, [aktif]);

  const konfirmasiNonaktif = useCallback(() => {
    simpanStatus2FA(false);
    setAktif(false);
    setModalTerbuka(false);
  }, []);

  return { aktif, modalTerbuka, setModalTerbuka, alihkan, konfirmasiNonaktif };
}

/* ---------- Modal Nonaktifkan 2FA ---------- */

export function ModalNonaktif2FA({
  terbuka,
  onBatal,
  onKonfirmasi,
}: {
  terbuka: boolean;
  onBatal: () => void;
  onKonfirmasi: () => void;
}) {
  const [sandi, setSandi] = useState("");
  const [tampil, setTampil] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (terbuka) {
      setSandi("");
      setTampil(false);
      setError("");
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [terbuka]);

  useEffect(() => {
    if (!terbuka) return;
    const dengar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBatal();
    };
    window.addEventListener("keydown", dengar);
    return () => window.removeEventListener("keydown", dengar);
  }, [terbuka, onBatal]);

  if (!terbuka) return null;

  const kirim = () => {
    /* Verifikasi memakai kredensial EFEKTIF akun yang sedang masuk
       (resolusi yang sama seperti login), sadar pasangan dua-wajah:
       status 2FA adalah satu saklar bersama milik orang yang sama,
       jadi sandi admin yang benar TIDAK lagi ditolak saat pemilik
       menonaktifkan 2FA dari mode guru (bug Bagian C1). */
    if (!verifikasiSandiBerjalan(sandi, true)) {
      setError("Kata sandi salah.");
      return;
    }
    onKonfirmasi();
  };

  return (
    <div
      className="s-modal-backdrop"
      onClick={onBatal}
      role="presentation"
    >
      <div
        className="s-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="s-modal-judul"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="s-modal-x" aria-label="Tutup" onClick={onBatal}>
          <CloseIcon />
        </button>
        <span className="s-modal-ikon">
          <ShieldWarnIcon />
        </span>
        <h2 className="s-modal-title" id="s-modal-judul">
          Nonaktifkan Autentikasi 2FA?
        </h2>
        <p className="s-modal-text">
          Untuk keamanan data presensi dan slip honor, masukkan kata sandi
          akun Anda untuk mengonfirmasi penonaktifan 2FA.
        </p>

        <label className="s-field-label" htmlFor="s-modal-sandi">
          Kata Sandi Saat Ini
        </label>
        <div className="s-field">
          <LockIcon />
          <input
            id="s-modal-sandi"
            type={tampil ? "text" : "password"}
            value={sandi}
            onChange={(e) => {
              setSandi(e.target.value);
              setError("");
            }}
            placeholder="Masukkan kata sandi Anda"
            autoComplete="current-password"
          />
          <button
            type="button"
            className="s-eye-btn"
            aria-label={tampil ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            onClick={() => setTampil((v) => !v)}
          >
            <EyeIcon terbuka={tampil} />
          </button>
        </div>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <button type="button" className="s-btn-danger" onClick={kirim}>
          <IdCardSmallIcon />
          Konfirmasi &amp; Nonaktifkan
        </button>
        <button type="button" className="s-btn-ghost" onClick={onBatal}>
          Batal
        </button>
      </div>
    </div>
  );
}
