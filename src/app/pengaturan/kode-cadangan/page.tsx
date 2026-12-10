"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubHeader } from "../../../components/PengaturanBersama";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import {
  ambilSayaServer,
  buatKodePemulihanServer,
} from "../../../lib/auth-klien";

function KeyIcon() {
  return (
    <svg width={27} height={27} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="14.5" r="4.5" />
      <path d="m11.2 11.3 8.3-8.3" />
      <path d="M16.5 6.5l3 3M13.8 9.2l2.4 2.4" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width={23} height={23} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2 5 5.8v5.4c0 4.5 3 7.6 7 9.3 4-1.7 7-4.8 7-9.3V5.8L12 3.2Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11.5" height="11.5" rx="2" />
      <path d="M5.5 15.5h-1A1.5 1.5 0 0 1 3 14V5.5A1.5 1.5 0 0 1 4.5 4H13a1.5 1.5 0 0 1 1.5 1.5v1" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20.5 3.5v4h-4" />
    </svg>
  );
}

export default function KodeCadanganPage() {
  const router = useRouter();
  /* TAHAP B: kode pemulihan hidup di SERVER sebagai hash — kode
     polos hanya tampil SEKALI saat dibuat (penyiapan 2FA / buat
     ulang di halaman ini). Halaman ini menampilkan jumlah kode
     aktif dari server; daftar kode hanya tampil untuk kode yang
     baru saja dibuat pada kunjungan ini. */
  const [sisa, setSisa] = useState<number | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [kodeBaru, setKodeBaru] = useState<string[] | null>(null);
  const [tersalin, setTersalin] = useState(false);
  const [modeBuat, setModeBuat] = useState(false);
  const [sandi, setSandi] = useState("");
  const [errorBuat, setErrorBuat] = useState("");
  const [mengirim, setMengirim] = useState(false);

  const segarkan = async () => {
    const saya = await ambilSayaServer();
    if (saya) setSisa(saya.sisaKodePemulihan);
    setMemuat(false);
  };

  useEffect(() => {
    void segarkan();
  }, []);

  const salin = async () => {
    if (!kodeBaru) return;
    try {
      await navigator.clipboard.writeText(kodeBaru.join("\n"));
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      setTersalin(false);
    }
  };

  const buatUlang = async () => {
    if (mengirim) return;
    setMengirim(true);
    setErrorBuat("");
    const hasil = await buatKodePemulihanServer(sandi);
    setMengirim(false);
    if (!hasil.ok || !hasil.kode) {
      setErrorBuat(hasil.pesan ?? "Pembuatan kode gagal. Coba lagi.");
      return;
    }
    setKodeBaru(hasil.kode);
    setSisa(hasil.kode.length);
    setModeBuat(false);
    setSandi("");
    mintaPopupHasil({
      sukses: true,
      judul: "Kode Cadangan Baru Dibuat",
      pesan: "Kode cadangan lama tidak berlaku lagi. Simpan kode baru ini di tempat aman — kode hanya tampil sekali.",
    });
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
              <p className="s-kode-sub">
                {memuat
                  ? "Memuat…"
                  : sisa === null
                    ? "Akun ini belum memiliki kode pemulihan"
                    : `${sisa} kode aktif tersedia untuk akun Anda`}
              </p>
              <p className="s-kode-sub">
                Kode ini juga disebut Kode Pemulihan di layar masuk.
              </p>
            </div>
            {sisa !== null && !memuat ? (
              <span className="s-aktif-pill">
                <span className="s-dot" aria-hidden="true" />
                {sisa} Aktif
              </span>
            ) : null}
          </div>

          {kodeBaru ? (
            <>
              <div className="s-kode-grid">
                {kodeBaru.map((k) => (
                  <div className="s-kode-box" key={k}>
                    <p className="s-kode-teks">{k}</p>
                    <p className="s-kode-status">
                      <span className="s-dot" aria-hidden="true" />
                      Tersedia
                    </p>
                  </div>
                ))}
              </div>
              <p className="s-sukses" role="status">
                Kode lama tidak berlaku lagi. Kode di atas hanya tampil
                sekali — salin dan simpan sekarang.
              </p>
            </>
          ) : (
            <p className="s-kode-sub">
              Demi keamanan, kode yang sudah dibuat tidak dapat
              ditampilkan ulang (server hanya menyimpan sidik jarinya).
              Bila Anda kehilangan salinan kode, buat ulang kode baru —
              kode lama otomatis tidak berlaku lagi.
            </p>
          )}

          {modeBuat ? (
            <div style={{ marginTop: 16 }}>
              <label className="s-field-label" htmlFor="kc-sandi">
                Kata Sandi Akun (untuk konfirmasi)
              </label>
              <input
                id="kc-sandi"
                className="pemulihan-input"
                type="password"
                autoComplete="current-password"
                placeholder="Masukkan kata sandi Anda"
                value={sandi}
                onChange={(e) => {
                  setSandi(e.target.value);
                  setErrorBuat("");
                }}
              />
              {errorBuat ? (
                <p className="form-error" role="alert">
                  {errorBuat}
                </p>
              ) : null}
              <div className="s-aksi-bawah">
                <button
                  type="button"
                  className="s-btn-green"
                  onClick={() => void buatUlang()}
                  disabled={mengirim || !sandi}
                >
                  {mengirim ? "Membuat…" : "Buat Kode Baru"}
                </button>
                <button
                  type="button"
                  className="s-btn-outline"
                  onClick={() => {
                    setModeBuat(false);
                    setSandi("");
                    setErrorBuat("");
                  }}
                >
                  Batal
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {!modeBuat ? (
          <div className="s-aksi-bawah">
            {kodeBaru ? (
              <button type="button" className="s-btn-green" onClick={salin}>
                <CopyIcon />
                {tersalin ? "Kode Tersalin ✓" : "Salin Semua Kode"}
              </button>
            ) : null}
            <button
              type="button"
              className={kodeBaru ? "s-btn-outline" : "s-btn-green"}
              onClick={() => setModeBuat(true)}
            >
              <RefreshIcon />
              Buat Ulang Kode Baru
            </button>
          </div>
        ) : null}
      </div>
    </main>
  );
}
