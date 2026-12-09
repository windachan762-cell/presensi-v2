"use client";

/* Modul bersama subhalaman Pengaturan Admin.
   Setiap kartu di sini adalah pindahan persis dari halaman Pengaturan
   Admin lama (satu halaman penuh) ke subhalaman masing-masing — logika,
   kunci localStorage, dan pola draf->Simpan TIDAK berubah, hanya tempatnya. */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import TtdPad from "../../../components/TtdPad";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import { kirimNotif as kirimNotifInbox } from "../../../lib/notifikasi";
import { AKUN_ADMIN, akunEfektif, cariAkun } from "../../../lib/dummy";
import {
  CATATAN_SUMBER_BATAS,
  PAKET_TURSO,
  formatAngkaRingkas,
  formatUkuran,
  type StatusTurso,
} from "../../../lib/turso-paket";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
  type GuruAdmin,
} from "../../../lib/admin-data";
import {
  NAMA_SEKOLAH_BAWAAN,
  PANJANG_MAKS_NAMA_SEKOLAH,
  ambilNamaSekolahPublik,
  bacaNamaSekolahCermin,
  simpanNamaSekolahKeServer,
  validasiNamaSekolah,
} from "../../../lib/nama-sekolah";
import {
  kosongkanDomainDiServer,
  lupakanSinkronDomain,
  type DomainData,
} from "../../../lib/sinkron-server";
import {
  ambilPenandaDikosongkan,
  tulisPenandaDikosongkanCermin,
} from "../../../lib/data-dikosongkan";
import { mintaPopupHasil } from "../../../lib/popup-hasil";

/* ---------- Konstanta ---------- */

export const KUNCI_MODE = "presensi-v2:mode-gajian";
export const KUNCI_JANGKAR = "presensi-v2:jangkar-gajian";
export const KUNCI_LOGO = "presensi-v2:logo-sekolah";
const KUNCI_TTD_ADMIN = "presensi-v2:ttd-admin";
const KUNCI_TTD_ADMIN_NAMA = "presensi-v2:ttd-admin-nama";
const KUNCI_AKUN_AKTIF = "presensi-v2:akun-aktif";
const KUNCI_ADMIN_DAFTAR = "presensi-v2:admin-daftar";
/* Kunci yang DIPERTAHANKAN Reset Total: sesi login admin yang
   menjalankan reset, kredensial akun, daftar admin, dan penanda
   dikosongkan itu sendiri. Semua kunci data lain dihapus. */
const KUNCI_DIPERTAHANKAN_RESET: ReadonlySet<string> = new Set([
  KUNCI_AKUN_AKTIF,
  KUNCI_ADMIN_DAFTAR,
  "presensi-v2:sesi-login",
  "presensi-v2:sesi-aktif",
  "presensi-v2:tab-sesi",
  "presensi-v2:id-perangkat",
  "presensi-v2:kredensial-ubah",
  "presensi-v2:data-dikosongkan",
]);
const KUNCI_NOTIF_SETELAN = "presensi-v2:notif-setelan";
const KUNCI_NOTIF_TERKIRIM = "presensi-v2:notif-terkirim";
const KUNCI_BACKUP_PENGAMAN = "presensi-v2:backup-pengaman";
const KUNCI_KUNCI_CRON = "presensi-v2:kunci-cron";
export const KUNCI_FIREBASE_SA = "presensi-v2:firebase-sa";
const AWALAN = "presensi-v2:";

const GAYA_JUDUL: React.CSSProperties = {
  margin: 0,
  fontSize: "clamp(16px, 4.6vw, 19px)",
  color: "#14201c",
};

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

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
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

function PenIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 3 10.2 13.8" />
      <path d="M21 3 14.5 21l-4.3-7.2L3 9.5 21 3Z" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v10.5" />
      <path d="m6.8 10.2 5.2 5.2 5.2-5.2" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

function RestoreIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 14.5V4" />
      <path d="m6.8 9.3 5.2-5.2 5.2 5.2" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11.5" height="11.5" rx="2" />
      <path d="M5.5 15h-1A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v1" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 3.5V8h-4.5" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15.5v-11" />
      <path d="m6.8 9.2 5.2-5.2 5.2 5.2" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

/* ---------- Pembantu penyimpanan ---------- */

function bacaMentah(kunci: string): string | null {
  try {
    return window.localStorage.getItem(kunci);
  } catch {
    return null;
  }
}

function hitungRecord(kunci: string): number {
  const mentah = bacaMentah(kunci);
  if (mentah === null) return 0;
  try {
    const data: unknown = JSON.parse(mentah);
    if (Array.isArray(data)) return data.length;
    if (data && typeof data === "object") return 1;
    return 1;
  } catch {
    return 1;
  }
}

function kumpulkanSemuaKunci(): Record<string, string> {
  const data: Record<string, string> = {};
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(AWALAN)) {
        const v = window.localStorage.getItem(k);
        if (v !== null) data[k] = v;
      }
    }
  } catch {
    /* abaikan */
  }
  return data;
}

function semuaKunciTersimpan(): string[] {
  return Object.keys(kumpulkanSemuaKunci());
}

/**
 * Kunci sesi/perangkat yang TIDAK PERNAH masuk berkas backup dan tidak
 * diterapkan dari berkas pulih: sesi login, registri sesi aktif, id
 * perangkat, dan backup pengaman itu sendiri. Kunci ini milik perangkat
 * & sesi berjalan — memindahkannya antar perangkat merusak penegakan
 * satu perangkat dan dapat menghidupkan sesi asing.
 */
const KUNCI_DIKCUALIKAN_BACKUP = [
  "presensi-v2:sesi-login",
  "presensi-v2:sesi-aktif",
  "presensi-v2:id-perangkat",
  KUNCI_BACKUP_PENGAMAN,
];

function dikecualikanDariBackup(kunci: string): boolean {
  return KUNCI_DIKCUALIKAN_BACKUP.includes(kunci);
}

/** Kumpulan kunci untuk berkas backup/snapshot: tanpa kunci sesi/perangkat. */
function kumpulkanUntukBackup(): Record<string, string> {
  const semua = kumpulkanSemuaKunci();
  const hasil: Record<string, string> = {};
  for (const [k, v] of Object.entries(semua)) {
    if (!dikecualikanDariBackup(k)) hasil[k] = v;
  }
  return hasil;
}

/**
 * Sandi EFEKTIF akun sesi yang sedang masuk — memakai akunEfektif()
 * (override ganti email/sandi diterapkan), BUKAN sandi dasar dummy,
 * agar konfirmasi Backup/Pulihkan/Reset tetap cocok setelah admin
 * mengganti sandinya sendiri.
 */
function sandiSesi(): string {
  const mentah = bacaMentah(KUNCI_AKUN_AKTIF);
  if (mentah) {
    try {
      const sesi = JSON.parse(mentah) as { email?: string; peran?: string };
      if (sesi.email) {
        const cocok = cariAkun(sesi.email);
        if (cocok) return cocok.kataSandi;
      }
      if (sesi.peran) {
        const viaPeran = akunEfektif().find((a) => a.peran === sesi.peran);
        if (viaPeran) return viaPeran.kataSandi;
      }
    } catch {
      /* abaikan */
    }
  }
  return akunEfektif().find((a) => a.peran === "pemilik")?.kataSandi ?? AKUN_ADMIN.kataSandi;
}

function formatWaktu(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buatKunciCron(): string {
  const huruf = "abcdef0123456789";
  const buf = new Uint32Array(24);
  try {
    window.crypto.getRandomValues(buf);
  } catch {
    for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 4294967296);
  }
  let hasil = "";
  for (let i = 0; i < buf.length; i++) hasil += huruf[buf[i] % 16];
  return hasil;
}

/** Tampilkan tanda "Tersimpan" sesaat pada kartu terkait. */
function tandaiTersimpan(atur: (v: boolean) => void) {
  atur(true);
  window.setTimeout(() => atur(false), 2600);
}

/* ---------- Kepala subhalaman (pola admin: panah kembali -> menu Pengaturan) ---------- */

export function KepalaSubPengaturan({ judul, sub }: { judul: string; sub: string }) {
  const router = useRouter();
  return (
    <header className="l-subheader">
      <button
        type="button"
        className="l-back-btn"
        aria-label="Kembali"
        onClick={() => router.push("/admin/pengaturan")}
      >
        <ArrowLeftIcon />
      </button>
      <div>
        <h1>{judul}</h1>
        <div className="l-sub">{sub}</div>
      </div>
      <div className="ms-wadah">
        <ModeSwitch />
        <NotifBell />
      </div>
    </header>
  );
}

/* ---------- Kartu Mode Gajian ---------- */

export function KartuModeGajian() {
  const [mode, setMode] = useState<"bulan" | "2minggu">("2minggu");
  const [jangkar, setJangkar] = useState("2026-12-07");
  const [modeTersimpan, setModeTersimpan] = useState<"bulan" | "2minggu">("2minggu");
  const [jangkarTersimpan, setJangkarTersimpan] = useState("2026-12-07");
  const [tandaMode, setTandaMode] = useState(false);

  useEffect(() => {
    try {
      const m = window.localStorage.getItem(KUNCI_MODE);
      if (m === "bulan" || m === "2minggu") {
        setMode(m);
        setModeTersimpan(m);
      }
      const j = window.localStorage.getItem(KUNCI_JANGKAR);
      if (j) {
        setJangkar(j);
        setJangkarTersimpan(j);
      }
    } catch {
      /* abaikan */
    }
  }, []);

  function simpanModeGajian() {
    try {
      window.localStorage.setItem(KUNCI_MODE, mode);
      if (jangkar) window.localStorage.setItem(KUNCI_JANGKAR, jangkar);
    } catch {
      mintaPopupHasil({
        sukses: false,
        judul: "Mode Gajian Gagal Disimpan",
        pesan: "Penyimpanan perangkat tidak dapat ditulis (penuh atau ditolak peramban).",
      });
      return;
    }
    setModeTersimpan(mode);
    setJangkarTersimpan(jangkar);
    tandaiTersimpan(setTandaMode);
    mintaPopupHasil({
      sukses: true,
      judul: "Mode Gajian Tersimpan",
      pesan: `Mode gajian kini ${mode === "bulan" ? "Per Bulan" : "Per 2 Minggu"}${jangkar ? `, periode pertama dimulai ${jangkar}` : ""}.`,
    });
  }

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Mode Gajian</h2>
      <div className="l-seg l-jarak-atas" role="radiogroup" aria-label="Mode gajian">
        <button
          type="button"
          role="radio"
          aria-checked={mode === "bulan"}
          className={"l-seg-btn" + (mode === "bulan" ? " aktif" : "")}
          onClick={() => setMode("bulan")}
        >
          Per Bulan
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={mode === "2minggu"}
          className={"l-seg-btn" + (mode === "2minggu" ? " aktif" : "")}
          onClick={() => setMode("2minggu")}
        >
          Per 2 Minggu
        </button>
      </div>
      <label className="a-label" htmlFor="jangkar-gajian">
        Periode gajian pertama dimulai
      </label>
      <input
        id="jangkar-gajian"
        type="date"
        className="a-input"
        value={jangkar}
        onChange={(e) => setJangkar(e.target.value)}
      />
      <p className="l-catatan">Periode berikutnya dihitung otomatis dari tanggal ini.</p>
      <div className="l-aksi-row">
        <button
          type="button"
          className="a-btn a-btn-hijau"
          onClick={simpanModeGajian}
          disabled={mode === modeTersimpan && jangkar === jangkarTersimpan}
        >
          Simpan
        </button>
        {tandaMode && (
          <span className="a-pill a-pill-mint" role="status">
            Tersimpan
          </span>
        )}
      </div>
    </section>
  );
}

