"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import LogoSekolah from "../../components/LogoSekolah";
import {
  bacaDaftarIzin,
  bacaIzin,
  type PengajuanIzin,
} from "../../lib/izin";
import type { SesiPresensi } from "../../lib/sesi";
import {
  bacaSesiGabungan,
  formatTanggalSesi,
  labelStatusSesi,
} from "../../lib/sesi-tampil";
import {
  NAMA_BULAN,
  batasBulanNavigasi,
  geserKunciBulan,
  hariIniWIB,
  jepitKunciBulan,
} from "../../lib/periode";
import { identitasGuruBerjalan, sesiMilikSlug } from "../../lib/identitas-guru";
import { slugGuru } from "../../lib/jadwal-guru";
import NotifBell from "../../components/NotifBell";
import { EVENT_SINKRON_SERVER } from "../../lib/sinkron-server";

/* ---------- Ikon ---------- */

function CapIcon() {
  return (
    <svg
      width="62%"
      height="62%"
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

function ChevronLeftIcon() {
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
      <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />
    </svg>
  );
}

function ChevronRightIcon() {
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
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={24} height={24}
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

function CalendarCheckIcon() {
  return (
    <svg width={29} height={29}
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

function ChecklistIcon({ className = "b-icon" }: { className?: string }) {
  return (
    <svg width={26} height={26}
      className={className}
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

function BookIcon() {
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
      <path d="M12 6.2C10.3 4.7 7.9 4.1 4.5 4.3v13.9c3.4-.2 5.8.4 7.5 1.9 1.7-1.5 4.1-2.1 7.5-1.9V4.3c-3.4-.2-5.8.4-7.5 1.9Z" />
      <path d="M12 6.2v13.9" />
    </svg>
  );
}

function IdCardIcon() {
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
      <rect x="2.6" y="4.6" width="18.8" height="14.8" rx="2" />
      <circle cx="8.6" cy="10.4" r="2" />
      <path d="M5.2 16.8c.6-1.9 1.8-2.8 3.4-2.8s2.8.9 3.4 2.8" />
      <path d="M15.4 9.4h3.4M15.4 12.8h3.4" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg width={17} height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.8" />
      <path d="m8.4 12.4 2.5 2.5 4.8-5.2" />
    </svg>
  );
}

function ClockSmallIcon() {
  return (
    <svg width={17} height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </svg>
  );
}

function XCircleIcon() {
  return (
    <svg width={17} height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.8" />
      <path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width={21} height={21}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 11v5" />
      <path d="M12 7.8h.01" strokeWidth="2.4" />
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

/* ---------- Daftar dari store sesi terpusat + contoh benih ---------- */

type Status = "Di-ACC" | "Menunggu" | "Ditolak";
type Filter = "Semua" | Status;

const filterList: Filter[] = ["Semua", "Di-ACC", "Menunggu", "Ditolak"];

function labelVerifikasiDari(sesi: SesiPresensi): Status {
  return sesi.statusVerifikasi === "acc"
    ? "Di-ACC"
    : sesi.statusVerifikasi === "tolak"
      ? "Ditolak"
      : "Menunggu";
}

function StatusPill({ status }: { status: Status }) {
  if (status === "Di-ACC")
    return (
      <span className="r-status-pill r-pill-acc">
        <CheckCircleIcon />
        Di-ACC
      </span>
    );
  if (status === "Menunggu")
    return (
      <span className="r-status-pill r-pill-wait">
        <ClockSmallIcon />
        Menunggu
      </span>
    );
  return (
    <span className="r-status-pill r-pill-reject">
      <XCircleIcon />
      Ditolak
    </span>
  );
}

function KartuRiwayat({ sesi }: { sesi: SesiPresensi }) {
  const status = labelVerifikasiDari(sesi);
  const piket = sesi.jenis === "piket";
  const kelasTeks = [sesi.kelas, sesi.jenjang].filter(Boolean).join(" ");
  const judul = `${
    piket ? "Piket: Menggantikan" : "Mengajar:"
  } ${sesi.mapel}${kelasTeks ? ` · Kelas ${kelasTeks}` : ""} · ${
    sesi.jpRencana
  } JP`;
  const tanggal = `${formatTanggalSesi(sesi.tanggal)} · ${sesi.jamMulai} - ${
    sesi.jamSelesai
  } WIB`;
  const statusSesi = labelStatusSesi(sesi);
  const warnaStatusSesi =
    statusSesi === "Berlangsung"
      ? "#0a6a4b"
      : statusSesi === "JP Tidak Selesai"
        ? "#b3261e"
        : "#707a72";
  const catatan =
    status === "Ditolak" && sesi.alasanTolak
      ? `Catatan: ${sesi.alasanTolak}`
      : null;

  return (
    <Link href={`/detail?id=${sesi.id}`} className="r-card">
      <div className="r-card-main">
        <span
          className={`r-card-icon-box ${
            status === "Di-ACC"
              ? "r-box-mint"
              : status === "Menunggu"
                ? "r-box-peach"
                : "r-box-pink"
          }`}
        >
          {piket ? <IdCardIcon /> : <BookIcon />}
        </span>
        <div className="r-card-body">
          {piket ? (
            <>
              <div className="r-card-top">
                <span className="r-tag-piket">Guru Piket</span>
                <StatusPill status={status} />
              </div>
              <h3 className="r-card-title" style={{ marginTop: 8 }}>
                {judul}
              </h3>
            </>
          ) : (
            <div className="r-card-top">
              <h3 className="r-card-title">{judul}</h3>
              <StatusPill status={status} />
            </div>
          )}
          <p className="r-card-date">{tanggal}</p>
          <p
            className="r-card-date"
            style={{ color: warnaStatusSesi, fontWeight: 700, marginTop: 2 }}
          >
            {statusSesi}
          </p>
        </div>
      </div>
      {catatan && (
        <p className="r-note">
          <InfoIcon />
          {catatan}
        </p>
      )}
    </Link>
  );
}

/* Kartu pengajuan izin tersimpan (bila ada): selalu paling atas,
   ikut tampil pada filter Semua dan Menunggu saja. */
function KartuIzin({ izin }: { izin: PengajuanIzin }) {
  return (
    <article className="r-card">
      <div className="r-card-main">
        <span className="r-card-icon-box r-box-peach">
          <CalendarCheckIcon />
        </span>
        <div className="r-card-body">
          <div className="r-card-top">
            <h3 className="r-card-title">Izin · {izin.kategori}</h3>
            <StatusPill status={izin.status} />
          </div>
          <p className="r-card-date">
            {izin.mode === "hari"
              ? `${izin.mulai} – ${izin.selesai}`
              : izin.mulai}{" "}
            · {izin.sesiIds.length} Sesi Izin
          </p>
        </div>
      </div>
    </article>
  );
}

export default function RiwayatPage() {
  const [filter, setFilter] = useState<Filter>("Semua");
  const [izin, setIzin] = useState<PengajuanIzin | null>(null);
  const [daftar, setDaftar] = useState<SesiPresensi[]>([]);
  /* Tanggal mulai semua izin milik guru ini — ikut menentukan batas
     bawah navigasi bulan (data hasil pulihkan backup). */
  const [tanggalIzin, setTanggalIzin] = useState<string[]>([]);
  /* Bulan yang sedang ditampilkan — panah menggeser state ini; label
     & ringkasan dihitung dari sesi bulan tersebut (bukan literal). */
  const [bulan, setBulan] = useState<{ y: number; m: number }>(() => {
    const t = hariIniWIB();
    return { y: Number(t.slice(0, 4)), m: Number(t.slice(5, 7)) };
  });

  /* Pengajuan izin + daftar sesi dibaca setelah halaman tampil,
     DISARING ke guru yang sedang masuk (F1): riwayat hanya berisi
     sesi & izin milik guru sesi itu sendiri — sesi guru lain dan
     sesi contoh guru dummy tidak lagi bocor ke guru dataset.
     Kartu izin hanya tampil bila pengajuan itu milik guru ini. */
  useEffect(() => {
    const muat = () => {
      const identitas = identitasGuruBerjalan();
      const izinSaya = bacaIzin();
      setIzin(
        izinSaya && slugGuru(izinSaya.guru) === identitas.slug
          ? izinSaya
          : null,
      );
      setDaftar(
        bacaSesiGabungan().filter((s) => sesiMilikSlug(s, identitas.slug)),
      );
      setTanggalIzin(
        bacaDaftarIzin()
          .filter(
            (p) =>
              typeof p.guru === "string" &&
              slugGuru(p.guru) === identitas.slug,
          )
          .map((p) => p.mulai),
      );
    };
    muat();
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, muat);
  }, []);

  /* Batas navigasi bulan: mentok bulan jangkar gajian / data nyata
     paling awal (termasuk hasil pulihkan backup) di bawah, dan bulan
     berjalan WIB di atas — panah tidak bisa melewatinya. */
  const batas = useMemo(
    () =>
      batasBulanNavigasi([
        ...daftar.map((s) => s.tanggal),
        ...tanggalIzin,
      ]),
    [daftar, tanggalIzin],
  );
  const kunciBulanIni = `${bulan.y}-${String(bulan.m).padStart(2, "0")}`;
  const diBatasBawah = kunciBulanIni <= batas.bawah;
  const diBatasAtas = kunciBulanIni >= batas.atas;

  /* Bulan terpilih tidak pernah keluar batas walau data/setelan
     berubah di tengah jalan (realtime/pulihkan): jepit masuk. */
  useEffect(() => {
    const terjepit = jepitKunciBulan(kunciBulanIni, batas);
    if (terjepit !== kunciBulanIni) {
      const [y, m] = terjepit.split("-").map(Number);
      setBulan({ y, m });
    }
  }, [kunciBulanIni, batas]);

  function geserBulan(delta: number) {
    setBulan((b) => {
      const kunci = `${b.y}-${String(b.m).padStart(2, "0")}`;
      const [y, m] = geserKunciBulan(kunci, delta, batas)
        .split("-")
        .map(Number);
      return { y, m };
    });
  }

  const awalanBulan = `${bulan.y}-${String(bulan.m).padStart(2, "0")}`;
  const daftarBulan = daftar.filter((s) => s.tanggal.startsWith(awalanBulan));
  const tampil =
    filter === "Semua"
      ? daftarBulan
      : daftarBulan.filter((s) => labelVerifikasiDari(s) === filter);
  const izinTampil =
    izin && (filter === "Semua" || filter === izin.status) ? izin : null;

  /* Ringkasan dihitung dari sesi bulan terpilih. */
  const totalJp = daftarBulan.reduce((n, s) => n + s.jpRencana, 0);
  const hitungStatus = (st: Status) =>
    daftarBulan.filter((s) => labelVerifikasiDari(s) === st).length;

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
            <span className="b-brand-name">Riwayat Presensi</span>
          </div>
          <NotifBell />
        </div>
      </header>

      <div className="b-content">
        <div className="r-month-card">
          <button
            type="button"
            className="r-arrow-btn"
            aria-label="Bulan sebelumnya"
            disabled={diBatasBawah}
            onClick={() => geserBulan(-1)}
          >
            <ChevronLeftIcon />
          </button>
          <span className="r-month-center">
            <CalendarIcon />
            {NAMA_BULAN[bulan.m - 1]} {bulan.y}
          </span>
          <button
            type="button"
            className="r-arrow-btn"
            aria-label="Bulan berikutnya"
            disabled={diBatasAtas}
            onClick={() => geserBulan(1)}
          >
            <ChevronRightIcon />
          </button>
        </div>

        <section className="r-summary">
          <div className="r-summary-top">
            <div>
              <p className="r-summary-label">Ringkasan Periode Ini</p>
              <h2 className="r-summary-big">
                Total Presensi: {daftarBulan.length} Sesi · {totalJp} JP
              </h2>
            </div>
            <span className="r-summary-icon-box">
              <ChecklistIcon />
            </span>
          </div>
          <div className="r-summary-divider" />
          <div className="r-summary-grid">
            <div className="r-summary-cell">
              <span className="r-cell-label">Di-ACC</span>
              <span className="r-cell-value">{hitungStatus("Di-ACC")} Sesi</span>
            </div>
            <div className="r-summary-cell">
              <span className="r-cell-label">Menunggu</span>
              <span className="r-cell-value">{hitungStatus("Menunggu")} Sesi</span>
            </div>
            <div className="r-summary-cell">
              <span className="r-cell-label">Ditolak</span>
              <span className="r-cell-value">{hitungStatus("Ditolak")} Sesi</span>
            </div>
          </div>
        </section>

        <div className="r-filters" role="tablist" aria-label="Filter status presensi">
          {filterList.map((f) => (
            <button
              type="button"
              role="tab"
              key={f}
              aria-selected={filter === f}
              className={`r-filter${filter === f ? " active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        {izinTampil && <KartuIzin izin={izinTampil} />}

        {tampil.map((s) => (
          <KartuRiwayat key={s.id} sesi={s} />
        ))}

        {tampil.length === 0 && !izinTampil && (
          <p
            style={{
              textAlign: "center",
              color: "#707a72",
              padding: "18px 0 6px",
            }}
          >
            Belum ada presensi pada filter ini.
          </p>
        )}
      </div>

      <nav className="b-nav" aria-label="Navigasi utama">
        <div className="b-nav-inner">
          <Link href="/presensi" className="b-nav-item">
            <ChecklistIcon />
            <span>Presensi</span>
          </Link>
          <button type="button" className="b-nav-item b-nav-active" aria-current="page">
            <span className="b-nav-oval">
              <HistoryIcon />
              <span>Riwayat</span>
            </span>
          </button>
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
