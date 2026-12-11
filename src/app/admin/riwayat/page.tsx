"use client";
import { bandingNamaAbjad, namaTampil } from "../../../lib/nama-gelar";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";

import { useEffect, useMemo, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import LogoSekolah from "../../../components/LogoSekolah";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import { formatRp, type StatusVerif } from "../../../lib/admin";
import {
  bacaSesi,
  jpEfektifSesi,
  rentangJamSesi,
  type SesiPresensi,
} from "../../../lib/sesi";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
  inisialDariNama,
  type GuruAdmin,
} from "../../../lib/admin-data";
import { bacaPengaturanHonor } from "../../../lib/pengaturan-honor";
import DetailSesiModal from "../../../components/DetailSesiModal";
import AvatarGuru from "../../../components/AvatarGuru";
import "../admin.css";
import "../verifikasi.css";
import "./riwayat.css";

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

function SearchIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20.5 20.5-4.6-4.6" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m15 5-7 7 7 7" />
    </svg>
  );
}

/* ---------- Helper ---------- */

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function formatTanggal(iso: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!cocok) return iso;
  const bulan = NAMA_BULAN[Number(cocok[2]) - 1] ?? cocok[2];
  return `${Number(cocok[3])} ${bulan} ${cocok[1]}`;
}

/**
 * Kunci pencocokan nama antar-dataset: huruf kecil, gelar depan
 * (Ustadz/Ustadzah/Ust.) dibuang, tanda baca diabaikan — supaya
 * "Ustadz Ahmad Fauzi, S.Pd" (dataset) cocok dengan
 * "Ahmad Fauzi, S.Pd" (antrean verifikasi).
 */
