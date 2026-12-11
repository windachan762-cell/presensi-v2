"use client";

import { useEffect, useRef, useState } from "react";
import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import PdfViewer from "../../../../components/PdfViewer";
import { KepalaSubPengaturan } from "../bagian";
import { mintaPopupHasil } from "../../../../lib/popup-hasil";
import { formatTanggalWaktu, formatUkuran } from "../../../../lib/admin-lain";
import { kirimNotif } from "../../../../lib/notifikasi";
import {
  validasiBerkasPedoman,
  type MetaPedoman,
  type PeranPedoman,
} from "../../../../lib/pedoman";
import {
  ambilFilePedoman,
  ambilMetaPedoman,
  hapusPedomanKlien,
  unggahPedoman,
} from "../../../../lib/pedoman-klien";

/* ---------- Ikon ---------- */

function PdfIcon() {
  return (
    <svg width={23} height={23} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 2.8h7.6L19 7.7v12.5a1.3 1.3 0 0 1-1.3 1.3H6.5a1.3 1.3 0 0 1-1.3-1.3V4.1a1.3 1.3 0 0 1 1.3-1.3Z" />
      <path d="M13.8 2.8v5.2H19" />
      <text x="12.1" y="17.4" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="currentColor" stroke="none">
        PDF
      </text>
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

function EyeIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12S6 5.2 12 5.2 21.5 12 21.5 12 18 18.8 12 18.8 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

/* ---------- Kartu satu peran ---------- */

const LABEL_PERAN: Record<PeranPedoman, string> = {
  guru: "Pedoman Guru",
  admin: "Pedoman Admin",
};

const SUB_PERAN: Record<PeranPedoman, string> = {
  guru: "Tampil di menu Bantuan pada aplikasi guru.",
  admin: "Pedoman khusus untuk Admin Sekolah.",
};

function KartuPedoman({ peran }: { peran: PeranPedoman }) {
  const berkasRef = useRef<HTMLInputElement>(null);
  const [meta, setMeta] = useState<MetaPedoman | null | undefined>(undefined);
  const [galatMuat, setGalatMuat] = useState("");
  const [error, setErrorMentah] = useState("");
  const [sukses, setSuksesMentah] = useState("");
  /* Hasil proses pedoman (unggah/ganti/hapus/gagal) juga tampil
     sebagai popup hasil beserta penyebabnya (permintaan user). */
  function setError(teks: string) {
    setErrorMentah(teks);
    if (teks) {
      mintaPopupHasil({
        sukses: false,
        judul: `Pedoman ${LABEL_PERAN[peran]} Gagal Diproses`,
        pesan: teks,
      });
    }
  }
  function setSukses(teks: string) {
    setSuksesMentah(teks);
    if (teks) {
      mintaPopupHasil({
        sukses: true,
        judul: `Pedoman ${LABEL_PERAN[peran]} Berhasil`,
        pesan: teks,
      });
    }
  }
  const [mengunggah, setMengunggah] = useState(false);
  const [kemajuan, setKemajuan] = useState(0);
  const [memuatLihat, setMemuatLihat] = useState(false);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
  const [menghapus, setMenghapus] = useState(false);
  const [pratinjau, setPratinjau] = useState<{
    namaUnduh: string;
    sumber: Blob;
  } | null>(null);

  async function muatMeta() {
    try {
      setMeta(await ambilMetaPedoman(peran));
      setGalatMuat("");
    } catch (e) {
      setMeta(null);
      setGalatMuat(
        e instanceof Error ? e.message : "Gagal memeriksa pedoman di server."
      );
    }
  }

  useEffect(() => {
    void muatMeta();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peran]);

  async function onPilihBerkas(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f || mengunggah) return;
    const pesanValidasi = validasiBerkasPedoman({
      nama: f.name,
      tipe: f.type,
      ukuran: f.size,
    });
    if (pesanValidasi) {
      setError(pesanValidasi);
      setSukses("");
      return;
    }
    setError("");
    setSukses("");
    setMengunggah(true);
    setKemajuan(0);
    let terkirim = 0;
    try {
      await unggahPedoman(peran, f, (t, total) => {
        terkirim = t;
        setKemajuan(Math.round((t / total) * 100));
      });
      await muatMeta();
      setSukses(
        `${LABEL_PERAN[peran]} berhasil ${meta ? "diganti" : "diunggah"} dan tersimpan di server.`
      );
      kirimNotif(
        { tipe: "peran", peran },
        "umum",
        `${LABEL_PERAN[peran]} Diperbarui`,
        "Ketuk untuk membaca pedoman penggunaan terbaru.",
        { peristiwa: "pedoman-diperbarui" }
      );
    } catch (err) {
      const dasar =
        err instanceof Error ? err.message : "Unggahan gagal tanpa pesan.";
      setError(
        terkirim === 0
          ? `${dasar} Pedoman sebelumnya tidak berubah.`
          : `${dasar} Pedoman sebelumnya sudah mulai digantikan sejak bagian pertama terkirim, jadi saat ini belum tersedia lengkap — silakan unggah ulang berkasnya.`
      );
    } finally {
      setMengunggah(false);
    }
  }

  async function lihat() {
    if (!meta || memuatLihat) return;
    setError("");
    setMemuatLihat(true);
    try {
      const berkas = await ambilFilePedoman(peran);
      if (!berkas) {
        setError("Pedoman tidak ditemukan di server. Coba muat ulang halaman ini.");
        return;
      }
      setPratinjau({ namaUnduh: berkas.namaFile, sumber: berkas.blob });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuka pedoman.");
    } finally {
      setMemuatLihat(false);
    }
  }

  async function hapus() {
    setMenghapus(true);
    setError("");
    try {
      await hapusPedomanKlien(peran);
      setMeta(null);
      setKonfirmasiHapus(false);
      setSukses(`${LABEL_PERAN[peran]} berhasil dihapus dari server.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus pedoman.");
    } finally {
      setMenghapus(false);
    }
  }

  const sibuk = mengunggah || menghapus || memuatLihat;

  return (
    <section className="a-card" style={{ marginTop: 14 }}>
      <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
        <span className="l-doc-box">
          <PdfIcon />
        </span>
        <div style={{ flex: "1 1 auto", minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: "clamp(16px, 4.6vw, 19px)", color: "#14201c" }}>
            {LABEL_PERAN[peran]}
          </h2>
          <p style={{ margin: "4px 0 0", color: "#5b6b66", fontSize: "clamp(13px, 3.8vw, 14.5px)", lineHeight: 1.5 }}>
            {SUB_PERAN[peran]}
          </p>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        {meta === undefined ? (
          <p className="a-kosong" style={{ margin: 0 }}>Memeriksa pedoman di server…</p>
        ) : galatMuat ? (
          <div className="a-error" role="alert">
            Status pedoman belum bisa diperiksa: {galatMuat}
          </div>
        ) : meta ? (
          <div className="l-riwayat-baris" style={{ padding: 0 }}>
            <span className="l-doc-box">
              <PdfIcon />
            </span>
            <div className="l-riwayat-teks">
              <div className="l-riwayat-nama" title={meta.namaFile}>
                {meta.namaFile}
              </div>
              <div className="l-riwayat-meta">
                {formatUkuran(meta.ukuran)} • Diperbarui{" "}
                {formatTanggalWaktu(new Date(meta.diubahPada))}
              </div>
            </div>
          </div>
        ) : (
          <p style={{ margin: 0, color: "#5b6b66", fontSize: "clamp(13.5px, 3.9vw, 15px)", lineHeight: 1.55 }}>
            Belum ada pedoman terunggah.
          </p>
        )}
      </div>

      {mengunggah && (
        <div className="l-jarak-atas" role="status" aria-live="polite">
          <div
            style={{
              height: 10,
              borderRadius: 999,
              background: "#e3eae7",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${kemajuan}%`,
                background: "#0d6e5c",
                borderRadius: 999,
                transition: "width 0.2s ease-out",
              }}
            />
          </div>
          <p style={{ margin: "8px 0 0", color: "#40524b", fontSize: "clamp(13px, 3.8vw, 14.5px)" }}>
            Mengunggah… {kemajuan}%
          </p>
        </div>
      )}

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

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          marginTop: 16,
        }}
      >
        <button
          type="button"
          className="a-btn a-btn-cokelat"
          disabled={sibuk}
          onClick={() => berkasRef.current?.click()}
        >
          <UploadIcon />
          {mengunggah ? "Mengunggah…" : meta ? "Ganti PDF" : "Unggah PDF"}
        </button>
        {meta && (
          <>
            <button
              type="button"
              className="a-btn a-btn-abu"
              disabled={sibuk}
              onClick={() => void lihat()}
            >
              <EyeIcon />
              {memuatLihat ? "Memuat…" : "Lihat"}
            </button>
            <button
              type="button"
              className="a-btn a-btn-merah"
              disabled={sibuk}
              onClick={() => setKonfirmasiHapus(true)}
            >
              <TrashIcon />
              Hapus
            </button>
          </>
        )}
      </div>
      <input
        ref={berkasRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={(e) => void onPilihBerkas(e)}
      />

      {pratinjau && (
        <PdfViewer
          judul={LABEL_PERAN[peran]}
          namaUnduh={pratinjau.namaUnduh}
          sumber={pratinjau.sumber}
          onClose={() => setPratinjau(null)}
        />
      )}

      {konfirmasiHapus && meta && (
        <div className="a-modal-latar" onClick={() => !menghapus && setKonfirmasiHapus(false)}>
          <div
            className="a-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`judul-hapus-pedoman-${peran}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="a-modal-x"
              aria-label="Tutup"
              onClick={() => setKonfirmasiHapus(false)}
            >
              <CloseIcon />
            </button>
            <h2 id={`judul-hapus-pedoman-${peran}`}>Hapus {LABEL_PERAN[peran]}?</h2>
            <p className="a-modal-sub">
              Berkas &quot;{meta.namaFile}&quot; akan dihapus dari server dan tidak
              lagi tampil bagi {peran === "guru" ? "guru" : "Admin Sekolah"}.
              Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-merah a-btn-penuh"
                disabled={menghapus}
                onClick={() => void hapus()}
              >
                {menghapus ? "Menghapus…" : "Ya, Hapus Pedoman"}
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                disabled={menghapus}
                onClick={() => setKonfirmasiHapus(false)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- Halaman ---------- */

export default function PedomanAdminPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan
          judul="Pedoman & Bantuan"
          sub="PDF pedoman penggunaan untuk guru & Admin Sekolah"
        />
        <section className="a-card" style={{ marginTop: 6 }}>
          <p style={{ margin: 0, color: "#40524b", fontSize: "clamp(13.5px, 3.9vw, 15px)", lineHeight: 1.6 }}>
            Unggah berkas PDF pedoman penggunaan aplikasi — terpisah untuk guru
            dan untuk Admin Sekolah. Berkas tersimpan di server, jadi pedoman
            yang sama terbaca dari perangkat mana pun. Format PDF, maksimal
            15 MB per berkas. Mengganti Pedoman Guru akan mengirim notifikasi
            ke guru bahwa pedomannya telah diperbarui.
          </p>
        </section>

        <KartuPedoman peran="guru" />
        <KartuPedoman peran="admin" />
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