/* ---------- Kartu Nama Sekolah / Yayasan ---------- */

export function KartuNamaSekolah() {
  const [namaTersimpan, setNamaTersimpan] = useState(NAMA_SEKOLAH_BAWAAN);
  const [drafNama, setDrafNama] = useState(NAMA_SEKOLAH_BAWAAN);
  const [tandaNama, setTandaNama] = useState(false);
  const [sibukNama, setSibukNama] = useState(false);
  const [galatNama, setGalatNama] = useState<string | null>(null);

  useEffect(() => {
    const awal = bacaNamaSekolahCermin();
    setNamaTersimpan(awal);
    setDrafNama(awal);
    /* Segarkan dari server: nilai server yang menang. */
    void ambilNamaSekolahPublik().then((nama) => {
      setNamaTersimpan(nama);
      setDrafNama(nama);
    });
  }, []);

  async function simpanNama() {
    const galat = validasiNamaSekolah(drafNama);
    if (galat) {
      setGalatNama(galat);
      mintaPopupHasil({
        sukses: false,
        judul: "Nama Gagal Disimpan",
        pesan: galat,
      });
      return;
    }
    setGalatNama(null);
    setSibukNama(true);
    try {
      const tersimpan = await simpanNamaSekolahKeServer(drafNama);
      setNamaTersimpan(tersimpan);
      setDrafNama(tersimpan);
      tandaiTersimpan(setTandaNama);
      mintaPopupHasil({
        sukses: true,
        judul: "Nama Sekolah Tersimpan",
        pesan: `Nama sekolah / yayasan kini "${tersimpan}" dan berlaku untuk semua perangkat.`,
      });
    } catch (e) {
      const pesan =
        e instanceof Error ? e.message : "Gagal menyimpan nama sekolah / yayasan.";
      setGalatNama(pesan);
      mintaPopupHasil({ sukses: false, judul: "Nama Gagal Disimpan", pesan });
    } finally {
      setSibukNama(false);
    }
  }

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Nama Sekolah / Yayasan</h2>
      <p style={{ margin: "10px 0 0", color: "#5b6b66", fontSize: "clamp(13px, 3.7vw, 14.5px)", lineHeight: 1.55 }}>
        Nama ini tampil penuh di kepala halaman guru &amp; admin serta di
        halaman masuk. Perubahan berlaku untuk semua perangkat.
      </p>
      <label className="a-label" htmlFor="nama-sekolah">
        Nama Sekolah / Yayasan
      </label>
      <input
        id="nama-sekolah"
        type="text"
        className="a-input"
        value={drafNama}
        maxLength={PANJANG_MAKS_NAMA_SEKOLAH + 10}
        onChange={(e) => setDrafNama(e.target.value)}
        placeholder={NAMA_SEKOLAH_BAWAAN}
        autoComplete="off"
      />
      <p className="l-catatan">
        Tidak boleh kosong, maksimal {PANJANG_MAKS_NAMA_SEKOLAH} karakter.
      </p>
      {galatNama && (
        <p className="l-catatan" role="alert" style={{ color: "#b3261e" }}>
          {galatNama}
        </p>
      )}
      <div className="l-aksi-row">
        <button
          type="button"
          className="a-btn a-btn-hijau"
          onClick={simpanNama}
          disabled={sibukNama || drafNama.trim() === namaTersimpan}
        >
          {sibukNama ? "Menyimpan…" : "Simpan"}
        </button>
        {tandaNama && (
          <span className="a-pill a-pill-mint" role="status">
            Tersimpan
          </span>
        )}
      </div>
    </section>
  );
}

/* ---------- Kartu Logo Sekolah ---------- */