function kunciNama(nama: string): string {
  return nama
    .toLowerCase()
    .replace(/[.,]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((k, i) => !(i === 0 && ["ustadz", "ustadzah", "ust"].includes(k)))
    .join(" ");
}

interface BarisSesi {
  kunci: string;
  tanggal: string;
  mapel: string;
  jam: string;
  jenis: "mengajar" | "piket";
  jpEfektif: number;
  jpRencana: number;
  status: StatusVerif;
  keteranganGaji?: string;
  alasanTolak?: string;
  menggantikan?: string;
  alasanPiket?: string;
  ditunjukOleh?: string;
  /** Record sesi asli — sumber data lengkap modal detail sesi. */
  sesi: SesiPresensi;
}

interface EntriGuru {
  kunci: string;
  nama: string;
  inisial: string;
  email?: string;
  mapel?: string;
  jenjang?: string;
  sesi: BarisSesi[];
}

const PER_HALAMAN = 25;

export default function RiwayatAdminPage() {
  const [daftarGuru, setDaftarGuru] = useState<GuruAdmin[]>([]);
  const [daftarSesi, setDaftarSesi] = useState<SesiPresensi[]>([]);
  const [tarifJp, setTarifJp] = useState(100000);
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<string | null>(null);
  const [bulan, setBulan] = useState("semua");
  const [tahun, setTahun] = useState("semua");
  const [halaman, setHalaman] = useState(1);
  const [siap, setSiap] = useState(false);
  const [detailSesi, setDetailSesi] = useState<SesiPresensi | null>(null);

  useEffect(() => {
    const muat = () => {
    // Penyaringan sama dengan Beranda Admin: guru terhapus dikeluarkan
    // dan hanya guru aktif yang masuk direktori dataset.
    setDaftarGuru(
      gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus()).filter(
        (g) => g.aktif === true,
      ),
    );
    setDaftarSesi(bacaSesi());
    setTarifJp(bacaPengaturanHonor().tarifJp);
    setSiap(true);
    };
    muat();
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, muat);
  }, []);

  /* Direktori guru: gabungan dataset admin & sesi nyata — unik per nama
     ternormalisasi. Sesi seumur hidup per guru HANYA dari sesi nyata
     (store presensi-v2:sesi); item contoh VERIFIKASI_AWAL tidak lagi
     disuntikkan sebagai sesi bertanggal hari ini. */
  const direktori = useMemo<EntriGuru[]>(() => {
    const peta = new Map<string, EntriGuru>();
    const pastikan = (nama: string): EntriGuru => {
      const kunci = kunciNama(nama);
      let entri = peta.get(kunci);
      if (!entri) {
        entri = { kunci, nama, inisial: inisialDariNama(nama), sesi: [] };
        peta.set(kunci, entri);
      }
      return entri;
    };

    for (const g of daftarGuru) {
      const entri = pastikan(g.nama);
      entri.nama = g.nama;
      entri.inisial = g.inisial;
      entri.email = g.email;
      entri.mapel = g.mapel;
      entri.jenjang = g.jenjang;
    }
    for (const s of daftarSesi) {
      const entri = pastikan(s.guruNama);
      if (!entri.mapel) entri.mapel = s.mapel;
      if (!entri.jenjang && s.jenjang) entri.jenjang = s.jenjang;
      entri.sesi.push({
        kunci: `sesi:${s.id}`,
        tanggal: s.tanggal,
        mapel: s.mapel,
        jam: rentangJamSesi(s),
        jenis: s.jenis,
        jpEfektif: jpEfektifSesi(s),
        jpRencana: s.jpRencana,
        status: s.statusVerifikasi,
        keteranganGaji: s.hasilBeku?.keterangan,
        alasanTolak: s.alasanTolak,
        menggantikan: s.menggantikan,
        alasanPiket: s.alasanPiket,
        ditunjukOleh: s.ditunjukOleh,
        sesi: s,
      });
    }
    Array.from(peta.values()).forEach((entri) => {
      entri.sesi.sort((a, b) => (a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0));
    });
    return Array.from(peta.values()).sort((a, b) => bandingNamaAbjad(a.nama, b.nama));
  }, [daftarGuru, daftarSesi]);

  const tampilDirektori = direktori.filter((g) => {
    const q = cari.trim().toLowerCase();
    if (!q) return true;
    return (
      g.nama.toLowerCase().includes(q) ||
      (g.mapel ?? "").toLowerCase().includes(q)
    );
  });

  const guruAktif = direktori.find((g) => g.kunci === terpilih) ?? null;

  const tahunTersedia = useMemo(() => {
    if (!guruAktif) return [] as number[];
    const set = new Set<number>([new Date().getFullYear()]);
    for (const s of guruAktif.sesi) {
      const t = Number(s.tanggal.slice(0, 4));
      if (Number.isFinite(t) && t > 0) set.add(t);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [guruAktif]);

  /* Tahun saringan tidak pernah menunjuk tahun yang tak tersedia
     (guru berganti / data berubah): kembali ke Semua Tahun. */
  useEffect(() => {
    if (tahun !== "semua" && !tahunTersedia.includes(Number(tahun))) {
      setTahun("semua");
      setHalaman(1);
    }
  }, [tahun, tahunTersedia]);

  const sesiTersaring = useMemo(() => {
    if (!guruAktif) return [] as BarisSesi[];
    return guruAktif.sesi.filter((s) => {
      if (tahun !== "semua" && s.tanggal.slice(0, 4) !== tahun) return false;
      if (bulan !== "semua" && s.tanggal.slice(5, 7) !== bulan) return false;
      return true;
    });
  }, [guruAktif, bulan, tahun]);

  const totalHalaman = Math.max(1, Math.ceil(sesiTersaring.length / PER_HALAMAN));
  const halamanAman = Math.min(halaman, totalHalaman);
  const sesiHalaman = sesiTersaring.slice(
    (halamanAman - 1) * PER_HALAMAN,
    halamanAman * PER_HALAMAN
  );

  const totalJpAcc = guruAktif
    ? guruAktif.sesi
        .filter((s) => s.status === "acc")
        .reduce((total, s) => total + s.jpEfektif, 0)
    : 0;
  const estimasiGaji = totalJpAcc * tarifJp;

  function pilihGuru(kunci: string) {
    setTerpilih(kunci);
    setBulan("semua");
    setTahun("semua");
    setHalaman(1);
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

      <h2 className="rw-judul">Riwayat Presensi Semua Guru</h2>

      {!guruAktif ? (
        <>
          <p className="rw-subjudul">
            Cari guru, lalu ketuk namanya untuk melihat seluruh riwayat
            presensinya seumur aplikasi dipakai.
          </p>
          <div className="a-cari">
            <SearchIcon />
            <input
              type="search"
              placeholder="Cari nama guru atau mapel…"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              aria-label="Cari guru"
            />
          </div>
          <main>
            {siap && tampilDirektori.length === 0 ? (
              <div className="a-card rw-kartu-atas">
                <p className="a-kosong">Tidak ada guru yang cocok dengan pencarian.</p>
              </div>
            ) : (
              tampilDirektori.map((g) => (
                <button
                  type="button"
                  className="a-card rw-baris-guru"
                  key={g.kunci}
                  onClick={() => pilihGuru(g.kunci)}
                >
                  <AvatarGuru email={g.email} inisial={g.inisial} nama={g.nama} kelas="a-avatar" />
                  <span className="rw-baris-identitas">
                    <span className="rw-baris-nama">{namaTampil(g.nama)}</span>
                    <span className="rw-baris-meta">
                      {g.mapel ?? "Mapel belum tercatat"}
                      {g.jenjang ? ` · ${g.jenjang}` : ""} · {g.sesi.length} sesi tercatat
                    </span>
                  </span>
                  <span className="rw-chevron">
                    <ChevronIcon />
                  </span>
                </button>
              ))
            )}
          </main>
        </>
      ) : (
        <>
          <button
            type="button"
            className="rw-kembali"
            onClick={() => {
              setDetailSesi(null);
              setTerpilih(null);
            }}
          >
            <BackIcon /> Semua Guru
          </button>

          <div className="a-card rw-kartu-atas">
            <div className="rw-guru-kepala">
              <AvatarGuru email={guruAktif.email} inisial={guruAktif.inisial} nama={guruAktif.nama} kelas="a-avatar" />
              <div className="rw-baris-identitas">
                <div className="rw-baris-nama">{namaTampil(guruAktif.nama)}</div>
                <div className="rw-baris-meta">
                  {guruAktif.mapel ?? "Mapel belum tercatat"}
                  {guruAktif.jenjang ? ` · ${guruAktif.jenjang}` : ""}
                </div>
              </div>
            </div>
            <div className="rw-ringkasan">
              <div className="rw-ringkasan-item">
                <span className="rw-ringkasan-angka">{guruAktif.sesi.length}</span>
                <span className="rw-ringkasan-label">Total Sesi</span>
              </div>
              <div className="rw-ringkasan-item">
                <span className="rw-ringkasan-angka">{totalJpAcc} JP</span>
                <span className="rw-ringkasan-label">Total JP Di-ACC</span>
              </div>
              <div className="rw-ringkasan-item">
                <span className="rw-ringkasan-angka">{formatRp(estimasiGaji)}</span>
                <span className="rw-ringkasan-label">
                  Estimasi Gaji ({formatRp(tarifJp)}/JP)
                </span>
              </div>
            </div>
          </div>

          <div className="rw-saring-baris">
            <select
              className="a-select"
              value={bulan}
              onChange={(e) => {
                setBulan(e.target.value);
                setHalaman(1);
              }}
              aria-label="Saring bulan"
            >
              <option value="semua">Semua Bulan</option>
              {NAMA_BULAN.map((nama, i) => (
                <option key={nama} value={String(i + 1).padStart(2, "0")}>
                  {nama}
                </option>
              ))}
            </select>
            <select
              className="a-select"
              value={tahun}
              onChange={(e) => {
                setTahun(e.target.value);
                setHalaman(1);
              }}
              aria-label="Saring tahun"
            >
              <option value="semua">Semua Tahun</option>
              {tahunTersedia.map((t) => (
                <option key={t} value={String(t)}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <p className="rw-petunjuk">Ketuk sesi untuk melihat data lengkapnya.</p>

          <main>
            {sesiTersaring.length === 0 ? (
              <div className="a-card rw-kartu-atas">
                <p className="a-kosong">
                  Belum ada sesi pada saringan ini.
                </p>
              </div>
            ) : (
              <div className="a-card rw-kartu-atas">
                {sesiHalaman.map((s) => (
                  <button
                    type="button"
                    className="rw-sesi-baris"
                    key={s.kunci}
                    onClick={() => setDetailSesi(s.sesi)}
                    aria-label={`Detail sesi ${formatTanggal(s.tanggal)} — ${s.mapel}`}
                  >
                    <span className="rw-sesi-info">
                      <span className="rw-sesi-tanggal">{formatTanggal(s.tanggal)}</span>
                      <span className="rw-sesi-meta">
                        {s.mapel} · {s.jam} · {s.jpEfektif} JP
                        {s.jpRencana !== s.jpEfektif ? ` dari ${s.jpRencana} JP` : ""}
                        {s.jenis === "piket" && s.menggantikan
                          ? ` · Piket menggantikan ${s.menggantikan}${s.ditunjukOleh ? ` (ditunjuk oleh ${s.ditunjukOleh})` : ""}`
                          : ""}
                      </span>
                      {s.keteranganGaji ? (
                        <span className="rw-sesi-keterangan">{s.keteranganGaji}</span>
                      ) : null}
                      {s.status === "tolak" && s.alasanTolak ? (
                        <span className="rw-sesi-keterangan">Alasan tolak: {s.alasanTolak}</span>
                      ) : null}
                    </span>
                    <span
                      className={
                        "a-pill " +
                        (s.status === "acc"
                          ? "a-pill-mint"
                          : s.status === "tolak"
                            ? "a-pill-pink"
                            : "a-pill-peach")
                      }
                    >
                      {s.status === "acc"
                        ? "Di-ACC"
                        : s.status === "tolak"
                          ? "Ditolak"
                          : "Menunggu"}
                    </span>
                    <span className="rw-chevron">
                      <ChevronIcon />
                    </span>
                  </button>
                ))}
              </div>
            )}

            {totalHalaman > 1 ? (
              <nav className="rw-halaman" aria-label="Halaman riwayat">
                <button
                  type="button"
                  className="rw-halaman-tombol"
                  disabled={halamanAman <= 1}
                  onClick={() => setHalaman(halamanAman - 1)}
                >
                  ‹
                </button>
                {Array.from({ length: totalHalaman }, (_, i) => i + 1).map((n) => (
                  <button
                    type="button"
                    key={n}
                    className={"rw-halaman-tombol" + (n === halamanAman ? " aktif" : "")}
                    onClick={() => setHalaman(n)}
                    aria-current={n === halamanAman ? "page" : undefined}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  className="rw-halaman-tombol"
                  disabled={halamanAman >= totalHalaman}
                  onClick={() => setHalaman(halamanAman + 1)}
                >
                  ›
                </button>
              </nav>
            ) : null}
          </main>
        </>
      )}

      {detailSesi ? (
        <DetailSesiModal sesi={detailSesi} onTutup={() => setDetailSesi(null)} />
      ) : null}

      <AdminNav aktif="verifikasi" />
    </div>
  );
}
