"use client";
import { namaTampil } from "../../lib/nama-gelar";

import { useEffect, useState } from "react";
import NamaSekolah from "../../components/NamaSekolah";
import JamWib from "../../components/JamWib";
import LogoSekolah from "../../components/LogoSekolah";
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
import { bacaSesi } from "../../lib/sesi";
import { bacaDaftarIzin } from "../../lib/izin";
import {
  EVENT_SINKRON_GAGAL,
  EVENT_SINKRON_SERVER,
  bacaCatatanGagalSinkron,
  type CatatanGagalSinkron,
} from "../../lib/sinkron-server";
import { hariIniWIB, labelPeriode, labelTanggalLengkap } from "../../lib/periode";
import { periodeRekapBerjalan } from "../../lib/rekap-dh";
import { KUNCI_MODE } from "./pengaturan/bagian";
import "./admin.css";
import "./beranda.css";

function CapIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
      <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
      <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
    </svg>
  );
}

function BellIcon() {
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
      <path d="M18 9.5a6 6 0 1 0-12 0c0 5-2.2 6.2-2.2 6.2h16.4S18 14.5 18 9.5" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function ShieldIcon() {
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
      <path d="M12 3 5 5.6v5.2c0 4.5 3 7.7 7 9.2 4-1.5 7-4.7 7-9.2V5.6L12 3Z" />
      <circle cx="12" cy="10" r="2.1" />
      <path d="M8.6 16.4c.7-1.9 1.9-2.8 3.4-2.8s2.7.9 3.4 2.8" />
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
    </svg>
  );
}

function PersonCheckIcon() {
  return (
    <svg width={24} height={24}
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
      <circle cx="12" cy="14.6" r="2.9" />
      <path d="M12 12.9v1.7l1.2.8" />
    </svg>
  );
}

