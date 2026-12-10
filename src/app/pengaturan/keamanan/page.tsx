"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ModalDaftar2FA,
  ModalNonaktif2FA,
  Saklar,
  SubHeader,
  useStatus2FA,
} from "../../../components/PengaturanBersama";
import RiwayatLogin from "../../../components/RiwayatLogin";
import { emailSesiServer } from "../../../lib/akun-server";
import {
  AKUN_DUMMY,
  akunLoginAktif,
  bacaSandiDiubahPada,
} from "../../../lib/dummy";
import {
  bacaRiwayatLogin,
  MAKS_TAMPIL_RIWAYAT_LOGIN,
  type EntriRiwayatLogin,
} from "../../../lib/riwayat-login";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";

function ShieldCheckIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2 5 5.8v5.4c0 4.5 3 7.6 7 9.3 4-1.7 7-4.8 7-9.3V5.8L12 3.2Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </svg>
  );
}

function PhoneLockIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6.5" y="2.8" width="11" height="18.4" rx="2" />
      <rect x="9.6" y="10" width="4.8" height="4.2" rx="1" />
      <path d="M10.8 10V8.6a1.2 1.2 0 0 1 2.4 0V10" />
      <path d="M12 12.2v.8" strokeWidth="2" />
      <path d="M10.5 18.6h3" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="14.5" r="4.5" />
      <path d="m11.2 11.3 8.3-8.3" />
      <path d="M16.5 6.5l3 3M13.8 9.2l2.4 2.4" />
    </svg>
  );
}

function PasswordIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.8" />
      <path d="M14.8 9.2a3.4 3.4 0 1 0 .8 3.2" />
      <path d="M12 12.6v2.4" strokeWidth="2.1" />
      <path d="M15.6 12.4l2-2" />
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

function InfoIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 11v5" strokeWidth="2.1" />
      <path d="M12 7.6h.01" strokeWidth="2.6" />
    </svg>
  );
}

