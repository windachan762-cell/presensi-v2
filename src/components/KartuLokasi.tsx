"use client";

import { useEffect, useRef, useState } from "react";
import {
  cariAlamat,
  jarakMeter,
  teksKoordinat,
  urlPetaSematan,
  type LokasiPresensi,
} from "../lib/lokasi";
import "./kartu-lokasi.css";

/* Kartu "Lokasi Presensi" untuk form guru (/presensi & /piket):
   mengambil lokasi perangkat secara realtime (watchPosition),
   menampilkan pratinjau peta OpenStreetMap + alamat reverse-geocode,
   dan melaporkan titik terbaru ke induk lewat onBerubah. Lokasi tidak
   pernah menghalangi pengiriman — izin ditolak/perangkat tak mendukung
   menghasilkan onBerubah(null) dan catatan di kartu. */

function PinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21s-6.8-5.6-6.8-10.4a6.8 6.8 0 1 1 13.6 0C18.8 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.2" r="2.5" />
    </svg>
  );
}

type StatusLokasi = "mencari" | "terkunci" | "ditolak" | "tidak-tersedia";

const TEKS_STATUS: Record<StatusLokasi, string> = {
  mencari: "Mencari lokasi…",
  terkunci: "Lokasi terkunci",
  ditolak: "Izin lokasi ditolak",
  "tidak-tersedia": "Lokasi tidak tersedia",
};

export default function KartuLokasi({
  onBerubah,
}: {
  onBerubah?: (lokasi: LokasiPresensi | null) => void;
}) {
  const [status, setStatus] = useState<StatusLokasi>("mencari");
  const [titik, setTitik] = useState<LokasiPresensi | null>(null);
  const [alamatMemuat, setAlamatMemuat] = useState(false);
  /* Pusat peta yang sedang ditampilkan: src iframe HANYA diperbarui
     bila posisi berpindah > 75 m dari pusat terakhir (ambang yang sama
     dengan reverse-geocode) agar peta tidak berkedip/muat ulang pada
     setiap tick GPS kecil. */
  const [sumberPeta, setSumberPeta] = useState<string | null>(null);
  const pusatPetaRef = useRef<{ lat: number; lng: number } | null>(null);
  const callbackRef = useRef(onBerubah);
  callbackRef.current = onBerubah;
  /* Titik terakhir yang sudah dicarikan alamatnya — geocode ulang
     hanya bila guru berpindah cukup jauh (±75 m) agar hemat kuota. */
  const geocodeTerakhirRef = useRef<{ lat: number; lng: number } | null>(null);
  const geocodeBerjalanRef = useRef(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("tidak-tersedia");
      callbackRef.current?.(null);
      return;
    }
    let aktif = true;

    const tanganiPosisi = (pos: GeolocationPosition) => {
      if (!aktif) return;
      const { latitude: lat, longitude: lng, accuracy } = pos.coords;
      const dasar: LokasiPresensi = {
        lat,
        lng,
        akurasi: Math.max(0, Math.round(accuracy || 0)),
        pada: new Date(pos.timestamp || Date.now()).toISOString(),
      };
      setStatus("terkunci");
      setTitik((lama) => {
        const gabung =
          lama && jarakMeter(lama, dasar) < 5
            ? { ...dasar, alamat: lama.alamat }
            : dasar;
        callbackRef.current?.(gabung);
        return gabung;
      });

      const pusat = pusatPetaRef.current;
      if (!pusat || jarakMeter(pusat, dasar) > 75) {
        pusatPetaRef.current = { lat, lng };
        setSumberPeta(urlPetaSematan(lat, lng));
      }

      const terakhir = geocodeTerakhirRef.current;
      if (
        !geocodeBerjalanRef.current &&
        (!terakhir || jarakMeter(terakhir, dasar) > 75)
      ) {
        geocodeBerjalanRef.current = true;
        geocodeTerakhirRef.current = { lat, lng };
        setAlamatMemuat(true);
        void cariAlamat(lat, lng).then((alamat) => {
          geocodeBerjalanRef.current = false;
          if (!aktif) return;
          setAlamatMemuat(false);
          if (!alamat) return;
          setTitik((lama) => {
            if (!lama) return lama;
            const gabung = { ...lama, alamat };
            callbackRef.current?.(gabung);
            return gabung;
          });
        });
      }
    };

    const tanganiGalat = (err: GeolocationPositionError) => {
      if (!aktif) return;
      if (err.code === err.PERMISSION_DENIED) {
        setStatus("ditolak");
        setTitik(null);
        callbackRef.current?.(null);
      }
      /* Galat sesaat (sinyal/timeout) tidak mengubah status: watch
         tetap berjalan dan titik terakhir dipertahankan. */
    };

    const idWatch = navigator.geolocation.watchPosition(
      tanganiPosisi,
      tanganiGalat,
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
    return () => {
      aktif = false;
      navigator.geolocation.clearWatch(idWatch);
    };
  }, []);

  return (
    <section className="p-card" aria-label="Lokasi presensi">
      <div className="kl-head">
        <h2 className="kl-title">
          <PinIcon />
          Lokasi Presensi
        </h2>
        <span
          className={`kl-status${
            status === "terkunci"
              ? " kl-status-ok"
              : status === "ditolak" || status === "tidak-tersedia"
                ? " kl-status-gagal"
                : ""
          }`}
          role="status"
        >
          {TEKS_STATUS[status]}
        </span>
      </div>

      {titik ? (
        <>
          <div className="kl-peta-bungkus">
            <iframe
              className="kl-peta"
              title={`Peta lokasi presensi pada koordinat ${teksKoordinat(titik.lat, titik.lng)}`}
              src={sumberPeta ?? urlPetaSematan(titik.lat, titik.lng)}
              loading="lazy"
            />
          </div>
          <p className="kl-alamat">
            {titik.alamat ??
              (alamatMemuat
                ? "Mengambil alamat lokasi…"
                : "Alamat tidak ditemukan — koordinat tersimpan.")}
          </p>
          <p className="kl-koordinat">
            Koordinat: {teksKoordinat(titik.lat, titik.lng)} · Akurasi: ±
            {titik.akurasi} meter
          </p>
          <p className="kl-catatan">
            Lokasi diperbarui otomatis mengikuti posisi perangkat dan ikut
            tersimpan pada catatan presensi untuk diperiksa Admin Sekolah.
          </p>
        </>
      ) : (
        <p className="kl-catatan">
          {status === "ditolak"
            ? "Izin lokasi ditolak. Presensi tetap dapat dikirim — catatan akan ditandai Lokasi tidak tersedia. Aktifkan izin lokasi di pengaturan peramban bila ingin lokasi ikut tercatat."
            : status === "tidak-tersedia"
              ? "Perangkat atau peramban ini tidak mendukung lokasi. Presensi tetap dapat dikirim — catatan akan ditandai Lokasi tidak tersedia."
              : "Sedang mencari lokasi perangkat… Pastikan GPS aktif dan izinkan akses lokasi bila peramban memintanya."}
        </p>
      )}
    </section>
  );
}
