"use client";

import { useEffect, useRef, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import LogoSekolah from "../../../components/LogoSekolah";
import Link from "next/link";
import "../admin.css";
import "../lain.css";
import AdminNav from "../../../components/AdminNav";
import {
  PILIHAN_JENJANG,
  bacaDaftarJadwal,
  formatTanggalWaktu,
  formatUkuran,
  simpanDaftarJadwal,
  type EntriJadwal,
} from "../../../lib/admin-lain";
import { hapusPdf, simpanPdf } from "../../../lib/pdf-store";
import {
  hapusJadwalPdfDiServer,
  lupakanTerunggahJadwalPdf,
  sinkronDaftarJadwalPdf,
  unggahJadwalPdfKeServer,
} from "../../../lib/jadwal-pdf-klien";
import { kirimNotif } from "../../../lib/notifikasi";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import { ambilAtauBuatPdfJadwal } from "../../../lib/pdf-contoh";
import PdfViewer from "../../../components/PdfViewer";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";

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

function BellIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 9.5a6 6 0 1 0-12 0c0 5-2.2 6.2-2.2 6.2h16.4S18 14.5 18 9.5" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg width={23} height={23} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 2.8h7.6L19 7.7v12.5a1.3 1.3 0 0 1-1.3 1.3H6.5a1.3 1.3 0 0 1-1.3-1.3V4.1a1.3 1.3 0 0 1 1.3-1.3Z" />
      <path d="M13.8 2.8v5.2H19" />
      <path d="M8.8 13h6.4M8.8 16.4h6.4" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12S6 5.2 12 5.2 21.5 12 21.5 12 18 18.8 12 18.8 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6.5h16M9.5 6V4.2A1.2 1.2 0 0 1 10.7 3h2.6a1.2 1.2 0 0 1 1.2 1.2V6" />
      <path d="M6.2 6.5 7.1 19a1.6 1.6 0 0 0 1.6 1.5h6.6a1.6 1.6 0 0 0 1.6-1.5l.9-12.5" />
      <path d="M10 10.5v6M14 10.5v6" />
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

function UploadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 16.5v-11" />
      <path d="m6.8 10.2 5.2-5.2 5.2 5.2" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

function UploadFileIcon() {
  return (
    <svg width={29} height={29} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 2.8h7.6L19 7.7v12.5a1.3 1.3 0 0 1-1.3 1.3H6.5a1.3 1.3 0 0 1-1.3-1.3V4.1a1.3 1.3 0 0 1 1.3-1.3Z" />
      <path d="M13.8 2.8v5.2H19" />
      <path d="M12 17.6v-5" />
      <path d="m9.4 14.8 2.6-2.6 2.6 2.6" />
    </svg>
  );
}

/* ---------- Halaman ---------- */

const BATAS_PDF = 15 * 1024 * 1024;

export default function KelolaJadwalPage() {
  const berkasRef = useRef<HTMLInputElement>(null);
  const [daftar, setDaftar] = useState<EntriJadwal[] | null>(null);
  const [judul, setJudul] = useState("");
  const [jenjang, setJenjang] = useState(PILIHAN_JENJANG[0]);
  const [berkas, setBerkas] = useState<{ nama: string; ukuranBytes: number; file: File } | null>(null);
  const [error, setErrorMentah] = useState("");
  const [sukses, setSuksesMentah] = useState("");
  /* Hasil proses jadwal PDF juga tampil sebagai popup hasil beserta
     penyebabnya (permintaan user). */
  function setError(teks: string) {
    setErrorMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Jadwal PDF Gagal Diproses", pesan: teks });
    }
  }
  function setSukses(teks: string) {
    setSuksesMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: true, judul: "Jadwal PDF Berhasil", pesan: teks });
    }
  }
  const [pratinjau, setPratinjau] = useState<{
    judul: string;
    namaUnduh: string;
    sumber: Blob | null;
  } | null>(null);
  const [hapusTarget, setHapusTarget] = useState<EntriJadwal | null>(null);

  useEffect(() => {
    setDaftar(bacaDaftarJadwal());
    // Migrasi Tahap A: daftar berkas jadwal kini hidup di server —
    // sinkronkan sekali, lalu terapkan daftar hasil sinkron.
    void sinkronDaftarJadwalPdf((hasil) => setDaftar(hasil));
  }, []);

  /* Modal Hapus Jadwal PDF: tutup dengan tombol Escape (audit R9). */
  useEffect(() => {
    if (!hapusTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setHapusTarget(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hapusTarget]);

  function pilihBerkas(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const pdf = f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
    if (!pdf) {
      setError("Berkas harus berformat PDF.");
      setBerkas(null);
      return;
    }
    if (f.size > BATAS_PDF) {
      setError("Ukuran file melebihi 15 MB.");
      setBerkas(null);
      return;
    }
    setError("");
    setSukses("");
    setBerkas({ nama: f.name, ukuranBytes: f.size, file: f });
  }

  async function terbitkan() {
    if (!daftar) return;
    if (!judul.trim()) {
      setError("Judul jadwal wajib diisi.");
      return;
    }
    if (!berkas) {
      setError("Pilih berkas PDF terlebih dahulu.");
      return;
    }
    const baru: EntriJadwal = {
      id: `jadwal-${Date.now()}`,
      judul: judul.trim(),
      namaBerkas: berkas.nama,
      ukuran: formatUkuran(berkas.ukuranBytes),
      jenjang,
      diterbitkan: formatTanggalWaktu(new Date()),
    };
    // Simpan berkas ASLI ke pdf-store (IndexedDB) agar penampil PDF
    // bisa membukanya di perangkat ini — sisi admin maupun guru.
    await simpanPdf(baru.id, berkas.file);
    // Migrasi Tahap A: unggah juga ke server (Turso) agar berkas
    // tampil di perangkat lain; kegagalan unggah tidak mengubah
    // hasil terbit lokal — sinkron berikutnya mencoba lagi.
    void unggahJadwalPdfKeServer(baru, berkas.file);
    const daftarBaru = [baru, ...daftar];
    simpanDaftarJadwal(daftarBaru);
    setDaftar(daftarBaru);
    setJudul("");
    setBerkas(null);
    setError("");
    setSukses("Jadwal baru berhasil diterbitkan dan kini tayang di aplikasi guru.");
    kirimNotif(
      { tipe: "peran", peran: "guru" },
      "jadwal",
      "Jadwal baru diterbitkan",
      `${baru.judul} (${baru.namaBerkas}) kini tayang di menu Jadwal.`,
      { tautan: "/jadwal", peristiwa: "jadwal-baru" }
    );
  }

  async function hapusEntri() {
    if (!daftar || !hapusTarget) return;
    const target = hapusTarget;
    const daftarBaru = daftar.filter((e) => e.id !== target.id);
    simpanDaftarJadwal(daftarBaru);
    await hapusPdf(target.id);
    // Migrasi Tahap A: hapus juga berkasnya di server.
    lupakanTerunggahJadwalPdf(target.id);
    void hapusJadwalPdfDiServer(target.id);
    setDaftar(daftarBaru);
    setHapusTarget(null);
    setError("");
    setSukses("Berkas jadwal berhasil dihapus.");
  }

  /* Pratinjau memakai penampil PDF sungguhan: berkas tersimpan di
     pdf-store, atau PDF contoh untuk entri benih lama. */
  async function bukaPratinjau(e: EntriJadwal) {
    const blob = await ambilAtauBuatPdfJadwal(e);
    setPratinjau({ judul: e.judul, namaUnduh: e.namaBerkas, sumber: blob });
  }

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
            <h1>Kelola Jadwal (PDF)</h1>
            <div className="a-sub"><NamaSekolah /> • SMP &amp; SMA</div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <Link
          href="/admin/jadwal-guru"
          className="a-card"
          style={{
            marginTop: 6,
            display: "flex",
            alignItems: "center",
            gap: 14,
            textDecoration: "none",
          }}
        >
          <span className="l-doc-box">
            <DocIcon />
          </span>
          <span style={{ flex: "1 1 auto", minWidth: 0 }}>
            <span
              style={{
                display: "block",
                fontWeight: 700,
                color: "#14201c",
                fontSize: "clamp(15px, 4.3vw, 17px)",
              }}
            >
              Setting Jadwal Guru
            </span>
            <span
              style={{
                display: "block",
                color: "#5b6b66",
                fontSize: "clamp(12.5px, 3.6vw, 14px)",
                marginTop: 2,
                lineHeight: 1.45,
              }}
            >
              Atur jadwal mengajar tiap guru — hari, jam, JP, mapel, kelas, dan ruang.
            </span>
          </span>
          <span
            aria-hidden="true"
            style={{ color: "#0d6e5c", fontWeight: 700, fontSize: 20, flex: "none" }}
          >
            →
          </span>
        </Link>

        <section className="a-card" style={{ marginTop: 14 }}>
          <h2 style={{ margin: 0, fontSize: "clamp(16px, 4.6vw, 19px)", color: "#14201c" }}>
            Unggah Jadwal Baru
          </h2>
          <p style={{ margin: "8px 0 0", color: "#5b6b66", fontSize: "clamp(13.5px, 3.9vw, 15px)", lineHeight: 1.55 }}>
            Tambahkan dokumen jadwal mengajar; berkas yang diterbitkan masuk ke daftar dan
            yang terbaru langsung tampil ke guru.
          </p>

          <label className="a-label" htmlFor="judul-jadwal">
            Judul Jadwal
          </label>
          <input
            id="judul-jadwal"
            type="text"
            className="a-input"
            placeholder="cth: Jadwal Semester Genap"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
          />

          <span className="a-label">Pilih Jenjang Pendidikan</span>
          <div className="l-jenjang-row" role="radiogroup" aria-label="Pilih Jenjang Pendidikan">
            {PILIHAN_JENJANG.map((j) => (
              <button
                key={j}
                type="button"
                role="radio"
                aria-checked={jenjang === j}
                className={"l-jenjang-pill" + (jenjang === j ? " aktif" : "")}
                onClick={() => setJenjang(j)}
              >
                {j}
              </button>
            ))}
          </div>

          <div className="l-jarak-atas">
            <button type="button" className="l-drop" onClick={() => berkasRef.current?.click()}>
              <span className="l-drop-lingkaran">
                <UploadFileIcon />
              </span>
              {berkas ? (
                <>
                  <span className="l-drop-nama">{berkas.nama}</span>
                  <span className="l-drop-sub">{formatUkuran(berkas.ukuranBytes)} • Ketuk untuk mengganti berkas</span>
                </>
              ) : (
                <>
                  <span className="l-drop-judul">Ketuk untuk memilih file jadwal (.pdf)</span>
                  <span className="l-drop-sub">Format PDF • Maksimal ukuran file 15 MB</span>
                </>
              )}
            </button>
            <input
              ref={berkasRef}
              type="file"
              accept=".pdf,application/pdf"
              hidden
              onChange={pilihBerkas}
            />
          </div>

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
            className="a-btn a-btn-cokelat a-btn-penuh l-jarak-atas"
            onClick={() => void terbitkan()}
          >
            <UploadIcon />
            Unggah &amp; Terbitkan Jadwal
          </button>
        </section>

        <div className="a-judul-seksi">
          <span>Daftar Berkas Jadwal</span>
          <span className="a-kanan">{daftar ? `${daftar.length} Berkas` : ""}</span>
        </div>

        <section className="a-card">
          {daftar === null ? (
            <p className="a-kosong">Memuat daftar jadwal…</p>
          ) : daftar.length === 0 ? (
            <p className="a-kosong">Belum ada berkas jadwal. Unggah jadwal pertama lewat formulir di atas.</p>
          ) : (
            daftar.map((e, i) => (
              <div className="l-riwayat-baris" key={e.id}>
                <span className="l-doc-box">
                  <DocIcon />
                </span>
                <div className="l-riwayat-teks">
                  <div className="l-riwayat-nama" title={e.judul}>
                    {e.judul}
                  </div>
                  <div className="l-riwayat-meta">
                    {e.namaBerkas} • {e.diterbitkan} • {e.ukuran} • {e.jenjang}
                  </div>
                  {i === 0 && (
                    <div style={{ marginTop: 8 }}>
                      <span className="a-pill a-pill-mint">● Tayang ke Guru</span>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="l-eye-btn"
                  aria-label={`Pratinjau ${e.judul}`}
                  onClick={() => void bukaPratinjau(e)}
                >
                  <EyeIcon />
                </button>
                <button
                  type="button"
                  className="l-eye-btn"
                  style={{ color: "#c81e1e" }}
                  aria-label={`Hapus ${e.judul}`}
                  onClick={() => setHapusTarget(e)}
                >
                  <TrashIcon />
                </button>
              </div>
            ))
          )}
        </section>
      </div>

      <AdminNav aktif="pengaturan" />
      {pratinjau && (
        <PdfViewer
          judul={pratinjau.judul}
          namaUnduh={pratinjau.namaUnduh}
          sumber={pratinjau.sumber}
          onClose={() => setPratinjau(null)}
        />
      )}

      {hapusTarget && (
        <div
          className="a-modal-latar"
          onClick={() => setHapusTarget(null)}
        >
          <div
            className="a-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="judul-hapus-jadwal"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setHapusTarget(null)}>
              <CloseIcon />
            </button>
            <h2 id="judul-hapus-jadwal">Hapus Berkas Jadwal?</h2>
            <p className="a-modal-sub">
              Berkas &quot;{hapusTarget.judul}&quot; ({hapusTarget.namaBerkas}) akan dihapus dari
              daftar dan tidak lagi tampil ke guru. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="a-modal-aksi">
              <button type="button" className="a-btn a-btn-merah a-btn-penuh" onClick={() => void hapusEntri()}>
                Ya, Hapus Berkas
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setHapusTarget(null)}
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