export default function KeamananPage() {
  const router = useRouter();
  const {
    status,
    perluPenyiapan,
    disiapkanPada,
    modal,
    tutupModal,
    alihkan,
    bukaDaftar,
    bukaAturUlang,
    konfirmasiNonaktif,
    selesaiPenyiapan,
  } = useStatus2FA();
  const [riwayatSaya, setRiwayatSaya] = useState<EntriRiwayatLogin[]>([]);
  /* F8: teks "terakhir diubah" sandi diturunkan dari CATATAN perubahan
     nyata akun ini; tanpa catatan → teks netral, bukan klaim karangan
     seperti "3 bulan lalu" untuk akun yang baru berumur menit. */
  const [sandiDiubahLabel, setSandiDiubahLabel] = useState(
    "Belum ada catatan perubahan",
  );

  useEffect(() => {
    // Riwayat Perangkat milik akun sesi aktif. Dibaca ulang sesudah
    // tarikan server selesai (EVENT_SINKRON_SERVER) — tanpa ini
    // kartu bisa tampil kosong padahal catatan ada di server.
    const segarkanRiwayat = () => {
      let email: string = AKUN_DUMMY.email;
      const emailSnap = emailSesiServer();
      if (emailSnap) email = emailSnap;
      setRiwayatSaya(bacaRiwayatLogin(email, MAKS_TAMPIL_RIWAYAT_LOGIN));
    };
    segarkanRiwayat();
    window.addEventListener(EVENT_SINKRON_SERVER, segarkanRiwayat);
    const email = emailSesiServer() ?? AKUN_DUMMY.email;
    /* Catatan override dikunci oleh email ASLI akun (sebelum ganti). */
    const diubahPada = bacaSandiDiubahPada(
      akunLoginAktif()?.emailAsli ?? email,
    );
    if (diubahPada) {
      const tanggal = new Date(diubahPada);
      if (!Number.isNaN(tanggal.getTime())) {
        setSandiDiubahLabel(
          `Terakhir diubah ${new Intl.DateTimeFormat("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }).format(tanggal)}`,
        );
      }
    }
    return () =>
      window.removeEventListener(EVENT_SINKRON_SERVER, segarkanRiwayat);
  }, []);

  /* Tiba dari menu Riwayat Perangkat: gulir ke kartunya. */
  useEffect(() => {
    if (window.location.hash === "#riwayat-perangkat") {
      const t = window.setTimeout(() => {
        document
          .getElementById("riwayat-perangkat")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
      return () => window.clearTimeout(t);
    }
  }, []);

  return (
    <main className="s-page s-page-sub">
      <SubHeader
        judul="Keamanan Akun & 2FA"
        onKembali={() => router.back()}
        kanan={
          <span className="s-header-shield">
            <ShieldCheckIcon />
          </span>
        }
      />

      <div className="s-content">
        <section className="s-card">
          <div className="s-2fa-head">
            <span className="s-menu-box s-menu-box-besar" aria-hidden="true">
              <ShieldCheckIcon />
            </span>
            <div className="s-2fa-text">
              <h2 className="s-2fa-title">Autentikasi Dua Faktor (2FA)</h2>
              <span
                className={`s-status-pill${
                  status === "nonaktif" ? " s-status-pill-off" : ""
                }`}
              >
                {status === "aktif" ? "Aktif" : "Nonaktif"}
              </span>
            </div>
            <Saklar aktif={status === "aktif"} onKlik={alihkan} label="Autentikasi Dua Faktor (2FA)" />
          </div>
          {status === "aktif" ? (
            <>
              <p className="s-2fa-desc">
                Autentikator terhubung
                {disiapkanPada
                  ? ` sejak ${new Intl.DateTimeFormat("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }).format(new Date(disiapkanPada))}`
                  : ""}
                . Kode 6 digit dari aplikasi autentikator wajib dimasukkan
                setiap kali masuk.
              </p>
              <button
                type="button"
                className="s-btn-outline s-btn-2fa-aksi"
                onClick={bukaAturUlang}
              >
                Atur Ulang Autentikator
              </button>
            </>
          ) : perluPenyiapan ? (
            <>
              <p className="s-2fa-desc">
                2FA akun ini <strong>tidak aktif</strong>: penyiapan
                aplikasi autentikator belum pernah selesai, jadi saat
                ini Anda masuk hanya dengan kata sandi — tanpa kode
                verifikasi. Selesaikan penyiapan sekarang agar 2FA
                benar-benar aktif dan kode wajib dimasukkan setiap
                kali masuk.
              </p>
              <button
                type="button"
                className="s-btn-green s-btn-2fa-aksi"
                onClick={bukaDaftar}
              >
                Siapkan Autentikator
              </button>
            </>
          ) : (
            <p className="s-2fa-desc">
              Lindungi akun dan data slip gaji Anda dengan kode verifikasi
              tambahan saat masuk. Menyalakan saklar akan membuka penyiapan
              kode QR untuk aplikasi autentikator Anda.
            </p>
          )}
        </section>

        <h2 className="s-label-seksi">METODE VERIFIKASI</h2>
        <section className="s-card s-card-terpilih">
          <span className="s-menu-box">
            <PhoneLockIcon />
          </span>
          <div className="s-data-text">
            <p className="s-metode-title">Aplikasi Autentikator</p>
            <span className="s-pill-peach s-pill-kecil">Direkomendasikan</span>
            <p className="s-data-note">
              Kode OTP 6 digit dari Google Authenticator atau Authy
            </p>
          </div>
          <span className="s-radio-on" aria-hidden="true">
            <span className="s-radio-dot" />
          </span>
        </section>

        <h2 className="s-label-seksi">PEMULIHAN &amp; KEAMANAN</h2>
        <section className="s-menu-card">
          <Link href="/pengaturan/kode-cadangan" className="s-menu-row">
            <span className="s-menu-box">
              <KeyIcon />
            </span>
            <span className="s-menu-label">
              Kode Cadangan (Backup Codes)
              <span className="s-menu-sub-netral">
                8 kode darurat tersisa untuk akses darurat
              </span>
            </span>
            <span className="s-menu-kanan">
              <ChevronIcon />
            </span>
          </Link>
          <Link href="/pengaturan/ubah-sandi" className="s-menu-row">
            <span className="s-menu-box s-menu-box-abu">
              <PasswordIcon />
            </span>
            <span className="s-menu-label">
              Ubah Kata Sandi
              <span className="s-menu-sub-netral">{sandiDiubahLabel}</span>
            </span>
            <span className="s-menu-kanan">
              <ChevronIcon />
            </span>
          </Link>
        </section>

        <h2 className="s-label-seksi" id="riwayat-perangkat">
          RIWAYAT PERANGKAT
        </h2>
        <section className="s-card" aria-label="Riwayat Perangkat">
          <RiwayatLogin
            entri={riwayatSaya}
            teksKosong="Belum ada riwayat login tercatat pada perangkat ini. Riwayat akan muncul setelah Anda masuk berikutnya."
          />
        </section>
        <p className="s-data-note" style={{ marginTop: 10 }}>
          Menampilkan maksimal 5 catatan terakhir, disimpan selama 60 hari.
          Akun hanya dapat masuk pada satu perangkat dalam waktu bersamaan —
          masuk di perangkat lain akan mengakhiri sesi di perangkat ini.
          Lokasi hanya dicatat bila izin lokasi sudah diberikan di perangkat
          itu; tanpa izin, catatan tampil tanpa lokasi. Status
          Aktif/Tidak Aktif pada tiap catatan menilai sesi pada
          perangkat/peramban ini.
        </p>

        <div className="s-info-abu">
          <InfoIcon />
          <p>
            Untuk keamanan data presensi dan slip honor, menonaktifkan 2FA
            akan memerlukan konfirmasi kata sandi Anda.
          </p>
        </div>
      </div>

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
    </main>
  );
}
