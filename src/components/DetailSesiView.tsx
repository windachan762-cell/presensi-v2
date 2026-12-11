"use client";

import type { ReactNode } from "react";
import DetailPresensi, { type DetailRow } from "./DetailPresensi";
import type { SesiPresensi } from "../lib/sesi";
import { tautanPeta, teksKoordinat } from "../lib/lokasi";
import {
  formatTanggalSesi,
  kodeSesi,
  labelStatusSesi,
} from "../lib/sesi-tampil";

/* Tampilan Detail Presensi dari SATU record sesi (store terpusat /
   contoh) — dipakai /detail, /detail-piket, /detail-ditolak.
   Isi mengikuti detail repo acuan: Rincian Sesi (jam presensi, ruang,
   materi), Rincian Piket, Rincian Verifikasi, blok Keterangan Gaji
   dari hasil beku, dan blok Alasan Penolakan ("Ditolak tanpa alasan
   tertulis." bila admin tidak menulis alasan). */

function BarisPolos({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="d-verify-row">
      <span className="d-verify-left">{label}</span>
      <span
        className={`d-verify-value wrap${valueClass ? ` ${valueClass}` : ""}`}
      >
        {value}
      </span>
    </div>
  );
}

function KartuBaris({
  judul,
  baris,
}: {
  judul: string;
  baris: Array<{ label: string; value: string; valueClass?: string }>;
}) {
  if (baris.length === 0) return null;
  return (
    <>
      <h2 className="d-section-title">{judul}</h2>
      <section className="d-verify-card">
        {baris.map((b) => (
          <BarisPolos key={b.label} {...b} />
        ))}
      </section>
    </>
  );
}

/* Lokasi perangkat saat presensi dikirim (dari KartuLokasi di form).
   Record tanpa lokasi (izin ditolak / contoh lama) ditampilkan jujur
   sebagai "Lokasi tidak tersedia". */
function BlokLokasi({ sesi }: { sesi: SesiPresensi }) {
  const lok = sesi.lokasi ?? null;
  return (
    <>
      <h2 className="d-section-title">Lokasi Presensi</h2>
      <section className="d-verify-card">
        {lok ? (
          <>
            <BarisPolos
              label="Alamat"
              value={lok.alamat ?? teksKoordinat(lok.lat, lok.lng)}
            />
            {lok.alamat && (
              <BarisPolos
                label="Koordinat"
                value={teksKoordinat(lok.lat, lok.lng)}
              />
            )}
            <BarisPolos
              label="Akurasi GPS"
              value={`±${Math.round(lok.akurasi)} meter`}
            />
            <div className="d-verify-row">
              <span className="d-verify-left">Peta</span>
              <a
                className="d-verify-value d-lokasi-link"
                href={tautanPeta(lok.lat, lok.lng)}
                target="_blank"
                rel="noreferrer"
              >
                Lihat di Peta
              </a>
            </div>
          </>
        ) : (
          <BarisPolos label="Lokasi" value="Lokasi tidak tersedia" />
        )}
      </section>
    </>
  );
}

function BlokTeks({
  judul,
  teks,
  merah,
}: {
  judul: string;
  teks: string;
  merah?: boolean;
}) {
  return (
    <>
      <h2 className="d-section-title">{judul}</h2>
      <section className="d-verify-card">
        <div className="d-verify-row">
          <span
            className={`d-verify-value wrap${merah ? " red" : ""}`}
            style={{ textAlign: "left", fontWeight: 600 }}
          >
            {teks}
          </span>
        </div>
      </section>
    </>
  );
}

