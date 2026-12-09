"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubHeader } from "../../../components/PengaturanBersama";
import { buatKodeCadanganBaru } from "../../../lib/pengaturan";
import { akunLoginAktif, profilGuruLogin } from "../../../lib/dummy";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import {
  bacaAtauBuatCatatanKodePemulihan,
  buatCatatanKodePemulihan,
  simpanCatatanKodePemulihan,
  sisaKodePemulihan,
  type CatatanKodePemulihan,
} from "../../../lib/kode-pemulihan";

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
  const [email, setEmail] = useState("");
  const [catatan, setCatatan] = useState<CatatanKodePemulihan | null>(null);
  const [tersalin, setTersalin] = useState(false);
  const [baruDibuat, setBaruDibuat] = useState(false);

  useEffect(() => {
    // Catatan kode kini per akun login; halaman ini menerbitkan
    // catatan dari kode yang ditampilkan bila akun belum punya,
    // dan memigrasikan kode lama dari kunci tunggal sebelumnya.
    // Kunci catatan = akun yang BENAR-BENAR masuk (sesi efektif):
    // dulu halaman ini selalu memakai wajah guru, sehingga kode
    // milik pemilik tersimpan di bawah email guru dan tidak berlaku
    // saat ia masuk sebagai admin (perbaikan Bagian C3). Tanpa sesi,
    // kembali ke akun guru bawaan seperti sebelumnya.
    const akun = akunLoginAktif() ?? profilGuruLogin();
    setEmail(akun.email);
    setCatatan(bacaAtauBuatCatatanKodePemulihan(akun.email));
  }, []);

  const entri = catatan?.kode ?? [];
  const sisa = catatan ? sisaKodePemulihan(catatan) : 0;

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(
        entri
          .filter((e) => !e.terpakai)
          .map((e) => e.kode)
          .join("\n"),
      );
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      setTersalin(false);
    }
  };

  const buatUlang = () => {
    const baru = buatCatatanKodePemulihan(buatKodeCadanganBaru());
    simpanCatatanKodePemulihan(email, baru);
    setCatatan(baru);
    setBaruDibuat(true);
    mintaPopupHasil({
      sukses: true,
      judul: "Kode Cadangan Baru Dibuat",
      pesan: "Kode cadangan lama tidak berlaku lagi. Simpan kode baru ini di tempat aman.",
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
                {sisa} kode aktif tersedia untuk akun Anda
              </p>
              <p className="s-kode-sub">
                Kode ini juga disebut Kode Pemulihan di layar masuk.
              </p>
            </div>
            <span className="s-aktif-pill">
              <span className="s-dot" aria-hidden="true" />
              {sisa}/{entri.length} Aktif
            </span>
          </div>

          <div className="s-kode-grid">
            {entri.map((e) => (
              <div
                className={`s-kode-box${e.terpakai ? " s-kode-box-terpakai" : ""}`}
                key={e.kode}
              >
                <p className="s-kode-teks">{e.kode}</p>
                <p
                  className={`s-kode-status${e.terpakai ? " s-kode-status-terpakai" : ""}`}
                >
                  <span className="s-dot" aria-hidden="true" />
                  {e.terpakai ? "Terpakai" : "Tersedia"}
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
