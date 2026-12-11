"use client";

import { useEffect, useState } from "react";
import NamaSekolah from "../../components/NamaSekolah";
import LogoSekolah from "../../components/LogoSekolah";
import Link from "next/link";
import {
  formatTanggalInput,
  liburBerjalanHariIni,
  type PeriodeLibur,
} from "../../lib/admin-lain";
import {
  bacaPengaturanHonor,
  formatRp,
  PENGATURAN_HONOR_BAWAAN,
  type HasilJpEfektif,
} from "../../lib/pengaturan-honor";
import {
  hariIniWIB,
  labelTanggalLengkap,
  periodeBerjalan,
  periodePertama,
} from "../../lib/periode";
import {
  jpEfektifSesi,
  periksaSelesaiOtomatis,
  pratinjauSelesai,
  selesaikanSesi,
  sesiBerlangsung,
  sisaWaktuTeks,
  type SesiPresensi,
} from "../../lib/sesi";
import { identitasGuruBerjalan, sesiMilikSlug } from "../../lib/identitas-guru";
import { sesiAccGuruPeriode } from "../../lib/sesi-tampil";
import NotifBell from "../../components/NotifBell";
import ModeSwitch from "../../components/ModeSwitch";
import AvatarAkun from "../../components/AvatarAkun";
import { useProfilAkun } from "../../lib/profil-akun";
import BarisIdentitasGuru from "../../components/BarisIdentitasGuru";
import JamWib from "../../components/JamWib";
import KartuDitunjuk from "../../components/KartuDitunjuk";
import { mintaPopupHasil } from "../../lib/popup-hasil";
import { kirimNotif } from "../../lib/notifikasi";
import { EVENT_SINKRON_SERVER } from "../../lib/sinkron-server";
import "./beranda-sesi.css";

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
      <path d="M18 9.5a6 6 0 1 0-12 0c0 5-2.2 6.2-2.2 6.2h16.4S18 14.5 18 9.5" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function ClockIcon() {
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
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </svg>
  );
}

function MoneyIcon() {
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
      <rect x="2.4" y="6" width="19.2" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.7" />
      <path d="M5.6 9.4h.01M18.4 14.6h.01" strokeWidth="2.4" />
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

function CalendarIcon() {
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
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
      <path d="M3.6 9.8h16.8" />
      <path d="M8 2.8V6M16 2.8V6" />
      <path d="M7.2 13h.01M12 13h.01M16.8 13h.01M7.2 16.6h.01M12 16.6h.01" strokeWidth="2.4" />
    </svg>
  );
}

function IdCardIcon() {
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
      <rect x="2.6" y="4.6" width="18.8" height="14.8" rx="2" />
      <circle cx="8.6" cy="10.4" r="2" />
      <path d="M5.2 16.8c.6-1.9 1.8-2.8 3.4-2.8s2.8.9 3.4 2.8" />
      <path d="M15.4 9.4h3.4M15.4 12.8h3.4" />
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

function CalendarCheckIcon() {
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
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
      <path d="M3.6 9.8h16.8" />
      <path d="M8 2.8V6M16 2.8V6" />
      <path d="m8.8 15.4 2.2 2.2 4-4.4" />
    </svg>
  );
}

