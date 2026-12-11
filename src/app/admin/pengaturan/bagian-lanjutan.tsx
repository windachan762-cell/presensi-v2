"use client";
import {
  headerOtorisasi,
  verifikasiSandiServer,
} from "../../../lib/auth-klien";
import {
  bersihkanSesiLogin,
  simpanCatatanLogin,
} from "../../../lib/sesi-login";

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
import { peranSesiServer } from "../../../lib/akun-server";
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
  SEMUA_DOMAIN,
  kosongkanDomainDiServer,
  lupakanSinkronDomain,
  type DomainData,
} from "../../../lib/sinkron-server";
import {
  dorongSetelan,
  lupakanSinkronSetelan,
  tarikSetelanSekali,
} from "../../../lib/setelan-klien";
import {
  bacaNamaTtdAdmin as bacaNamaTtdAdminLib,
  bacaTtdAdmin as bacaTtdAdminLib,
  simpanNamaTtdAdmin as simpanNamaTtdAdminLib,
  simpanTtdAdmin as simpanTtdAdminLib,
  tarikTtdSekali,
} from "../../../lib/ttd";
import { lupakanSinkronJadwalPdf } from "../../../lib/jadwal-pdf-klien";
import {
  ambilPenandaDikosongkan,
  tulisPenandaDikosongkanCermin,
} from "../../../lib/data-dikosongkan";
import { mintaPopupHasil } from "../../../lib/popup-hasil";

import {
  aksesCerminKunci,
  CloseIcon,
  formatWaktu,
  GAYA_JUDUL,
  KUNCI_AKUN_AKTIF,
  RefreshIcon,
  tandaiTersimpan,
} from "./bagian-bersama";

/* Kartu Backup & Data, Cron Eksternal, dan Database Turso —
   dipindah dari bagian.tsx (2026-12-10, Migrasi Tahap A) karena
   berkas itu melewati batas ukuran unggah deployment; isi dan
   perilaku persis sama, bagian.tsx mengekspor ulang ketiganya. */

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
const KUNCI_BACKUP_PENGAMAN = "presensi-v2:backup-pengaman";
const KUNCI_KUNCI_CRON = "presensi-v2:kunci-cron";
const AWALAN = "presensi-v2:";

