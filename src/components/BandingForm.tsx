"use client";

import { useEffect, useRef, useState } from "react";
import { mintaPopupHasil } from "../lib/popup-hasil";

/* Formulir Ajukan Banding di /detail-ditolak — tahap frontend:
   status terkirim disimpan di localStorage (foto tidak disimpan),
   belum ada backend/API. */

/* Kunci penyimpanan PER SESI: diturunkan dari kode sesi yang dibuka
   (prop kunciSesi), bukan satu konstanta untuk semua sesi — banding
   satu sesi tidak lagi menimpa/menular ke sesi lain. */
const KUNCI_BAWAAN = "presensi-v2:banding:PRS-20261216";

interface BandingTerkirim {
  alasan: string;
  fotoNama: string | null;
}

function ClockIcon() {
  return (
    <svg width={17} height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width={21} height={21}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 8h2.2l1.7-2.6a1 1 0 0 1 .84-.45h6.52a1 1 0 0 1 .84.45L17.8 8H20a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8Z" />
      <circle cx="12" cy="13.2" r="3.4" />
    </svg>
  );
}

export default function BandingForm({ kunciSesi }: { kunciSesi?: string }) {
  const [alasan, setAlasan] = useState("");
  const [fotoNama, setFotoNama] = useState<string | null>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [terkirim, setTerkirim] = useState<BandingTerkirim | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const storageKey = kunciSesi
    ? `presensi-v2:banding:${kunciSesi}`
    : KUNCI_BAWAAN;

  /* Pulihkan status banding sesi INI yang pernah dikirim (setelah muat
     ulang / berganti sesi). */
  useEffect(() => {
    setTerkirim(null);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as BandingTerkirim;
        if (parsed && typeof parsed.alasan === "string") {
          setTerkirim({
            alasan: parsed.alasan,
            fotoNama: typeof parsed.fotoNama === "string" ? parsed.fotoNama : null,
          });
        }
      }
    } catch {
      /* abaikan data rusak */
    }
  }, [storageKey]);

  /* Lepas object URL pratinjau saat berganti/dibuang */
  useEffect(() => {
    return () => {
      if (fotoUrl) URL.revokeObjectURL(fotoUrl);
    };
  }, [fotoUrl]);

  const pilihFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (fotoUrl) URL.revokeObjectURL(fotoUrl);
    setFotoNama(file.name);
    setFotoUrl(URL.createObjectURL(file));
    setError(null);
  };

  const hapusFoto = () => {
    if (fotoUrl) URL.revokeObjectURL(fotoUrl);
    setFotoNama(null);
    setFotoUrl(null);
  };

  const kirim = () => {
    const alasanBersih = alasan.trim();
    if (!alasanBersih && !fotoNama) {
      const pesan = "Isi alasan banding atau lampirkan foto bukti terlebih dahulu.";
      setError(pesan);
      mintaPopupHasil({
        sukses: false,
        judul: "Banding Gagal Dikirim",
        pesan,
      });
      return;
    }
    const data: BandingTerkirim = { alasan: alasanBersih, fotoNama };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      /* penyimpanan penuh/ditolak — status tetap tampil di sesi ini */
    }
    setTerkirim(data);
    setError(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Banding Terkirim",
      pesan: "Banding Anda tersimpan dan menunggu ditinjau Admin Sekolah.",
    });
  };

  const batalkan = () => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      /* abaikan */
    }
    setTerkirim(null);
    setAlasan("");
    hapusFoto();
    setError(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Banding Dibatalkan",
      pesan: "Pengajuan banding telah dibatalkan.",
    });
  };

  return (
    <>
      <h2 className="d-section-title">Ajukan Banding</h2>

      {terkirim ? (
        <section className="p-card bd-card">
          <span className="d-acc-pill d-wait-pill">
            <ClockIcon />
            Banding Diajukan · Menunggu
          </span>
          {terkirim.alasan && <p className="bd-alasan">{terkirim.alasan}</p>}
          {fotoUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img className="bd-preview bd-preview-sent" src={fotoUrl} alt="Foto bukti tambahan banding" />
          )}
          {terkirim.fotoNama && <p className="bd-foto-nama">Foto bukti: {terkirim.fotoNama}</p>}
          <p className="bd-desc bd-desc-sent">Banding Anda menunggu peninjauan Admin Sekolah.</p>
          <button type="button" className="bd-cancel" onClick={batalkan}>
            Batalkan Banding
          </button>
        </section>
      ) : (
        <section className="p-card bd-card">
          <p className="bd-desc">
            Presensi ini ditolak. Anda dapat mengajukan banding dengan alasan dan/atau foto bukti
            tambahan.
          </p>

          <label className="p-label bd-label" htmlFor="alasan-banding">
            Alasan Banding
          </label>
          <textarea
            id="alasan-banding"
            className="p-textarea"
            placeholder="Contoh: Foto sebenarnya jelas, diambil di Kelas 7C saat jam mengajar..."
            value={alasan}
            onChange={(e) => {
              setAlasan(e.target.value);
              if (error) setError(null);
            }}
          />

          <span className="p-label bd-label">Foto Bukti Tambahan (Opsional)</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="p-file-input"
            onChange={pilihFoto}
          />
          {fotoUrl ? (
            <div className="bd-attach">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="bd-preview" src={fotoUrl} alt="Pratinjau foto bukti tambahan" />
              <p className="bd-foto-nama">{fotoNama}</p>
              <div className="bd-attach-actions">
                <button
                  type="button"
                  className="bd-photo-btn"
                  onClick={() => fileRef.current?.click()}
                >
                  Ganti Foto
                </button>
                <button type="button" className="bd-photo-btn bd-photo-btn-danger" onClick={hapusFoto}>
                  Hapus Foto
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="bd-photo-btn" onClick={() => fileRef.current?.click()}>
              <CameraIcon />
              Pilih Foto Bukti
            </button>
          )}

          {error && <p className="form-error">{error}</p>}

          <button type="button" className="p-submit" onClick={kirim}>
            Kirim Banding
          </button>
        </section>
      )}
    </>
  );
}
