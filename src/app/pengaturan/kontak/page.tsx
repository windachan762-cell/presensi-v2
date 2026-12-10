"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SubHeader } from "../../../components/PengaturanBersama";
import { bacaKontakAkun, simpanKontakAkun } from "../../../lib/profil-akun";
import { mintaPopupHasil } from "../../../lib/popup-hasil";

function InfoIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 11v5" strokeWidth="2.1" />
      <path d="M12 7.6h.01" strokeWidth="2.6" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l1.5 4.5L8 10.5a12 12 0 0 0 5.5 5.5l2-2.5L20 15v4a2 2 0 0 1-2.2 2A18.5 18.5 0 0 1 3 6.2 2 2 0 0 1 5 4Z" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21.5s-6.8-5.6-6.8-10.4a6.8 6.8 0 0 1 13.6 0c0 4.8-6.8 10.4-6.8 10.4Z" />
      <circle cx="12" cy="10.8" r="2.4" />
    </svg>
  );
}

export default function KontakPage() {
  const router = useRouter();
  const jedaRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [wa, setWa] = useState("");
  const [alamat, setAlamat] = useState("");
  const [error, setError] = useState("");
  const [sukses, setSukses] = useState(false);

  useEffect(() => {
    const k = bacaKontakAkun();
    setWa(k.wa);
    setAlamat(k.alamat);
    return () => {
      if (jedaRef.current) clearTimeout(jedaRef.current);
    };
  }, []);

  const simpan = () => {
    if (!wa.trim()) {
      const pesan = "Nomor WhatsApp / HP tidak boleh kosong.";
      setError(pesan);
      mintaPopupHasil({ sukses: false, judul: "Kontak Gagal Disimpan", pesan });
      return;
    }
    setError("");
    simpanKontakAkun(wa.trim(), alamat.trim());
    setSukses(true);
    mintaPopupHasil({
      sukses: true,
      judul: "Kontak Tersimpan",
      pesan: "Nomor WhatsApp dan alamat telah diperbarui.",
    });
    jedaRef.current = setTimeout(() => router.back(), 1200);
  };

  return (
    <main className="s-page s-page-sub">
      <SubHeader judul="Ubah Kontak & Alamat" onKembali={() => router.back()} />

      <div className="s-content">
        <div className="s-banner">
          <InfoIcon />
          <p>
            Perubahan nomor WhatsApp dan alamat akan langsung tersimpan
            tanpa memerlukan persetujuan admin.
          </p>
        </div>

        <section className="s-form-card">
          <label className="s-field-label" htmlFor="s-wa">
            Nomor WhatsApp / HP
          </label>
          <div className="s-field">
            <PhoneIcon />
            <input
              id="s-wa"
              type="tel"
              value={wa}
              onChange={(e) => setWa(e.target.value)}
              placeholder="Contoh: +62 812-3456-7890"
              autoComplete="tel"
            />
          </div>
          <p className="s-helper">
            Digunakan untuk notifikasi presensi &amp; slip honor.
          </p>

          <label className="s-field-label s-field-label-spasi" htmlFor="s-alamat">
            Alamat Lengkap
          </label>
          <div className="s-field s-field-area">
            <PinIcon />
            <textarea
              id="s-alamat"
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              rows={4}
            />
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          {sukses ? (
            <p className="s-sukses-box" role="status">
              Perubahan tersimpan.
            </p>
          ) : null}
        </section>

        <div className="s-aksi-bawah">
          <button type="button" className="s-btn-green" onClick={simpan}>
            Simpan Perubahan
          </button>
          <button
            type="button"
            className="s-btn-outline"
            onClick={() => router.back()}
          >
            Batal
          </button>
        </div>
      </div>
    </main>
  );
}
