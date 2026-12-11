"use client";
import { namaTampil } from "../../../lib/nama-gelar";

import { useEffect, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import LogoSekolah from "../../../components/LogoSekolah";
import Link from "next/link";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import AvatarGuru from "../../../components/AvatarGuru";
import ModeSwitch from "../../../components/ModeSwitch";
import { kirimNotif, tandaiSelesaiEntitas } from "../../../lib/notifikasi";
import { tandaiBandingSelesai } from "../../../lib/banding";
import { kodeSesi } from "../../../lib/sesi-tampil";
import {
  VERIFIKASI_AWAL,
  bacaStatusVerifikasi,
  simpanStatusVerifikasi,
  type ItemVerifikasi,
  type StatusVerif,
} from "../../../lib/admin";
import {
  bacaSesi,
  jpEfektifSesi,
  rentangJamSesi,
  simpanStatusSesi,
  type LokasiPresensi,
  type SesiPresensi,
} from "../../../lib/sesi";
import { tautanPeta, teksKoordinat } from "../../../lib/lokasi";
import {
  dataSudahDikosongkan,
  EVT_DATA_DIKOSONGKAN,
} from "../../../lib/data-dikosongkan";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import { kunciLampiranBanding, useFotoBuktiServer, useFotoLampiranServer } from "../../../lib/foto-klien";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
  inisialDariNama,
} from "../../../lib/admin-data";
import { slugGuru } from "../../../lib/jadwal-guru";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";
import "../admin.css";
import "../verifikasi.css";

/* ---------- Ikon ---------- */

function LogoIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5Z" />
      <path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5" />
      <path d="M21.5 9.5V15" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z" />
      <path d="M10 20a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

function SwapIcon() {
  return (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h13l-3.5-3.5" />
      <path d="M20 17H7l3.5 3.5" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.6-5" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
      <path d="M3.6 9.8h16.8" />
      <path d="M8 2.8V6M16 2.8V6" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8h2.2l1.7-2.5h8.2L17.8 8H20a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8Z" />
      <circle cx="12" cy="13" r="3.4" />
    </svg>
  );
}

/* ---------- Helper alasan tolak (kunci sama seperti lib/admin.ts) ---------- */

const KUNCI_ALASAN_TOLAK = "presensi-v2:admin-alasan-tolak";

function bacaAlasanTolak(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KUNCI_ALASAN_TOLAK) || "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

/* 4 chip alasan ala repo: 3 yang sudah ada + "Lokasi di luar area sekolah". */
const CHIP_ALASAN = [
  "Foto bukti kurang jelas",
  "Waktu tidak sesuai jadwal",
  "Kelas tidak sesuai",
  "Lokasi di luar area sekolah",
];

const MAKS_ALASAN = 500;

/* ---------- Model antrean gabungan ---------- */

interface AntreanItem {
  kunci: string;
  sumber: "contoh" | "sesi";
  id: string;
  nama: string;
  inisial: string;
  mapel: string;
  jenjang?: string;
  jenis: "mengajar" | "piket";
  jam: string;
  kelas: string;
  /** JP efektif (hasil beku bila ada, selain itu JP rencana). */
  jp: number;
  jpRencana: number;
  tanggal?: string;
  ruang?: string;
  materi?: string;
  lokasi?: LokasiPresensi | null;
  fotoDataUrl?: string;
  /** Id foto bukti di server (Turso) — foto server otomatis terhapus
   *  setelah 60 hari; tampilannya memakai placeholder khusus. */
  fotoId?: string;
  keteranganGaji?: string;
  menggantikan?: string;
  alasanPiket?: string;
  ditunjukOleh?: string;
  status: StatusVerif;
  alasanTolak?: string;
  /** Sesi masih berlangsung (JP belum final) — ACC ditahan, Tolak tetap boleh. */
  berlangsung?: boolean;
}

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function formatTanggal(iso?: string): string | undefined {
  if (!iso) return undefined;
  const cocok = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!cocok) return iso;
  const bulan = NAMA_BULAN[Number(cocok[2]) - 1] ?? cocok[2];
  return `${Number(cocok[3])} ${bulan} ${cocok[1]}`;
}

