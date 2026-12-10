"use client";

/* Batas galat global: kegagalan render apa pun tidak boleh lagi
   berakhir di layar putih "Application error" tanpa jalan keluar
   (kejadian 2026-12-11). Pengguna diberi jalan pemulihan yang
   jelas: muat ulang, atau kembali ke halaman masuk. Ini jaring
   pengaman terakhir — akar masalah tetap diperbaiki di logikanya.
   Exception persisnya dilaporkan ke server (terbatas, tanpa data
   pribadi) agar bisa didiagnosis; chunk basi sesudah deploy
   dimuat ulang otomatis sekali. */

import { useEffect } from "react";
import {
  apakahGalatChunk,
  laporkanErrorKlien,
  muatUlangSekaliUntukChunk,
} from "../lib/laporan-error-klien";

export default function GalatGlobal({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    laporkanErrorKlien(error);
    if (apakahGalatChunk(error)) {
      muatUlangSekaliUntukChunk();
    }
  }, [error]);
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "#eef6f1",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "420px",
          width: "100%",
          background: "#fff",
          borderRadius: "20px",
          padding: "28px 24px",
          textAlign: "center",
          boxShadow: "0 8px 32px rgba(10,95,69,.12)",
        }}
      >
        <h1 style={{ fontSize: "20px", color: "#0a5f45", margin: "0 0 8px" }}>
          Ada Kendala Teknis
        </h1>
        <p style={{ fontSize: "15px", color: "#444", lineHeight: 1.55, margin: "0 0 20px" }}>
          Halaman gagal dimuat. Data Anda aman di server. Coba muat ulang —
          bila masih gagal, kembali ke halaman masuk lalu coba lagi.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            display: "block",
            width: "100%",
            minHeight: "52px",
            border: "none",
            borderRadius: "14px",
            background: "#0a5f45",
            color: "#fff",
            fontSize: "16px",
            fontWeight: 700,
            cursor: "pointer",
            marginBottom: "12px",
          }}
        >
          Muat Ulang
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              reset();
            } catch {
              /* abaikan */
            }
            window.location.href = "/";
          }}
          style={{
            display: "block",
            width: "100%",
            minHeight: "52px",
            border: "2px solid #0a5f45",
            borderRadius: "14px",
            background: "#fff",
            color: "#0a5f45",
            fontSize: "16px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Ke Halaman Masuk
        </button>
      </div>
    </main>
  );
}
