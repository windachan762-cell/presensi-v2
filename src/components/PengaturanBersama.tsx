"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { mintaPopupHasil, popupBerhasil } from "../lib/popup-hasil";
import { kelompokkanSecret } from "../lib/totp";
import {
  ambilSayaServer,
  totpBatalServer,
  totpKonfirmasiServer,
  totpMulaiServer,
  totpNonaktifServer,
} from "../lib/auth-klien";

/* ---------- Ikon bersama ---------- */

export function CloseIcon() {
  return (
    <svg width={22} height={22}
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
    <svg width={38} height={38}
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
    <svg width={22} height={22}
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
    <svg width={22} height={22}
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
    <svg width={22} height={22}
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
    <svg width={22} height={22}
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
    <svg width={22} height={22}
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

export function QrIcon() {
  return (
    <svg width={38} height={38}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <path d="M13.5 13.5h3.4v3.4h-3.4zM17.1 17.1h3.4v3.4h-3.4z" />
    </svg>
  );
}

export function CheckBesarIcon() {
  return (
    <svg width={38} height={38}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

/* ---------- Kotak OTP 6 digit (pola layar masuk, untuk modal) ---------- */

export function KotakOtp({
  nilai,
  onUbah,
  label,
}: {
  nilai: string[];
  onUbah: (n: string[]) => void;
  label: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const ubah = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...nilai];
    next[index] = digit;
    onUbah(next);
    if (digit && index < 5) refs.current[index + 1]?.focus();
  };

  const tombol = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...nilai];
      if (next[index]) {
        next[index] = "";
        onUbah(next);
      } else if (index > 0) {
        next[index - 1] = "";
        onUbah(next);
        refs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const tempel = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < Math.min(6, text.length); i++) next[i] = text[i];
    onUbah(next);
    refs.current[Math.min(5, text.length)]?.focus();
  };

  return (
    <div className="otp-row s-otp-modal" role="group" aria-label={label}>
      {nilai.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="otp-box"
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          onChange={(e) => ubah(i, e.target.value)}
          onKeyDown={(e) => tombol(i, e)}
          onPaste={tempel}
          aria-label={`Digit kode ${i + 1}`}
        />
      ))}
    </div>
  );
}

const KOTAK_KOSONG: string[] = ["", "", "", "", "", ""];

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

/* ---------- Status 2FA bersama (halaman Pengaturan + Keamanan) ----------
   TAHAP B: keadaan 2FA kini milik SERVER (tabel pengguna di Turso).
   Status dibaca dari GET /api/db/auth/saya: "aktif" HANYA bila akun
   punya secret autentikator terkonfirmasi di server — persis
   keadaan yang menuntut kode saat login (aturan final user). Secret
   tidak pernah lagi disimpan peramban. Penyiapan/nonaktif/atur
   ulang semua lewat endpoint server dengan bukti sandi (+ kode
   berjalan untuk atur ulang & nonaktif). */

export type Status2FAAkun = "aktif" | "nonaktif";
export type Modal2FA = "nonaktif" | "daftar" | "atur-ulang" | null;

