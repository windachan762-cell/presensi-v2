"use client";
import { namaTampil } from "../lib/nama-gelar";

import "./riwayat-login.css";
import { useEffect, useRef, useState } from "react";
import {
  formatWaktuWib,
  kunciEntriRiwayat,
  tentukanEntriAktif,
  waktuLogin,
  type EntriRiwayatLogin,
} from "../lib/riwayat-login";
import { bacaSesiLogin, type SesiLogin } from "../lib/sesi-login";
import { tautanPeta, teksKoordinat } from "../lib/lokasi";
import { urlSematanPeta, type ProviderPeta } from "../lib/sumber-peta";
import { useProviderPeta } from "./SumberPeta";
import AvatarGuru from "./AvatarGuru";

/**
 * Daftar RIWAYAT LOGIN — tampilan menyamai web V1: avatar inisial,
 * nama tebal + lencana status sesi ("Aktif" hijau untuk sesi yang
 * sedang dipakai di perangkat ini, "Tidak Aktif" redup untuk sesi
 * lama / sesi akun lain), nama perangkat semibold + pil jenis
 * perangkat + penanda "via Aplikasi" untuk WebView APK, baris
 * "{peramban} · {os}", lalu IP utuh (mono, boleh membungkus) ·
 * waktu login bersahabat WIB · kota lokasi bila ada. Hanya login
 * BERHASIL yang tercatat (semantik V1). Status aktif dinilai dari
 * sesi berjalan pada perangkat/peramban ini saja (tentukanEntriAktif
 * di lib riwayat-login: jalur id sesi + jalur warisan cap waktu).
 *
 * Setiap baris dapat diketuk (target ≥48px) untuk membuka modal
 * DETAIL RIWAYAT LOGIN: label:nilai lengkap termasuk koordinat,
 * akurasi, waktu lengkap WIB, dan peta mini yang menghormati
 * setelan sumber peta Admin Sekolah (Google/OSM). Lokasi hanya ada
 * bila izin lokasi sudah diberikan di perangkat itu; entri lama
 * (sebelum tangkapan lokasi) menampilkan "—".
 */

function inisialNama(nama: string | null | undefined): string {
  const bersih = (nama ?? "").trim();
  if (!bersih) return "?";
  const kata = bersih.split(/\s+/).filter(Boolean);
  const huruf = (kata[0]?.[0] ?? "") + (kata.length > 1 ? kata[kata.length - 1][0] : "");
  return huruf.toUpperCase() || "?";
}

/** Kota singkat dari alamat ringkas "Kelurahan, Kota, Provinsi". */
function kotaSingkat(alamat: string): string {
  const bagian = alamat
    .split(",")
    .map((b) => b.trim())
    .filter(Boolean);
  if (bagian.length >= 2) return bagian.slice(0, 2).join(", ");
  return bagian[0] ?? "";
}

function PinIcon() {
  return (
    <svg
      className="rl-pin"
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21s-6.8-5.6-6.8-10.4a6.8 6.8 0 1 1 13.6 0C18.8 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.2" r="2.5" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}

function BarisDetail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rl-detail-baris">
      <span className="rl-detail-label">{label}</span>
      <span className="rl-detail-nilai">{children}</span>
    </div>
  );
}

/* ---------- Modal detail satu entri ---------- */