export function KartuLogo() {
  const logoRef = useRef<HTMLInputElement>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [logoBaru, setLogoBaru] = useState<string | null>(null);
  const [tandaLogo, setTandaLogo] = useState(false);

  useEffect(() => {
    try {
      setLogo(window.localStorage.getItem(KUNCI_LOGO));
    } catch {
      /* abaikan */
    }
  }, []);

  function pilihLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maks = 256;
      const skala = Math.min(1, maks / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * skala));
      canvas.height = Math.max(1, Math.round(img.height * skala));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/png");
      setLogoBaru(dataUrl);
    };
    img.src = url;
  }

  function simpanLogo() {
    if (!logoBaru) return;
    try {
      window.localStorage.setItem(KUNCI_LOGO, logoBaru);
    } catch {
      mintaPopupHasil({
        sukses: false,
        judul: "Logo Gagal Disimpan",
        pesan: "Penyimpanan perangkat tidak dapat ditulis (penuh atau ditolak peramban).",
      });
      return;
    }
    setLogo(logoBaru);
    setLogoBaru(null);
    tandaiTersimpan(setTandaLogo);
    mintaPopupHasil({
      sukses: true,
      judul: "Logo Tersimpan",
      pesan: "Logo sekolah baru telah diterapkan.",
    });
  }

  const logoTampil = logoBaru ?? logo;

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Logo Sekolah</h2>
      <div className="l-logo-baris l-jarak-atas">
        <span className="l-logo-kotak">
          {logoTampil ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoTampil} alt="Logo sekolah saat ini" />
          ) : (
            <CapIcon />
          )}
        </span>
        <div style={{ flex: "1 1 180px", minWidth: 0 }}>
          <p style={{ margin: 0, color: "#5b6b66", fontSize: "clamp(13px, 3.7vw, 14.5px)", lineHeight: 1.55 }}>
            Logo tampil di halaman masuk dan kepala halaman aplikasi.
          </p>
          <button
            type="button"
            className="a-btn a-btn-outline l-jarak-atas"
            onClick={() => logoRef.current?.click()}
          >
            Ganti Logo
          </button>
          <input ref={logoRef} type="file" accept="image/*" hidden onChange={pilihLogo} />
          {logoBaru && (
            <p className="l-catatan" style={{ marginTop: 10 }}>
              Logo baru sudah dipilih dan tampil sebagai pratinjau. Klik Simpan untuk
              menerapkannya.
            </p>
          )}
          <div className="l-aksi-row">
            <button
              type="button"
              className="a-btn a-btn-hijau"
              onClick={simpanLogo}
              disabled={!logoBaru}
            >
              Simpan
            </button>
            {tandaLogo && (
              <span className="a-pill a-pill-mint" role="status">
                Tersimpan
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Kartu TTD Admin ---------- */

export function KartuTtdAdmin() {
  const [ttdAdmin, setTtdAdmin] = useState<string | null>(null);
  const [ttdHasil, setTtdHasil] = useState<string | null>(null);
  const [modeGambarTtd, setModeGambarTtd] = useState(false);
  const [namaTtd, setNamaTtd] = useState("");
  const [pesanTtd, setPesanTtd] = useState("");
  const [modalHapusTtd, setModalHapusTtd] = useState(false);

  useEffect(() => {
    try {
      const t = window.localStorage.getItem(KUNCI_TTD_ADMIN);
      if (t) setTtdAdmin(t);
      else setModeGambarTtd(true);
      setNamaTtd(window.localStorage.getItem(KUNCI_TTD_ADMIN_NAMA) ?? "");
    } catch {
      setModeGambarTtd(true);
    }
  }, []);

  /* Modal Hapus TTD: tutup dengan tombol Escape (audit R9). */
  useEffect(() => {
    if (!modalHapusTtd) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalHapusTtd(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalHapusTtd]);

  function simpanTtdAdmin() {
    if (!ttdHasil) return;
    try {
      window.localStorage.setItem(KUNCI_TTD_ADMIN, ttdHasil);
      window.localStorage.setItem(KUNCI_TTD_ADMIN_NAMA, namaTtd.trim());
    } catch {
      mintaPopupHasil({
        sukses: false,
        judul: "TTD Gagal Disimpan",
        pesan: "Penyimpanan perangkat tidak dapat ditulis (penuh atau ditolak peramban).",
      });
      return;
    }
    setTtdAdmin(ttdHasil);
    setTtdHasil(null);
    setModeGambarTtd(false);
    setPesanTtd("TTD admin berhasil disimpan.");
    mintaPopupHasil({
      sukses: true,
      judul: "TTD Admin Tersimpan",
      pesan: "TTD admin berhasil disimpan.",
    });
  }

  function hapusTtdAdmin() {
    try {
      window.localStorage.removeItem(KUNCI_TTD_ADMIN);
    } catch {
      /* abaikan */
    }
    setTtdAdmin(null);
    setTtdHasil(null);
    setModalHapusTtd(false);
    setModeGambarTtd(true);
    setPesanTtd("TTD admin telah dihapus.");
    mintaPopupHasil({
      sukses: true,
      judul: "TTD Admin Dihapus",
      pesan: "TTD admin telah dihapus.",
    });
  }

  return (
    <>
      <section className="a-card">
        <h2 style={GAYA_JUDUL}>TTD Admin</h2>
        <p className="l-catatan">
          Tanda tangan penanda tangan slip gaji dari pihak Admin Sekolah.
          Gambarlah dengan jari atau mouse; garis panduan tidak ikut
          tersimpan.
        </p>
        <label className="a-label" htmlFor="ttd-admin-nama">
          Nama Penanda Tangan
        </label>
        <input
          id="ttd-admin-nama"
          type="text"
          className="a-input"
          placeholder="Contoh: Nur Windasari, S.Pd."
          value={namaTtd}
          onChange={(e) => {
            setNamaTtd(e.target.value);
            try {
              window.localStorage.setItem(KUNCI_TTD_ADMIN_NAMA, e.target.value);
            } catch {
              /* abaikan */
            }
          }}
        />
        {pesanTtd && (
          <div className="a-sukses l-jarak-atas" role="status">
            {pesanTtd}
          </div>
        )}
        {modeGambarTtd ? (
          <div className="l-jarak-atas">
            <TtdPad
              onHasil={(d) => {
                setTtdHasil(d);
                setPesanTtd("");
              }}
            />
            <div className="l-aksi-row">
              <button
                type="button"
                className="a-btn a-btn-hijau"
                onClick={simpanTtdAdmin}
                disabled={!ttdHasil}
              >
                <PenIcon />
                Simpan TTD
              </button>
              {ttdAdmin && (
                <button
                  type="button"
                  className="a-btn a-btn-abu"
                  onClick={() => {
                    setTtdHasil(null);
                    setModeGambarTtd(false);
                  }}
                >
                  Batal
                </button>
              )}
            </div>
          </div>
        ) : (
          ttdAdmin && (
            <>
              <div
                className="l-jarak-atas"
                style={{
                  border: "1.5px solid #e2e8f0",
                  borderRadius: 12,
                  background: "#fff",
                  padding: 16,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ttdAdmin}
                  alt="Pratinjau tanda tangan admin tersimpan"
                  style={{ maxWidth: "100%", maxHeight: 150, display: "block" }}
                />
              </div>
              <div className="l-aksi-row">
                <button
                  type="button"
                  className="a-btn a-btn-outline"
                  onClick={() => {
                    setTtdHasil(null);
                    setPesanTtd("");
                    setModeGambarTtd(true);
                  }}
                >
                  <PenIcon />
                  Ganti TTD
                </button>
                <button
                  type="button"
                  className="a-btn a-btn-outline-merah"
                  onClick={() => setModalHapusTtd(true)}
                >
                  Hapus TTD
                </button>
              </div>
            </>
          )
        )}
      </section>

      {modalHapusTtd && (
        <div className="a-modal-latar">
          <div className="a-modal" role="dialog" aria-modal="true" aria-label="Konfirmasi hapus TTD admin">
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setModalHapusTtd(false)}>
              <CloseIcon />
            </button>
            <h2>Hapus TTD Admin?</h2>
            <p className="a-modal-sub">
              TTD penanda tangan yang tersimpan akan dihapus dari perangkat
              ini. Anda dapat membuatnya lagi kapan saja.
            </p>
            <div className="a-modal-aksi">
              <button type="button" className="a-btn a-btn-merah a-btn-penuh" onClick={hapusTtdAdmin}>
                Ya, Hapus TTD
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setModalHapusTtd(false)}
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

/* ---------- Kartu Notifikasi ---------- */

interface SetelanNotif {
  induk: boolean;
  presensiMenunggu: boolean;
  presensiAcc: boolean;
  presensiDitolak: boolean;
  jadwalBaru: boolean;
  pengingatSesi: boolean;
}

const SETELAN_AWAL: SetelanNotif = {
  induk: true,
  presensiMenunggu: true,
  presensiAcc: true,
  presensiDitolak: true,
  jadwalBaru: true,
  pengingatSesi: true,
};

const JENIS_NOTIF: { kunci: keyof Omit<SetelanNotif, "induk">; label: string; sub: string }[] = [
  { kunci: "presensiMenunggu", label: "Presensi Menunggu", sub: "Ke Admin Sekolah saat ada presensi baru menunggu verifikasi" },
  { kunci: "presensiAcc", label: "Presensi Di-ACC", sub: "Ke guru pemilik presensi saat presensinya disetujui" },
  { kunci: "presensiDitolak", label: "Presensi Ditolak", sub: "Ke guru pemilik presensi saat presensinya ditolak" },
  { kunci: "jadwalBaru", label: "Jadwal Baru", sub: "Ke semua guru saat admin menerbitkan jadwal PDF baru" },
  { kunci: "pengingatSesi", label: "Pengingat Sesi", sub: "Ke guru pemilik sesi ±10 menit sebelum sesi berakhir" },
];

interface NotifTerkirim {
  judul: string;
  isi: string;
  target: string;
  waktu: string;
}

function Saklar({
  label,
  sub,
  aktif,
  nonaktif,
  onUbah,
}: {
  label: string;
  sub?: string;
  aktif: boolean;
  nonaktif?: boolean;
  onUbah: (v: boolean) => void;
}) {
  return (
    <div className="l-saklar-baris">
      <div className="l-saklar-teks">
        <span className="l-saklar-label">{label}</span>
        {sub && <span className="l-saklar-sub">{sub}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={aktif}
        aria-label={label}
        className={"l-saklar" + (aktif ? " nyala" : "")}
        disabled={nonaktif}
        onClick={() => onUbah(!aktif)}
      >
        <span className="l-saklar-tombol" />
      </button>
    </div>
  );
}

export function KartuNotifikasi() {
  const [setelan, setSetelan] = useState<SetelanNotif>(SETELAN_AWAL);
  const [setelanTersimpan, setSetelanTersimpan] = useState<SetelanNotif>(SETELAN_AWAL);
  const [tandaNotif, setTandaNotif] = useState(false);
  const [daftarGuru, setDaftarGuru] = useState<GuruAdmin[]>([]);
  const [judulNotif, setJudulNotif] = useState("");
  const [isiNotif, setIsiNotif] = useState("");
  const [targetMode, setTargetMode] = useState<"semua" | "tertentu">("semua");
  const [guruTarget, setGuruTarget] = useState("");
  const [errorNotif, setErrorNotif] = useState("");
  const [suksesNotif, setSuksesNotif] = useState("");
  const [riwayatNotif, setRiwayatNotif] = useState<NotifTerkirim[]>([]);

  useEffect(() => {
    try {
      const s = window.localStorage.getItem(KUNCI_NOTIF_SETELAN);
      if (s) {
        const parsed = JSON.parse(s) as Partial<SetelanNotif>;
        const gabung = { ...SETELAN_AWAL, ...parsed };
        setSetelan(gabung);
        setSetelanTersimpan(gabung);
      }
      const r = window.localStorage.getItem(KUNCI_NOTIF_TERKIRIM);
      if (r) {
        const parsed = JSON.parse(r) as NotifTerkirim[];
        if (Array.isArray(parsed)) setRiwayatNotif(parsed.slice(0, 5));
      }
      const guru = gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus());
      setDaftarGuru(guru);
      if (guru.length > 0) setGuruTarget(guru[0].nama);
    } catch {
      /* abaikan */
    }
  }, []);

  function simpanSetelan() {
    try {
      window.localStorage.setItem(KUNCI_NOTIF_SETELAN, JSON.stringify(setelan));
    } catch {
      mintaPopupHasil({
        sukses: false,
        judul: "Setelan Notifikasi Gagal Disimpan",
        pesan: "Penyimpanan perangkat tidak dapat ditulis (penuh atau ditolak peramban).",
      });
      return;
    }
    setSetelanTersimpan(setelan);
    tandaiTersimpan(setTandaNotif);
    mintaPopupHasil({
      sukses: true,
      judul: "Setelan Notifikasi Tersimpan",
      pesan: "Setelan notifikasi telah diperbarui.",
    });
  }

  function catatNotif(target: string, judul: string, isi: string) {
    const entri: NotifTerkirim = { judul, isi, target, waktu: new Date().toISOString() };
    const baru = [entri, ...riwayatNotif].slice(0, 5);
    setRiwayatNotif(baru);
    try {
      window.localStorage.setItem(KUNCI_NOTIF_TERKIRIM, JSON.stringify(baru));
    } catch {
      /* abaikan */
    }
  }

  function kirimNotif() {
    if (!judulNotif.trim() || !isiNotif.trim()) {
      const pesan = "Judul dan isi pesan wajib diisi.";
      setErrorNotif(pesan);
      setSuksesNotif("");
      mintaPopupHasil({
        sukses: false,
        judul: "Notifikasi Gagal Dikirim",
        pesan,
      });
      return;
    }
    const target = targetMode === "semua" ? "Semua Guru" : guruTarget || "Guru Tertentu";
    catatNotif(target, judulNotif.trim(), isiNotif.trim());
    if (targetMode === "semua") {
      kirimNotifInbox(
        { tipe: "peran", peran: "guru" },
        "umum",
        judulNotif.trim(),
        isiNotif.trim()
      );
    } else if (guruTarget) {
      kirimNotifInbox(
        { tipe: "nama", nama: guruTarget },
        "umum",
        judulNotif.trim(),
        isiNotif.trim()
      );
    }
    setErrorNotif("");
    setSuksesNotif(`Notifikasi berhasil dikirim ke ${target}.`);
    setJudulNotif("");
    setIsiNotif("");
    mintaPopupHasil({
      sukses: true,
      judul: "Notifikasi Terkirim",
      pesan: `Notifikasi berhasil dikirim ke ${target}.`,
    });
  }

  function kirimUji() {
    const judul = judulNotif.trim() || "Notifikasi Uji";
    const isi = isiNotif.trim() || "Ini pesan uji dari panel Admin Sekolah.";
    catatNotif("Perangkat ini (uji)", judul, isi);
    let namaAdmin: string = AKUN_ADMIN.nama;
    try {
      const mentah = window.localStorage.getItem(KUNCI_AKUN_AKTIF);
      if (mentah) {
        const sesi = JSON.parse(mentah) as { nama?: string };
        if (sesi.nama?.trim()) namaAdmin = sesi.nama;
      }
    } catch {
      /* abaikan */
    }
    kirimNotifInbox({ tipe: "nama", nama: namaAdmin }, "umum", judul, isi);
    setErrorNotif("");
    setSuksesNotif("Notifikasi uji berhasil dikirim ke perangkat ini.");
    mintaPopupHasil({
      sukses: true,
      judul: "Notifikasi Uji Terkirim",
      pesan: "Notifikasi uji berhasil dikirim ke perangkat ini.",
    });
  }

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Notifikasi</h2>

      <div className="l-saklar-grup">
        <Saklar
          label="Semua Notifikasi"
          sub="Saklar induk untuk seluruh notifikasi otomatis"
          aktif={setelan.induk}
          onUbah={(v) => setSetelan({ ...setelan, induk: v })}
        />
        {JENIS_NOTIF.map((j) => (
          <Saklar
            key={j.kunci}
            label={j.label}
            sub={j.sub}
            aktif={setelan.induk && setelan[j.kunci]}
            nonaktif={!setelan.induk}
            onUbah={(v) => setSetelan({ ...setelan, [j.kunci]: v })}
          />
        ))}
      </div>

      <div className="l-aksi-row">
        <button
          type="button"
          className="a-btn a-btn-hijau"
          onClick={simpanSetelan}
          disabled={JSON.stringify(setelan) === JSON.stringify(setelanTersimpan)}
        >
          Simpan
        </button>
        {tandaNotif && (
          <span className="a-pill a-pill-mint" role="status">
            Tersimpan
          </span>
        )}
      </div>

      <h3 className="l-subjudul">Kirim Notifikasi Khusus</h3>
      <label className="a-label" htmlFor="notif-target">
        Target Penerima
      </label>
      <select
        id="notif-target"
        className="a-select"
        value={targetMode}
        onChange={(e) => setTargetMode(e.target.value as "semua" | "tertentu")}
      >
        <option value="semua">Semua Guru</option>
        <option value="tertentu">Guru Tertentu</option>
      </select>
      {targetMode === "tertentu" && (
        <>
          <label className="a-label" htmlFor="notif-guru">
            Pilih Guru
          </label>
          <select
            id="notif-guru"
            className="a-select"
            value={guruTarget}
            onChange={(e) => setGuruTarget(e.target.value)}
          >
            {daftarGuru.map((g) => (
              <option key={g.id} value={g.nama}>
                {g.nama}
              </option>
            ))}
          </select>
        </>
      )}
      <label className="a-label" htmlFor="notif-judul">
        Judul Notifikasi
      </label>
      <input
        id="notif-judul"
        type="text"
        className="a-input"
        placeholder="Contoh: Jadwal presensi pekan ini"
        value={judulNotif}
        onChange={(e) => setJudulNotif(e.target.value)}
      />
      <label className="a-label" htmlFor="notif-isi">
        Isi Pesan
      </label>
      <textarea
        id="notif-isi"
        className="a-textarea"
        placeholder="Tulis isi pesan untuk guru…"
        value={isiNotif}
        onChange={(e) => setIsiNotif(e.target.value)}
      />

      {errorNotif && (
        <div className="a-error l-jarak-atas" role="alert">
          {errorNotif}
        </div>
      )}
      {suksesNotif && (
        <div className="a-sukses l-jarak-atas" role="status">
          {suksesNotif}
        </div>
      )}

      <div className="l-aksi-row">
        <button type="button" className="a-btn a-btn-outline" onClick={kirimUji}>
          Kirim Uji
        </button>
        <button type="button" className="a-btn a-btn-hijau" onClick={kirimNotif}>
          <SendIcon />
          Kirim Notifikasi
        </button>
      </div>

      <p className="l-catatan">
        Panel tampilan tahap frontend — pengiriman push FCM aktif pada tahap backend.
      </p>

      {riwayatNotif.length > 0 && (
        <>
          <h3 className="l-subjudul">Terakhir Terkirim</h3>
          <div className="l-notif-riwayat">
            {riwayatNotif.map((n, i) => (
              <div key={n.waktu + "-" + i} className="l-notif-item">
                <div className="l-notif-judul">{n.judul}</div>
                <div className="l-notif-meta">
                  {n.target} · {formatWaktu(n.waktu)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/* ---------- Kartu Firebase Service Account ---------- */

export function KartuFirebase() {
  const [fbInfo, setFbInfo] = useState<{ projectId: string; clientEmail: string } | null>(null);
  const [fbTeks, setFbTeks] = useState("");
  const [fbError, setFbErrorMentah] = useState("");
  /* Galat validasi Service Account juga tampil sebagai popup hasil
     beserta penyebabnya; membersihkan galat tidak memunculkan popup. */
  function setFbError(teks: string) {
    setFbErrorMentah(teks);
    if (teks) {
      mintaPopupHasil({
        sukses: false,
        judul: "Service Account Gagal Disimpan",
        pesan: teks,
      });
    }
  }
  const [fbEdit, setFbEdit] = useState(true);
  const [tandaFb, setTandaFb] = useState(false);
  const fbRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const fb = window.localStorage.getItem(KUNCI_FIREBASE_SA);
      if (fb) {
        try {
          const data = JSON.parse(fb) as { project_id?: string; client_email?: string };
          if (data.project_id && data.client_email) {
            setFbInfo({ projectId: data.project_id, clientEmail: data.client_email });
            setFbEdit(false);
          }
        } catch {
          /* berkas tersimpan tidak terbaca — anggap belum terhubung */
        }
      }
    } catch {
      /* abaikan */
    }
  }, []);

  function pilihBerkasFb(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    f.text()
      .then((teks) => {
        setFbTeks(teks);
        setFbError("");
      })
      .catch(() => setFbError("Berkas tidak dapat dibaca. Coba unggah ulang berkas .json-nya."));
  }

  function simpanFb() {
    const teks = fbTeks.trim();
    if (!teks) {
      setFbError("Unggah berkas .json atau tempel isi berkasnya dulu, lalu klik Simpan Service Account.");
      return;
    }
    let data: unknown;
    try {
      data = JSON.parse(teks);
    } catch {
      setFbError("Isi berkas bukan JSON yang valid. Pastikan seluruh isi berkas .json tersalin utuh tanpa terpotong.");
      return;
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      setFbError("Isi berkas bukan objek JSON Service Account yang benar.");
      return;
    }
    const obj = data as Record<string, unknown>;
    if (obj.type !== "service_account") {
      setFbError('Kolom "type" harus bernilai "service_account". Berkas ini tampaknya bukan kunci Service Account Firebase.');
      return;
    }
    if (typeof obj.project_id !== "string" || !obj.project_id) {
      setFbError('Kolom "project_id" tidak ditemukan dalam berkas. Pastikan berkas yang dipakai adalah kunci Service Account utuh.');
      return;
    }
    if (typeof obj.client_email !== "string" || !obj.client_email) {
      setFbError('Kolom "client_email" tidak ditemukan dalam berkas. Pastikan berkas yang dipakai adalah kunci Service Account utuh.');
      return;
    }
    if (typeof obj.private_key !== "string" || !obj.private_key) {
      setFbError('Kolom "private_key" tidak ditemukan dalam berkas. Pastikan berkas yang dipakai adalah kunci Service Account utuh.');
      return;
    }
    try {
      window.localStorage.setItem(KUNCI_FIREBASE_SA, teks);
    } catch {
      setFbError("Penyimpanan perangkat tidak dapat ditulis (penuh atau ditolak peramban).");
      return;
    }
    setFbInfo({ projectId: obj.project_id, clientEmail: obj.client_email });
    setFbTeks("");
    setFbError("");
    setFbEdit(false);
    tandaiTersimpan(setTandaFb);
    mintaPopupHasil({
      sukses: true,
      judul: "Service Account Tersimpan",
      pesan: `Terhubung ke proyek ${obj.project_id} (${obj.client_email}).`,
    });
  }

  function hapusFb() {
    try {
      window.localStorage.removeItem(KUNCI_FIREBASE_SA);
    } catch {
      /* abaikan */
    }
    setFbInfo(null);
    setFbTeks("");
    setFbError("");
    setFbEdit(true);
    mintaPopupHasil({
      sukses: true,
      judul: "Service Account Dihapus",
      pesan: "Kunci Service Account Firebase telah dihapus dari perangkat ini.",
    });
  }

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Firebase — Notifikasi Push</h2>

      {fbInfo && !fbEdit ? (
        <>
          <div className="l-jarak-atas" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="a-pill a-pill-mint">Terhubung</span>
            {tandaFb && (
              <span className="a-pill a-pill-mint" role="status">
                Tersimpan
              </span>
            )}
          </div>
          <div className="l-jarak-atas">
            <div className="l-info-baris">
              <span>Project ID</span>
              <span className="l-info-angka">{fbInfo.projectId}</span>
            </div>
            <div className="l-info-baris">
              <span>Client Email</span>
              <span className="l-info-angka">{fbInfo.clientEmail}</span>
            </div>
          </div>
          <p className="l-catatan">
            Kunci Service Account tersimpan di perangkat ini. Isi kunci (private key)
            tidak pernah ditampilkan di layar.
          </p>
          <div className="l-aksi-row">
            <button
              type="button"
              className="a-btn a-btn-outline"
              onClick={() => {
                setFbError("");
                setFbEdit(true);
              }}
            >
              <UploadIcon />
              Ganti Berkas
            </button>
            <button type="button" className="a-btn a-btn-outline-merah" onClick={hapusFb}>
              Hapus
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="l-catatan" style={{ marginTop: 12 }}>
            Ikuti langkah berikut untuk menghubungkan Firebase agar notifikasi push
            dapat dikirim ke aplikasi guru:
          </p>
          <ol
            style={{
              margin: "10px 0 0",
              paddingLeft: 22,
              color: "#3c4a45",
              fontSize: "clamp(13px, 3.7vw, 14.5px)",
              lineHeight: 1.7,
            }}
          >
            <li>Buka console.firebase.google.com dan pilih project aplikasi.</li>
            <li>
              Klik ikon gerigi (Project Settings) di kiri atas, lalu buka tab
              &quot;Service accounts&quot;.
            </li>
            <li>
              Klik &quot;Generate new private key&quot;, lalu &quot;Generate key&quot;;
              berkas .json akan terunduh ke perangkat Anda.
            </li>
            <li>
              Kembali ke halaman ini, klik &quot;Unggah Berkas JSON&quot; dan pilih
              berkas itu — atau tempel seluruh isi berkas ke kolom teks di bawah.
            </li>
            <li>Klik &quot;Simpan Service Account&quot;.</li>
            <li>
              Status berubah menjadi Terhubung dan notifikasi push siap dipakai pada
              tahap backend.
            </li>
          </ol>

          <div className="l-aksi-row">
            <button
              type="button"
              className="a-btn a-btn-outline"
              onClick={() => fbRef.current?.click()}
            >
              <UploadIcon />
              Unggah Berkas JSON
            </button>
            <input ref={fbRef} type="file" accept=".json,application/json" hidden onChange={pilihBerkasFb} />
          </div>

          <label className="a-label" htmlFor="fb-teks">
            Atau tempel isi berkas JSON di sini
          </label>
          <textarea
            id="fb-teks"
            className="a-textarea"
            placeholder='{"type": "service_account", "project_id": "...", ...}'
            value={fbTeks}
            onChange={(e) => {
              setFbTeks(e.target.value);
              setFbError("");
            }}
            rows={6}
          />

          {fbError && (
            <div className="a-error l-jarak-atas" role="alert">
              {fbError}
            </div>
          )}

          <div className="l-aksi-row">
            <button type="button" className="a-btn a-btn-hijau" onClick={simpanFb}>
              Simpan Service Account
            </button>
            {fbInfo && (
              <button
                type="button"
                className="a-btn a-btn-abu"
                onClick={() => {
                  setFbTeks("");
                  setFbError("");
                  setFbEdit(false);
                }}
              >
                Batal
              </button>
            )}
          </div>
        </>
      )}

      <p className="l-catatan">
        Catatan: pada tahap ini berkas tersimpan hanya di peramban perangkat ini;
        pengiriman push sungguhan aktif pada tahap backend. Berkas Service Account
        setara kata sandi — jangan dibagikan ke siapa pun.
      </p>
    </section>
  );
}

/* ---------- Kartu Backup & Data ---------- */

const BARIS_INFO_DB: { label: string; kunci: string }[] = [
  { label: "Sesi presensi", kunci: "presensi-v2:sesi" },
  { label: "Pengajuan izin", kunci: "presensi-v2:izin" },
  { label: "Penyesuaian honor", kunci: "presensi-v2:penyesuaian" },
  { label: "Guru tambahan", kunci: "presensi-v2:admin-guru-tambahan" },
  { label: "Periode libur", kunci: "presensi-v2:admin-libur" },
  { label: "Jadwal PDF aktif", kunci: "presensi-v2:jadwal-pdf" },
];

type JenisReset = "presensi" | "total";

/** Bagian database (Turso) di dalam berkas Backup gabungan. */
interface BagianDbBackup {
  versiSkema: string;
  tabel: Record<string, Record<string, unknown>[]>;
}

export function KartuBackup() {
  const pulihRef = useRef<HTMLInputElement>(null);
  const [infoDb, setInfoDb] = useState<{ label: string; jumlah: number }[]>([]);
  const [totalDb, setTotalDb] = useState<{ kunci: number; record: number } | null>(null);
  const [pesanData, setPesanData] = useState<{ jenis: "sukses" | "error"; teks: string } | null>(null);
  const [pulihData, setPulihData] = useState<Record<string, string> | null>(null);
  const [pulihDb, setPulihDb] = useState<BagianDbBackup | null>(null);
  const [sandiPulih, setSandiPulih] = useState("");
  const [errorPulih, setErrorPulih] = useState("");
  const [prosesPulih, setProsesPulih] = useState(false);
  const [pengamanPada, setPengamanPada] = useState<string | null>(null);

  // Reset
  const [jenisReset, setJenisReset] = useState<JenisReset | null>(null);
  const [frasaReset, setFrasaReset] = useState("");
  const [sandiReset, setSandiReset] = useState("");
  const [setujuReset, setSetujuReset] = useState(false);
  const [errorReset, setErrorReset] = useState("");
  const [prosesReset, setProsesReset] = useState(false);

  function segarkanInfoDb() {
    setInfoDb(BARIS_INFO_DB.map((b) => ({ label: b.label, jumlah: hitungRecord(b.kunci) })));
    // Cakupan jujur: total SELURUH kunci presensi-v2 & total recordnya,
    // bukan hanya enam baris contoh di atas.
    const semua = kumpulkanSemuaKunci();
    const kunciSemua = Object.keys(semua);
    setTotalDb({
      kunci: kunciSemua.length,
      record: kunciSemua.reduce((s, k) => s + hitungRecord(k), 0),
    });
    const mentah = bacaMentah(KUNCI_BACKUP_PENGAMAN);
    if (mentah) {
      try {
        const p = JSON.parse(mentah) as { dibuat?: string };
        setPengamanPada(p.dibuat ? formatWaktu(p.dibuat) : null);
      } catch {
        setPengamanPada(null);
      }
    } else {
      setPengamanPada(null);
    }
  }

  useEffect(() => {
    segarkanInfoDb();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Backup GABUNGAN (satu berkas, satu jalur): seluruh kunci lokal
     seperti backup lama DITAMBAH dump database Turso (semua tabel
     termasuk foto) sebagai properti `database` di berkas yang sama.
     Bila server database tidak terjangkau, berkas tetap dibuat dari
     bagian lokal saja dan admin diberi tahu dengan jujur. */
  async function unduhBackup() {
    const data = kumpulkanUntukBackup();
    const berkas: Record<string, unknown> = { ...data };
    let infoDbBagian: string;
    try {
      const r = await fetch("/api/db/backup", { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const dump = (await r.json()) as {
        versiSkema?: string;
        dibuatPada?: string;
        tabel?: Record<string, Record<string, unknown>[]>;
      };
      if (!dump.tabel || typeof dump.tabel !== "object") throw new Error("dump tidak sah");
      berkas.database = {
        versiSkema: dump.versiSkema ?? "?",
        dibuatPada: dump.dibuatPada ?? new Date().toISOString(),
        tabel: dump.tabel,
      };
      const jumlahBaris = Object.values(dump.tabel).reduce((s, t) => s + t.length, 0);
      infoDbBagian = `database Turso (${Object.keys(dump.tabel).length} tabel, ${jumlahBaris} baris, termasuk foto)`;
    } catch {
      infoDbBagian = "";
    }
    const blob = new Blob([JSON.stringify(berkas, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "backup-presensi-v2.json";
    a.click();
    URL.revokeObjectURL(url);
    if (infoDbBagian) {
      const teksBackup = `Satu berkas berisi ${Object.keys(data).length} kunci data lokal dan ${infoDbBagian}.`;
      setPesanData({ jenis: "sukses", teks: `Backup berhasil diunduh — ${teksBackup}` });
      mintaPopupHasil({
        sukses: true,
        judul: "Backup Berhasil Diunduh",
        pesan: teksBackup,
      });
    } else {
      const teksBackupSebagian =
        "Backup diunduh HANYA berisi data lokal — bagian database Turso tidak dapat diambil dari server saat ini, jadi foto & tabel server TIDAK ikut di berkas ini. Periksa koneksi database lalu unduh ulang untuk backup lengkap.";
      setPesanData({ jenis: "error", teks: teksBackupSebagian });
      mintaPopupHasil({
        sukses: false,
        judul: "Backup Tidak Lengkap",
        pesan: teksBackupSebagian,
      });
    }
  }

  function pilihPulih(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    f.text()
      .then((teks) => {
        const data = JSON.parse(teks) as Record<string, unknown>;
        const bersih: Record<string, string> = {};
        for (const [k, v] of Object.entries(data)) {
          if (k.startsWith(AWALAN) && typeof v === "string" && !dikecualikanDariBackup(k)) {
            bersih[k] = v;
          }
        }
        // Bagian database (berkas lama tidak punya → dianggap tidak ada).
        let bagianDb: BagianDbBackup | null = null;
        if ("database" in data && data.database != null) {
          const d = data.database as Partial<BagianDbBackup>;
          if (
            !d.tabel ||
            typeof d.tabel !== "object" ||
            Array.isArray(d.tabel) ||
            Object.values(d.tabel).some((t) => !Array.isArray(t))
          ) {
            throw new Error("database-rusak");
          }
          bagianDb = {
            versiSkema: typeof d.versiSkema === "string" ? d.versiSkema : "?",
            tabel: d.tabel as BagianDbBackup["tabel"],
          };
        }
        if (Object.keys(bersih).length === 0 && !bagianDb) throw new Error("kosong");
        setPulihData(bersih);
        setPulihDb(bagianDb);
        setSandiPulih("");
        setErrorPulih("");
        setPesanData(null);
      })
      .catch((err: unknown) => {
        setPulihData(null);
        setPulihDb(null);
        setPesanData({
          jenis: "error",
          teks:
            err instanceof Error && err.message === "database-rusak"
              ? "Bagian database pada berkas backup tidak sah — berkas ditolak."
              : "Berkas backup tidak valid.",
        });
      });
  }

  /* Pulihkan GABUNGAN dalam satu tindakan: kunci lokal diterapkan
     seperti sebelumnya; bila berkas memuat bagian database, bagian itu
     dikirim ke route pulihkan-db untuk diterapkan ke Turso. Hasil
     akhir menyebutkan kedua bagian apa adanya — termasuk bila salah
     satu bagian gagal sementara yang lain berhasil. */
  async function terapkanPulih() {
    if (!pulihData) return;
    if (sandiPulih !== sandiSesi()) {
      setErrorPulih("Kata sandi admin tidak cocok.");
      return;
    }
    setErrorPulih("");
    setProsesPulih(true);
    const jumlahKunci = Object.keys(pulihData).length;
    let lokalOk = true;
    try {
      // Backup pengaman: salinan kondisi sekarang sebelum ditimpa
      // (tanpa kunci sesi/perangkat, sama seperti berkas unduhan).
      const sekarang = kumpulkanUntukBackup();
      window.localStorage.setItem(
        KUNCI_BACKUP_PENGAMAN,
        JSON.stringify({ dibuat: new Date().toISOString(), data: sekarang }),
      );
      // Timpa: hapus kunci lama (sesi masuk, kunci sesi/perangkat & backup
      // pengaman dipertahankan — sesi perangkat ini tidak ikut dipulihkan).
      for (const k of semuaKunciTersimpan()) {
        if (k !== KUNCI_AKUN_AKTIF && !dikecualikanDariBackup(k)) {
          window.localStorage.removeItem(k);
        }
      }
      for (const [k, v] of Object.entries(pulihData)) {
        if (k === KUNCI_AKUN_AKTIF || dikecualikanDariBackup(k)) continue;
        window.localStorage.setItem(k, v);
      }
      // Halaman pengaturan lain membaca kunci masing-masing saat dibuka,
      // jadi nilai hasil pulih tampil segar di subhalaman terkait.
    } catch {
      lokalOk = false;
    }

    let dbOk = true;
    let dbPesan = "";
    let dbJumlahTabel = 0;
    if (pulihDb) {
      try {
        const r = await fetch("/api/db/pulihkan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            aplikasi: "presensi-v2",
            jenis: "backup-db",
            versiSkema: pulihDb.versiSkema,
            dibuatPada: new Date().toISOString(),
            tabel: pulihDb.tabel,
          }),
        });
        const hasil = (await r.json().catch(() => null)) as
          | { ok?: boolean; pesan?: string; ringkasan?: Record<string, number> }
          | null;
        if (!r.ok || !hasil?.ok) {
          throw new Error(hasil?.pesan ?? `Server menjawab HTTP ${r.status}`);
        }
        dbJumlahTabel = Object.keys(hasil.ringkasan ?? {}).length;
      } catch (err) {
        dbOk = false;
        dbPesan = err instanceof Error ? err.message : "Pemulihan database gagal.";
      }
    }

    setProsesPulih(false);
    setPulihData(null);
    setPulihDb(null);
    setSandiPulih("");
    segarkanInfoDb();
    // Penanda dikosongkan disamakan lagi dengan server: berkas yang
    // dipulihkan bisa berasal dari sebelum/sesudah Reset Total, dan
    // cermin lokal baru saja ditimpa isi berkas.
    void ambilPenandaDikosongkan();
    if (lokalOk && dbOk) {
      const teksPulih = pulihDb
        ? `Backup berhasil dipulihkan: ${jumlahKunci} kunci data lokal dan database Turso (${dbJumlahTabel} tabel) diterapkan dalam satu tindakan. Backup pengaman kondisi sebelumnya tersimpan otomatis.`
        : "Backup berhasil dipulihkan (berkas ini hanya berisi data lokal — tidak ada bagian database). Backup pengaman kondisi sebelumnya tersimpan otomatis. Buka kembali subhalaman pengaturan lain untuk melihat perubahannya.";
      setPesanData({ jenis: "sukses", teks: teksPulih });
      mintaPopupHasil({
        sukses: true,
        judul: "Backup Berhasil Dipulihkan",
        pesan: teksPulih,
      });
    } else if (lokalOk && !dbOk) {
      const teksPulihDbGagal = `Data lokal (${jumlahKunci} kunci) BERHASIL dipulihkan, tetapi bagian DATABASE GAGAL diterapkan: ${dbPesan} Database server belum berubah — coba pulihkan lagi setelah masalah server teratasi.`;
      setPesanData({ jenis: "error", teks: teksPulihDbGagal });
      mintaPopupHasil({
        sukses: false,
        judul: "Pemulihan Database Gagal",
        pesan: teksPulihDbGagal,
      });
    } else {
      const teksPulihGagal =
        "Pemulihan data lokal GAGAL di perangkat ini. Tidak ada klaim sukses — periksa penyimpanan peramban lalu coba lagi.";
      setPesanData({ jenis: "error", teks: teksPulihGagal });
      mintaPopupHasil({
        sukses: false,
        judul: "Pemulihan Gagal",
        pesan: teksPulihGagal,
      });
    }
  }

  function bukaReset(jenis: JenisReset) {
    setJenisReset(jenis);
    setFrasaReset("");
    setSandiReset("");
    setSetujuReset(false);
    setErrorReset("");
    setPesanData(null);
  }

  /* Reset (audit K1): SERVER dibersihkan DULU lewat gateway —
     versi lama hanya menghapus localStorage sehingga data Turso
     (jadwal, sesi, izin, libur, foto) bangkit lagi pada muatan
     berikutnya. Bila server gagal/tidak terjangkau, reset DIBATALKAN
     seluruhnya (lokal tidak disentuh) dan admin diberi tahu —
     tidak ada klaim sukses palsu. Sesudah server bersih, cermin
     lokal dibersihkan dan keadaan sinkron domain terkait dilupakan
     agar tarikan berikutnya membaca keadaan server apa adanya. */
  async function jalankanReset() {
    if (!jenisReset || prosesReset) return;
    const frasaBenar = jenisReset === "presensi" ? "HAPUS" : "RESET TOTAL";
    if (frasaReset.trim() !== frasaBenar) {
      setErrorReset(`Frasa konfirmasi belum sesuai. Ketik persis: ${frasaBenar}.`);
      return;
    }
    if (sandiReset !== sandiSesi()) {
      setErrorReset("Kata sandi admin tidak cocok.");
      return;
    }
    if (!setujuReset) {
      setErrorReset("Centang persetujuan dulu sebelum melanjutkan.");
      return;
    }
    setErrorReset("");
    setProsesReset(true);
    try {
      const r = await fetch("/api/db/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cakupan: jenisReset }),
      });
      const hasil = (await r.json().catch(() => null)) as
        | { ok?: boolean; pesan?: string; penandaDikosongkan?: string | null }
        | null;
      if (!r.ok || !hasil?.ok) {
        throw new Error(hasil?.pesan ?? `Server menjawab HTTP ${r.status}`);
      }
      if (jenisReset === "total") {
        // Samakan penanda dikosongkan di perangkat ini dengan yang
        // diatur server: pembaca lokal berhenti menampilkan data
        // bawaan/contoh mulai saat ini juga.
        tulisPenandaDikosongkanCermin(
          typeof hasil.penandaDikosongkan === "string" &&
            hasil.penandaDikosongkan
            ? hasil.penandaDikosongkan
            : new Date().toISOString(),
        );
      }
    } catch (err) {
      setProsesReset(false);
      const pesanGagalReset = `Data server tidak berhasil dibersihkan (${err instanceof Error ? err.message : "server tidak terjangkau"}). Data di perangkat ini juga belum diubah — periksa koneksi database lalu coba lagi.`;
      setErrorReset(`Reset DIBATALKAN: ${pesanGagalReset}`);
      mintaPopupHasil({
        sukses: false,
        judul: "Reset Dibatalkan",
        pesan: pesanGagalReset,
      });
      return;
    }

    // Server bersih — samakan domain lokal & lupakan keadaan sinkron.
    const domainTerkait: DomainData[] =
      jenisReset === "presensi"
        ? ["sesi", "izin"]
        : ["jadwal", "sesi", "izin", "libur"];
    for (const d of domainTerkait) {
      // Dorongan kosong eksplisit: perangkat lain yang menarik data
      // sesudah ini menerima keadaan kosong yang sah.
      await kosongkanDomainDiServer(d);
      lupakanSinkronDomain(d);
    }

    try {
      if (jenisReset === "presensi") {
        const tetap = ["presensi-v2:sesi", "presensi-v2:izin", "presensi-v2:piket-klaim", "presensi-v2:piket-terakhir"];
        for (const k of tetap) window.localStorage.removeItem(k);
        for (const k of semuaKunciTersimpan()) {
          if (k.startsWith("presensi-v2:banding")) window.localStorage.removeItem(k);
        }
      } else {
        for (const k of semuaKunciTersimpan()) {
          if (!KUNCI_DIPERTAHANKAN_RESET.has(k)) {
            window.localStorage.removeItem(k);
          }
        }
        // Kunci cron dibuat ulang otomatis saat subhalaman Cron dibuka
        // (perilaku yang sama seperti halaman lama saat dimuat).
        // Berkas PDF jadwal tersimpan di IndexedDB perangkat —
        // hapus seluruh basis datanya agar metadata & berkasnya
        // sama-sama hilang.
        try {
          window.indexedDB.deleteDatabase("presensi-v2-pdf");
        } catch {
          /* abaikan */
        }
      }
    } catch {
      /* abaikan */
    }
    setProsesReset(false);
    setJenisReset(null);
    segarkanInfoDb();
    const teksSuksesReset =
      jenisReset === "presensi"
        ? "Semua data presensi (sesi, izin, piket, banding) telah dihapus dari perangkat ini DAN dari server — termasuk foto bukti presensi di database."
        : "Reset total selesai. Data di server dan di perangkat ini telah dihapus (jadwal, sesi, izin, libur, penyesuaian, foto, pedoman, dataset guru, dan riwayat), dan data bawaan/contoh web tidak akan tampil lagi. Akun masuk, kredensial akun, dan daftar admin dipertahankan. Setelan aplikasi di server (nama sekolah, CAPTCHA, sumber peta, kontak bantuan) tetap dipertahankan.";
    setPesanData({ jenis: "sukses", teks: teksSuksesReset });
    mintaPopupHasil({
      sukses: true,
      judul:
        jenisReset === "presensi"
          ? "Semua Presensi Terhapus"
          : "Reset Total Selesai",
      pesan: teksSuksesReset,
    });
  }

  return (
    <>
      <section className="a-card">
        <h2 style={GAYA_JUDUL}>Backup &amp; Data</h2>

        <h3 className="l-subjudul" style={{ marginTop: 14 }}>
          Info Database
        </h3>
        <div>
          {infoDb.map((b) => (
            <div key={b.label} className="l-info-baris">
              <span>{b.label}</span>
              <span className="l-info-angka">{b.jumlah} record</span>
            </div>
          ))}
          {totalDb && (
            <>
              <div className="l-info-baris">
                <span>Total kunci data tersimpan</span>
                <span className="l-info-angka">{totalDb.kunci} kunci</span>
              </div>
              <div className="l-info-baris">
                <span>Total record (semua kunci)</span>
                <span className="l-info-angka">{totalDb.record} record</span>
              </div>
            </>
          )}
        </div>
        <p className="l-catatan">
          Peringatan: berkas backup dapat berisi data sensitif — termasuk Service Account
          Firebase, kredensial ubah (email/sandi), dan salinan database server (termasuk
          foto bukti &amp; foto profil) — jadi simpan berkas unduhan di tempat aman dan
          jangan bagikan ke siapa pun. Kunci sesi &amp; perangkat tidak ikut terbawa
          dalam berkas backup.
        </p>
        <p className="l-catatan">
          Backup &amp; Pulihkan kini mencakup database Turso dalam berkas dan tindakan
          yang sama: satu berkas backup memuat data lokal perangkat ini sekaligus dump
          database server, dan satu kali Terapkan Pemulihan memulihkan keduanya.
        </p>
        {pengamanPada && (
          <p className="l-catatan">Backup pengaman terakhir dibuat: {pengamanPada}.</p>
        )}

        <div className="l-tumpuk l-jarak-atas">
          <button type="button" className="a-btn a-btn-outline a-btn-penuh" onClick={unduhBackup}>
            <DownloadIcon />
            Unduh Backup (JSON)
          </button>
          <button
            type="button"
            className="a-btn a-btn-outline a-btn-penuh"
            onClick={() => pulihRef.current?.click()}
          >
            <RestoreIcon />
            Pulihkan Backup
          </button>
          <input ref={pulihRef} type="file" accept=".json,application/json" hidden onChange={pilihPulih} />
        </div>

        {pulihData && (
          <div className="a-kotak-info l-jarak-atas">
            <div style={{ fontWeight: 700, color: "#14201c" }}>Ringkasan Berkas Backup</div>
            <div>
              Berkas berisi {Object.keys(pulihData).length} kunci data lokal
              {pulihDb
                ? ` dan bagian database Turso (${Object.keys(pulihDb.tabel).length} tabel).`
                : " (berkas lama — tanpa bagian database)."}
              Menerapkan pemulihan akan menimpa data saat ini — lokal dan, bila ada,
              database server — dalam satu tindakan; backup pengaman kondisi sekarang
              dibuat otomatis sebelum penimpaan data lokal.
            </div>
            {pulihDb && (
              <div>
                {Object.entries(pulihDb.tabel).map(([nama, baris]) => (
                  <div className="l-info-baris" key={nama}>
                    <span>Tabel {nama}</span>
                    <span className="l-info-angka">{baris.length} baris</span>
                  </div>
                ))}
              </div>
            )}
            <label className="a-label" htmlFor="sandi-pulih" style={{ marginTop: 4 }}>
              Kata Sandi Admin
            </label>
            <input
              id="sandi-pulih"
              type="password"
              className="a-input"
              placeholder="Kata sandi akun admin yang sedang masuk"
              value={sandiPulih}
              onChange={(e) => setSandiPulih(e.target.value)}
            />
            {errorPulih && (
              <div className="a-error" role="alert">
                {errorPulih}
              </div>
            )}
            <div className="l-aksi-row" style={{ marginTop: 2 }}>
              <button
                type="button"
                className="a-btn a-btn-abu"
                onClick={() => {
                  setPulihData(null);
                  setPulihDb(null);
                }}
                disabled={prosesPulih}
              >
                Batal
              </button>
              <button
                type="button"
                className="a-btn a-btn-hijau"
                onClick={() => void terapkanPulih()}
                disabled={prosesPulih}
              >
                {prosesPulih ? "Memulihkan…" : "Terapkan Pemulihan"}
              </button>
            </div>
          </div>
        )}

        {pesanData && (
          <div
            className={(pesanData.jenis === "sukses" ? "a-sukses" : "a-error") + " l-jarak-atas"}
            role="status"
          >
            {pesanData.teks}
          </div>
        )}

        <h3 className="l-subjudul">Zona Berbahaya</h3>
        <div className="l-tumpuk">
          <button
            type="button"
            className="a-btn a-btn-outline-merah a-btn-penuh"
            onClick={() => bukaReset("presensi")}
          >
            Hapus Semua Presensi
          </button>
          <button
            type="button"
            className="a-btn a-btn-merah a-btn-penuh"
            onClick={() => bukaReset("total")}
          >
            Reset Total
          </button>
        </div>
        <p className="l-catatan">
          Hapus Semua Presensi hanya menghapus sesi, izin, piket, dan banding. Reset Total
          menghapus seluruh data aplikasi di SERVER (database Turso) sekaligus — bukan
          hanya perangkat ini — termasuk jadwal, sesi, izin, libur, foto, pedoman, dataset
          guru, dan riwayat; sesudahnya data bawaan/contoh web TIDAK akan tampil lagi.
          Yang dipertahankan hanya akun yang sedang masuk, kredensial akun, dan daftar
          admin. Setelan aplikasi di server (nama sekolah, CAPTCHA, sumber peta, kontak
          bantuan) juga dipertahankan.
        </p>
      </section>

      {jenisReset && (
        <div className="a-modal-latar">
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label={jenisReset === "presensi" ? "Konfirmasi hapus semua presensi" : "Konfirmasi reset total"}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setJenisReset(null)}>
              <CloseIcon />
            </button>
            <h2>{jenisReset === "presensi" ? "Hapus Semua Presensi?" : "Reset Total?"}</h2>
            <p className="a-modal-sub">
              {jenisReset === "presensi"
                ? "Semua record sesi presensi, pengajuan izin, klaim piket, dan banding akan dihapus dari perangkat ini DAN dari server (database), termasuk foto bukti presensi di server. Pengaturan, data guru, jadwal, dan data lain tidak ikut terhapus."
                : "Seluruh data aplikasi akan dihapus dari perangkat ini DAN dari server (database) — termasuk jadwal, sesi, izin, libur, penyesuaian, foto, pedoman, dataset guru, dan riwayat di server. Sesudah reset, data bawaan/contoh web tidak akan tampil lagi. Hanya akun yang sedang masuk, kredensial akun, dan daftar admin yang dipertahankan. Setelan aplikasi di server (nama sekolah, CAPTCHA, sumber peta, kontak bantuan) dipertahankan."}{" "}
              Tindakan ini tidak dapat dibatalkan.
            </p>
            <label className="a-label" htmlFor="frasa-reset">
              Ketik frasa: {jenisReset === "presensi" ? "HAPUS" : "RESET TOTAL"}
            </label>
            <input
              id="frasa-reset"
              type="text"
              className="a-input"
              autoComplete="off"
              value={frasaReset}
              onChange={(e) => setFrasaReset(e.target.value)}
            />
            <label className="a-label" htmlFor="sandi-reset">
              Kata Sandi Admin
            </label>
            <input
              id="sandi-reset"
              type="password"
              className="a-input"
              placeholder="Kata sandi akun admin yang sedang masuk"
              value={sandiReset}
              onChange={(e) => setSandiReset(e.target.value)}
            />
            <label className="l-centang">
              <input
                type="checkbox"
                checked={setujuReset}
                onChange={(e) => setSetujuReset(e.target.checked)}
              />
              <span>
                Saya mengerti data yang dipilih akan dihapus permanen dari perangkat ini
                dan dari server, dan menyetujui tindakan ini.
              </span>
            </label>
            {errorReset && (
              <div className="a-error l-jarak-atas" role="alert">
                {errorReset}
              </div>
            )}
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-merah a-btn-penuh"
                onClick={() => void jalankanReset()}
                disabled={prosesReset}
              >
                {prosesReset
                  ? "Membersihkan server…"
                  : jenisReset === "presensi"
                    ? "Ya, Hapus Semua Presensi"
                    : "Ya, Reset Total"}
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setJenisReset(null)}
                disabled={prosesReset}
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

/* ---------- Kartu Cron Eksternal ---------- */

export function KartuCron() {
  const [kunciCron, setKunciCron] = useState("");
  const [kunciCronTersimpan, setKunciCronTersimpan] = useState("");
  const [pesanCron, setPesanCron] = useState("");
  const [tandaCron, setTandaCron] = useState(false);

  useEffect(() => {
    try {
      let kc = window.localStorage.getItem(KUNCI_KUNCI_CRON);
      if (!kc) {
        kc = buatKunciCron();
        window.localStorage.setItem(KUNCI_KUNCI_CRON, kc);
      }
      setKunciCron(kc);
      setKunciCronTersimpan(kc);
    } catch {
      /* abaikan */
    }
  }, []);

  const urlCron = `https://presensi-v2-normabs-projects.vercel.app/api/cron/selesaikan-sesi?kunci=${kunciCron || "…"}`;
  const urlCronFoto = "https://presensi-v2-normabs-projects.vercel.app/api/db/cron";

  function buatUlangKunciCron() {
    const kc = buatKunciCron();
    setKunciCron(kc);
    setPesanCron("Kunci persiapan baru dibuat sebagai draf. Klik Simpan untuk menyimpannya (endpoint selesai-otomatis sendiri belum aktif di server).");
  }

  function simpanCron() {
    try {
      window.localStorage.setItem(KUNCI_KUNCI_CRON, kunciCron);
    } catch {
      mintaPopupHasil({
        sukses: false,
        judul: "Setelan Cron Gagal Disimpan",
        pesan: "Penyimpanan perangkat tidak dapat ditulis (penuh atau ditolak peramban).",
      });
      return;
    }
    setKunciCronTersimpan(kunciCron);
    setPesanCron("Kunci persiapan cron tersimpan di perangkat ini.");
    tandaiTersimpan(setTandaCron);
    mintaPopupHasil({
      sukses: true,
      judul: "Setelan Cron Tersimpan",
      pesan: "Kunci persiapan cron tersimpan di perangkat ini.",
    });
  }

  function salinUrlCron() {
    const selesai = () => setPesanCron("URL cron disalin.");
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(urlCron).then(selesai).catch(selesai);
      } else {
        selesai();
      }
    } catch {
      selesai();
    }
  }

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Cron &amp; Tugas Terjadwal</h2>
      <p className="l-catatan" style={{ marginTop: 12 }}>
        Satu tugas terjadwal server yang AKTIF saat ini berjalan lewat Vercel Cron.
        Tugas lain yang dulu direncanakan lewat cron eksternal belum berjalan di
        server — keterangannya ditulis apa adanya di bawah agar tidak menjanjikan
        yang belum ada.
      </p>

      <h3 className="l-subjudul" style={{ marginTop: 14 }}>
        Endpoint Cron Server (Aktif)
      </h3>
      <div className="l-info-baris">
        <span>Nama Tugas</span>
        <span className="l-info-angka">Pembersihan Foto Bukti</span>
      </div>
      <div className="l-info-baris">
        <span>Jadwal</span>
        <span className="l-info-angka">Setiap hari 09.30 WIB (02.30 UTC)</span>
      </div>
      <div className="l-info-baris">
        <span>Aturan</span>
        <span className="l-info-angka">Foto bukti &gt; 60 hari dihapus; foto profil tidak</span>
      </div>
      <label className="a-label">URL Endpoint</label>
      <div className="l-kode-url">{urlCronFoto}</div>
      <p className="l-catatan">
        Endpoint ini dilindungi header <strong>Authorization: Bearer CRON_SECRET</strong>{" "}
        — rahasia yang sama untuk semua endpoint cron server, tersimpan sebagai env
        server dan tidak ditampilkan di halaman ini. Vercel Cron mengirim header itu
        otomatis; penjadwal eksternal (misalnya cron-job.org) juga bisa memanggil URL
        yang sama dengan header tersebut.
      </p>

      <h3 className="l-subjudul" style={{ marginTop: 18 }}>
        Selesai Otomatis Sesi (Belum Berjalan di Server)
      </h3>
      <p className="l-catatan">
        Endpoint selesai-otomatis sesi TIDAK diklaim ada: sesi presensi saat ini masih
        tersimpan di perangkat (localStorage), belum bermigrasi ke database, jadi cron
        server belum bisa menyelesaikannya. Penyelesaian otomatis sementara ini
        berjalan di dalam aplikasi guru saat sesi dibuka atau melewati jam selesai.
        Kunci &amp; URL di bawah adalah persiapan untuk tahap backend — belum aktif.
      </p>
      <label className="a-label" htmlFor="kunci-cron">
        Kunci Cron (Persiapan)
      </label>
      <input id="kunci-cron" type="text" className="a-input" value={kunciCron} readOnly />
      <label className="a-label">URL Cron (Persiapan — belum aktif)</label>
      <div className="l-kode-url">{urlCron}</div>
      <div className="l-aksi-row">
        <button type="button" className="a-btn a-btn-outline" onClick={buatUlangKunciCron}>
          <RefreshIcon />
          Buat Ulang Kunci
        </button>
        <button type="button" className="a-btn a-btn-outline" onClick={salinUrlCron}>
          <CopyIcon />
          Salin URL
        </button>
        <button
          type="button"
          className="a-btn a-btn-hijau"
          onClick={simpanCron}
          disabled={!kunciCron || kunciCron === kunciCronTersimpan}
        >
          Simpan
        </button>
        {tandaCron && (
          <span className="a-pill a-pill-mint" role="status">
            Tersimpan
          </span>
        )}
      </div>
      {pesanCron && (
        <div className="a-sukses l-jarak-atas" role="status">
          {pesanCron}
        </div>
      )}
      <div className="l-info-baris l-jarak-atas">
        <span>Terakhir dipantau</span>
        <span>
          8 Des 2026, 09.15 WIB{" "}
          <span className="a-pill a-pill-abu" style={{ marginLeft: 6 }}>
            Contoh
          </span>
        </span>
      </div>
      <p className="l-catatan">
        Baris pemantauan di atas adalah data contoh tahap frontend. Aktivitas cron
        server yang aktif (pembersihan foto bukti) tercatat di log Vercel project
        ini; hasil tiap panggilan endpoint juga membalas ringkasan jumlah foto
        yang terhapus.
      </p>
    </section>
  );
}

/* ---------- Kartu Database Turso (pemantau kuota khusus admin) ---------- */

const KUNCI_PAKET_TURSO = "presensi-v2:paket-turso";
const GB_BYTES = 1024 * 1024 * 1024;

export function KartuDatabase() {
  const [status, setStatus] = useState<StatusTurso | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [gagalMuat, setGagalMuat] = useState(false);
  const [diblokir, setDiblokir] = useState(false);
  const [paketId, setPaketId] = useState("free");
  const [kustomGb, setKustomGb] = useState("");
  const [paketIdSimpan, setPaketIdSimpan] = useState("free");
  const [kustomGbSimpan, setKustomGbSimpan] = useState("");
  const [tandaDb, setTandaDb] = useState(false);

  /* Gerbang peran (pola Atur Jadwal): sesi guru tidak boleh membuka halaman
     ini; tanpa sesi diperlakukan pemilik seperti halaman admin lain. */
  useEffect(() => {
    try {
      const mentah = window.localStorage.getItem(KUNCI_AKUN_AKTIF);
      if (mentah) {
        const sesi = JSON.parse(mentah) as { peran?: string };
        if (sesi.peran === "guru") setDiblokir(true);
      }
      const pilihan = window.localStorage.getItem(KUNCI_PAKET_TURSO);
      if (pilihan) {
        const p = JSON.parse(pilihan) as { paket?: string; kustomGb?: string };
        if (p.paket) {
          setPaketId(p.paket);
          setPaketIdSimpan(p.paket);
        }
        if (typeof p.kustomGb === "string") {
          setKustomGb(p.kustomGb);
          setKustomGbSimpan(p.kustomGb);
        }
      }
    } catch {
      /* abaikan */
    }
  }, []);

  async function periksa() {
    setMemuat(true);
    setGagalMuat(false);
    try {
      const r = await fetch("/api/db/status", { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = (await r.json()) as StatusTurso;
      setStatus(data);
    } catch {
      setGagalMuat(true);
    } finally {
      setMemuat(false);
    }
  }

  useEffect(() => {
    if (!diblokir) void periksa();
  }, [diblokir]);

  function simpanPaket() {
    try {
      window.localStorage.setItem(
        KUNCI_PAKET_TURSO,
        JSON.stringify({ paket: paketId, kustomGb })
      );
    } catch {
      /* abaikan */
    }
    setPaketIdSimpan(paketId);
    setKustomGbSimpan(kustomGb);
    tandaiTersimpan(setTandaDb);
  }

  if (diblokir) {
    return (
      <section className="a-card">
        <h2 style={GAYA_JUDUL}>Khusus Admin Sekolah</h2>
        <p className="l-catatan" style={{ marginTop: 12 }}>
          Pemantau database hanya dapat diakses Admin Sekolah.
        </p>
      </section>
    );
  }

  const paket = PAKET_TURSO.find((p) => p.id === paketId) ?? PAKET_TURSO[0];
  const kustomBytes = (() => {
    const gb = Number.parseFloat(kustomGb.replace(",", "."));
    return Number.isFinite(gb) && gb > 0 ? Math.round(gb * GB_BYTES) : 0;
  })();
  const batasBytes = paketId === "kustom" ? kustomBytes : paket.penyimpananBytes;
  const terpakai = status?.terhubung ? status.ukuranBytes ?? 0 : 0;
  const persen = batasBytes > 0 ? Math.min(100, (terpakai / batasBytes) * 100) : 0;
  const sisaBytes = batasBytes > 0 ? Math.max(0, batasBytes - terpakai) : 0;
  const paketBerubah = paketId !== paketIdSimpan || kustomGb !== kustomGbSimpan;

  return (
    <>
      <section className="a-card">
        <h2 style={GAYA_JUDUL}>Status Koneksi</h2>
        <div className="l-jarak-atas" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {memuat ? (
            <span className="a-pill a-pill-abu">Memeriksa…</span>
          ) : gagalMuat ? (
            <span className="a-pill a-pill-pink">Gagal Memeriksa</span>
          ) : status?.terhubung ? (
            <span className="a-pill a-pill-mint">Terhubung</span>
          ) : status?.belumDikonfigurasi ? (
            <span className="a-pill a-pill-abu">Belum Terhubung</span>
          ) : (
            <span className="a-pill a-pill-pink">Tidak Terhubung</span>
          )}
        </div>

        {memuat ? (
          <p className="l-catatan" style={{ marginTop: 12 }}>
            Memeriksa koneksi database…
          </p>
        ) : gagalMuat ? (
          <p className="l-catatan" style={{ marginTop: 12 }}>
            Pemeriksaan status gagal dimuat dari server. Coba lagi dengan tombol
            Periksa Ulang di bawah.
          </p>
        ) : status ? (
          <>
            <div className="l-jarak-atas">
              <div className="l-info-baris">
                <span>Nama Database</span>
                <span className="l-info-angka">{status.namaDatabase ?? "—"}</span>
              </div>
              <div className="l-info-baris">
                <span>Wilayah</span>
                <span className="l-info-angka">{status.wilayah ?? "—"}</span>
              </div>
              <div className="l-info-baris">
                <span>Host</span>
                <span style={{ fontWeight: 600, color: "#0b5345", wordBreak: "break-all", textAlign: "right" }}>
                  {status.host ?? "—"}
                </span>
              </div>
              <div className="l-info-baris">
                <span>Versi Skema</span>
                <span className="l-info-angka">{status.versiSkema ?? "—"}</span>
              </div>
              <div className="l-info-baris">
                <span>Terakhir Diperiksa</span>
                <span className="l-info-angka">{formatWaktu(status.diperiksaPada)}</span>
              </div>
            </div>
            {status.pesan && (
              <div className="a-error l-jarak-atas" role="alert">
                {status.pesan}
              </div>
            )}
          </>
        ) : null}

        <div className="l-aksi-row">
          <button type="button" className="a-btn a-btn-outline" onClick={() => void periksa()} disabled={memuat}>
            <RefreshIcon />
            Periksa Ulang
          </button>
        </div>
      </section>

      <section className="a-card" style={{ marginTop: 16 }}>
        <h2 style={GAYA_JUDUL}>Kuota &amp; Pemakaian</h2>

        <label className="a-label" htmlFor="paket-turso">
          Paket Turso Akun Ini
        </label>
        <select
          id="paket-turso"
          className="a-input"
          value={paketId}
          onChange={(e) => setPaketId(e.target.value)}
        >
          {PAKET_TURSO.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama} — penyimpanan {formatUkuran(p.penyimpananBytes)}
            </option>
          ))}
          <option value="kustom">Kustom — isi batas sendiri</option>
        </select>
        {paketId === "kustom" && (
          <>
            <label className="a-label" htmlFor="batas-kustom-gb">
              Batas Penyimpanan (GB)
            </label>
            <input
              id="batas-kustom-gb"
              type="number"
              min="0"
              step="0.5"
              className="a-input"
              value={kustomGb}
              onChange={(e) => setKustomGb(e.target.value)}
              placeholder="mis. 5"
            />
          </>
        )}
        <div className="l-aksi-row">
          <button
            type="button"
            className="a-btn a-btn-hijau"
            onClick={simpanPaket}
            disabled={!paketBerubah}
          >
            Simpan
          </button>
          {tandaDb && (
            <span className="a-pill a-pill-mint" role="status">
              Tersimpan
            </span>
          )}
        </div>

        {status?.terhubung ? (
          <>
            <div className="l-jarak-atas">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                <span style={{ fontWeight: 600, color: "#14201c" }}>Ukuran Database Terpakai</span>
                <span style={{ fontWeight: 800, color: "#0b5345", fontSize: "clamp(18px,5vw,22px)" }}>
                  {formatUkuran(terpakai)}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(persen)}
                aria-label="Pemakaian penyimpanan database"
                style={{ height: 10, borderRadius: 999, background: "#e3ebe7", overflow: "hidden", marginTop: 8 }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${persen}%`,
                    background: persen >= 90 ? "#c0392b" : persen >= 70 ? "#d97706" : "#0e7a5f",
                    borderRadius: 999,
                    transition: "width .3s ease",
                  }}
                />
              </div>
              <p className="l-catatan" style={{ marginTop: 8 }}>
                {persen.toLocaleString("id-ID", { maximumFractionDigits: 2 })}% dari batas{" "}
                {batasBytes > 0 ? formatUkuran(batasBytes) : "—"}
                {paketId === "kustom" ? " (batas kustom admin)" : ` (paket ${paket.nama})`}.
              </p>
            </div>
            <div className="l-jarak-atas">
              <div className="l-info-baris">
                <span>Sisa Penyimpanan</span>
                <span className="l-info-angka">{batasBytes > 0 ? formatUkuran(sisaBytes) : "—"}</span>
              </div>
              <div className="l-info-baris">
                <span>Jatah Baris Dibaca / Bulan (paket)</span>
                <span className="l-info-angka">
                  {paketId === "kustom" ? "—" : formatAngkaRingkas(paket.barisDibaca)}
                </span>
              </div>
              <div className="l-info-baris">
                <span>Jatah Baris Ditulis / Bulan (paket)</span>
                <span className="l-info-angka">
                  {paketId === "kustom" ? "—" : formatAngkaRingkas(paket.barisDitulis)}
                </span>
              </div>
              <div className="l-info-baris">
                <span>Baris Dibaca / Ditulis Periode Ini</span>
                <span className="l-info-angka">Belum tersedia</span>
              </div>
              <div className="l-info-baris">
                <span>Periode Berjalan</span>
                <span className="l-info-angka">{status.periode.label}</span>
              </div>
              <div className="l-info-baris">
                <span>Perkiraan Reset Kuota</span>
                <span className="l-info-angka">{status.periode.perkiraanReset}</span>
              </div>
            </div>
            <p className="l-catatan">
              Tanggal reset adalah perkiraan awal bulan berikutnya sesuai siklus bulanan
              Turso — tanggal pasti mengikuti siklus tagihan akun dan belum bisa dipastikan
              dari sini. {CATATAN_SUMBER_BATAS}
            </p>

            <h3 style={{ ...GAYA_JUDUL, fontSize: "clamp(14px,4vw,16px)", marginTop: 20 }}>
              Isi Database per Tabel
            </h3>
            <div className="l-jarak-atas">
              {(status.tabel ?? []).map((t) => (
                <div className="l-info-baris" key={t.nama}>
                  <span>{t.nama}</span>
                  <span className="l-info-angka">
                    {t.baris.toLocaleString("id-ID")} baris
                  </span>
                </div>
              ))}
              <div className="l-info-baris">
                <span>Total Semua Tabel</span>
                <span className="l-info-angka">
                  {(status.totalBaris ?? 0).toLocaleString("id-ID")} baris
                </span>
              </div>
            </div>
            {status.foto && (
              <>
                <h3 style={{ ...GAYA_JUDUL, fontSize: "clamp(14px,4vw,16px)", marginTop: 20 }}>
                  Foto di Database
                </h3>
                <div className="l-jarak-atas">
                  <div className="l-info-baris">
                    <span>Foto Bukti Tersimpan</span>
                    <span className="l-info-angka">
                      {status.foto.buktiJumlah.toLocaleString("id-ID")} foto ·{" "}
                      {formatUkuran(status.foto.buktiUkuranBytes)}
                    </span>
                  </div>
                  <div className="l-info-baris">
                    <span>Foto Bukti Tertua</span>
                    <span className="l-info-angka">
                      {status.foto.buktiTertua ? formatWaktu(status.foto.buktiTertua) : "—"}
                    </span>
                  </div>
                  <div className="l-info-baris">
                    <span>Foto Profil Tersimpan</span>
                    <span className="l-info-angka">
                      {status.foto.profilJumlah.toLocaleString("id-ID")} foto ·{" "}
                      {formatUkuran(status.foto.profilUkuranBytes)}
                    </span>
                  </div>
                </div>
                <p className="l-catatan">
                  Aturan retensi: foto bukti otomatis dihapus setelah 60 hari (cron
                  harian server); foto profil tidak dihapus — tetap ada sampai
                  pemiliknya mengganti foto.
                </p>
              </>
            )}
            <p className="l-catatan">
              Ukuran &amp; jumlah baris dibaca langsung dari database lewat SQL. Data
              aplikasi Presensi V2 saat ini masih tersimpan di perangkat (localStorage);
              tabel-tabel di atas adalah skema awal tahap 1 menuju production dan akan
              terisi saat migrasi data dijalankan.
            </p>
          </>
        ) : (
          !memuat && (
            <p className="l-catatan" style={{ marginTop: 12 }}>
              Kuota &amp; pemakaian tampil setelah koneksi database berhasil diperiksa.
            </p>
          )
        )}
      </section>
    </>
  );
}
