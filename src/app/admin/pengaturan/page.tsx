"use client";
import { namaTampil } from "../../../lib/nama-gelar";
import { headerOtorisasi } from "../../../lib/auth-klien";
import { bacaSnapshotAkunServer } from "../../../lib/akun-server";

import { useEffect, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import LogoSekolah from "../../../components/LogoSekolah";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import { AKUN_ADMIN } from "../../../lib/dummy";
import { bangunAntrean } from "../../../lib/keamanan";
import { akhiriSesiLogin, bacaTokenSesi } from "../../../lib/sesi-login";
import { keluarDariServer } from "../../../lib/auth-klien";
import { KUNCI_FIREBASE_SA, KUNCI_MODE } from "./bagian";
import AvatarAkun from "../../../components/AvatarAkun";
import { useProfilAkun } from "../../../lib/profil-akun";
import { tarikSetelanSekali } from "../../../lib/setelan-klien";
import { bacaModePiket } from "../../../lib/mode-piket";

/* ---------- Ikon ---------- */

function CapIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.8 22 8.8 12 13.8 2 8.8 12 3.8Z" />
      <path d="M6 11.3v4c0 1.6 2.7 2.9 6 2.9s6-1.3 6-2.9v-4" />
      <path d="M22 8.8v5" />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h11A1.5 1.5 0 0 1 18.5 6v1" />
      <path d="M3.5 7v10A2.5 2.5 0 0 0 6 19.5h13a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 19 8.5H6A2.5 2.5 0 0 1 3.5 6" />
      <path d="M16.8 13.5h.01" strokeWidth="2.4" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <circle cx="8.6" cy="9.8" r="1.6" />
      <path d="m5 18 5.2-5.2a1.6 1.6 0 0 1 2.3 0L17 17.3" />
      <path d="m14.5 15.5 1.7-1.7a1.6 1.6 0 0 1 2.3 0L21 16.3" />
    </svg>
  );
}

function MapPinIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s-6.8-5.6-6.8-10.4a6.8 6.8 0 1 1 13.6 0C18.8 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.2" r="2.5" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5Z" />
      <path d="M8.5 10.5h7M8.5 13.5h4.5" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 9.5a6 6 0 1 0-12 0c0 5-2.2 6.2-2.2 6.2h16.4S18 14.5 18 9.5" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function FlameIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2c.6 3-1 4.6-2.2 6C8.5 10.6 7.5 12 7.5 14a4.5 4.5 0 0 0 9 0c0-1.2-.5-2.2-1.1-3.2-.5 1-1.2 1.6-2.1 1.9.5-2.9-.2-6.6-1.3-9.5Z" />
      <path d="M9.8 21.2A6.8 6.8 0 0 1 5.5 15c0-2 .9-3.6 1.9-5.1" />
      <path d="M14.2 21.2A6.8 6.8 0 0 0 18.5 15c0-1.5-.5-2.8-1.2-4" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 3.5V8h-4.5" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7.5" cy="16.5" r="4" />
      <path d="M10.8 13.2 20.5 3.5" />
      <path d="m16 8 3 3" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 5 5.6v5.2c0 4.5 3 7.7 7 9.2 4-1.5 7-4.7 7-9.2V5.6L12 3Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </svg>
  );
}

function PenIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" />
    </svg>
  );
}

function DatabaseIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" />
      <path d="M4.5 5.5v13c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8v-13" />
      <path d="M4.5 12c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8" />
    </svg>
  );
}

function CalendarClockIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.8h17M8 3v4M16 3v4" />
      <circle cx="12" cy="14.6" r="2.9" />
      <path d="M12 12.9v1.7l1.2.8" />
    </svg>
  );
}

function PdfIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 2.8h7.6L19 7.7v12.5a1.3 1.3 0 0 1-1.3 1.3H6.5a1.3 1.3 0 0 1-1.3-1.3V4.1a1.3 1.3 0 0 1 1.3-1.3Z" />
      <path d="M13.8 2.8v5.2H19" />
      <text x="12.1" y="17.4" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="currentColor" stroke="none">
        PDF
      </text>
    </svg>
  );
}

function BookIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 6.2C10.2 4.7 7.6 4.2 4 4.5v13.2c3.6-.3 6.2.2 8 1.7 1.8-1.5 4.4-2 8-1.7V4.5c-3.6-.3-6.2.2-8 1.7Z" />
      <path d="M12 6.2v13.2" />
    </svg>
  );
}

function MoneyIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 9.5h.01M18 14.5h.01" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.8h17M8 3v4M16 3v4" />
      <path d="m9.5 16.5 2 2 3.5-3.8" />
    </svg>
  );
}

function AdminUsersIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
      <path d="M16 5.4a3.2 3.2 0 0 1 0 5.9M17.8 15.3c1.5.7 2.4 2 2.7 4.2" />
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
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h-7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7" />
      <path d="M10 12h11" />
      <path d="m17.5 8 3.5 4-3.5 4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/* ---------- Halaman: menu Pengaturan Admin (pola Pengaturan Guru) ---------- */

const KUNCI_AKUN_AKTIF = "presensi-v2:akun-aktif";

interface ItemMenu {
  href: string;
  judul: string;
  sub: string;
  ikon: React.ReactNode;
}

export default function PengaturanAdminPage() {
  const router = useRouter();
  const profil = useProfilAkun();
  const [email, setEmail] = useState<string>(AKUN_ADMIN.email);
  const [nama, setNama] = useState<string>(AKUN_ADMIN.nama);
  const [peran, setPeran] = useState<string>("admin");
  const [subMode, setSubMode] = useState("Per 2 Minggu");
  const [subModePiket, setSubModePiket] = useState("Mode Bebas");
  const [subFb, setSubFb] = useState("Belum terhubung");
  const [subTelegram, setSubTelegram] = useState("ACC dari grup Telegram — belum terhubung");
  const [subAntrean, setSubAntrean] = useState("Reset, lupa & ubah kata sandi guru");
  const [modalKeluar, setModalKeluar] = useState(false);
  const [sedangKeluar, setSedangKeluar] = useState(false);

  useEffect(() => {
    try {
      /* Identitas+peran dari snapshot sesi SERVER (menu khusus
         pemilik tidak bergantung kunci lama/daftar lokal). */
      const snap = bacaSnapshotAkunServer();
      if (snap) {
        if (snap.email.trim()) setEmail(snap.email);
        if (snap.peran.trim()) setPeran(snap.peran);
        if (snap.nama.trim()) setNama(snap.nama);
      } else {
        const mentah = window.localStorage.getItem(KUNCI_AKUN_AKTIF);
        if (mentah) {
          const sesi = JSON.parse(mentah) as { email?: string; peran?: string; nama?: string };
          if (sesi.email?.trim()) setEmail(sesi.email);
          if (sesi.peran?.trim()) setPeran(sesi.peran);
          if (sesi.nama?.trim()) setNama(sesi.nama);
        }
      }
      const menungguSandi = bangunAntrean().length;
      if (menungguSandi > 0) {
        setSubAntrean(`${menungguSandi} menunggu keputusan Anda`);
      }
      const m = window.localStorage.getItem(KUNCI_MODE);
      setSubMode(m === "bulan" ? "Per Bulan" : "Per 2 Minggu");
      const terapkanModePiket = () =>
        setSubModePiket(
          bacaModePiket() === "ditunjuk"
            ? "Mode Ditunjuk Guru yang Absen"
            : "Mode Bebas",
        );
      terapkanModePiket();
      window.setTimeout(terapkanModePiket, 1200);
      // Migrasi Tahap A: mode gajian adalah setelan server —
      // picu tarikan; subjudul diterapkan ulang saat tiba.
      const aksesHub = (kunci: string, terapkan: () => void) => ({
        bacaCerminMentah: () => {
          try {
            return window.localStorage.getItem(kunci);
          } catch {
            return null;
          }
        },
        tulisCerminMentah: (mentah: string | null) => {
          try {
            if (mentah === null) window.localStorage.removeItem(kunci);
            else window.localStorage.setItem(kunci, mentah);
          } catch {
            /* abaikan */
          }
        },
        sesudahTarik: terapkan,
      });
      tarikSetelanSekali(
        "mode-gajian",
        aksesHub(KUNCI_MODE, () => {
          try {
            const mm = window.localStorage.getItem(KUNCI_MODE);
            setSubMode(mm === "bulan" ? "Per Bulan" : "Per 2 Minggu");
          } catch {
            /* abaikan */
          }
        })
      );
      // Status Firebase kini dari server (teredaksi).
      void (async () => {
        try {
          const r = await fetch("/api/db/firebase", { cache: "no-store", headers: { ...headerOtorisasi() } });
          if (!r.ok) return;
          const data = (await r.json()) as {
            ok?: boolean;
            terhubung?: boolean;
            projectId?: string;
          };
          if (data.ok && data.terhubung && data.projectId) {
            setSubFb(`Terhubung · ${data.projectId}`);
          }
        } catch {
          /* abaikan — subjudul mengikuti cermin lokal */
        }
      })();
      void (async () => {
        try {
          const r = await fetch("/api/db/telegram", { cache: "no-store", headers: { ...headerOtorisasi() } });
          if (!r.ok) return;
          const data = (await r.json()) as {
            ok?: boolean;
            terhubung?: boolean;
            botUsername?: string;
            konfig?: { grupNama?: string };
          };
          if (data.ok && data.terhubung) {
            setSubTelegram(
              `Terhubung · @${data.botUsername || "bot"}${data.konfig?.grupNama ? ` · ${data.konfig.grupNama}` : ""}`,
            );
          }
        } catch {
          /* abaikan */
        }
      })();
      const fb = window.localStorage.getItem(KUNCI_FIREBASE_SA);
      if (fb) {
        try {
          const data = JSON.parse(fb) as { project_id?: string };
          if (data.project_id) setSubFb(`Terhubung · ${data.project_id}`);
        } catch {
          /* berkas tersimpan tidak terbaca — tetap Belum terhubung */
        }
      }
    } catch {
      /* abaikan */
    }
  }, []);

  /* Modal keluar: tutup dengan tombol Escape. */
  useEffect(() => {
    if (!modalKeluar) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalKeluar(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalKeluar]);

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

  const pemilik = peran === "pemilik";

  const grupAplikasi: ItemMenu[] = [
    { href: "/admin/pengaturan/mode-gajian", judul: "Mode Gajian", sub: subMode, ikon: <WalletIcon /> },
    { href: "/admin/pengaturan/mode-piket", judul: "Pengaturan Guru Piket", sub: subModePiket, ikon: <CalendarClockIcon /> },
    { href: "/admin/pengaturan/logo", judul: "Logo & Nama Sekolah", sub: "Logo dan nama di halaman masuk & kepala aplikasi", ikon: <ImageIcon /> },
    { href: "/admin/pengaturan/peta", judul: "Peta Lokasi", sub: "Sumber peta kartu lokasi: Google Maps atau OpenStreetMap", ikon: <MapPinIcon /> },
    { href: "/admin/pengaturan/kontak", judul: "Kontak Bantuan", sub: "Nomor WhatsApp tujuan tombol bantuan guru", ikon: <ChatIcon /> },
    { href: "/admin/pengaturan/notifikasi", judul: "Notifikasi", sub: "Semua jenis notifikasi Admin & Guru + saklar ON/OFF", ikon: <BellIcon /> },
    { href: "/admin/pengaturan/firebase", judul: "Firebase — Notifikasi Push", sub: subFb, ikon: <FlameIcon /> },
    { href: "/admin/pengaturan/telegram", judul: "Telegram", sub: subTelegram, ikon: <ChatIcon /> },
    { href: "/admin/pengaturan/cron", judul: "Cron Eksternal", sub: "Selesai sesi otomatis lewat cron eksternal", ikon: <RefreshIcon /> },
  ];

  const grupDataAkun: ItemMenu[] = [
    { href: "/admin/pengajuan-sandi", judul: "Pengajuan Kata Sandi", sub: subAntrean, ikon: <KeyIcon /> },
    { href: "/admin/keamanan", judul: "Akun & Keamanan", sub: "Riwayat keputusan, riwayat login & sandi saya", ikon: <ShieldIcon /> },
    { href: "/admin/pengaturan/captcha", judul: "Keamanan Login — CAPTCHA", sub: "Verifikasi Cloudflare Turnstile di halaman masuk", ikon: <ShieldIcon /> },
    { href: "/admin/pengaturan/ttd", judul: "Tanda Tangan Admin", sub: "TTD penanda tangan slip gaji", ikon: <PenIcon /> },
    { href: "/admin/pengaturan/backup", judul: "Backup & Data", sub: "Unduh, pulihkan, hapus & reset data", ikon: <DatabaseIcon /> },
    { href: "/admin/pengaturan/database", judul: "Database Turso", sub: "Status koneksi & sisa kuota database", ikon: <DatabaseIcon /> },
  ];

  const grupKelola: ItemMenu[] = [
    { href: "/admin/jadwal-guru", judul: "Atur Jadwal", sub: "Jadwal mengajar, jam & JP otomatis tiap guru", ikon: <CalendarClockIcon /> },
    { href: "/admin/jadwal", judul: "Jadwal PDF", sub: "Unggah & terbitkan jadwal mengajar", ikon: <PdfIcon /> },
    { href: "/admin/pengaturan/pedoman", judul: "Pedoman & Bantuan", sub: "PDF pedoman penggunaan untuk guru & admin", ikon: <BookIcon /> },
    { href: "/admin/honor", judul: "Honor & Penyesuaian", sub: "Tarif JP, katalog & penyesuaian per guru", ikon: <MoneyIcon /> },
    { href: "/admin/libur", judul: "Hari Libur", sub: "Atur periode libur sekolah", ikon: <CalendarIcon /> },
    { href: "/admin/kelola-admin", judul: "Kelola Admin", sub: "Daftar akun admin panel ini", ikon: <AdminUsersIcon /> },
  ];

  const grup: { judul: string; item: ItemMenu[] }[] = [
    { judul: "Aplikasi", item: grupAplikasi },
    { judul: "Data & Akun", item: grupDataAkun },
    { judul: "Kelola", item: grupKelola },
  ];

  return (
    <>
      <div className="a-shell">
        <header className="a-header">
          <span className="a-logo">
            <LogoSekolah>
              <CapIcon />
            </LogoSekolah>
          </span>
          <div>
            <h1>Pengaturan Admin</h1>
            <div className="a-sub"><NamaSekolah /></div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <section className="s-profile-card" style={{ marginTop: 6 }}>
          {/* Kartu profil ADMIN: avatarnya adalah FOTO PROFIL akun
              (sumber tunggal lib/profil-akun), BUKAN logo sekolah —
              keduanya pernah tertukar di sini sehingga mengganti
              logo tampak seperti mengganti foto profil. */}
          <AvatarAkun
            foto={profil.siap ? profil.foto : null}
            inisial={profil.siap ? profil.inisial : "…"}
            nama={nama}
            kelasImg="s-avatar-img"
            kelasInisial="s-avatar"
          />
          <div className="s-profile-text">
            <h1 className="s-profile-name">{namaTampil(nama)}</h1>
            <p className="s-profile-nip">{email}</p>
            <span className={"a-pill l-pil-ikon " + (pemilik ? "a-pill-peach" : "a-pill-mint")}>
              <ShieldIcon />
              {pemilik ? "Pemilik" : "Admin"}
            </span>
          </div>
        </section>

        {grup.map((g) => (
          <div key={g.judul}>
            <h2 className="l-grup-judul">{g.judul}</h2>
            <section className="s-menu-card">
              {g.item.map((it) => (
                <Link key={it.href} href={it.href} className="s-menu-row">
                  <span className="s-menu-box">{it.ikon}</span>
                  <span className="s-menu-label">
                    {it.judul}
                    <span className="s-menu-sub s-menu-sub-netral">{it.sub}</span>
                  </span>
                  <span className="s-menu-kanan">
                    <ChevronIcon />
                  </span>
                </Link>
              ))}
            </section>
          </div>
        ))}

        <button
          type="button"
          className="s-logout-btn"
          style={{ width: "100%", border: "none", cursor: "pointer", font: "inherit", marginTop: 24 }}
          onClick={() => setModalKeluar(true)}
        >
          <LogoutIcon />
          Keluar Akun
        </button>
      </div>

      <AdminNav aktif="pengaturan" />

      {sedangKeluar && (
        <div
          role="status"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "#f6f8f7",
            display: "grid",
            placeItems: "center",
            color: "#0b5345",
            fontWeight: 700,
            fontSize: "clamp(17px, 5vw, 21px)",
          }}
        >
          Sedang keluar…
        </div>
      )}

      {modalKeluar && (
        <div className="a-modal-latar" onClick={() => setModalKeluar(false)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi keluar akun"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setModalKeluar(false)}>
              <CloseIcon />
            </button>
            <h2>Keluar dari akun?</h2>
            <p className="a-modal-sub">
              Anda akan keluar dari panel Admin Sekolah dan kembali ke halaman
              masuk. Sesi di perangkat ini akan diakhiri.
            </p>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-merah a-btn-penuh"
                onClick={() => {
                  setModalKeluar(false);
                  setSedangKeluar(true);
                }}
              >
                Ya, Keluar
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setModalKeluar(false)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
