"use client";
import { headerOtorisasi } from "../../../lib/auth-klien";
import {
  bacaModePiket,
  labelModePiket,
  simpanModePiketTunggu,
  type ModePiket,
} from "../../../lib/mode-piket";

/* Modul bersama subhalaman Pengaturan Admin.
   Setiap kartu di sini adalah pindahan persis dari halaman Pengaturan
   Admin lama (satu halaman penuh) ke subhalaman masing-masing — logika,
   kunci localStorage, dan pola draf->Simpan TIDAK berubah, hanya tempatnya. */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import TtdPad from "../../../components/TtdPad";
import NotifBell from "../../../components/NotifBell";
import PreferensiNotifikasi, {
  SaklarJenisGlobalAdmin,
} from "../../../components/PreferensiNotifikasi";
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
  ALAMAT_KOP_BAWAAN,
  NAMA_SEKOLAH_BAWAAN,
  NAMA_YAYASAN_BAWAAN,
  PANJANG_MAKS_ALAMAT_KOP,
  PANJANG_MAKS_NAMA_SEKOLAH,
  PANJANG_MAKS_NAMA_YAYASAN,
  ambilKopSekolahPublik,
  bacaKopSekolahCermin,
  simpanKopSekolahKeServer,
  validasiAlamatKop,
  validasiNamaSekolah,
  validasiNamaYayasan,
  type IdentitasKopSekolah,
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
  bacaLogoSekolahCermin,
  simpanLogoSekolah,
} from "../../../lib/logo-sekolah";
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
  tandaiTersimpan,
} from "./bagian-bersama";

export { KartuBackup, KartuCron, KartuDatabase } from "./bagian-lanjutan";

/* ---------- Konstanta ---------- */

export const KUNCI_MODE = "presensi-v2:mode-gajian";
export const KUNCI_JANGKAR = "presensi-v2:jangkar-gajian";
export const KUNCI_LOGO = "presensi-v2:logo-sekolah";
const KUNCI_TTD_ADMIN = "presensi-v2:ttd-admin";
const KUNCI_TTD_ADMIN_NAMA = "presensi-v2:ttd-admin-nama";
const KUNCI_NOTIF_SETELAN = "presensi-v2:notif-setelan";
const KUNCI_NOTIF_TERKIRIM = "presensi-v2:notif-terkirim";

export const KUNCI_FIREBASE_SA = "presensi-v2:firebase-sa";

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

function UploadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15.5v-11" />
      <path d="m6.8 9.2 5.2-5.2 5.2 5.2" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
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
    const terapkanDariCermin = () => {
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
    };
    terapkanDariCermin();
    // Migrasi Tahap A: mode & jangkar adalah setelan server —
    // terapkan hasil tarikan server begitu tiba.
    tarikSetelanSekali("mode-gajian", aksesCerminKunci(KUNCI_MODE, terapkanDariCermin));
    tarikSetelanSekali("jangkar-gajian", aksesCerminKunci(KUNCI_JANGKAR, terapkanDariCermin));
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
    dorongSetelan("mode-gajian", mode);
    if (jangkar) dorongSetelan("jangkar-gajian", jangkar);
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
  const [tersimpan, setTersimpan] = useState<IdentitasKopSekolah>(() =>
    bacaKopSekolahCermin()
  );
  const [draf, setDraf] = useState<IdentitasKopSekolah>(() =>
    bacaKopSekolahCermin()
  );
  const [tandaNama, setTandaNama] = useState(false);
  const [sibukNama, setSibukNama] = useState(false);
  const [galatNama, setGalatNama] = useState<string | null>(null);

  useEffect(() => {
    const awal = bacaKopSekolahCermin();
    setTersimpan(awal);
    setDraf(awal);
    /* Segarkan dari server: nilai server yang menang. */
    void ambilKopSekolahPublik().then((kop) => {
      setTersimpan(kop);
      setDraf(kop);
    });
  }, []);

  const berubah =
    draf.nama.trim() !== tersimpan.nama ||
    draf.yayasan.trim() !== tersimpan.yayasan ||
    draf.alamat.trim() !== tersimpan.alamat;

  async function simpanNama() {
    const galat =
      validasiNamaSekolah(draf.nama) ??
      validasiNamaYayasan(draf.yayasan) ??
      validasiAlamatKop(draf.alamat);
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
      const hasil = await simpanKopSekolahKeServer(draf);
      setTersimpan(hasil);
      setDraf(hasil);
      tandaiTersimpan(setTandaNama);
      mintaPopupHasil({
        sukses: true,
        judul: "Identitas Sekolah Tersimpan",
        pesan: `Nama sekolah "${hasil.nama}" beserta nama yayasan dan alamat kop slip gaji berlaku untuk semua perangkat.`,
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
        Nama sekolah tampil penuh di kepala halaman guru &amp; admin serta
        halaman masuk. Nama yayasan dan alamat tampil di kop slip gaji.
        Perubahan berlaku untuk semua perangkat.
      </p>
      <label className="a-label" htmlFor="nama-sekolah">
        Nama Sekolah
      </label>
      <input
        id="nama-sekolah"
        type="text"
        className="a-input"
        value={draf.nama}
        maxLength={PANJANG_MAKS_NAMA_SEKOLAH + 10}
        onChange={(e) => setDraf((d) => ({ ...d, nama: e.target.value }))}
        placeholder={NAMA_SEKOLAH_BAWAAN}
        autoComplete="off"
      />
      <p className="l-catatan">
        Tidak boleh kosong, maksimal {PANJANG_MAKS_NAMA_SEKOLAH} karakter.
      </p>
      <label className="a-label" htmlFor="nama-yayasan-kop">
        Nama Yayasan (Kop Slip Gaji)
      </label>
      <input
        id="nama-yayasan-kop"
        type="text"
        className="a-input"
        value={draf.yayasan}
        maxLength={PANJANG_MAKS_NAMA_YAYASAN + 10}
        onChange={(e) => setDraf((d) => ({ ...d, yayasan: e.target.value }))}
        placeholder={NAMA_YAYASAN_BAWAAN}
        autoComplete="off"
      />
      <p className="l-catatan">
        Baris di atas nama sekolah pada kop slip. Kosongkan bila tidak
        ingin ditampilkan.
      </p>
      <label className="a-label" htmlFor="alamat-kop">
        Alamat Kop Slip Gaji
      </label>
      <input
        id="alamat-kop"
        type="text"
        className="a-input"
        value={draf.alamat}
        maxLength={PANJANG_MAKS_ALAMAT_KOP + 10}
        onChange={(e) => setDraf((d) => ({ ...d, alamat: e.target.value }))}
        placeholder={ALAMAT_KOP_BAWAAN}
        autoComplete="off"
      />
      <p className="l-catatan">
        Baris alamat di bawah nama sekolah pada kop slip. Kosongkan bila
        tidak ingin ditampilkan.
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
          disabled={sibukNama || !berubah}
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

/** Ukuran berkas logo terbesar yang diterima (sesuai instruksi di
    kartu: maksimal 2 MB). */
const MAKS_BERKAS_LOGO = 2 * 1024 * 1024;

/** AUTO PAS logo: gambar apa pun (lanskap, potret, ukuran berapa
    pun) dipaskan UTUH — contain, tanpa memotong isi logo — ke
    tengah kanvas persegi berlatang transparan, lalu diekspor PNG.
    Sisi mulai 512 piksel; bila data URL masih di atas ±250 KB
    (batas aman setelan server 300 ribu karakter), sisi diturunkan
    bertahap 384 → 256 sampai cukup kecil. Mengembalikan data URL
    hasil olahan, atau null bila kanvas tidak tersedia. */
function paskanLogoPersegi(img: HTMLImageElement): string | null {
  const lebar = img.naturalWidth || img.width;
  const tinggi = img.naturalHeight || img.height;
  if (!lebar || !tinggi) return null;
  let hasil: string | null = null;
  for (const sisi of [512, 384, 256]) {
    const canvas = document.createElement("canvas");
    canvas.width = sisi;
    canvas.height = sisi;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const skala = Math.min(sisi / lebar, sisi / tinggi);
    const w = Math.max(1, Math.round(lebar * skala));
    const h = Math.max(1, Math.round(tinggi * skala));
    ctx.drawImage(img, Math.round((sisi - w) / 2), Math.round((sisi - h) / 2), w, h);
    hasil = canvas.toDataURL("image/png");
    if (hasil.length <= 250_000) break;
  }
  return hasil;
}

export function KartuLogo() {
  const logoRef = useRef<HTMLInputElement>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [logoBaru, setLogoBaru] = useState<string | null>(null);
  const [tandaLogo, setTandaLogo] = useState(false);

  useEffect(() => {
    const terapkanDariCermin = () => {
      setLogo(bacaLogoSekolahCermin());
    };
    terapkanDariCermin();
    // Migrasi Tahap A: logo sekolah adalah setelan server.
    tarikSetelanSekali("logo-sekolah", aksesCerminKunci(KUNCI_LOGO, terapkanDariCermin));
  }, []);

  function pilihLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > MAKS_BERKAS_LOGO) {
      mintaPopupHasil({
        sukses: false,
        judul: "Berkas Logo Terlalu Besar",
        pesan: "Ukuran berkas logo maksimal 2 MB. Kecilkan dulu berkas gambarnya, lalu coba lagi.",
      });
      return;
    }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      /* Hasil olahan AUTO PAS inilah yang jadi pratinjau & yang
         disimpan — bukan berkas mentahnya. */
      const dataUrl = paskanLogoPersegi(img);
      if (!dataUrl) {
        mintaPopupHasil({
          sukses: false,
          judul: "Logo Gagal Diproses",
          pesan: "Gambar tidak dapat diolah di peramban ini. Coba gambar lain berformat PNG atau JPG.",
        });
        return;
      }
      setLogoBaru(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      mintaPopupHasil({
        sukses: false,
        judul: "Berkas Bukan Gambar",
        pesan: "Berkas yang dipilih tidak dapat dibaca sebagai gambar. Pilih berkas PNG atau JPG.",
      });
    };
    img.src = url;
  }

  function simpanLogo() {
    if (!logoBaru) return;
    /* Satu-satunya jalur tulis logo: lib/logo-sekolah menulis
       cermin logo + menyiarkan perubahan ke semua permukaan +
       mendorong setelan server. Jalur ini TIDAK menyentuh
       foto profil akun sama sekali (kunci & tabel berbeda). */
    simpanLogoSekolah(logoBaru);
    if (bacaLogoSekolahCermin() !== logoBaru) {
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
            Logo tampil di halaman masuk, kepala halaman aplikasi, dan ikon situs
            (favicon). Kotak di samping adalah pratinjau hasil akhirnya.
          </p>
          <p className="l-catatan" style={{ marginTop: 8 }}>
            Ukuran ideal: persegi 512 × 512 piksel · Format PNG atau JPG · Maksimal
            2 MB. Gambar yang diunggah otomatis dipaskan secara utuh (tanpa terpotong)
            ke bingkai persegi oleh aplikasi, jadi gambar lanskap atau potret pun
            tetap pas. Logo tampil proporsional dalam masker lingkaran — pastikan
            lambang berada di tengah gambar agar tampil utuh di dalam lingkarannya.
          </p>
          <button
            type="button"
            className="a-btn a-btn-outline l-jarak-atas"
            onClick={() => logoRef.current?.click()}
          >
            Ganti Logo
          </button>
          <input ref={logoRef} type="file" accept="image/png,image/jpeg" hidden onChange={pilihLogo} />
          {logoBaru && (
            <p className="l-catatan" style={{ marginTop: 10 }}>
              Logo baru sudah dipilih, dipaskan otomatis, dan tampil sebagai
              pratinjau persis seperti hasil akhirnya. Klik Simpan untuk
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
    const terapkanDariCermin = () => {
      const t = bacaTtdAdminLib();
      if (t) {
        setTtdAdmin(t);
        setModeGambarTtd(false);
      } else {
        setModeGambarTtd(true);
      }
      setNamaTtd(bacaNamaTtdAdminLib());
    };
    // Migrasi Tahap A: TTD admin adalah setelan server (lib/ttd).
    tarikTtdSekali(terapkanDariCermin);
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
    if (
      !simpanTtdAdminLib(ttdHasil) ||
      !simpanNamaTtdAdminLib(namaTtd.trim())
    ) {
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
    simpanTtdAdminLib("");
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
            simpanNamaTtdAdminLib(e.target.value);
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
              awal={ttdHasil}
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
  const [daftarGuru, setDaftarGuru] = useState<GuruAdmin[]>([]);
  const [judulNotif, setJudulNotif] = useState("");
  const [isiNotif, setIsiNotif] = useState("");
  const [targetMode, setTargetMode] = useState<"semua" | "tertentu">("semua");
  const [guruTarget, setGuruTarget] = useState("");
  const [errorNotif, setErrorNotif] = useState("");
  const [suksesNotif, setSuksesNotif] = useState("");
  const [riwayatNotif, setRiwayatNotif] = useState<NotifTerkirim[]>([]);
  const [modePiket, setModePiket] = useState<ModePiket>("bebas");

  useEffect(() => {
    const terapkanRiwayat = () => {
      try {
        const r = window.localStorage.getItem(KUNCI_NOTIF_TERKIRIM);
        if (r) {
          const parsed = JSON.parse(r) as NotifTerkirim[];
          if (Array.isArray(parsed)) setRiwayatNotif(parsed.slice(0, 5));
        }
      } catch {
        /* abaikan */
      }
    };
    terapkanRiwayat();
    setModePiket(bacaModePiket(() => setModePiket(bacaModePiket())));
    // Riwayat kirim notifikasi adalah setelan server.
    tarikSetelanSekali("notif-terkirim", aksesCerminKunci(KUNCI_NOTIF_TERKIRIM, terapkanRiwayat));
    try {
      const guru = gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus());
      setDaftarGuru(guru);
      if (guru.length > 0) setGuruTarget(guru[0].nama);
    } catch {
      /* abaikan */
    }
  }, []);

  function catatNotif(target: string, judul: string, isi: string) {
    const entri: NotifTerkirim = { judul, isi, target, waktu: new Date().toISOString() };
    const baru = [entri, ...riwayatNotif].slice(0, 5);
    setRiwayatNotif(baru);
    try {
      window.localStorage.setItem(KUNCI_NOTIF_TERKIRIM, JSON.stringify(baru));
    } catch {
      /* abaikan */
    }
    dorongSetelan("notif-terkirim", baru);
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
        isiNotif.trim(),
        { peristiwa: "pengumuman" }
      );
    } else if (guruTarget) {
      kirimNotifInbox(
        { tipe: "nama", nama: guruTarget },
        "umum",
        judulNotif.trim(),
        isiNotif.trim(),
        { peristiwa: "pengumuman" }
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
    kirimNotifInbox({ tipe: "nama", nama: namaAdmin }, "umum", judul, isi, {
      peristiwa: "pengumuman",
    });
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

      <p className="l-catatan">
        Semua jenis notifikasi aplikasi ada di halaman ini, masing-masing
        dengan saklar ON/OFF sendiri. Kelompok <strong>Admin Sekolah</strong>{" "}
        adalah antrean persetujuan dan peringatan pengelolaan (masuk tab
        Admin pada lonceng); kelompok <strong>Guru</strong> adalah
        notifikasi untuk guru, termasuk guru yang dipilih guru lain untuk
        menggantikannya.
      </p>
      <p className="l-catatan">
        Mode Guru Piket saat ini: <strong>{labelModePiket(modePiket)}</strong>.{" "}
        {modePiket === "ditunjuk"
          ? "Guru yang izin memilih guru pengganti yang kosong di jam sesinya; guru terpilih menerima notifikasi Ditunjuk Guru Pengganti, kepastian sesudah izin Di-ACC, dan pembatalan bila berubah."
          : "Pada Mode Bebas tidak ada penunjukan pengganti: guru yang izin tidak memilih pengganti dan sesi izin bebas diklaim guru piket mana pun, jadi notifikasi penunjukan memang tidak dibuat. Aktifkan Mode Ditunjuk di Pengaturan Guru Piket bila ingin guru memilih penggantinya."}
      </p>

      <h3 className="l-subjudul">Saklar Jenis Notifikasi — Semua Akun</h3>
      <p className="l-catatan">
        Saklar global Admin Sekolah. Jenis yang dimatikan tidak tampil di
        lonceng, tidak menambah angka penanda, dan tidak dikirim sebagai
        push ke akun mana pun. Keamanan akun terkunci aktif.
      </p>
      <SaklarJenisGlobalAdmin />

      <h3 className="l-subjudul">Notifikasi Akun Saya</h3>
      <p className="l-catatan">
        Preferensi akun Anda sendiri per jenis, tersimpan di server dan
        berlaku di semua perangkat. Setiap guru mengatur notifikasinya
        sendiri dari Pengaturan mereka; saklar global di atas tetap
        menang bila jenisnya dimatikan.
      </p>
      <PreferensiNotifikasi />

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
        Notifikasi masuk kotak lonceng penerima dan dikirim sebagai push
        ke HP bila Firebase sudah terhubung (Pengaturan Admin → Firebase —
        Notifikasi Push, lalu Kirim Uji). Jenis yang saklarnya mati tidak
        tampil dan tidak di-push.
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
  const [fbPerangkat, setFbPerangkat] = useState<number | null>(null);
  const [fbUjiBerjalan, setFbUjiBerjalan] = useState(false);
  const [tandaFb, setTandaFb] = useState(false);
  const fbRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Migrasi Tahap A: Service Account kini disimpan di SERVER
    // (Turso); peramban hanya menerima status teredaksi. Cermin
    // lokal lama (bila masih berisi SA utuh dari versi sebelumnya)
    // diunggah sekali ke server, lalu cermin diganti bentuk
    // teredaksinya {project_id, client_email} — private_key tidak
    // lagi menetap di perangkat sesudah migrasi ini berjalan.
    let lokalPenuh: Record<string, unknown> | null = null;
    try {
      const fb = window.localStorage.getItem(KUNCI_FIREBASE_SA);
      if (fb) {
        try {
          const data = JSON.parse(fb) as {
            project_id?: string;
            client_email?: string;
            private_key?: string;
          };
          if (data.project_id && data.client_email) {
            setFbInfo({ projectId: data.project_id, clientEmail: data.client_email });
            setFbEdit(false);
            if (typeof data.private_key === "string" && data.private_key) {
              lokalPenuh = data as Record<string, unknown>;
            }
          }
        } catch {
          /* berkas tersimpan tidak terbaca — anggap belum terhubung */
        }
      }
    } catch {
      /* abaikan */
    }
    void (async () => {
      try {
        const r = await fetch("/api/db/firebase", { cache: "no-store", headers: { ...headerOtorisasi() } });
        if (!r.ok) return;
        const data = (await r.json()) as {
          ok?: boolean;
          terhubung?: boolean;
          projectId?: string;
          clientEmail?: string;
          perangkat?: number;
        };
        if (!data.ok) return;
        if (typeof data.perangkat === "number") setFbPerangkat(data.perangkat);
        if (data.terhubung && data.projectId && data.clientEmail) {
          setFbInfo({ projectId: data.projectId, clientEmail: data.clientEmail });
          setFbEdit(false);
          // Samakan cermin lokal menjadi bentuk teredaksi.
          try {
            window.localStorage.setItem(
              KUNCI_FIREBASE_SA,
              JSON.stringify({
                project_id: data.projectId,
                client_email: data.clientEmail,
              })
            );
          } catch {
            /* abaikan */
          }
        } else if (lokalPenuh) {
          // Server belum punya SA tetapi perangkat ini punya SA utuh
          // warisan — unggah sekali sebagai migrasi perdana.
          const kirim = await fetch("/api/db/firebase", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...headerOtorisasi() },
            body: JSON.stringify({ serviceAccount: lokalPenuh }),
          });
          if (kirim.ok) {
            const hasil = (await kirim.json()) as {
              ok?: boolean;
              projectId?: string;
              clientEmail?: string;
            };
            if (hasil.ok && hasil.projectId && hasil.clientEmail) {
              setFbInfo({
                projectId: hasil.projectId,
                clientEmail: hasil.clientEmail,
              });
              setFbEdit(false);
              try {
                window.localStorage.setItem(
                  KUNCI_FIREBASE_SA,
                  JSON.stringify({
                    project_id: hasil.projectId,
                    client_email: hasil.clientEmail,
                  })
                );
              } catch {
                /* abaikan */
              }
            }
          }
        }
      } catch {
        /* luring — tampilan mengikuti cermin lokal */
      }
    })();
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
    // Migrasi Tahap A: SA utuh dikirim ke server (satu-satunya arah
    // private_key bergerak); peramban hanya menyimpan cermin
    // teredaksi {project_id, client_email} sesudahnya.
    void (async () => {
      let status: { projectId: string; clientEmail: string } | null = null;
      try {
        const r = await fetch("/api/db/firebase", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headerOtorisasi() },
          body: JSON.stringify({ serviceAccount: obj }),
        });
        const data = (await r.json().catch(() => null)) as {
          ok?: boolean;
          pesan?: string;
          projectId?: string;
          clientEmail?: string;
        } | null;
        if (!r.ok || !data?.ok) {
          setFbError(
            data?.pesan ??
              "Service Account gagal disimpan ke server. Periksa koneksi database lalu coba lagi."
          );
          return;
        }
        status = {
          projectId:
            data.projectId ??
            (typeof obj.project_id === "string" ? obj.project_id : ""),
          clientEmail:
            data.clientEmail ??
            (typeof obj.client_email === "string" ? obj.client_email : ""),
        };
      } catch {
        setFbError(
          "Service Account gagal disimpan ke server. Periksa koneksi database lalu coba lagi."
        );
        return;
      }
      try {
        window.localStorage.setItem(
          KUNCI_FIREBASE_SA,
          JSON.stringify({
            project_id: status.projectId,
            client_email: status.clientEmail,
          })
        );
      } catch {
        /* cermin lokal gagal ditulis — status server tetap sah */
      }
      setFbInfo(status);
      setFbTeks("");
      setFbError("");
      setFbEdit(false);
      tandaiTersimpan(setTandaFb);
      mintaPopupHasil({
        sukses: true,
        judul: "Service Account Tersimpan",
        pesan: `Terhubung ke proyek ${status.projectId} (${status.clientEmail}).`,
      });
    })();
  }

  function kirimUjiFb() {
    if (fbUjiBerjalan) return;
    setFbUjiBerjalan(true);
    void (async () => {
      try {
        const r = await fetch("/api/db/firebase/uji", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json", ...headerOtorisasi() },
          body: "{}",
        });
        const data = (await r.json().catch(() => null)) as {
          ok?: boolean;
          pesan?: string;
        } | null;
        mintaPopupHasil({
          sukses: !!data?.ok,
          judul: data?.ok ? "Push Uji Terkirim" : "Push Uji Gagal",
          pesan:
            data?.pesan ??
            "Server tidak memberi jawaban yang jelas. Periksa koneksi lalu coba lagi.",
        });
      } catch {
        mintaPopupHasil({
          sukses: false,
          judul: "Push Uji Gagal",
          pesan: "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.",
        });
      } finally {
        setFbUjiBerjalan(false);
      }
    })();
  }

  function hapusFb() {
    void fetch("/api/db/firebase", { method: "DELETE", headers: { ...headerOtorisasi() } }).catch(() => {
      /* abaikan — penghapusan lokal tetap berjalan */
    });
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
      pesan: "Kunci Service Account Firebase telah dihapus dari server dan perangkat ini.",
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
            <div className="l-info-baris">
              <span>Perangkat Terdaftar</span>
              <span className="l-info-angka">
                {fbPerangkat === null ? "…" : `${fbPerangkat} perangkat`}
              </span>
            </div>
          </div>
          <p className="l-catatan">
            Kunci Service Account tersimpan di server aplikasi. Isi kunci (private key)
            tidak pernah ditampilkan di layar dan tidak pernah dikirim balik ke peramban.
          </p>
          <div className="l-aksi-row">
            <button
              type="button"
              className="a-btn a-btn-hijau"
              onClick={kirimUjiFb}
              disabled={fbUjiBerjalan}
            >
              {fbUjiBerjalan ? "Mengirim…" : "Kirim Uji"}
            </button>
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
              Status berubah menjadi Terhubung. Buka aplikasi Presensi (APK) dan masuk
              agar perangkat terdaftar, lalu tekan &quot;Kirim Uji&quot; untuk membuktikan
              push sampai ke HP.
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
            <button
              type="button"
              className="a-btn a-btn-outline"
              onClick={kirimUjiFb}
              disabled={fbUjiBerjalan}
            >
              {fbUjiBerjalan ? "Mengirim…" : "Kirim Uji"}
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
        Kunci Service Account tersimpan di server aplikasi dan dipakai mengirim
        notifikasi push (FCM) ke perangkat guru/admin yang membuka aplikasi Presensi.
        Berkas Service Account setara kata sandi — jangan dibagikan ke siapa pun dan
        jangan dikirim lewat chat.
      </p>
    </section>
  );
}

