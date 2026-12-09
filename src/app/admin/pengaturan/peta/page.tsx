"use client";

import { useEffect, useState } from "react";
import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan } from "../bagian";
import { mintaPopupHasil } from "../../../../lib/popup-hasil";
import {
  ambilSumberPetaPublik,
  bacaSumberPetaCermin,
  simpanSumberPetaKeServer,
  type ProviderPeta,
} from "../../../../lib/sumber-peta";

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

const PILIHAN: {
  nilai: ProviderPeta;
  judul: string;
  keterangan: string;
}[] = [
  {
    nilai: "google",
    judul: "Google Maps (bawaan)",
    keterangan:
      "Sematan tanpa kunci API. Bila gagal dimuat, otomatis cadangan ke OpenStreetMap.",
  },
  {
    nilai: "osm",
    judul: "OpenStreetMap",
    keterangan: "Sematan terbuka tanpa kunci.",
  },
];

function KartuSumberPeta() {
  const [tersimpan, setTersimpan] = useState<ProviderPeta | null>(null);
  const [draf, setDraf] = useState<ProviderPeta>("google");
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [tanda, setTanda] = useState(false);

  useEffect(() => {
    const awal = bacaSumberPetaCermin();
    setTersimpan(awal);
    setDraf(awal);
    /* Segarkan dari server: nilai server yang menang. */
    void ambilSumberPetaPublik()
      .then((provider) => {
        setTersimpan(provider);
        setDraf(provider);
      })
      .finally(() => setMemuat(false));
  }, []);

  const berubah = tersimpan !== null && draf !== tersimpan;

  async function simpan() {
    if (!berubah || menyimpan) return;
    setMenyimpan(true);
    setError("");
    try {
      const hasil = await simpanSumberPetaKeServer(draf);
      setTersimpan(hasil);
      setDraf(hasil);
      tandaiTersimpan(setTanda);
      mintaPopupHasil({
        sukses: true,
        judul: "Sumber Peta Tersimpan",
        pesan: `Kartu lokasi kini memakai ${hasil === "osm" ? "OpenStreetMap" : "Google Maps"}.`,
      });
    } catch (e) {
      const pesan =
        e instanceof Error ? e.message : "Gagal menyimpan sumber peta.";
      setError(pesan);
      mintaPopupHasil({
        sukses: false,
        judul: "Sumber Peta Gagal Disimpan",
        pesan,
      });
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Sumber Peta Kartu Lokasi</h2>

      <div
        className="l-jarak-atas"
        style={{ display: "flex", alignItems: "center", gap: 10 }}
      >
        <span className="a-pill a-pill-mint">
          {tersimpan === "osm" ? "OpenStreetMap" : "Google Maps"}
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
          <div
            role="radiogroup"
            aria-label="Sumber peta"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              marginTop: 14,
            }}
          >
            {PILIHAN.map((p) => {
              const dipilih = draf === p.nilai;
              return (
                <button
                  key={p.nilai}
                  type="button"
                  role="radio"
                  aria-checked={dipilih}
                  onClick={() => setDraf(p.nilai)}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    width: "100%",
                    minHeight: 48,
                    padding: "13px 14px",
                    borderRadius: 14,
                    border: dipilih
                      ? "1.5px solid #0d6e5c"
                      : "1.5px solid #d8e2dd",
                    background: dipilih ? "#eef7f3" : "#fff",
                    cursor: "pointer",
                    font: "inherit",
                    textAlign: "left",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "none",
                      width: 20,
                      height: 20,
                      marginTop: 1,
                      borderRadius: "50%",
                      border: dipilih
                        ? "2px solid #0d6e5c"
                        : "2px solid #9db3aa",
                      background: "#fff",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {dipilih && (
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: "#0d6e5c",
                        }}
                      />
                    )}
                  </span>
                  <span>
                    <span
                      style={{
                        display: "block",
                        fontWeight: 700,
                        color: "#14201c",
                        fontSize: "clamp(14px, 4vw, 15.5px)",
                      }}
                    >
                      {p.judul}
                    </span>
                    <span
                      style={{
                        display: "block",
                        marginTop: 3,
                        color: "#5b6b66",
                        fontSize: "clamp(13px, 3.7vw, 14px)",
                        lineHeight: 1.5,
                      }}
                    >
                      {p.keterangan}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <p className="l-catatan">
            Pilihan ini berlaku untuk kartu lokasi di halaman Presensi
            &amp; Piket semua pengguna. Keduanya adalah sematan peta
            tanpa kunci API; yang berubah hanya penyedia petanya.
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
              onClick={simpan}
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

export default function PetaPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan
          judul="Peta Lokasi"
          sub="Sumber peta pada kartu lokasi Presensi & Piket"
        />
        <div style={{ marginTop: 6 }}>
          <KartuSumberPeta />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