export default function DetailSesiView({
  sesi,
  children,
}: {
  sesi: SesiPresensi;
  children?: ReactNode;
}) {
  const piket = sesi.jenis === "piket";
  const tanggalTeks = formatTanggalSesi(sesi.tanggal);
  const jamTeks = `${sesi.jamMulai} – ${sesi.jamSelesai} WIB`;
  const kelasTeks = [sesi.kelas, sesi.jenjang].filter(Boolean).join(" ");
  const alasan = (sesi.alasanTolak ?? "").trim();

  const variant =
    sesi.statusVerifikasi === "acc"
      ? "acc"
      : sesi.statusVerifikasi === "tolak"
        ? "reject"
        : "wait";

  /* --- Rincian Sesi (ala InfoCard repo) --- */
  const barisSesi: Array<{ label: string; value: string }> = [
    { label: "Jam Presensi", value: jamTeks },
    { label: "Status Sesi", value: labelStatusSesi(sesi) },
  ];
  if (sesi.ruang) barisSesi.push({ label: "Ruang", value: sesi.ruang });
  if (sesi.materi) barisSesi.push({ label: "Materi", value: sesi.materi });
  if (sesi.hasilBeku && sesi.hasilBeku.jpHangus > 0) {
    barisSesi.push({
      label: "JP Dijalankan",
      value: `${sesi.hasilBeku.jpDibayar} JP dari ${sesi.jpRencana} JP`,
    });
  }

  /* --- Rincian Piket (ala PiketInfo repo) --- */
  const barisPiket: Array<{ label: string; value: string }> = piket
    ? [
        { label: "Guru yang Digantikan", value: sesi.menggantikan ?? "—" },
        {
          label: "Mapel",
          value: [sesi.mapel, sesi.jenjang].filter(Boolean).join(" · "),
        },
        { label: "Guru Pengganti", value: sesi.guruNama },
        {
          label: "Jadwal Digantikan",
          value: `${jamTeks} · ${sesi.jpRencana} JP${kelasTeks ? ` · Kelas ${kelasTeks}` : ""}`,
        },
        { label: "Alasan Penggantian", value: sesi.alasanPiket ?? "—" },
      ]
    : [];

  /* --- Rincian Verifikasi --- */
  const rows: DetailRow[] = [];
  if (variant === "wait") {
    rows.push({ icon: "shield", label: "Status Verifikasi", value: "Menunggu" });
  } else {
    rows.push({
      icon: "shield",
      label: "Diverifikasi oleh",
      value: "Admin Sekolah",
    });
  }
  rows.push({
    icon: "clock",
    label: "Waktu Presensi",
    value: `${tanggalTeks} · ${sesi.jamMulai} WIB`,
  });
  if (variant === "acc") {
    rows.push({
      icon: "note",
      label: "Keterangan",
      value: sesi.hasilBeku
        ? `${sesi.hasilBeku.jpDibayar} JP dihitung ke Slip Honor`
        : "Presensi diterima Admin Sekolah",
      valueClass: "green",
    });
  } else if (variant === "wait") {
    rows.push({
      icon: "note",
      label: "Keterangan",
      value: "Menunggu verifikasi Admin Sekolah",
    });
  }

  return (
    <DetailPresensi
      variant={variant}
      code={kodeSesi(sesi)}
      title={
        piket ? `Piket: Menggantikan ${sesi.mapel}` : `Mengajar: ${sesi.mapel}`
      }
      sub={`${kelasTeks ? `Kelas ${kelasTeks} · ` : ""}${sesi.jpRencana} JP`}
      date={`${tanggalTeks} · ${sesi.jamMulai} WIB`}
      rows={rows}
      photoTitle={piket ? "Foto Bukti Piket" : "Foto Bukti Mengajar"}
      fotoId={sesi.fotoId}
      /* Tanpa foto lokal & tanpa fotoId: kosong jujur — JANGAN foto
         contoh, itu bukan foto unggahan guru ini. */
      photoSrc={sesi.fotoDataUrl ?? ""}
      photoAlt={piket ? "Foto bukti piket di kelas" : "Foto bukti mengajar di kelas"}
      photoDate={`${tanggalTeks} · ${sesi.jamMulai} WIB`}
      afterHero={
        <>
          <KartuBaris judul="Rincian Sesi" baris={barisSesi} />
          {piket && <KartuBaris judul="Rincian Piket" baris={barisPiket} />}
          <BlokLokasi sesi={sesi} />
        </>
      }
    >
      {sesi.hasilBeku && (
        <BlokTeks judul="Keterangan Gaji" teks={sesi.hasilBeku.keterangan} />
      )}
      {variant === "reject" && (
        <BlokTeks
          judul="Alasan Penolakan"
          teks={alasan || "Ditolak tanpa alasan tertulis."}
          merah={Boolean(alasan)}
        />
      )}
      {children}
    </DetailPresensi>
  );
}
