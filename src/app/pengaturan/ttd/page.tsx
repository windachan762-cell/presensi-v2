"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubHeader } from "../../../components/PengaturanBersama";
import TtdPad from "../../../components/TtdPad";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import {
  bacaTtdGuru,
  simpanTtdGuru,
  tarikTtdSekali,
} from "../../../lib/ttd";

function PenIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" />
    </svg>
  );
}

export default function TtdGuruPage() {
  const router = useRouter();
  const [ttd, setTtd] = useState<string | null>(null);
  const [modeGambar, setModeGambar] = useState(false);
  const [hasil, setHasil] = useState<string | null>(null);
  const [modalHapus, setModalHapus] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    // Migrasi Tahap A: TTD guru adalah setelan server — terapkan
    // hasil tarikan server begitu tiba (cermin lokal dibaca juga).
    const terapkan = () => {
      const tersimpan = bacaTtdGuru();
      if (tersimpan) {
        setTtd(tersimpan);
        setModeGambar(false);
      } else {
        setModeGambar(true);
      }
    };
    tarikTtdSekali(terapkan);
    terapkan();
  }, []);

  /* Modal Hapus TTD: tutup dengan tombol Escape (audit R9). */
  useEffect(() => {
    if (!modalHapus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalHapus(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalHapus]);

  function simpan() {
    if (!hasil) return;
    if (!simpanTtdGuru(hasil)) {
      mintaPopupHasil({
        sukses: false,
        judul: "TTD Gagal Disimpan",
        pesan: "Penyimpanan perangkat tidak dapat ditulis (penuh atau ditolak peramban).",
      });
      return;
    }
    setTtd(hasil);
    setHasil(null);
    setModeGambar(false);
    const teks = "TTD digital berhasil disimpan dan akan tercetak otomatis pada slip gaji.";
    setPesan(teks);
    mintaPopupHasil({ sukses: true, judul: "TTD Tersimpan", pesan: teks });
  }

  function hapus() {
    simpanTtdGuru("");
    setTtd(null);
    setHasil(null);
    setModalHapus(false);
    setModeGambar(true);
    const teks = "TTD digital telah dihapus. Kolom tanda tangan pada slip akan kosong untuk tanda tangan basah.";
    setPesan(teks);
    mintaPopupHasil({ sukses: true, judul: "TTD Dihapus", pesan: teks });
  }

  return (
    <main className="s-page s-page-sub">
      <SubHeader
        judul="TTD Digital"
        sub="Tanda tangan untuk slip gaji"
        onKembali={() => router.back()}
        kanan={
          <span className="s-header-shield">
            <PenIcon />
          </span>
        }
      />

      <div className="s-content">
        <section className="s-card s-info-card">
          <span className="s-menu-box s-menu-box-besar" aria-hidden="true">
            <PenIcon />
          </span>
          <div className="s-data-text">
            <h2 className="s-info-title">Tanda Tangan Digital Saya</h2>
            <p className="s-info-text">
              Gambarlah tanda tangan Anda dengan jari atau mouse. TTD ini
              tercetak otomatis sebagai tanda tangan penerima pada slip gaji
              Anda.
            </p>
          </div>
        </section>

        {pesan && (
          <p className="s-sukses" role="status" style={{ marginTop: 14 }}>
            {pesan}
          </p>
        )}

        {modeGambar ? (
          <section className="s-form-card" style={{ marginTop: 16 }}>
            <TtdPad
              awal={hasil}
              onHasil={(d) => {
                setHasil(d);
                setPesan("");
              }}
            />
            <div className="s-aksi-bawah" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="s-btn-green"
                onClick={simpan}
                disabled={!hasil}
                style={!hasil ? { opacity: 0.55, cursor: "not-allowed" } : undefined}
              >
                Simpan TTD
              </button>
              {ttd && (
                <button
                  type="button"
                  className="s-btn-outline"
                  onClick={() => {
                    setHasil(null);
                    setModeGambar(false);
                  }}
                >
                  Batal
                </button>
              )}
            </div>
          </section>
        ) : (
          ttd && (
            <section className="s-card" style={{ marginTop: 16 }}>
              <p className="s-field-label" style={{ marginTop: 0 }}>
                Pratinjau TTD Tersimpan
              </p>
              <div
                style={{
                  border: "1.5px solid #e2e8f0",
                  borderRadius: 12,
                  background: "#ffffff",
                  padding: 16,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ttd}
                  alt="Pratinjau tanda tangan digital tersimpan"
                  style={{ maxWidth: "100%", maxHeight: 160, display: "block" }}
                />
              </div>
              <div className="s-aksi-bawah" style={{ marginTop: 16 }}>
                <button
                  type="button"
                  className="s-btn-green"
                  onClick={() => {
                    setHasil(null);
                    setPesan("");
                    setModeGambar(true);
                  }}
                >
                  Ganti TTD
                </button>
                <button
                  type="button"
                  className="s-btn-danger"
                  onClick={() => setModalHapus(true)}
                >
                  Hapus TTD
                </button>
              </div>
            </section>
          )
        )}
      </div>

      {modalHapus && (
        <div
          className="s-modal-backdrop"
          onClick={() => setModalHapus(false)}
          role="presentation"
        >
          <div
            className="s-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ttd-hapus-judul"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="s-modal-title" id="ttd-hapus-judul" style={{ marginTop: 0 }}>
              Hapus TTD Digital?
            </h2>
            <p className="s-modal-text">
              TTD yang tersimpan akan dihapus. Slip gaji berikutnya tidak
              lagi memuat tanda tangan digital Anda sampai Anda membuatnya
              lagi.
            </p>
            <button type="button" className="s-btn-danger" onClick={hapus}>
              Ya, Hapus TTD
            </button>
            <button
              type="button"
              className="s-btn-ghost"
              onClick={() => setModalHapus(false)}
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