function BookIcon() {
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
      <path d="M12 6.2C10.2 4.7 7.6 4.2 4 4.5v13.2c3.6-.3 6.2.2 8 1.7 1.8-1.5 4.4-2 8-1.7V4.5c-3.6-.3-6.2.2-8 1.7Z" />
      <path d="M12 6.2v13.2" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width={24} height={24}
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

const menuCepat = [
  { label: "Presensi", Icon: ChecklistIcon, peach: false, href: "/presensi" as string | undefined },
  { label: "Jadwal", Icon: CalendarIcon, peach: false, href: "/jadwal" as string | undefined },
  { label: "Guru Piket", Icon: IdCardIcon, peach: false, href: "/piket" as string | undefined },
  { label: "Slip Gaji", Icon: ReceiptIcon, peach: true, href: "/honor" as string | undefined },
  { label: "Izin", Icon: CalendarCheckIcon, peach: false, href: "/izin" as string | undefined },
  { label: "Panduan", Icon: BookIcon, peach: false, href: "/pengaturan/bantuan" as string | undefined },
];

type JenisSheet = "selesai" | "tidak-selesai";

export default function BerandaPage() {
  const profil = useProfilAkun();
  const [siap, setSiap] = useState(false);
  const [sesi, setSesi] = useState<SesiPresensi | null>(null);
  const [libur, setLibur] = useState<PeriodeLibur | null>(null);
  const [labelPeriode, setLabelPeriode] = useState("");
  const [tanggalLabel, setTanggalLabel] = useState("");
  /* Ringkasan honor NYATA guru sesi ini (F1+F5): dihitung dari sesi
     Di-ACC miliknya pada periode berjalan lewat sumber tunggal yang
     sama dengan halaman Honor — bukan angka contoh hardcoded. */
  const [ringkasan, setRingkasan] = useState({ jp: 0, sesi: 0, honor: 0 });
  const [sheet, setSheet] = useState<JenisSheet | null>(null);
  const [alasan, setAlasan] = useState("");
  const [galatAlasan, setGalatAlasan] = useState("");

  /* Muat ulang keadaan: selesai otomatis yang sudah lewat jam lebih
     dulu diperiksa, lalu sesi berlangsung, libur, dan label periode
     gajian berjalan (resolver periode.ts). */
  function muat() {
    periksaSelesaiOtomatis();
    const identitas = identitasGuruBerjalan();
    const berjalanSesi = sesiBerlangsung();
    setSesi(
      berjalanSesi && sesiMilikSlug(berjalanSesi, identitas.slug)
        ? berjalanSesi
        : null,
    );
    setLibur(liburBerjalanHariIni());
    setTanggalLabel(labelTanggalLengkap(hariIniWIB()));
    const berjalan = periodeBerjalan() ?? periodePertama();
    setLabelPeriode(berjalan.label);
    const tarif = bacaPengaturanHonor().tarifJp;
    const sesiAcc = sesiAccGuruPeriode(
      identitas.slug,
      berjalan.dari,
      berjalan.sampai,
    );
    const totalJp = sesiAcc.reduce((n, s) => n + jpEfektifSesi(s), 0);
    const honor = sesiAcc.reduce(
      (n, s) => n + jpEfektifSesi(s) * (s.hasilBeku?.tarifJp ?? tarif),
      0,
    );
    setRingkasan({ jp: totalJp, sesi: sesiAcc.length, honor });
    setSiap(true);
  }

  useEffect(() => {
    muat();
    const t = setInterval(muat, 30000);
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    return () => {
      clearInterval(t);
      window.removeEventListener(EVENT_SINKRON_SERVER, muat);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Kunci gulir + Escape menutup sheet selama sheet terbuka. */
  useEffect(() => {
    if (!sheet) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutupSheet();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = awal;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet]);

  function bukaSheet(jenis: JenisSheet) {
    setAlasan("");
    setGalatAlasan("");
    setSheet(jenis);
  }

  function tutupSheet() {
    setSheet(null);
    setAlasan("");
    setGalatAlasan("");
  }

  function konfirmasiSelesai() {
    if (!sesi || !sheet) return;
    const tidakSelesai = sheet === "tidak-selesai";
    if (tidakSelesai && !alasan.trim()) {
      const pesan = "Alasan wajib diisi untuk menandai sesi Tidak Selesai.";
      setGalatAlasan(pesan);
      mintaPopupHasil({ sukses: false, judul: "Sesi Gagal Diselesaikan", pesan });
      return;
    }
    const hasil = selesaikanSesi(sesi.id, {
      tidakSelesai,
      alasan: alasan.trim() || undefined,
    });
    if (hasil && (tidakSelesai || (hasil.hasilBeku?.jpHangus ?? 0) > 0)) {
      kirimNotif(
        { tipe: "peran", peran: "admin" },
        "presensi",
        `Sesi tidak selesai — ${sesi.guruNama}`,
        `${sesi.mapel} · Kelas ${sesi.kelas ?? "-"} · ${hasil.hasilBeku?.jpHangus ?? 0} JP hangus. Alasan: ${alasan.trim() || "—"}`,
        { tautan: "/admin/verifikasi", kunciEntitas: `sesi-tidak-selesai:${sesi.id}`, peristiwa: "sesi-tidak-selesai" }
      );
    }
    tutupSheet();
    muat();
    mintaPopupHasil({
      sukses: true,
      judul: tidakSelesai ? "Sesi Ditandai Tidak Selesai" : "Sesi Selesai",
      pesan: hasil?.hasilBeku
        ? `${sesi.mapel} · JP dibayar ${hasil.hasilBeku.jpDibayar} dari ${sesi.jpRencana} JP. Menunggu verifikasi Admin Sekolah.`
        : `${sesi.mapel} telah diselesaikan. Menunggu verifikasi Admin Sekolah.`,
    });
  }

  const pratinjau: HasilJpEfektif | null =
    sesi && sheet
      ? pratinjauSelesai(sesi, sheet === "tidak-selesai", alasan)
      : null;

  const subSesi =
    sesi == null
      ? ""
      : sesi.jenis === "piket"
        ? `Piket — menggantikan ${
            sesi.piketInfo?.digantiNama ?? sesi.menggantikan ?? "-"
          }`
        : [sesi.ruang, sesi.materi].filter(Boolean).join(" · ") ||
          "Ruang & materi tidak diisi";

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
            <span className="b-brand-name"><NamaSekolah /></span>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </div>
      </header>

      <div className="b-content">
        <section className="b-greet-card">
          <div className="b-greet-top">
            <AvatarAkun
              foto={profil.siap ? profil.foto : null}
              inisial={profil.siap ? profil.inisial : "…"}
              nama={profil.nama}
              kelasImg="b-greet-avatar-img"
              kelasInisial="b-greet-avatar"
            />
            <div className="b-greet-text">
              <div className="b-date-row"><p className="b-date">{tanggalLabel || " "}</p><JamWib /></div>
              <h1 className="b-greeting">
                {profil.siap
                  ? `Assalamu'alaikum, ${profil.nama}`
                  : "Assalamu'alaikum…"}
              </h1>
              <BarisIdentitasGuru profil={profil} />
            </div>
          </div>
        </section>

        {libur && (
          <div className="libur-banner" role="alert">
            Sekolah sedang libur: {libur.keterangan} (
            {formatTanggalInput(libur.mulai)} –{" "}
            {formatTanggalInput(libur.selesai)}). Presensi baru tidak dapat
            dikirim.
          </div>
        )}

        {!siap ? (
          <section className="b-session-card" aria-busy="true">
            <div className="b-session-top">
              <span className="b-status-pill bs-pill-idle">Memuat sesi…</span>
            </div>
            <h2 className="b-session-title">Memeriksa sesi Anda</h2>
            <p className="b-session-sub">Mohon tunggu sebentar.</p>
          </section>
        ) : sesi ? (
          <section className="b-session-card">
            <div className="b-session-top">
              <span className="b-status-pill">
                <span className="b-status-dot" aria-hidden="true" />
                Sesi Sedang Berlangsung
              </span>
              <span className="b-session-time">
                {sesi.jamMulai} – {sesi.jamSelesai} WIB
              </span>
            </div>
            <h2 className="b-session-title">
              {sesi.mapel} · Kelas {sesi.kelas ?? "-"} {sesi.jenjang ?? ""}
            </h2>
            <p className="b-session-sub">{subSesi}</p>
            <p className="b-session-sub bs-sisa">
              <ClockIcon />
              {sisaWaktuTeks(sesi)}
            </p>
            <div className="bs-actions">
              <button
                type="button"
                className="b-session-btn"
                onClick={() => bukaSheet("selesai")}
              >
                Selesai
              </button>
              <button
                type="button"
                className="bs-btn-danger"
                onClick={() => bukaSheet("tidak-selesai")}
              >
                Tidak Selesai
              </button>
            </div>
          </section>
        ) : (
          <section className="b-session-card">
            <div className="b-session-top">
              <span className="b-status-pill bs-pill-idle">
                Tidak Ada Sesi Berlangsung
              </span>
            </div>
            <h2 className="b-session-title">Belum ada sesi yang berjalan</h2>
            <p className="b-session-sub">
              Kirim presensi untuk memulai sesi mengajar hari ini.
            </p>
            {libur ? (
              <span
                className="b-session-btn bs-btn-disabled"
                aria-disabled="true"
              >
                Presensi Sekarang
              </span>
            ) : (
              <Link href="/presensi" className="b-session-btn bs-link-btn">
                Presensi Sekarang
              </Link>
            )}
            <Link href="/piket" className="bs-piket-btn">
              Guru Piket
            </Link>
          </section>
        )}

        <KartuDitunjuk />

        <div className="b-section-head">
          <h2 className="b-section-title">Ringkasan Honor</h2>
          <span className="b-month">{labelPeriode || "Periode berjalan"}</span>
        </div>

        <div className="b-summary-grid">
          <section className="b-stat-card">
            <div className="b-stat-head">
              <ClockIcon />
              <span>Total Mengajar</span>
            </div>
            <p className="b-stat-big">{siap ? `${ringkasan.jp} JP` : "—"}</p>
            <p className="b-stat-small">
              {siap ? `${ringkasan.sesi} sesi tercatat` : "Memuat…"}
            </p>
          </section>
          <section className="b-stat-card">
            <div className="b-stat-head">
              <MoneyIcon />
              <span>
                Honor
                <br />
                Terverifikasi
              </span>
            </div>
            <p className="b-stat-big b-stat-money">
              {siap ? formatRp(ringkasan.honor) : "—"}
            </p>
          </section>
        </div>

        <h2 className="b-section-title b-menu-heading">Menu Cepat</h2>
        <div className="b-menu-grid">
          {menuCepat.map(({ label, Icon, peach, href }) => {
            const isi = (
              <>
                <span className={`b-menu-box${peach ? " b-menu-box-peach" : ""}`}>
                  <Icon />
                </span>
                <span className="b-menu-label">{label}</span>
              </>
            );
            return href ? (
              <Link href={href} className="b-menu-card" key={label}>
                {isi}
              </Link>
            ) : (
              <button type="button" className="b-menu-card" key={label}>
                {isi}
              </button>
            );
          })}
        </div>
      </div>

      {sheet && sesi && pratinjau && (
        <div
          className="bs-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={
            sheet === "selesai" ? "Selesaikan sesi" : "Tandai tidak selesai"
          }
        >
          <div className="bs-sheet">
            <div className="bs-sheet-head">
              <h2 className="bs-sheet-title">
                {sheet === "selesai"
                  ? "Selesaikan Sesi"
                  : "Tandai Tidak Selesai"}
              </h2>
              <button
                type="button"
                className="bs-close"
                onClick={tutupSheet}
                aria-label="Tutup"
              >
                <CloseIcon />
              </button>
            </div>
            <p className="bs-sheet-sub">
              {sesi.mapel} · Kelas {sesi.kelas ?? "-"} {sesi.jenjang ?? ""} —{" "}
              {sesi.jamMulai} – {sesi.jamSelesai} WIB
            </p>

            <div className="bs-preview">
              <div className="bs-preview-row">
                <span>JP Rencana</span>
                <strong>{sesi.jpRencana} JP</strong>
              </div>
              <div className="bs-preview-row">
                <span>JP Dibayar</span>
                <strong>{pratinjau.jpDibayar} JP</strong>
              </div>
              <div className="bs-preview-row">
                <span>JP Hangus</span>
                <strong
                  className={pratinjau.jpHangus > 0 ? "bs-hangus" : undefined}
                >
                  {pratinjau.jpHangus} JP
                </strong>
              </div>
              <p className="bs-keterangan">{pratinjau.keterangan}</p>
            </div>

            {sheet === "tidak-selesai" && (
              <div className="bs-alasan-group">
                <label className="p-label" htmlFor="bs-alasan">
                  Alasan Tidak Selesai (wajib)
                </label>
                <div className="p-select-wrap">
                  <textarea
                    id="bs-alasan"
                    className="p-textarea"
                    maxLength={300}
                    value={alasan}
                    onChange={(e) => {
                      setAlasan(e.target.value);
                      if (galatAlasan) setGalatAlasan("");
                    }}
                    placeholder="Tuliskan alasan sesi tidak selesai…"
                  />
                </div>
                <p className="bs-counter">{alasan.length}/300</p>
                {galatAlasan && (
                  <p className="bs-galat" role="alert">
                    {galatAlasan}
                  </p>
                )}
              </div>
            )}

            <div className="bs-sheet-actions">
              <button
                type="button"
                className="bs-btn-ghost"
                onClick={tutupSheet}
              >
                Batal
              </button>
              <button
                type="button"
                className={`bs-btn-confirm${
                  sheet === "tidak-selesai" ? " bs-btn-confirm-danger" : ""
                }`}
                onClick={konfirmasiSelesai}
              >
                {sheet === "selesai"
                  ? "Ya, Selesaikan"
                  : "Ya, Tandai Tidak Selesai"}
              </button>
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
          <button type="button" className="b-nav-item b-nav-active" aria-current="page">
            <span className="b-nav-oval">
              <HomeIcon />
              <span>Beranda</span>
            </span>
          </button>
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