/* ---------- Kartu Pengaturan Guru Piket (mode piket) ---------- */

export function KartuModePiket() {
  const [mode, setMode] = useState<ModePiket>("bebas");
  const [modeTersimpan, setModeTersimpan] = useState<ModePiket>("bebas");
  const [tanda, setTanda] = useState(false);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    const terapkan = () => {
      const m = bacaModePiket();
      setMode(m);
      setModeTersimpan(m);
    };
    terapkan();
    const id = window.setTimeout(terapkan, 1200);
    return () => window.clearTimeout(id);
  }, []);

  async function simpan() {
    setSibuk(true);
    const hasil = await simpanModePiketTunggu(mode);
    setSibuk(false);
    if (!hasil.ok) {
      mintaPopupHasil({
        sukses: false,
        judul: "Mode Piket Gagal Disimpan",
        pesan: hasil.pesan ?? "Server menolak penyimpanan mode piket.",
      });
      return;
    }
    setModeTersimpan(mode);
    tandaiTersimpan(setTanda);
    mintaPopupHasil({
      sukses: true,
      judul: "Pengaturan Guru Piket Tersimpan",
      pesan:
        mode === "ditunjuk"
          ? "Mode Ditunjuk Guru yang Absen aktif. Form Izin kini mewajibkan memilih guru pengganti yang kosong di jam sesi."
          : "Mode Bebas aktif. Tidak ada pemilihan guru pengganti; sesi piket bebas diklaim guru mana pun yang tersedia.",
    });
  }

  const pilihan: {
    nilai: ModePiket;
    judul: string;
    isi: string;
  }[] = [
    {
      nilai: "bebas",
      judul: "Bebas",
      isi: "Tidak ada logika memilih guru pengganti. Form Izin tanpa pemilih pengganti, tidak ada penunjukan/reservasi; sesi izin yang disetujui bebas diklaim guru piket mana pun yang tersedia.",
    },
    {
      nilai: "ditunjuk",
      judul: "Ditunjuk Guru yang Absen",
      isi: "Guru yang izin wajib memilih guru pengganti — hanya guru yang kosong/tidak mengajar di jam sesi itu yang muncul. Sesi hanya bisa diambil pengganti tertunjuk; bila tidak ada guru kosong, Admin Sekolah dinotifikasi untuk menunjuk manual dari halaman Pengajuan.",
    },
  ];

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Pengaturan Guru Piket</h2>
      <p className="l-catatan">
        Mode aktif saat ini: <strong>{labelModePiket(modeTersimpan)}</strong>.
        Peralihan Ditunjuk → Bebas membuat penunjukan yang sudah ada tidak
        lagi mengikat (sesi kembali bebas diklaim) dan guru tertunjuk
        diberi notifikasi perubahan. Peralihan Bebas → Ditunjuk berlaku
        untuk pengajuan/klaim berikutnya; sesi izin lama tanpa penunjukan
        tidak bisa diklaim bebas lagi — Admin Sekolah menunjuk manual dari
        halaman Pengajuan bila perlu. Klaim piket yang sudah berjalan
        tidak dibatalkan oleh peralihan mode.
      </p>
      <div
        role="radiogroup"
        aria-label="Mode guru piket"
        style={{ display: "grid", gap: 12, marginTop: 12 }}
      >
        {pilihan.map((p) => {
          const aktif = mode === p.nilai;
          return (
            <button
              key={p.nilai}
              type="button"
              role="radio"
              aria-checked={aktif}
              onClick={() => setMode(p.nilai)}
              style={{
                textAlign: "left",
                minHeight: 48,
                padding: "14px 16px",
                borderRadius: 12,
                border: aktif ? "2px solid #166534" : "1.5px solid #cbd5e1",
                background: aktif ? "#f0fdf4" : "#fff",
                cursor: "pointer",
                color: "inherit",
              }}
            >
              <strong style={{ display: "block", fontSize: "1rem" }}>
                {p.judul}
                {modeTersimpan === p.nilai ? " · Aktif" : ""}
              </strong>
              <span
                style={{
                  display: "block",
                  marginTop: 6,
                  lineHeight: 1.45,
                  color: "#44403c",
                }}
              >
                {p.isi}
              </span>
            </button>
          );
        })}
      </div>
      <div className="l-aksi-row">
        <button
          type="button"
          className="a-btn a-btn-hijau"
          onClick={() => void simpan()}
          disabled={sibuk || mode === modeTersimpan}
        >
          {sibuk ? "Menyimpan…" : "Simpan"}
        </button>
        {tanda && (
          <span className="a-pill a-pill-mint" role="status">
            Tersimpan
          </span>
        )}
      </div>
    </section>
  );
}
