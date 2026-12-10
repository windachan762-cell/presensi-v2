import type { CSSProperties } from "react";
import "./loading-screen.css";
import { LogoLayarMuat } from "./LogoSekolah";

/**
 * Layar memuat bermerek untuk loading.tsx (akar app & segmen admin):
 * LOGO SEKOLAH dari setelan server (komponen klien LogoLayarMuat —
 * cermin lokal dulu, lalu GET publik tanpa sesi) + teks "Memuat…".
 * Selama logo belum termuat tampil penahan netral lingkaran kosong
 * seukuran logo — BUKAN ikon topi bawaan (perintah user 2026-12-10:
 * topi tidak boleh muncul sesaat saat loading).
 *
 * GAYA KRITIS SEBARIS: layar ini adalah permukaan PERTAMA yang dilukis
 * peramban saat muat dingin — sebelum berkas CSS eksternal (globals.css
 * yang besar + loading-screen.css) tiba. Karena itu ukuran & tata
 * letak dasar ditulis sebagai gaya sebaris yang nilainya PERSIS sama
 * dengan loading-screen.css; sesudah CSS termuat tampilannya tidak
 * berubah (animasi denyut/putar tetap dari berkas CSS).
 */
const gayaLayar: CSSProperties = {
  minHeight: "100dvh",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 18,
  padding: 24,
};

const gayaPutar: CSSProperties = {
  width: 26,
  height: 26,
  borderRadius: "50%",
  border: "3px solid rgba(10, 95, 69, 0.2)",
  borderTopColor: "#0a5f45",
  boxSizing: "border-box",
};

const gayaTeks: CSSProperties = {
  fontSize: 15,
  fontWeight: 700,
  color: "#0a5f45",
  letterSpacing: 0.2,
  margin: 0,
  fontFamily:
    "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
};

export default function LoadingScreen() {
  return (
    <div
      className="ls-layar"
      style={gayaLayar}
      role="status"
      aria-live="polite"
      aria-label="Memuat…"
    >
      <LogoLayarMuat />
      <div className="ls-putar" style={gayaPutar} aria-hidden="true" />
      <p className="ls-teks" style={gayaTeks}>
        Memuat…
      </p>
    </div>
  );
}
