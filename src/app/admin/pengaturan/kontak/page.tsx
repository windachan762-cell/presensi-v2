"use client";

import { useEffect, useState } from "react";
import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan } from "../bagian";
import { mintaPopupHasil } from "../../../../lib/popup-hasil";
import {
  ambilKontakBantuanPublik,
  bacaKontakBantuanCermin,
  simpanKontakBantuanKeServer,
  validasiKontakBantuan,
} from "../../../../lib/kontak-bantuan";

const GAYA_JUDUL: React.CSSProperties = {
  margin: 0,
  fontSize: "clamp(16px, 4.6vw, 19px)",
  color: "#14201c",
};

/** Tampilkan tanda "Tersimpan" sesaat (pola kartu pengaturan lain). */
function tandaiTersimpan(atur: (v: boolean) => void) {
  atur(true);
  window.setTimeout(() => atur(false), 2600);
}

function KartuKontakBantuan() {
  const [tersimpan, setTersimpan] = useState<string | null>(null);
  const [draf, setDraf] = useState("");
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [tanda, setTanda] = useState(false);

  useEffect(() => {
    const awal = bacaKontakBantuanCermin();
    setTersimpan(awal);
    setDraf(awal);
    /* Segarkan dari server: nilai server yang menang. */
    void ambilKontakBantuanPublik()
      .then((nomor) => {
        setTersimpan(nomor);
        setDraf(nomor);
      })
      .finally(() => setMemuat(false));
  }, []);

  const berubah = tersimpan !== null && draf.trim() !== tersimpan;

  async function simpan() {
    if (!berubah || menyimpan) return;
    const hasil = validasiKontakBantuan(draf);
    if (!hasil.ok) {
      setError(hasil.pesan);
      mintaPopupHasil({
        sukses: false,
        judul: "Kontak Bantuan Gagal Disimpan",
        pesan: hasil.pesan,
      });
      return;
    }
    setMenyimpan(true);
    setError("");
    try {
      const nomor = await simpanKontakBantuanKeServer(hasil.nomor);
      setTersimpan(nomor);
      setDraf(nomor);
      tandaiTersimpan(setTanda);
      mintaPopupHasil({
        sukses: true,
        judul: "Kontak Bantuan Tersimpan",
        pesan: nomor
          ? `Nomor WhatsApp bantuan kini ${nomor}.`
          : "Nomor WhatsApp bantuan dikosongkan — tombol bantuan di halaman guru disembunyikan.",
      });
    } catch (e) {
      const pesan =
        e instanceof Error ? e.message : "Gagal menyimpan kontak bantuan.";
      setError(pesan);
      mintaPopupHasil({
        sukses: false,
        judul: "Kontak Bantuan Gagal Disimpan",
        pesan,
      });
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Nomor WhatsApp Bantuan Guru</h2>

      <div
        className="l-jarak-atas"
        style={{ display: "flex", alignItems: "center", gap: 10 }}
      >
        <span className={"a-pill " + (tersimpan ? "a-pill-mint" : "a-pill-peach")}>
          {tersimpan ? `Aktif · ${tersimpan}` : "Belum diatur"}
        </span>
        {tanda && (
          <span className="a-pill a-pill-mint" role="status">
            Tersimpan
          </span>
        )}
      </div>

      {memuat ? (
        <p className="l-catatan" role="status">
          Memuat pengaturan dari server…
        </p>
      ) : (
        <>
          <label className="a-label" htmlFor="kontak-wa" style={{ marginTop: 14 }}>
            Nomor WhatsApp Admin Sekolah
          </label>
          <input
            id="kontak-wa"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="a-input"
            placeholder="Contoh: 6281234567890"
            value={draf}
            onChange={(e) => setDraf(e.target.value)}
          />
          <p className="l-catatan">
            Isi dengan format internasional tanpa tanda + — awalan{" "}
            <strong>628</strong> diikuti nomor HP (boleh juga diketik 08…
            seperti biasa, akan diubah otomatis). Nomor ini menjadi tujuan
            tombol &quot;Hubungi WhatsApp Admin Sekolah&quot; di halaman
            Bantuan guru. Kosongkan lalu Simpan untuk menyembunyikan tombol
            itu dari guru.
          </p>

          {error && (
            <div className="a-error l-jarak-atas" role="alert">
              {error}
            </div>
          )}

          <div className="l-aksi-row">
            <button
              type="button"
              className="a-btn a-btn-hijau"
              onClick={() => void simpan()}
              disabled={!berubah || menyimpan}
            >
              {menyimpan ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default function KontakBantuanPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan
          judul="Kontak Bantuan"
          sub="Nomor WhatsApp tujuan tombol bantuan di aplikasi guru"
        />
        <div style={{ marginTop: 6 }}>
          <KartuKontakBantuan />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
