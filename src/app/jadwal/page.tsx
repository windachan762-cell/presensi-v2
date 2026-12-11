"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import LogoSekolah from "../../components/LogoSekolah";
import {
  bacaDaftarJadwal,
  entriJadwalBenih,
  type EntriJadwal,
} from "../../lib/admin-lain";
import {
  bacaJadwalGuru,
  grupPerHari,
  jamSelesaiDari,
  slugGuru,
  type EntriJadwalGuru,
} from "../../lib/jadwal-guru";
import { identitasGuruBerjalan } from "../../lib/identitas-guru";
import { dataSudahDikosongkan } from "../../lib/data-dikosongkan";
import { ambilAtauBuatPdfJadwal } from "../../lib/pdf-contoh";
import { sinkronDaftarJadwalPdf } from "../../lib/jadwal-pdf-klien";
import PdfViewer from "../../components/PdfViewer";
import NotifBell from "../../components/NotifBell";
import KartuDitunjuk from "../../components/KartuDitunjuk";
import { EVENT_SINKRON_SERVER } from "../../lib/sinkron-server";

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

function ChecklistIcon({ className = "b-icon" }: { className?: string }) {
  return (
    <svg width={24} height={24}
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

function PdfIcon({ className = "j-pdf-glyph" }: { className?: string }) {
  return (
    <svg width={28} height={28}
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6.5 2.8h7.6L19 7.7v12.5a1.3 1.3 0 0 1-1.3 1.3H6.5a1.3 1.3 0 0 1-1.3-1.3V4.1a1.3 1.3 0 0 1 1.3-1.3Z" />
      <path d="M13.8 2.8v5.2H19" />
      <text
        x="12.1"
        y="17.4"
        textAnchor="middle"
        fontSize="5.4"
        fontWeight="800"
        fill="currentColor"
        stroke="none"
      >
        PDF
      </text>
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg width={18} height={18}
      className="j-ext-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 4h6v6" />
      <path d="M20 4 11.5 12.5" />
      <path d="M20 14.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V6a1.5 1.5 0 0 1 1.5-1.5H10" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width={18} height={18}
      className="j-loc-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21.5s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Z" />
      <circle cx="12" cy="10.2" r="2.6" />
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

/* ---------- Halaman: daftar PDF jadwal dari Admin Sekolah ---------- */

export default function JadwalPage() {
  const [daftar, setDaftar] = useState<EntriJadwal[]>([]);
  const [jadwalSaya, setJadwalSaya] = useState<EntriJadwalGuru[]>([]);
  const [penampil, setPenampil] = useState<{
    judul: string;
    namaUnduh: string;
    sumber: Blob | null;
  } | null>(null);

  useEffect(() => {
    const terapkanDaftar = (dariAdmin: EntriJadwal[]) => {
      // Penanda dikosongkan (Reset Total): tanpa berkas dari admin,
      // daftar memang kosong — entri benih contoh tidak ditampilkan.
      setDaftar(
        dariAdmin.length > 0
          ? dariAdmin
          : dataSudahDikosongkan()
            ? []
            : [entriJadwalBenih()],
      );
    };
    terapkanDaftar(bacaDaftarJadwal());
    // Migrasi Tahap A: daftar berkas kini dari server — terapkan
    // hasil sinkron begitu tiba.
    void sinkronDaftarJadwalPdf(terapkanDaftar);
    /* Jadwal milik guru SESI efektif (F1) — bukan guru dummy.
       Dimuat ulang sesudah tarikan server selesai agar perangkat
       baru tidak menampilkan jadwal kosong. */
    const muatSaya = () => {
      const slugSaya = identitasGuruBerjalan().slug;
      setJadwalSaya(bacaJadwalGuru().filter((e) => e.guruSlug === slugSaya));
    };
    muatSaya();
    window.addEventListener(EVENT_SINKRON_SERVER, muatSaya);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, muatSaya);
  }, []);

  const grupSaya = grupPerHari(jadwalSaya);

  /* Buka penampil PDF sungguhan: berkas tersimpan di pdf-store, atau
     PDF contoh yang dibuat di tempat untuk entri benih lama. */
  async function bukaJadwal(e: EntriJadwal) {
    const blob = await ambilAtauBuatPdfJadwal(e);
    setPenampil({ judul: e.judul, namaUnduh: e.namaBerkas, sumber: blob });
  }

  return (
    <main className="b-page">
      <header className="b-header">
        <div className="b-header-inner">
          <div className="j-brand">
            <LogoSekolah kelasImg="j-cap-icon">
              <CapOutlineIcon />
            </LogoSekolah>
            <h1 className="j-title">Jadwal Mengajar</h1>
          </div>
          <NotifBell />
        </div>
      </header>

      <div className="b-content">
        <KartuDitunjuk />
        <div className="j-subhead" style={{ marginTop: 4 }}>
          <span className="j-subhead-text">Jadwal Saya</span>
          <span className="j-smp-pill">
            {jadwalSaya.length} Sesi / Minggu
          </span>
        </div>

        {jadwalSaya.length === 0 ? (
          <p
            style={{
              margin: "12px 0 0",
              color: "#5b6b66",
              fontSize: "clamp(13.5px, 3.9vw, 15px)",
              lineHeight: 1.55,
            }}
          >
            Belum ada jadwal mengajar yang diatur Admin Sekolah untuk Anda.
          </p>
        ) : (
          grupSaya.map((g) => (
            <div key={g.hari}>
              <div
                style={{
                  marginTop: "clamp(16px, 4.6vw, 22px)",
                  fontSize: "clamp(14.5px, 4.2vw, 17px)",
                  fontWeight: 800,
                  color: "#0b5340",
                }}
              >
                {g.hari}
              </div>
              {g.entri.map((e) => (
                <div className="j-session" key={e.id}>
                  <div className="j-session-top">
                    <span className="j-meta j-meta-active">
                      {e.jamMulai}–{jamSelesaiDari(e)} WIB
                    </span>
                    <span className="j-status-pill j-status-soon">{e.jp} JP</span>
                  </div>
                  <div className="j-session-title">
                    {e.mapel} • Kelas {e.kelas}
                  </div>
                  <div className="j-loc">
                    <PinIcon />
                    <span>
                      {e.ruang} • {e.jenjang}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}

        <div className="j-subhead">
          <span className="j-subhead-text">Dokumen Jadwal (PDF)</span>
        </div>

        <p
          style={{
            margin: "10px 0 0",
            color: "#5b6b66",
            fontSize: "clamp(13.5px, 3.9vw, 15px)",
            lineHeight: 1.55,
          }}
        >
          Dokumen jadwal resmi yang diterbitkan Admin Sekolah. Ketuk salah satu
          berkas untuk membukanya.
        </p>

        {daftar.map((e) => (
          <button
            type="button"
            key={e.id}
            className="j-pdf-card"
            onClick={() => void bukaJadwal(e)}
          >
            <span className="j-pdf-card-box">
              <PdfIcon />
            </span>
            <span className="j-pdf-card-text">
              <span className="j-pdf-card-title">{e.judul}</span>
              <span className="j-pdf-card-sub">{e.namaBerkas}</span>
              <span className="j-pdf-card-sub">
                Diterbitkan {e.diterbitkan} • Jenjang: {e.jenjang}
              </span>
            </span>
            <ExternalIcon />
          </button>
        ))}
      </div>

      <nav className="b-nav" aria-label="Navigasi utama">
        <div className="b-nav-inner">
          <button
            type="button"
            className="b-nav-item b-nav-active"
            aria-current="page"
          >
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

      {penampil && (
        <PdfViewer
          judul={penampil.judul}
          namaUnduh={penampil.namaUnduh}
          sumber={penampil.sumber}
          onClose={() => setPenampil(null)}
        />
      )}
    </main>
  );
}
