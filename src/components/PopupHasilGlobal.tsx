"use client";

import { useEffect, useState } from "react";
import {
  antreanPopupHasil,
  type PopupHasil,
} from "../lib/popup-hasil";

/**
 * Popup hasil proses global (dipasang sekali di layout akar).
 * Menampilkan kepala antrean popup-hasil sebagai modal tengah:
 * ikon ✓ hijau / ✕ merah besar, judul, pesan penyebab, dan satu
 * tombol "Mengerti" (min 48px). Bisa ditutup juga dengan Esc dan
 * klik latar — keduanya memunculkan popup berikutnya bila antre.
 */
export default function PopupHasilGlobal() {
  const [aktif, setAktif] = useState<PopupHasil | null>(null);

  useEffect(() => {
    const segarkan = () => setAktif(antreanPopupHasil.depan());
    segarkan();
    return antreanPopupHasil.langganan(segarkan);
  }, []);

  useEffect(() => {
    if (!aktif) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") antreanPopupHasil.selesaiDepan();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aktif]);

  if (!aktif) return null;

  const tutup = () => antreanPopupHasil.selesaiDepan();

  return (
    <div
      className="ph-latar"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) tutup();
      }}
    >
      <div
        className="ph-kartu"
        role="alertdialog"
        aria-modal="true"
        aria-label={aktif.judul}
      >
        <div
          className={aktif.sukses ? "ph-ikon ph-ikon-sukses" : "ph-ikon ph-ikon-gagal"}
          aria-hidden="true"
        >
          {aktif.sukses ? (
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.5 12.5 9.8 17.8 19.5 6.8" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          )}
        </div>
        <h2 className="ph-judul">{aktif.judul}</h2>
        {aktif.pesan ? <p className="ph-pesan">{aktif.pesan}</p> : null}
        {aktif.aksi ? (
          <div className="ph-aksi-baris">
            <button type="button" className="ph-tombol ph-tombol-outline" onClick={tutup}>
              Mengerti
            </button>
            <a
              className="ph-tombol ph-tombol-aksi"
              href={aktif.aksi.href}
              onClick={tutup}
              autoFocus
            >
              {aktif.aksi.label}
            </a>
          </div>
        ) : (
          <button type="button" className="ph-tombol" onClick={tutup} autoFocus>
            Mengerti
          </button>
        )}
      </div>
    </div>
  );
}
