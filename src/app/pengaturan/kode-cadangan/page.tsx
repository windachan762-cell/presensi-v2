"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubHeader } from "../../../components/PengaturanBersama";
import {
  KODE_CADANGAN_BAWAAN,
  bacaKodeCadangan,
  buatKodeCadanganBaru,
  simpanKodeCadangan,
} from "../../../lib/pengaturan";

function KeyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="14.5" r="4.5" />
      <path d="m11.2 11.3 8.3-8.3" />
      <path d="M16.5 6.5l3 3M13.8 9.2l2.4 2.4" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2 5 5.8v5.4c0 4.5 3 7.6 7 9.3 4-1.7 7-4.8 7-9.3V5.8L12 3.2Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11.5" height="11.5" rx="2" />
      <path d="M5.5 15.5h-1A1.5 1.5 0 0 1 3 14V5.5A1.5 1.5 0 0 1 4.5 4H13a1.5 1.5 0 0 1 1.5 1.5v1" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20.5 3.5v4h-4" />
    </svg>
  );
}

export default function KodeCadanganPage() {
  const router = useRouter();
  const [kode, setKode] = useState<string[]>(KODE_CADANGAN_BAWAAN);
  const [tersalin, setTersalin] = useState(false);
  const [baruDibuat, setBaruDibuat] = useState(false);

  useEffect(() => {
    setKode(bacaKodeCadangan());
  }, []);

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(kode.join("\n"));
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      setTersalin(false);
    }
  };

  const buatUlang = () => {
    const baru = buatKodeCadanganBaru();
    simpanKodeCadangan(baru);
    setKode(baru);
    setBaruDibuat(true);
  };

  return (
    <main className="s-page s-page-sub">
      <SubHeader
        judul="Kode Cadangan"
        onKembali={() => router.back()}
        kanan={
          <span className="s-header-icon-plain">
            <KeyIcon />
          </span>
        }
      />

      <div className="s-content">
        <div className="s-banner s-banner-mint">
          <span className="s-banner-box">
            <ShieldIcon />
          </span>
          <p>
            Simpan kode ini di tempat aman. Setiap kode hanya dapat
            digunakan satu kali jika Anda kehilangan akses ke aplikasi
            autentikator.
          </p>
        </div>

        <section className="s-card">
          <div className="s-kode-head">
            <div>
              <h2 className="s-kode-title">Daftar Kode Pemulihan</h2>
              <p className="s-kode-sub">8 kode aktif tersedia untuk akun Anda</p>
            </div>
            <span className="s-aktif-pill">
              <span className="s-dot" aria-hidden="true" />
              8/8 Aktif
            </span>
          </div>

          <div className="s-kode-grid">
            {kode.map((k) => (
              <div className="s-kode-box" key={k}>
                <p className="s-kode-teks">{k}</p>
                <p className="s-kode-status">
                  <span className="s-dot" aria-hidden="true" />
                  Tersedia
                </p>
              </div>
            ))}
          </div>
          {baruDibuat ? (
            <p className="s-sukses" role="status">
              Kode lama tidak berlaku lagi.
            </p>
          ) : null}
        </section>

        <div className="s-aksi-bawah">
          <button type="button" className="s-btn-green" onClick={salin}>
            <CopyIcon />
            {tersalin ? "Kode Tersalin ✓" : "Salin Semua Kode"}
          </button>
          <button type="button" className="s-btn-outline" onClick={buatUlang}>
            <RefreshIcon />
            Buat Ulang Kode Baru
          </button>
        </div>
      </div>
    </main>
  );
}
