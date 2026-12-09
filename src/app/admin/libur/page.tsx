"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import {
  bacaLibur,
  formatTanggalInput,
  simpanLibur,
  statusLibur,
  type PeriodeLibur,
} from "../../../lib/admin-lain";
import { hariIniWIB } from "../../../lib/periode";
import { mintaPopupHasil } from "../../../lib/popup-hasil";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6.5h16" />
      <path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6" />
      <path d="M6.5 6.5 7.4 19a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l.9-12.5" />
      <path d="M10 10.5v6M14 10.5v6" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function PilStatusLibur({ p }: { p: PeriodeLibur }) {
  const s = statusLibur(p);
  if (s === "berjalan") return <span className="a-pill a-pill-peach">Sedang Berjalan</span>;
  if (s === "selesai") return <span className="a-pill a-pill-mint">Selesai</span>;
  return <span className="a-pill a-pill-abu">Akan Datang</span>;
}

/* ---------- Halaman ---------- */

export default function LiburPage() {
  const router = useRouter();
  const [daftar, setDaftar] = useState<PeriodeLibur[]>([]);
  /* Bawaan tanggal hari ini (WIB) agar isian tidak tampak kosong. */
  const [mulai, setMulai] = useState(() => hariIniWIB());
  const [selesai, setSelesai] = useState(() => hariIniWIB());
  const [keterangan, setKeterangan] = useState("");
  const [error, setErrorMentah] = useState("");
  const [sukses, setSuksesMentah] = useState("");
  /* Hasil proses libur juga tampil sebagai popup hasil beserta
     penyebabnya (permintaan user). */
  function setError(teks: string) {
    setErrorMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Libur Gagal Disimpan", pesan: teks });
    }
  }
  function setSukses(teks: string) {
    setSuksesMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: true, judul: "Libur Tersimpan", pesan: teks });
    }
  }

  useEffect(() => {
    setDaftar(bacaLibur());
  }, []);

  function tambah() {
    if (!keterangan.trim()) {
      setError("Keterangan libur wajib diisi.");
      return;
    }
    if (!mulai || !selesai) {
      setError("Tanggal mulai dan tanggal selesai wajib diisi.");
      return;
    }
    if (selesai < mulai) {
      setError("Tanggal Selesai tidak boleh sebelum Tanggal Mulai.");
      return;
    }
    const baru: PeriodeLibur = {
      id: `libur-${Date.now()}`,
      mulai,
      selesai,
      keterangan: keterangan.trim(),
    };
    const daftarBaru = [baru, ...daftar];
    simpanLibur(daftarBaru);
    setDaftar(daftarBaru);
    setMulai(hariIniWIB());
    setSelesai(hariIniWIB());
    setKeterangan("");
    setError("");
    setSukses("Periode libur berhasil ditambahkan.");
  }

  function hapus(id: string) {
    const target = daftar.find((p) => p.id === id);
    const daftarBaru = daftar.filter((p) => p.id !== id);
    simpanLibur(daftarBaru);
    setDaftar(daftarBaru);
    setSukses("");
    mintaPopupHasil({
      sukses: true,
      judul: "Libur Dihapus",
      pesan: target
        ? `Periode libur "${target.keterangan}" (${target.mulai} – ${target.selesai}) telah dihapus.`
        : "Periode libur telah dihapus.",
    });
  }

  return (
    <>
      <div className="a-shell">
        <header className="l-subheader">
          <button
            type="button"
            className="l-back-btn"
            aria-label="Kembali"
            onClick={() => router.back()}
          >
            <ArrowLeftIcon />
          </button>
          <div>
            <h1>Libur Sekolah</h1>
            <div className="l-sub">Periode libur yang menghentikan presensi guru</div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <section className="a-card" style={{ marginTop: 6 }}>
          <label className="a-label" htmlFor="libur-mulai" style={{ marginTop: 0 }}>
            Tanggal Mulai
          </label>
          <input
            id="libur-mulai"
            type="date"
            className="a-input"
            value={mulai}
            onChange={(e) => setMulai(e.target.value)}
          />
          <label className="a-label" htmlFor="libur-selesai">
            Tanggal Selesai
          </label>
          <input
            id="libur-selesai"
            type="date"
            className="a-input"
            value={selesai}
            onChange={(e) => setSelesai(e.target.value)}
          />
          <label className="a-label" htmlFor="libur-keterangan">
            Keterangan
          </label>
          <input
            id="libur-keterangan"
            type="text"
            className="a-input"
            placeholder="Contoh: Libur semester ganjil"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
          />

          {error && (
            <div className="a-error l-jarak-atas" role="alert">
              {error}
            </div>
          )}
          {sukses && (
            <div className="a-sukses l-jarak-atas" role="status">
              {sukses}
            </div>
          )}

          <button
            type="button"
            className="a-btn a-btn-hijau a-btn-penuh l-jarak-atas"
            onClick={tambah}
          >
            <PlusIcon />
            Tambah Periode Libur
          </button>

          <p className="l-catatan">
            Selama periode libur, pengiriman presensi baru oleh guru ditolak dengan
            keterangan libur ini.
          </p>
        </section>

        <div className="a-judul-seksi">
          <span>Daftar Periode Libur</span>
          <span className="a-kanan">{daftar.length} Periode</span>
        </div>

        <div className="l-tumpuk">
          {daftar.length === 0 ? (
            <section className="a-card">
              <p className="a-kosong">Belum ada periode libur yang tercatat.</p>
            </section>
          ) : (
            daftar.map((p) => (
              <section className="a-card" key={p.id}>
                <div className="l-libur-baris">
                  <div className="l-libur-teks">
                    <div className="l-libur-ket">{p.keterangan}</div>
                    <div className="l-libur-rentang">
                      {formatTanggalInput(p.mulai)} – {formatTanggalInput(p.selesai)}
                    </div>
                    <div className="l-jarak-atas">
                      <PilStatusLibur p={p} />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="l-hapus-btn"
                    aria-label={`Hapus periode ${p.keterangan}`}
                    onClick={() => hapus(p.id)}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </section>
            ))
          )}
        </div>
      </div>

      <AdminNav aktif="pengaturan" />
    </>
  );
}