function dariContoh(
  v: ItemVerifikasi,
  statusMap: Record<string, StatusVerif>,
  alasanMap: Record<string, string>
): AntreanItem {
  return {
    kunci: `contoh:${v.id}`,
    sumber: "contoh",
    id: v.id,
    nama: v.nama,
    inisial: v.inisial,
    mapel: v.mapel,
    jenjang: v.jenjang,
    jenis: v.jenis,
    jam: v.jam,
    kelas: v.kelas,
    jp: v.jp,
    jpRencana: v.jp,
    menggantikan: v.menggantikan,
    alasanPiket: v.alasanPiket,
    status: statusMap[v.id] ?? "menunggu",
    alasanTolak: alasanMap[v.id],
  };
}

function dariSesi(s: SesiPresensi): AntreanItem {
  return {
    kunci: `sesi:${s.id}`,
    sumber: "sesi",
    id: s.id,
    nama: s.guruNama,
    inisial: inisialDariNama(s.guruNama),
    mapel: s.mapel,
    jenjang: s.jenjang,
    jenis: s.jenis,
    jam: rentangJamSesi(s),
    kelas: s.kelas ?? s.ruang ?? "-",
    jp: jpEfektifSesi(s),
    jpRencana: s.jpRencana,
    tanggal: s.tanggal,
    ruang: s.ruang ?? s.kelas,
    materi: s.materi,
    lokasi: s.lokasi ?? null,
    fotoDataUrl: s.fotoDataUrl,
    fotoId: s.fotoId,
    keteranganGaji: s.hasilBeku?.keterangan,
    menggantikan: s.menggantikan,
    alasanPiket: s.alasanPiket,
    ditunjukOleh: s.ditunjukOleh,
    status: s.statusVerifikasi,
    alasanTolak: s.alasanTolak,
    berlangsung: s.statusSesi === "berlangsung",
  };
}

/* Foto bukti pada antrean/detail verifikasi: foto server (fotoId)
   dibaca ber-header otorisasi lewat jalur bersama lib/foto-klien
   (<img> mentah bergantung cookie sesi yang hilang sesudah aplikasi
   ditutup-buka → foto ada tetapi tampil kosong/terhapus), selain
   itu foto lokal. 404 server = sudah terhapus otomatis (>60 hari). */
function FotoVerifKecil({ v, kecil = false }: { v: AntreanItem; kecil?: boolean }) {
  const [gagalImg, setGagalImg] = useState(false);
  const fotoServer = useFotoBuktiServer(v.fotoId ?? null);
  const src = v.fotoId ? fotoServer.src : (v.fotoDataUrl ?? null);
  const gagal = gagalImg || fotoServer.terhapus || fotoServer.gagal;
  if (!v.fotoId && !src) return null;
  if (v.fotoId && fotoServer.memuat) return null;
  if (gagal || !src) {
    return (
      <div
        className={"v-thumb" + (kecil ? " v-thumb-kecil" : "")}
        role="img"
        aria-label="Foto bukti sudah dihapus (lebih dari 60 hari)"
        title="Foto bukti sudah dihapus (lebih dari 60 hari)"
        style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "#7a6a53" }}
      >
        <CameraIcon />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={"v-thumb" + (kecil ? " v-thumb-kecil" : "")} src={src} alt={`Foto bukti ${v.nama}`} onError={() => setGagalImg(true)} />
  );
}

/* Foto lampiran banding guru pada detail verifikasi (isi berkas
   tersimpan di server sebagai lampiran "banding:<kodeSesi>"). */
function FotoBandingVerif({ v }: { v: AntreanItem }) {
  const akhiran = v.id.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase();
  const kode = `PRS-${(v.tanggal ?? "").replace(/-/g, "")}${akhiran ? `-${akhiran}` : ""}`;
  const lampiran = useFotoLampiranServer(
    v.sumber === "sesi" && v.tanggal ? kunciLampiranBanding(kode) : null,
  );
  if (lampiran.memuat || !lampiran.src) return null;
  return (
    <div style={{ marginTop: 10 }}>
      <p className="v-info-label" style={{ marginBottom: 6 }}>
        Foto Bukti Banding Guru
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="v-foto-besar" src={lampiran.src} alt={`Foto bukti banding ${v.nama}`} />
    </div>
  );
}