/* ---------- Ikon ---------- */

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
 * Konfirmasi sandi untuk Pulihkan/Reset kini diverifikasi SERVER
 * (Tahap B): hash akun sesi yang menilai lewat endpoint
 * auth/verifikasi-sandi — tidak ada lagi perbandingan sandi lokal.
 */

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
      const r = await fetch("/api/db/backup", { cache: "no-store", headers: { ...headerOtorisasi() } });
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
    try {
      const { unduhBerkas } = await import("../../../lib/unduh-berkas");
      await unduhBerkas(blob, "backup-presensi-v2.json");
    } catch (e) {
      const sebab =
        e instanceof Error && e.message
          ? e.message
          : "Berkas backup gagal disimpan ke perangkat.";
      setPesanData({ jenis: "error", teks: `Backup gagal diunduh — ${sebab}` });
      mintaPopupHasil({
        sukses: false,
        judul: "Backup Gagal Diunduh",
        pesan: sebab,
      });
      return;
    }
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
    const verifPulih = await verifikasiSandiServer(sandiPulih);
    if (!verifPulih.ok) {
      setErrorPulih(verifPulih.pesan ?? "Kata sandi admin tidak cocok.");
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
          headers: { "Content-Type": "application/json", ...headerOtorisasi() },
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

    if (pulihDb && dbOk) {
      /* Pulihkan database mencabut SEMUA sesi di server (Tahap B) —
         termasuk sesi admin yang sedang memulihkan ini. Akhiri sesi
         lokal dengan jujur dan arahkan ke halaman masuk sesudah
         popup hasil sempat terbaca. */
      window.setTimeout(() => {
        bersihkanSesiLogin();
        simpanCatatanLogin(
          "Backup dipulihkan. Semua sesi dicabut demi keamanan — silakan masuk kembali.",
        );
        window.location.assign("/");
      }, 1800);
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
    const verifReset = await verifikasiSandiServer(sandiReset);
    if (!verifReset.ok) {
      setErrorReset(verifReset.pesan ?? "Kata sandi admin tidak cocok.");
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
        headers: { "Content-Type": "application/json", ...headerOtorisasi() },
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
    // Migrasi Tahap A: cakupan presensi kini juga mengosongkan
    // banding & klaim piket di server; Reset Total melupakan keadaan
    // sinkron SEMUA domain + semua setelan generik + daftar jadwal
    // PDF (tabel & baris setelannya sudah dibersihkan endpoint
    // reset di server).
    const domainKosongEksplisit: DomainData[] =
      jenisReset === "presensi"
        ? ["sesi", "izin", "banding", "piket-klaim"]
        : ["jadwal", "sesi", "izin", "libur", "banding", "piket-klaim"];
    for (const d of domainKosongEksplisit) {
      // Dorongan kosong eksplisit: perangkat lain yang menarik data
      // sesudah ini menerima keadaan kosong yang sah.
      await kosongkanDomainDiServer(d);
    }
    const domainLupakan: DomainData[] =
      jenisReset === "presensi" ? domainKosongEksplisit : SEMUA_DOMAIN;
    for (const d of domainLupakan) {
      lupakanSinkronDomain(d);
    }
    if (jenisReset === "total") {
      for (const namaSetelan of [
        "mode-gajian",
        "jangkar-gajian",
        "pengaturan-honor",
        "logo-sekolah",
        "ttd-guru",
        "ttd-admin",
        "ttd-admin-nama",
        "notif-setelan",
        "notif-terkirim",
        "kunci-cron",
        "paket-turso",
        "kalender-rekap",
      ]) {
        lupakanSinkronSetelan(namaSetelan);
      }
      lupakanSinkronJadwalPdf();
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
  const [terakhir, setTerakhir] = useState<{
    dijalankanPada?: string;
    selesaiOtomatis?: number;
    antreanMenunggu?: number;
    fotoTerhapus?: number;
  } | null>(null);

  useEffect(() => {
    const terapkanDariCermin = () => {
      try {
        const kc = window.localStorage.getItem(KUNCI_KUNCI_CRON);
        if (kc) {
          setKunciCron(kc);
          setKunciCronTersimpan(kc);
        }
      } catch {
        /* abaikan */
      }
    };
    const terapkanTerakhir = () => {
      try {
        const mentah = window.localStorage.getItem("presensi-v2:cron-terakhir");
        if (mentah) setTerakhir(JSON.parse(mentah));
      } catch {
        /* abaikan */
      }
    };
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
    terapkanTerakhir();
    // Kunci cron & status jalan terakhir adalah setelan server.
    tarikSetelanSekali("kunci-cron", aksesCerminKunci(KUNCI_KUNCI_CRON, terapkanDariCermin));
    tarikSetelanSekali(
      "cron-terakhir",
      aksesCerminKunci("presensi-v2:cron-terakhir", terapkanTerakhir)
    );
  }, []);

  // Domain custom adalah alamat resmi aplikasi (APK + guru); kedua
  // domain menyajikan deployment yang sama, jadi URL cron selalu
  // memakai domain custom apa pun domain yang sedang dibuka admin.
  const urlCron = `https://presensi.andxinstore.eu.org/api/cron/selesaikan-sesi?kunci=${kunciCron || "…"}`;

  function buatUlangKunciCron() {
    const kc = buatKunciCron();
    setKunciCron(kc);
    setPesanCron("Kunci baru dibuat sebagai draf. Klik Simpan, lalu perbarui URL di cron-job.org dengan kunci baru ini.");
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
    dorongSetelan("kunci-cron", kunciCron);
    setKunciCronTersimpan(kunciCron);
    setPesanCron("Kunci cron tersimpan di server. Pastikan URL di cron-job.org memakai kunci ini.");
    tandaiTersimpan(setTandaCron);
    mintaPopupHasil({
      sukses: true,
      judul: "Setelan Cron Tersimpan",
      pesan: "Kunci cron tersimpan di server dan langsung berlaku untuk endpoint cron eksternal.",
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

  const labelTerakhir = terakhir?.dijalankanPada
    ? new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(terakhir.dijalankanPada)) + " WIB"
    : "Belum pernah tercatat";

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Cron Eksternal — Selesai Otomatis Presensi</h2>
      <p className="l-catatan" style={{ marginTop: 12 }}>
        Endpoint cron kini <strong>aktif di server</strong> dan dipanggil
        cron-job.org <strong>setiap menit</strong> (bukan cron Vercel). Satu
        panggilan menjalankan semua tugas berkala: menyelesaikan sesi yang
        jam selesai rencananya sudah lewat (JP penuh sesuai jam terencana),
        memberi tahu Admin Sekolah soal sesi macet/tidak selesai, mengingatkan
        antrean persetujuan yang menunggu lebih dari 6 jam, mengirim ringkasan
        antrean pagi pukul 06.30 WIB, membersihkan notifikasi lebih dari 90
        hari, dan menghapus foto bukti lebih dari 60 hari.
      </p>

      <h3 className="l-subjudul" style={{ marginTop: 14 }}>
        Cara Memasang di cron-job.org
      </h3>
      <ol className="l-catatan" style={{ paddingLeft: 20, marginTop: 8 }}>
        <li>Salin URL cron di bawah ini.</li>
        <li>Di cron-job.org buat cronjob baru, tempel URL tersebut.</li>
        <li>Atur jadwal <strong>Every minute</strong> (setiap 1 menit), lalu simpan dan aktifkan.</li>
        <li>Bila kunci diganti, klik Simpan di sini lalu perbarui URL di cron-job.org.</li>
      </ol>

      <label className="a-label" htmlFor="kunci-cron">
        Kunci Cron
      </label>
      <input id="kunci-cron" type="text" className="a-input" value={kunciCron} readOnly />
      <label className="a-label">URL Cron (siap salin)</label>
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
        <span>Terakhir dijalankan</span>
        <span className="l-info-angka">{labelTerakhir}</span>
      </div>
      {terakhir?.dijalankanPada && (
        <div className="l-info-baris">
          <span>Hasil terakhir</span>
          <span className="l-info-angka">
            {terakhir.selesaiOtomatis ?? 0} sesi selesai otomatis ·{" "}
            {terakhir.antreanMenunggu ?? 0} antrean menunggu ·{" "}
            {terakhir.fotoTerhapus ?? 0} foto terhapus
          </span>
        </div>
      )}
      <p className="l-catatan">
        Kunci yang salah atau kosong ditolak server. Jangan membagikan URL ini
        ke pihak lain karena kunci di dalamnya membuka endpoint cron.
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
      if (peranSesiServer() === "guru") setDiblokir(true);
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
    // Migrasi Tahap A: pilihan paket Turso adalah setelan server —
    // terapkan hasil tarikan begitu tiba.
    tarikSetelanSekali(
      "paket-turso",
      aksesCerminKunci(KUNCI_PAKET_TURSO, () => {
        try {
          const pilihan2 = window.localStorage.getItem(KUNCI_PAKET_TURSO);
          if (pilihan2) {
            const p = JSON.parse(pilihan2) as { paket?: string; kustomGb?: string };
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
      })
    );
  }, []);

  async function periksa() {
    setMemuat(true);
    setGagalMuat(false);
    try {
      const r = await fetch("/api/db/status", { cache: "no-store", headers: { ...headerOtorisasi() } });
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
    dorongSetelan("paket-turso", { paket: paketId, kustomGb });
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