function ClipboardClockIcon() {
  return (
    <svg width={24} height={24}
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
    <svg width={24} height={24}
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
    <svg width={24} height={24}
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
    <svg width={24} height={24}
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
    <svg width={24} height={24}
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
    <svg width={24} height={24}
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
    <svg width={24} height={24}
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
    <svg width={24} height={24}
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
    <svg width={24} height={24}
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

function DownloadIcon() {
  return (
    <svg width={24} height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4v10.5m0 0 4.2-4.2M12 14.5 7.8 10.3" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

function BookIcon() {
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
      <path d="M12 6.2C10.2 4.7 7.6 4.2 4 4.5v13.2c3.6-.3 6.2.2 8 1.7 1.8-1.5 4.4-2 8-1.7V4.5c-3.6-.3-6.2.2-8 1.7Z" />
      <path d="M12 6.2v13.2" />
    </svg>
  );
}

/* Menu cepat dibangun sebagai fungsi agar label Kelola Gaji
   mengikuti mode gajian yang sedang berlaku (audit R6) — label
   tertanam "2 Minggu" berbohong begitu admin mengganti mode. */
function menuCepat(labelGaji: string) {
  return [
    { label: "Verifikasi Presensi", href: "/admin/verifikasi", warna: "ab-ikon-mint", ikon: <ChecklistIcon /> },
    { label: labelGaji, href: "/admin/gaji", warna: "ab-ikon-peach", ikon: <MoneyIcon /> },
    { label: "Data Guru & Mapel", href: "/admin/data", warna: "ab-ikon-mint", ikon: <GroupsIcon /> },
    { label: "Upload Jadwal PDF", href: "/admin/jadwal", warna: "ab-ikon-pink", ikon: <UploadFileIcon /> },
    { label: "Atur Jadwal", href: "/admin/jadwal-guru", warna: "ab-ikon-mint", ikon: <CalendarClockIcon /> },
    { label: "Panduan", href: "/admin/pengaturan/pedoman", warna: "ab-ikon-mint", ikon: <BookIcon /> },
  ];
}

/* ---------- Perlu Tindakan: dibangun dari antrean NYATA (audit R16) ---------- */

interface ItemTindakan {
  judul: string;
  sub: string;
  href: string;
  warna: string;
  ikon: React.ReactNode;
}

const LABEL_DOMAIN_SINKRON: Record<string, string> = {
  jadwal: "Jadwal Guru",
  sesi: "Sesi Presensi",
  izin: "Pengajuan Izin",
  libur: "Hari Libur",
};

/**
 * Daftar tindakan dari antrean yang benar-benar menunggu: sesi
 * menunggu verifikasi, pengajuan kata sandi menunggu, dan pengajuan
 * izin menunggu — masing-masing dengan tautan ke halaman
 * keputusannya. Daftar contoh karangan (TINDAKAN lama) dihapus.
 */
function bangunTindakan(): ItemTindakan[] {
  const item: ItemTindakan[] = [];
  for (const s of bacaSesi().filter((x) => x.statusVerifikasi === "menunggu")) {
    item.push({
      judul: `Presensi ${s.jenis === "piket" ? "Piket" : "Mengajar"} ${namaTampil(s.guruNama)}`,
      sub: `${s.mapel}${s.kelas ? ` • Kelas ${s.kelas}` : ""} • ${s.jamMulai} WIB`,
      href: "/admin/verifikasi",
      warna: "ab-ikon-peach",
      ikon: <ClipboardCheckIcon />,
    });
  }
  for (const a of bangunAntrean()) {
    item.push({
      judul: `Pengajuan Kata Sandi — ${a.jenis}`,
      sub: `${namaTampil(a.nama)} • ${a.waktu}`,
      href: "/admin/pengajuan-sandi",
      warna: "ab-ikon-pink",
      ikon: <LockResetIcon />,
    });
  }
  for (const p of bacaDaftarIzin().filter((x) => x.status === "Menunggu")) {
    item.push({
      judul: `Pengajuan Izin ${namaTampil(p.guru)}`,
      sub: `${p.kategori} • ${p.mulai}${p.mode === "hari" ? ` – ${p.selesai}` : ""}`,
      href: "/admin/pengajuan",
      warna: "ab-ikon-mint",
      ikon: <BadgeIcon />,
    });
  }
  return item.slice(0, 6);
}

export default function BerandaAdminPage() {
  // Statistik mulai dari keadaan memuat (null) agar angka contoh tidak
  // berkedip sebelum data nyata dibaca dari penyimpanan.
  const [menunggu, setMenunggu] = useState<number | null>(null);
  const [guruAktif, setGuruAktif] = useState<number | null>(null);
  const [pengajuanSandi, setPengajuanSandi] = useState<number | null>(null);
  const [tindakan, setTindakan] = useState<ItemTindakan[] | null>(null);
  const [labelGaji, setLabelGaji] = useState("Kelola Gaji (2 Minggu)");
  const [gagalSinkron, setGagalSinkron] = useState<CatatanGagalSinkron | null>(null);
  /* Tanggal kepala halaman = hari ini WIB sebenarnya (F4 — dulu
     hardcoded "Senin, 7 Desember 2026"). */
  const [tanggalLabel, setTanggalLabel] = useState("");
  /* Ubin Ekspor Excel Rekap: label periode gajian berjalan +
     keadaan menyiapkan (anti dobel ketuk). */
  const [labelPeriodeBerjalan, setLabelPeriodeBerjalan] = useState("");
  const [mengeksporRekap, setMengeksporRekap] = useState(false);

  useEffect(() => {
    /* Muat ulang sesudah tarikan server selesai / realtime berubah:
       tanpa ini perangkat baru menampilkan hitungan 0 dari cermin
       kosong sampai halaman dimuat ulang manual. */
    const muat = () => {
    setTanggalLabel(labelTanggalLengkap(hariIniWIB()));
    setLabelPeriodeBerjalan(labelPeriode(periodeRekapBerjalan()));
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
    // Perlu Tindakan: antrean nyata (audit R16).
    setTindakan(bangunTindakan());
    // Label menu gaji mengikuti mode gajian berjalan (audit R6).
    try {
      if (window.localStorage.getItem(KUNCI_MODE) === "bulan") {
        setLabelGaji("Kelola Gaji (Per Bulan)");
      }
    } catch {
      /* abaikan */
    }
    // Peringatan sinkron gagal (audit T1): tampil selama catatan
    // kegagalan dorong terakhir masih ada; hilang sendiri begitu
    // ada dorongan sukses pada domain yang sama.
    };
    muat();
    const segarkanGagal = () => setGagalSinkron(bacaCatatanGagalSinkron());
    segarkanGagal();
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    window.addEventListener(EVENT_SINKRON_GAGAL, segarkanGagal);
    window.addEventListener("focus", segarkanGagal);
    return () => {
      window.removeEventListener(EVENT_SINKRON_SERVER, muat);
      window.removeEventListener(EVENT_SINKRON_GAGAL, segarkanGagal);
      window.removeEventListener("focus", segarkanGagal);
    };
  }, []);

  /* Ketuk ubin Ekspor Excel Rekap: unduh Excel DH periode gajian
     berjalan (logika bersama lib/rekap-dh, identik tombol halaman
     Rekap). Belum ada sesi Di-ACC -> popup jujur + jalan ke Rekap,
     bukan berkas kosong. */
  async function eksporExcelRekapCepat() {
    if (mengeksporRekap) return;
    setMengeksporRekap(true);
    try {
      const { eksporExcelRekapPeriodeBerjalan } = await import(
        "../../lib/rekap-dh"
      );
      const { mintaPopupHasil } = await import("../../lib/popup-hasil");
      const hasil = await eksporExcelRekapPeriodeBerjalan();
      if (hasil.status === "kosong") {
        mintaPopupHasil({
          sukses: false,
          judul: "Belum Ada Data Rekap",
          pesan: `Periode berjalan (${labelPeriode(hasil.periode)}) belum mempunyai sesi presensi Di-ACC, jadi belum ada rekap yang bisa diekspor. Untuk mengekspor periode lain, buka halaman Rekap dan pilih periodenya di sana.`,
          aksi: { label: "Buka Rekap", href: "/admin/rekap" },
        });
      } else {
        mintaPopupHasil({
          sukses: true,
          judul: "Ekspor Excel Berhasil",
          pesan: `Berkas ${hasil.namaBerkas} (${labelPeriode(hasil.periode)}, ${hasil.jumlahGuru} guru) sudah diunduh.`,
        });
      }
    } catch (e) {
      const { mintaPopupHasil } = await import("../../lib/popup-hasil");
      mintaPopupHasil({
        sukses: false,
        judul: "Ekspor Excel Gagal",
        pesan:
          e instanceof Error && e.message
            ? e.message
            : "Terjadi kesalahan tak terduga saat membuat berkas Excel.",
      });
    } finally {
      setMengeksporRekap(false);
    }
  }

  return (
    <div className="a-shell">
      <header className="a-header">
        <div className="a-logo">
          <LogoSekolah>
            <CapIcon />
          </LogoSekolah>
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
            <span>{tanggalLabel || " "}</span>
            <JamWib varian="gelap" />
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

      {gagalSinkron && (
        <div className="a-error" role="alert" style={{ marginTop: 14 }}>
          Sinkronisasi ke server gagal untuk data{" "}
          {LABEL_DOMAIN_SINKRON[gagalSinkron.domain] ?? gagalSinkron.domain}{" "}
          (terakhir dicoba{" "}
          {new Date(gagalSinkron.pada).toLocaleString("id-ID", {
            timeZone: "Asia/Jakarta",
          })}{" "}
          WIB). Data di perangkat ini aman — dorongan berikutnya akan
          mencoba lagi otomatis.
        </div>
      )}

      <h3 className="a-judul-seksi">Menu Akses Cepat Admin</h3>
      <div className="ab-menu-grid">
        {menuCepat(labelGaji).map((m) => (
          <Link key={m.href} href={m.href} className="ab-ubin">
            <span className={`ab-ikon-kotak ab-ikon-besar ${m.warna}`}>{m.ikon}</span>
            <span className="ab-ubin-label">{m.label}</span>
          </Link>
        ))}
      </div>
      <button
        type="button"
        className="ab-ubin ab-ubin-lebar ab-ubin-tombol"
        onClick={eksporExcelRekapCepat}
        disabled={mengeksporRekap}
        aria-busy={mengeksporRekap}
      >
        <span className="ab-ikon-kotak ab-ikon-besar ab-ikon-peach">
          <DownloadIcon />
        </span>
        <span className="ab-ubin-teks">
          <span className="ab-ubin-label">Ekspor Excel Rekap</span>
          <span className="ab-ubin-sub">
            {mengeksporRekap
              ? "Menyiapkan berkas Excel…"
              : labelPeriodeBerjalan
                ? `Periode berjalan ${labelPeriodeBerjalan} — ketuk untuk unduh`
                : "Rekap honor periode berjalan — ketuk untuk unduh"}
          </span>
        </span>
      </button>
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
        {tindakan === null ? (
          <p className="a-kosong">Memuat antrean…</p>
        ) : tindakan.length === 0 ? (
          <p className="a-kosong">
            Tidak ada yang menunggu tindakan saat ini — semua antrean bersih.
          </p>
        ) : (
          tindakan.map((t, i) => (
            <div className="ab-baris" key={`${t.href}-${t.judul}-${i}`}>
              <span className={`ab-ikon-kotak ab-ikon-besar ${t.warna}`}>{t.ikon}</span>
              <div className="ab-baris-teks">
                <p className="ab-baris-judul">{t.judul}</p>
                <p className="ab-baris-sub">{t.sub}</p>
              </div>
              <Link href={t.href} className="a-btn a-btn-outline ab-btn-tinjau">
                Tinjau
              </Link>
            </div>
          ))
        )}
      </div>

      <AdminNav aktif="beranda" />
    </div>
  );
}