function FotoVerifBesar({ v }: { v: AntreanItem }) {
  const [gagalImg, setGagalImg] = useState(false);
  const fotoServer = useFotoBuktiServer(v.fotoId ?? null);
  const src = v.fotoId ? fotoServer.src : (v.fotoDataUrl ?? null);
  if (v.fotoId && fotoServer.memuat) {
    return (
      <div className="v-foto-kosong">
        <CameraIcon />
        <span>Memuat foto bukti…</span>
      </div>
    );
  }
  if (src && !gagalImg) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="v-foto-besar" src={src} alt={`Foto bukti ${v.nama}`} onError={() => setGagalImg(true)} />
    );
  }
  return (
    <div className="v-foto-kosong">
      <CameraIcon />
      <span>
        {v.fotoId && fotoServer.terhapus
          ? "Foto bukti sudah dihapus (lebih dari 60 hari)."
          : v.fotoId
            ? "Foto bukti gagal dimuat. Periksa koneksi lalu coba lagi."
            : "Foto bukti tidak tersimpan di perangkat ini."}
      </span>
    </div>
  );
}

type Saringan = "semua" | "mengajar" | "piket";

export default function VerifikasiPage() {
  const [statusMap, setStatusMap] = useState<Record<string, StatusVerif>>({});
  const [alasanMap, setAlasanMap] = useState<Record<string, string>>({});
  const [daftarSesi, setDaftarSesi] = useState<SesiPresensi[]>([]);
  const [emailPerSlug, setEmailPerSlug] = useState<Record<string, string>>({});
  const [saringan, setSaringan] = useState<Saringan>("semua");
  const [targetTolak, setTargetTolak] = useState<AntreanItem | null>(null);
  const [alasanTolak, setAlasanTolak] = useState("");
  const [detail, setDetail] = useState<AntreanItem | null>(null);
  const [siap, setSiap] = useState(false);
  /* Penanda Reset Total: sesudah aktif, item contoh VERIFIKASI_AWAL
     tidak lagi digabungkan ke antrean. */
  const [dikosongkan, setDikosongkan] = useState(false);

  function muat() {
    setStatusMap(bacaStatusVerifikasi());
    setAlasanMap(bacaAlasanTolak());
    setDaftarSesi(bacaSesi());
    setDikosongkan(dataSudahDikosongkan());
    // Email guru dari dataset (permukaan admin) untuk foto profil.
    const peta: Record<string, string> = {};
    for (const g of gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus())) {
      if (g.email) peta[slugGuru(g.nama)] = g.email;
    }
    setEmailPerSlug(peta);
  }

  useEffect(() => {
    muat();
    setSiap(true);
    const segarkan = () => muat();
    window.addEventListener(EVT_DATA_DIKOSONGKAN, segarkan);
    window.addEventListener(EVENT_SINKRON_SERVER, segarkan);
    return () => {
      window.removeEventListener(EVT_DATA_DIKOSONGKAN, segarkan);
      window.removeEventListener(EVENT_SINKRON_SERVER, segarkan);
    };
  }, []);

  /* Modal tolak: tutup dengan tombol Escape. */
  useEffect(() => {
    if (!targetTolak) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTargetTolak(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [targetTolak]);

  const antrean: AntreanItem[] = [
    ...(dikosongkan
      ? []
      : VERIFIKASI_AWAL.map((v) => dariContoh(v, statusMap, alasanMap))),
    ...daftarSesi.map(dariSesi),
  ];

  const menunggu = antrean.filter((v) => v.status === "menunggu");
  const jumlahMengajar = menunggu.filter((v) => v.jenis === "mengajar").length;
  const jumlahPiket = menunggu.filter((v) => v.jenis === "piket").length;
  const tampilMenunggu = menunggu.filter((v) => saringan === "semua" || v.jenis === saringan);
  const diproses = antrean.filter((v) => v.status !== "menunggu");

  function ubahStatus(item: AntreanItem, s: StatusVerif, alasan?: string) {
    // Sesi yang masih berlangsung tidak boleh di-ACC: JP belum final.
    // (Tolak dan Batalkan tetap diperbolehkan.)
    if (s === "acc" && item.berlangsung) return;
    if (item.sumber === "sesi") {
      simpanStatusSesi(item.id, s, alasan);
    } else {
      simpanStatusVerifikasi(item.id, s, alasan);
    }
    if (s === "acc" || s === "tolak") {
      tandaiSelesaiEntitas(`sesi:${item.id}`);
      const record = daftarSesi.find((x) => x.id === item.id);
      if (record) {
        const kode = kodeSesi(record).replace(/^#/, "");
        tandaiSelesaiEntitas(`banding:${kode}`);
        tandaiBandingSelesai(kode);
      }
    }
    if (s === "acc") {
      kirimNotif(
        { tipe: "nama", nama: item.nama },
        "acc",
        "Presensi Di-ACC",
        `${item.mapel} · ${item.jp} JP · ${item.jam} — telah disetujui Admin Sekolah.`,
        { tautan: "/riwayat", kunciEntitas: `keputusan-sesi:${item.id}:acc`, peristiwa: "presensi-acc" }
      );
    } else if (s === "tolak") {
      kirimNotif(
        { tipe: "nama", nama: item.nama },
        "tolak",
        "Presensi Ditolak",
        `${item.mapel} · ${item.jam} — Alasan: ${alasan?.trim() ? alasan.trim() : "Ditolak tanpa alasan tertulis."}`,
        { tautan: "/riwayat", kunciEntitas: `keputusan-sesi:${item.id}:tolak`, peristiwa: "presensi-tolak" }
      );
    }
    muat();
    setDetail((lama) =>
      lama && lama.kunci === item.kunci ? { ...lama, status: s, alasanTolak: s === "tolak" ? alasan : undefined } : lama
    );
    mintaPopupHasil({
      sukses: true,
      judul:
        s === "acc"
          ? "Presensi Di-ACC"
          : s === "tolak"
            ? "Presensi Ditolak"
            : "Proses Dibatalkan",
      pesan:
        s === "acc"
          ? `${item.nama} · ${item.mapel} · ${item.jp} JP — telah disetujui.`
          : s === "tolak"
            ? `${item.nama} · ${item.mapel} — ditolak. Alasan: ${alasan?.trim() ? alasan.trim() : "Ditolak tanpa alasan tertulis."}`
            : `${item.nama} · ${item.mapel} — dikembalikan ke status Menunggu.`,
    });
  }

  function bukaTolak(v: AntreanItem) {
    setTargetTolak(v);
    setAlasanTolak("");
  }

  function kirimTolak() {
    if (!targetTolak) return;
    ubahStatus(targetTolak, "tolak", alasanTolak.trim().slice(0, MAKS_ALASAN) || undefined);
    setTargetTolak(null);
    setAlasanTolak("");
  }

  return (
    <div className="a-shell">
      <header className="a-header">
        <span className="a-logo">
          <LogoSekolah>
            <LogoIcon />
          </LogoSekolah>
        </span>
        <div>
          <h1><NamaSekolah /></h1>
          <div className="a-sub">Panel Admin · SMP &amp; SMA</div>
        </div>
        <div className="ms-wadah">
          <ModeSwitch />
          <NotifBell />
        </div>
      </header>

      <h2 className="v-judul">Verifikasi Presensi &amp; Piket</h2>
      <p className="v-subjudul">
        Tinjau dan setujui pengajuan kehadiran mengajar serta guru piket hari ini.
        Ketuk kartu untuk melihat detail sesi lengkap.
      </p>
      <div className="v-tautan-baris">
        <Link className="v-link-rekap" href="/admin/rekap">
          Lihat Rekap Kehadiran Guru →
        </Link>
        <Link className="v-link-rekap" href="/admin/riwayat">
          Riwayat Semua Guru →
        </Link>
      </div>

      <div className="a-filter-row" role="group" aria-label="Saring jenis presensi">
        <button
          type="button"
          className={"a-filter" + (saringan === "semua" ? " aktif" : "")}
          onClick={() => setSaringan("semua")}
        >
          Semua ({menunggu.length})
        </button>
        <button
          type="button"
          className={"a-filter" + (saringan === "mengajar" ? " aktif" : "")}
          onClick={() => setSaringan("mengajar")}
        >
          Mengajar ({jumlahMengajar})
        </button>
        <button
          type="button"
          className={"a-filter" + (saringan === "piket" ? " aktif" : "")}
          onClick={() => setSaringan("piket")}
        >
          Guru Piket ({jumlahPiket})
        </button>
      </div>

      <main>
        {siap && tampilMenunggu.length === 0 ? (
          <div className="a-card">
            <p className="a-kosong">Tidak ada presensi yang menunggu verifikasi.</p>
          </div>
        ) : (
          tampilMenunggu.map((v) => (
            <article
              className="a-card v-kartu v-kartu-klik"
              key={v.kunci}
              onClick={() => setDetail(v)}
              aria-label={`Detail sesi ${v.nama}`}
            >
              <div className="v-kartu-kepala">
                <AvatarGuru
                  email={emailPerSlug[slugGuru(v.nama)]}
                  inisial={v.inisial}
                  nama={v.nama}
                  kelas={"a-avatar" + (v.jenis === "piket" ? " a-avatar-peach" : "")}
                />
                <div className="v-kartu-identitas">
                  <div className="v-nama">{namaTampil(v.nama)}</div>
                  <div className="v-mapel">
                    {v.mapel}
                    {v.jenjang ? ` · ${v.jenjang}` : ""}
                  </div>
                </div>
                <span className={"a-pill " + (v.jenis === "piket" ? "a-pill-peach" : "a-pill-mint")}>
                  {v.jenis === "piket" ? "Guru Piket" : "Presensi Mengajar"}
                </span>
                {v.berlangsung ? (
                  <span className="a-pill a-pill-peach">Masih Berjalan</span>
                ) : null}
              </div>

              <div className="a-kotak-info">
                <div className="a-baris">
                  <ClockIcon />
                  <span>
                    {v.jam} · {v.kelas} · {v.jp} JP
                  </span>
                </div>
                {formatTanggal(v.tanggal) ? (
                  <div className="a-baris">
                    <CalendarIcon />
                    <span>{formatTanggal(v.tanggal)}</span>
                  </div>
                ) : null}
                {v.jenis === "piket" && v.menggantikan ? (
                  <div className="a-baris">
                    <SwapIcon />
                    <span>
                      Menggantikan: {v.menggantikan} · Alasan: {v.alasanPiket ?? "-"}
                      {v.ditunjukOleh
                        ? ` · Ditunjuk oleh ${v.ditunjukOleh}`
                        : ""}
                    </span>
                  </div>
                ) : null}
              </div>

              <FotoVerifKecil v={v} />

              <div className="v-aksi">
                <button
                  type="button"
                  className="a-btn a-btn-outline-merah"
                  onClick={(e) => {
                    e.stopPropagation();
                    bukaTolak(v);
                  }}
                >
                  <CrossIcon /> Tolak
                </button>
                <button
                  type="button"
                  className="a-btn a-btn-hijau"
                  disabled={v.berlangsung}
                  title={v.berlangsung ? "Sesi masih berjalan — JP belum final, ACC ditahan sampai sesi selesai." : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    ubahStatus(v, "acc");
                  }}
                >
                  <CheckCircleIcon /> ACC / Setujui
                </button>
              </div>
            </article>
          ))
        )}

        {diproses.length > 0 ? (
          <>
            <h3 className="a-judul-seksi">Sudah Diproses</h3>
            <div className="a-card">
              {diproses.map((v) => (
                <div
                  className="v-diproses-baris v-diproses-klik"
                  key={v.kunci}
                  onClick={() => setDetail(v)}
                >
                  <AvatarGuru
                    email={emailPerSlug[slugGuru(v.nama)]}
                    inisial={v.inisial}
                    nama={v.nama}
                    kelas={"a-avatar" + (v.jenis === "piket" ? " a-avatar-peach" : "")}
                  />
                  <FotoVerifKecil v={v} kecil />
                  <div className="v-diproses-info">
                    <div className="v-diproses-nama">{namaTampil(v.nama)}</div>
                    <div className="v-diproses-meta">
                      {v.mapel} · {v.jam} · {v.kelas} · {v.jp} JP
                      {v.status === "tolak" && v.alasanTolak ? <> · Alasan: {v.alasanTolak}</> : null}
                    </div>
                  </div>
                  <span className={"a-pill " + (v.status === "acc" ? "a-pill-mint" : "a-pill-pink")}>
                    {v.status === "acc" ? "Di-ACC" : "Ditolak"}
                  </span>
                  <button
                    type="button"
                    className="v-btn-batalkan"
                    onClick={(e) => {
                      e.stopPropagation();
                      ubahStatus(v, "menunggu");
                    }}
                  >
                    Batalkan
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </main>

      {detail ? (
        <div
          className="a-modal-latar"
          role="dialog"
          aria-modal="true"
          aria-label="Detail sesi presensi"
          onClick={() => setDetail(null)}
        >
          <div
            className="a-modal"
            style={{ position: "relative" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="v-modal-x"
              aria-label="Tutup detail sesi"
              onClick={() => setDetail(null)}
            >
              <CrossIcon />
            </button>
            <h2>Detail Sesi</h2>
            <p className="a-modal-sub">
              {namaTampil(detail.nama)} — {detail.mapel}
              {detail.jenjang ? ` · ${detail.jenjang}` : ""}
            </p>

            <FotoVerifBesar v={detail} />
            <FotoBandingVerif v={detail} />

            <div className="v-info-grid">
              <div className="v-info-baris">
                <span className="v-info-label">Jenis</span>
                <span className="v-info-nilai">
                  {detail.jenis === "piket" ? "Guru Piket" : "Presensi Mengajar"}
                </span>
              </div>
              <div className="v-info-baris">
                <span className="v-info-label">Status Verifikasi</span>
                <span className="v-info-nilai">
                  {detail.status === "acc"
                    ? "Di-ACC"
                    : detail.status === "tolak"
                      ? "Ditolak"
                      : "Menunggu Verifikasi"}
                </span>
              </div>
              {formatTanggal(detail.tanggal) ? (
                <div className="v-info-baris">
                  <span className="v-info-label">Tanggal</span>
                  <span className="v-info-nilai">{formatTanggal(detail.tanggal)}</span>
                </div>
              ) : null}
              <div className="v-info-baris">
                <span className="v-info-label">Jam</span>
                <span className="v-info-nilai">{detail.jam} WIB</span>
              </div>
              <div className="v-info-baris">
                <span className="v-info-label">Kelas</span>
                <span className="v-info-nilai">{detail.kelas}</span>
              </div>
              {detail.ruang ? (
                <div className="v-info-baris">
                  <span className="v-info-label">Ruang</span>
                  <span className="v-info-nilai">{detail.ruang}</span>
                </div>
              ) : null}
              {detail.materi ? (
                <div className="v-info-baris">
                  <span className="v-info-label">Materi</span>
                  <span className="v-info-nilai">{detail.materi}</span>
                </div>
              ) : null}
              <div className="v-info-baris">
                <span className="v-info-label">JP Efektif</span>
                <span className="v-info-nilai">
                  {detail.jp} JP dari {detail.jpRencana} JP rencana
                </span>
              </div>
              <div className="v-info-baris">
                <span className="v-info-label">Lokasi</span>
                <span className="v-info-nilai">
                  {detail.lokasi
                    ? (detail.lokasi.alamat ??
                      teksKoordinat(detail.lokasi.lat, detail.lokasi.lng))
                    : "Lokasi tidak tersedia"}
                </span>
              </div>
              {detail.lokasi ? (
                <>
                  <div className="v-info-baris">
                    <span className="v-info-label">Koordinat</span>
                    <span className="v-info-nilai">
                      {teksKoordinat(detail.lokasi.lat, detail.lokasi.lng)} ·
                      akurasi ±{Math.round(detail.lokasi.akurasi)} m
                    </span>
                  </div>
                  <div className="v-info-baris">
                    <span className="v-info-label">Peta</span>
                    <span className="v-info-nilai">
                      <a
                        className="v-info-link"
                        href={tautanPeta(detail.lokasi.lat, detail.lokasi.lng)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Lihat di Peta
                      </a>
                    </span>
                  </div>
                </>
              ) : null}
            </div>

            {detail.jenis === "piket" ? (
              <div className="a-kotak-info v-blok-tambahan">
                <div className="a-baris">
                  <SwapIcon />
                  <span>
                    Menggantikan: {detail.menggantikan ?? "-"} · Alasan: {detail.alasanPiket ?? "-"}
                    {detail.ditunjukOleh
                      ? ` · Ditunjuk oleh ${detail.ditunjukOleh}`
                      : ""}
                  </span>
                </div>
              </div>
            ) : null}

            {detail.keteranganGaji ? (
              <div className="v-blok-tambahan">
                <span className="a-label">Keterangan Gaji</span>
                <div className="a-kotak-info">
                  <p className="v-keterangan">{detail.keteranganGaji}</p>
                </div>
              </div>
            ) : null}

            {detail.status === "tolak" && detail.alasanTolak ? (
              <div className="a-error v-blok-tambahan">Alasan penolakan: {detail.alasanTolak}</div>
            ) : null}

            {detail.berlangsung && detail.status === "menunggu" ? (
              <div className="v-blok-tambahan">
                <span className="a-pill a-pill-peach">Masih Berjalan</span>{" "}
                <span className="v-keterangan">
                  Sesi ini masih berlangsung — JP belum final. ACC ditahan sampai sesi
                  selesai; penolakan tetap dapat dilakukan.
                </span>
              </div>
            ) : null}

            <div className="a-modal-aksi">
              {detail.status === "menunggu" ? (
                <>
                  <button
                    type="button"
                    className="a-btn a-btn-hijau a-btn-penuh"
                    disabled={detail.berlangsung}
                    onClick={() => {
                      ubahStatus(detail, "acc");
                      setDetail(null);
                    }}
                  >
                    <CheckCircleIcon /> ACC / Setujui
                  </button>
                  <button
                    type="button"
                    className="a-btn a-btn-outline-merah a-btn-penuh"
                    onClick={() => {
                      const target = detail;
                      setDetail(null);
                      bukaTolak(target);
                    }}
                  >
                    <CrossIcon /> Tolak
                  </button>
                </>
              ) : null}
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setDetail(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {targetTolak ? (
        <div
          className="a-modal-latar"
          role="dialog"
          aria-modal="true"
          aria-label="Tolak presensi"
          onClick={() => setTargetTolak(null)}
        >
          <div
            className="a-modal"
            style={{ position: "relative" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="v-modal-x"
              aria-label="Tutup penolakan"
              onClick={() => setTargetTolak(null)}
            >
              <CrossIcon />
            </button>
            <h2>Tolak Presensi</h2>
            <p className="a-modal-sub">
              {namaTampil(targetTolak.nama)} — {targetTolak.mapel} · {targetTolak.jam} · {targetTolak.kelas}
            </p>
            <span className="a-label">Alasan Penolakan</span>
            <div className="v-chip-row">
              {CHIP_ALASAN.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className={"v-chip" + (alasanTolak === chip ? " aktif" : "")}
                  onClick={() => setAlasanTolak(alasanTolak === chip ? "" : chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
            <label className="a-label" htmlFor="alasan-tolak">
              Alasan lain (opsional, maks {MAKS_ALASAN} karakter)
            </label>
            <textarea
              id="alasan-tolak"
              className="a-textarea"
              placeholder="Tulis alasan penolakan…"
              value={alasanTolak}
              maxLength={MAKS_ALASAN}
              onChange={(e) => setAlasanTolak(e.target.value.slice(0, MAKS_ALASAN))}
            />
            <p className="v-hitung-karakter">{alasanTolak.length}/{MAKS_ALASAN}</p>
            <div className="a-modal-aksi">
              <button type="button" className="a-btn a-btn-merah a-btn-penuh" onClick={kirimTolak}>
                <CrossIcon /> Tolak Presensi
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setTargetTolak(null)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <AdminNav aktif="verifikasi" />
    </div>
  );
}