export function useStatus2FA() {
  const [status, setStatus] = useState<Status2FAAkun>("nonaktif");
  const [perluPenyiapan, setPerluPenyiapan] = useState(false);
  const [disiapkanPada, setDisiapkanPada] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal2FA>(null);

  const segarkan = useCallback(() => {
    void ambilSayaServer().then((saya) => {
      if (!saya) return;
      setStatus(saya.totp.aktif ? "aktif" : "nonaktif");
      setPerluPenyiapan(false);
      setDisiapkanPada(saya.totp.sejak);
    });
  }, []);

  useEffect(() => {
    segarkan();
  }, [segarkan]);

  const aktif = status === "aktif";

  const alihkan = useCallback(() => {
    if (status === "aktif") {
      /* Mematikan 2FA yang benar-benar aktif wajib konfirmasi modal. */
      setModal("nonaktif");
    } else {
      /* Nonaktif: saklar tampil MATI dan menekannya membuka
         penyiapan autentikator (sandi → QR + kode). */
      setModal("daftar");
    }
  }, [status]);

  const bukaDaftar = useCallback(() => setModal("daftar"), []);
  const bukaAturUlang = useCallback(() => setModal("atur-ulang"), []);
  const tutupModal = useCallback(() => setModal(null), []);

  const konfirmasiNonaktif = useCallback(() => {
    /* Penonaktifan sungguhan sudah dilakukan server di dalam modal
       (sandi + kode terverifikasi server); di sini cukup tutup,
       segarkan status, dan beri popup hasil. */
    setModal(null);
    segarkan();
    popupBerhasil(
      "2FA Dinonaktifkan",
      "Autentikasi dua faktor telah dimatikan untuk akun ini. Anda dapat mengaktifkannya lagi kapan saja dari halaman Keamanan.",
    );
  }, [segarkan]);

  const selesaiPenyiapan = useCallback(
    (diaturUlang: boolean) => {
      setModal(null);
      segarkan();
      popupBerhasil(
        diaturUlang
          ? "Autentikator Diatur Ulang"
          : "2FA Aktif — Autentikator Terhubung",
        "Mulai sekarang, kode 6 digit dari aplikasi autentikator Anda wajib dimasukkan setiap kali masuk.",
      );
    },
    [segarkan],
  );

  return {
    status,
    aktif,
    perluPenyiapan,
    disiapkanPada,
    modal,
    setModal,
    alihkan,
    bukaDaftar,
    bukaAturUlang,
    tutupModal,
    konfirmasiNonaktif,
    selesaiPenyiapan,
  };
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
  const [kode, setKode] = useState<string[]>(KOTAK_KOSONG);
  const [mengirim, setMengirim] = useState(false);

  useEffect(() => {
    if (terbuka) {
      setSandi("");
      setTampil(false);
      setError("");
      setKode(KOTAK_KOSONG);
      setMengirim(false);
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

  const kirim = async () => {
    /* Sandi + kode berjalan diverifikasi SERVER (pasangan dua-wajah
       diakui server: sandi wajah mana pun dari orang yang sama
       diterima untuk aksi keamanan). */
    if (mengirim) return;
    setMengirim(true);
    const hasil = await totpNonaktifServer(sandi, kode.join(""));
    setMengirim(false);
    if (!hasil.ok) {
      setError(hasil.pesan ?? "Penonaktifan gagal. Coba lagi.");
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

        <label className="s-field-label" style={{ marginTop: 18 }}>
          Kode 6 Digit dari Aplikasi Autentikator
        </label>
        <KotakOtp
          nilai={kode}
          onUbah={(n) => {
            setKode(n);
            setError("");
          }}
          label="Kode autentikator untuk menonaktifkan 2FA"
        />
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="button"
          className="s-btn-green"
          onClick={() => void kirim()}
          disabled={mengirim}
        >
          {mengirim ? "Memverifikasi…" : "Nonaktifkan 2FA"}
        </button>
        <button type="button" className="s-btn-ghost" onClick={onBatal}>
          Batal
        </button>
      </div>
    </div>
  );
}

/* ---------- Modal Pendaftaran / Atur Ulang Autentikator (TOTP) ----------
   Alur server: 0) bukti diri (sandi; + kode berjalan untuk atur
   ulang) → server menerbitkan secret calon, 1) pindai kode QR
   otpauth:// (atau kunci manual Base32), 2) kode 6 digit pertama →
   server mengaktifkan + menerbitkan kode pemulihan (tampil sekali
   di fase selesai). "Nanti Saja" membatalkan di server TANPA
   mengaktifkan: secret calon dibuang, status tidak berubah. */

type FaseDaftar = "verifikasi" | "qr" | "kode" | "selesai";
const MAKS_PERCOBAAN_DAFTAR = 5;

export function ModalDaftar2FA({
  terbuka,
  mode,
  onBatal,
  onSelesai,
}: {
  terbuka: boolean;
  mode: "daftar" | "atur-ulang";
  onBatal: () => void;
  onSelesai: (diaturUlang: boolean) => void;
}) {
  const router = useRouter();
  const [fase, setFase] = useState<FaseDaftar>("verifikasi");
  const [secret, setSecret] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [kode, setKode] = useState<string[]>(KOTAK_KOSONG);
  const [kodeLama, setKodeLama] = useState<string[]>(KOTAK_KOSONG);
  const [sandi, setSandi] = useState("");
  const [tampilSandi, setTampilSandi] = useState(false);
  const [error, setError] = useState("");
  const [sisaPercobaan, setSisaPercobaan] = useState(MAKS_PERCOBAAN_DAFTAR);
  const [tersalin, setTersalin] = useState(false);
  const [mengirim, setMengirim] = useState(false);
  const [kodePemulihanBaru, setKodePemulihanBaru] = useState<string[]>([]);
  /* Penanda apakah secret calon sudah dibuat server pada sesi modal
     ini (agar pembatalan tahu harus membatalkannya di server). */
  const tertundaDibuat = useRef(false);

  useEffect(() => {
    if (!terbuka) return;
    setError("");
    setKode(KOTAK_KOSONG);
    setKodeLama(KOTAK_KOSONG);
    setSandi("");
    setTampilSandi(false);
    setSisaPercobaan(MAKS_PERCOBAAN_DAFTAR);
    setTersalin(false);
    setMengirim(false);
    setKodePemulihanBaru([]);
    setSecret("");
    setQrUrl("");
    tertundaDibuat.current = false;
    setFase("verifikasi");
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [terbuka, mode]);

  const batal = useCallback(() => {
    if (tertundaDibuat.current) {
      void totpBatalServer();
      tertundaDibuat.current = false;
    }
    onBatal();
  }, [onBatal]);

  useEffect(() => {
    if (!terbuka) return;
    const dengar = (e: KeyboardEvent) => {
      if (e.key === "Escape") batal();
    };
    window.addEventListener("keydown", dengar);
    return () => window.removeEventListener("keydown", dengar);
  }, [terbuka, batal]);

  if (!terbuka) return null;

  const verifikasiDiri = async () => {
    if (mengirim) return;
    setMengirim(true);
    const hasil = await totpMulaiServer({
      sandi,
      kodeLama: mode === "atur-ulang" ? kodeLama.join("") : undefined,
    });
    setMengirim(false);
    if (!hasil.ok || !hasil.secret || !hasil.uri) {
      setError(hasil.pesan ?? "Verifikasi gagal. Coba lagi.");
      return;
    }
    tertundaDibuat.current = true;
    setSecret(hasil.secret);
    setQrUrl("");
    QRCode.toDataURL(hasil.uri, {
      width: 232,
      margin: 1,
      errorCorrectionLevel: "M",
    })
      .then((url) => setQrUrl(url))
      .catch(() => setQrUrl(""));
    setError("");
    setFase("qr");
  };

  const konfirmasiKode = async () => {
    const kodeStr = kode.join("");
    if (kodeStr.length < 6) {
      setError("Masukkan 6 digit kode dari aplikasi autentikator.");
      return;
    }
    if (mengirim) return;
    setMengirim(true);
    const hasil = await totpKonfirmasiServer(kodeStr);
    setMengirim(false);
    if (hasil.ok) {
      tertundaDibuat.current = false;
      setKodePemulihanBaru(hasil.kodePemulihan ?? []);
      setError("");
      setFase("selesai");
      return;
    }
    const sisa = sisaPercobaan - 1;
    setSisaPercobaan(sisa);
    setKode(KOTAK_KOSONG);
    if (sisa <= 0) {
      void totpBatalServer();
      tertundaDibuat.current = false;
      onBatal();
      mintaPopupHasil({
        sukses: false,
        judul:
          mode === "atur-ulang"
            ? "Atur Ulang Autentikator Gagal"
            : "Penyiapan 2FA Gagal",
        pesan:
          "Terlalu banyak kode yang salah (5 kali), penyiapan dibatalkan. Pastikan jam perangkat Anda tepat dan masukkan kode terbaru dari aplikasi autentikator.",
      });
      return;
    }
    setError(
      hasil.pesan
        ? `${hasil.pesan} Sisa percobaan: ${sisa}.`
        : `Kode salah, coba lagi. Sisa percobaan: ${sisa}.`,
    );
  };

  const selesaiKlik = (keKodeCadangan: boolean) => {
    onSelesai(mode === "atur-ulang");
    if (keKodeCadangan) router.push("/pengaturan/kode-cadangan");
  };

  const salinKunci = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setTersalin(true);
      window.setTimeout(() => setTersalin(false), 2000);
    } catch {
      setError("Kunci tidak dapat disalin otomatis — salin manual teks di atas.");
    }
  };

  const judul =
    fase === "selesai"
      ? mode === "atur-ulang"
        ? "Autentikator Berhasil Diatur Ulang"
        : "Autentikator Terhubung"
      : mode === "atur-ulang"
        ? "Atur Ulang Autentikator"
        : "Siapkan Aplikasi Autentikator";

  return (
    <div className="s-modal-backdrop" onClick={batal} role="presentation">
      <div
        className="s-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="s-daftar-judul"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="s-modal-x"
          aria-label="Tutup"
          onClick={batal}
        >
          <CloseIcon />
        </button>

        <span
          className={`s-modal-ikon${fase === "selesai" ? " s-modal-ikon-sukses" : ""}`}
        >
          {fase === "selesai" ? <CheckBesarIcon /> : <QrIcon />}
        </span>
        <h2 className="s-modal-title" id="s-daftar-judul">
          {judul}
        </h2>

        {fase === "verifikasi" ? (
          <>
            <p className="s-modal-text">
              {mode === "atur-ulang"
                ? "Untuk mengatur ulang autentikator, buktikan dulu bahwa ini benar Anda: masukkan kata sandi dan kode autentikator yang sedang berjalan."
                : "Untuk menyiapkan autentikator, buktikan dulu bahwa ini benar Anda: masukkan kata sandi akun Anda."}
            </p>
            <label className="s-field-label" htmlFor="s-ulang-sandi">
              Kata Sandi Saat Ini
            </label>
            <div className="s-field">
              <LockIcon />
              <input
                id="s-ulang-sandi"
                type={tampilSandi ? "text" : "password"}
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
                aria-label={
                  tampilSandi
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                onClick={() => setTampilSandi((v) => !v)}
              >
                <EyeIcon terbuka={tampilSandi} />
              </button>
            </div>
            {mode === "atur-ulang" ? (
              <>
                <label className="s-field-label" style={{ marginTop: 18 }}>
                  Kode 6 Digit dari Aplikasi Autentikator
                </label>
                <KotakOtp
                  nilai={kodeLama}
                  onUbah={(n) => {
                    setKodeLama(n);
                    setError("");
                  }}
                  label="Kode autentikator saat ini"
                />
              </>
            ) : null}
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="button"
              className="s-btn-green"
              onClick={() => void verifikasiDiri()}
              disabled={mengirim}
            >
              {mengirim ? "Memverifikasi…" : "Verifikasi & Lanjutkan"}
            </button>
            <button type="button" className="s-btn-ghost" onClick={batal}>
              Batal
            </button>
          </>
        ) : null}

        {fase === "qr" ? (
          <>
            <p className="s-langkah-teks">Langkah 1 dari 2 — Pindai Kode QR</p>
            <p className="s-modal-text">
              Buka aplikasi autentikator (Google Authenticator, Authy, atau
              Microsoft Authenticator), pilih tambah akun, lalu pindai kode
              QR ini.
            </p>
            <div className="s-qr-box">
              {qrUrl ? (
                <img
                  className="s-qr-img"
                  src={qrUrl}
                  alt="Kode QR penyiapan autentikator 2FA"
                  width={232}
                  height={232}
                />
              ) : (
                <p className="s-qr-muat">Menyiapkan kode QR…</p>
              )}
            </div>
            <p className="s-kunci-label">
              Tidak bisa memindai? Masukkan kunci ini secara manual:
            </p>
            <div className="s-kunci-baris">
              <code className="s-kunci-manual">{kelompokkanSecret(secret)}</code>
              <button
                type="button"
                className="s-btn-salin"
                onClick={salinKunci}
              >
                {tersalin ? "Tersalin ✓" : "Salin"}
              </button>
            </div>
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="button"
              className="s-btn-green"
              onClick={() => {
                setError("");
                setKode(KOTAK_KOSONG);
                setFase("kode");
              }}
            >
              Lanjutkan
            </button>
            <button type="button" className="s-btn-ghost" onClick={batal}>
              Nanti Saja
            </button>
          </>
        ) : null}

        {fase === "kode" ? (
          <>
            <p className="s-langkah-teks">
              Langkah 2 dari 2 — Masukkan Kode dari Aplikasi
            </p>
            <p className="s-modal-text">
              Masukkan 6 digit kode yang tampil di aplikasi autentikator
              untuk akun ini. Kode berubah setiap 30 detik.
            </p>
            <KotakOtp
              nilai={kode}
              onUbah={(n) => {
                setKode(n);
                setError("");
              }}
              label="Kode pertama dari aplikasi autentikator"
            />
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="button"
              className="s-btn-green"
              onClick={() => void konfirmasiKode()}
              disabled={mengirim}
            >
              {mengirim
                ? "Memverifikasi…"
                : mode === "atur-ulang"
                  ? "Konfirmasi & Atur Ulang"
                  : "Konfirmasi & Aktifkan"}
            </button>
            <button
              type="button"
              className="s-btn-ghost"
              onClick={() => {
                setError("");
                setFase("qr");
              }}
            >
              Kembali ke Kode QR
            </button>
            <button type="button" className="s-btn-ghost" onClick={batal}>
              Nanti Saja
            </button>
          </>
        ) : null}

        {fase === "selesai" ? (
          <>
            <p className="s-modal-text">
              2FA kini aktif sungguhan: setiap masuk, Anda akan diminta
              kode 6 digit dari aplikasi autentikator. Simpan kode
              pemulihan di bawah ini — kode ini hanya tampil sekali —
              agar tetap bisa masuk bila ponsel hilang atau aplikasi
              terhapus.
            </p>
            {kodePemulihanBaru.length > 0 ? (
              <div className="s-kode-grid">
                {kodePemulihanBaru.map((k) => (
                  <div key={k} className="s-kode-box">
                    <p className="s-kode-teks">{k}</p>
                  </div>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              className="s-btn-green"
              onClick={() => selesaiKlik(true)}
            >
              Lihat Kode Cadangan
            </button>
            <button
              type="button"
              className="s-btn-ghost"
              onClick={() => selesaiKlik(false)}
            >
              Selesai
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