function DetailRiwayatLogin({
  entri,
  aktif,
  onTutup,
}: {
  entri: EntriRiwayatLogin;
  aktif: boolean;
  onTutup: () => void;
}) {
  const info = entri.info;
  const lokasi = entri.lokasi ?? null;
  /* Entri warisan = dicatat sebelum skema tangkapan baru (tanpa
     sumberPerangkat): lokasi memang tidak pernah ditangkap → "—".
     Entri baru tanpa lokasi berarti izin lokasi belum diberikan. */
  const warisan = entri.sumberPerangkat === undefined;

  const provider = useProviderPeta();
  /* Cadangan otomatis sematan Google → OSM, pola KartuLokasi:
     iframe yang tidak selesai dimuat dalam ±6 detik diganti OSM. */
  const [pakaiCadangan, setPakaiCadangan] = useState(false);
  const googleTermuatRef = useRef(false);
  const providerEfektif: ProviderPeta =
    provider === "google" && !pakaiCadangan ? "google" : "osm";
  const srcPeta = lokasi
    ? urlSematanPeta(providerEfektif, lokasi.lat, lokasi.lng)
    : null;

  useEffect(() => {
    setPakaiCadangan(false);
    googleTermuatRef.current = false;
  }, [provider, entri]);

  useEffect(() => {
    if (providerEfektif !== "google" || !srcPeta) return;
    googleTermuatRef.current = false;
    const t = window.setTimeout(() => {
      if (!googleTermuatRef.current) setPakaiCadangan(true);
    }, 6000);
    return () => window.clearTimeout(t);
  }, [providerEfektif, srcPeta]);

  /* Tutup dengan tombol Escape, seperti modal lain. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onTutup();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onTutup]);

  return (
    <div
      className="s-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Detail riwayat login"
      onClick={onTutup}
    >
      <div className="s-modal rl-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="s-modal-x"
          aria-label="Tutup detail riwayat login"
          onClick={onTutup}
        >
          <CrossIcon />
        </button>
        <h2 className="rl-detail-judul">Detail Riwayat Login</h2>
        <p className="rl-detail-subjudul">
          {info.namaPerangkat}
          {aktif ? " · sesi yang sedang berjalan" : ""}
        </p>

        <div className="rl-detail-grid">
          <BarisDetail label="Status Sesi">
            <span
              className={`rl-pill ${aktif ? "rl-pill-aktif" : "rl-pill-nonaktif"}`}
            >
              {aktif ? "Aktif" : "Tidak Aktif"}
            </span>
          </BarisDetail>
          <BarisDetail label="Akun">
            {entri.nama || "—"}
            {entri.email && (
              <span className="rl-detail-kecil">{entri.email}</span>
            )}
          </BarisDetail>
          <BarisDetail label="Perangkat">{info.namaPerangkat}</BarisDetail>
          <BarisDetail label="Jenis">
            {info.jenisPerangkat ?? "—"}
          </BarisDetail>
          <BarisDetail label="Sistem">{info.os || "—"}</BarisDetail>
          <BarisDetail label={info.viaAplikasi ? "Aplikasi" : "Peramban"}>
            {info.peramban || "—"}
          </BarisDetail>
          <BarisDetail label="Alamat IP">
            <span className="rl-mono">{entri.ip || "—"}</span>
          </BarisDetail>
          <BarisDetail label="Waktu Masuk">
            {formatWaktuWib(entri.pada)}
          </BarisDetail>
          <BarisDetail label="Lokasi">
            {lokasi ? (
              <>
                {teksKoordinat(lokasi.lat, lokasi.lng)}
                {lokasi.akurasi > 0 ? ` · ±${lokasi.akurasi} m` : ""}
                {lokasi.alamat && (
                  <span className="rl-detail-kecil">{lokasi.alamat}</span>
                )}
              </>
            ) : warisan ? (
              "—"
            ) : (
              "Lokasi tidak dibagikan"
            )}
          </BarisDetail>
        </div>

        {lokasi && srcPeta && (
          <>
            <div className="rl-peta-bungkus">
              <iframe
                className="rl-peta"
                title={`Peta lokasi login pada koordinat ${teksKoordinat(lokasi.lat, lokasi.lng)}`}
                src={srcPeta}
                loading="lazy"
                onLoad={() => {
                  googleTermuatRef.current = true;
                }}
              />
            </div>
            {pakaiCadangan && provider === "google" && (
              <p className="rl-peta-catatan">
                Peta cadangan — sematan Google Maps tidak berhasil dimuat,
                menampilkan OpenStreetMap.
              </p>
            )}
            <a
              className="rl-lihat-peta"
              href={tautanPeta(lokasi.lat, lokasi.lng)}
              target="_blank"
              rel="noreferrer"
            >
              Lihat di Peta
            </a>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Daftar baris ---------- */

export default function RiwayatLogin({
  entri,
  teksKosong = "Belum ada riwayat login tercatat.",
}: {
  entri: EntriRiwayatLogin[];
  teksKosong?: string;
}) {
  /* Sesi berjalan dibaca sesudah mount (penyimpanan peramban) untuk
     menilai status Aktif tiap entri — id sesi dicocokkan, entri
     warisan tanpa id dinilai dari cap waktu + akun yang sama. */
  const [sesiBerjalan, setSesiBerjalan] = useState<SesiLogin | null>(null);
  const [terpilih, setTerpilih] = useState<EntriRiwayatLogin | null>(null);
  useEffect(() => {
    setSesiBerjalan(bacaSesiLogin());
  }, [entri]);

  const aktifSet = tentukanEntriAktif(entri, sesiBerjalan);
  const terpilihAktif = terpilih
    ? aktifSet.has(kunciEntriRiwayat(terpilih))
    : false;

  if (entri.length === 0) {
    return <p className="rl-kosong">{teksKosong}</p>;
  }
  return (
    <div className="rl-list">
      {entri.map((e, i) => {
        const info = e.info;
        const metaPeramban = [info.peramban, info.os]
          .filter(Boolean)
          .join(" · ");
        const aktif = aktifSet.has(kunciEntriRiwayat(e));
        const kota = e.lokasi?.alamat ? kotaSingkat(e.lokasi.alamat) : "";
        return (
          <button
            type="button"
            className="rl-row rl-row-btn"
            key={`${e.idSesi || e.pada}-${i}`}
            onClick={() => setTerpilih(e)}
            aria-label={`Detail login ${e.nama || ""} ${waktuLogin(e.pada)}`}
          >
            <AvatarGuru
              email={e.email}
              inisial={inisialNama(e.nama)}
              nama={e.nama || ""}
              kelas="rl-avatar"
            />
            <span className="rl-teks">
              <span className="rl-baris-nama">
                <span className="rl-nama">{namaTampil(e.nama) || "—"}</span>
                <span
                  className={`rl-pill ${aktif ? "rl-pill-aktif" : "rl-pill-nonaktif"}`}
                >
                  {aktif ? "Aktif" : "Tidak Aktif"}
                </span>
              </span>
              <span className="rl-baris-perangkat">
                <span className="rl-perangkat">{info.namaPerangkat}</span>
                {info.jenisPerangkat && (
                  <span className="rl-jenis">{info.jenisPerangkat}</span>
                )}
                {info.viaAplikasi && (
                  <span className="rl-via">via Aplikasi</span>
                )}
              </span>
              {metaPeramban && <span className="rl-sub">{metaPeramban}</span>}
              <span className="rl-sub rl-mono">
                {e.ip || "—"} · {waktuLogin(e.pada)}
              </span>
              {kota && (
                <span className="rl-sub rl-kota">
                  <PinIcon />
                  {kota}
                </span>
              )}
            </span>
            <span className="rl-buka" aria-hidden="true">
              ›
            </span>
          </button>
        );
      })}
      {terpilih && (
        <DetailRiwayatLogin
          entri={terpilih}
          aktif={terpilihAktif}
          onTutup={() => setTerpilih(null)}
        />
      )}
    </div>
  );
}
