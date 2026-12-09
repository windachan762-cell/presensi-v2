import type { CSSProperties } from "react";
import "./loading-screen.css";

/**
 * Layar memuat bermerek untuk loading.tsx (akar app & segmen admin):
 * logo topi wisuda berdenyut halus + teks "Memuat…".
 *
 * GAYA KRITIS SEBARIS: layar ini adalah permukaan PERTAMA yang dilukis
 * peramban saat muat dingin — sebelum berkas CSS eksternal (globals.css
 * yang besar + loading-screen.css) tiba. Tanpa gaya sebaris, <svg> logo
 * tanpa atribut width/height akan dilukis pada ukuran bawaan elemen SVG
 * (sepanjang wadahnya) — kilatan ikon raksasa sesaat. Karena itu ukuran
 * & tata letak dasar ditulis sebagai atribut/gaya sebaris yang nilainya
 * PERSIS sama dengan loading-screen.css; sesudah CSS termuat tampilannya
 * tidak berubah (animasi denyut/putar tetap dari berkas CSS).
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

const gayaLogo: CSSProperties = {
  width: 76,
  height: 76,
  borderRadius: 20,
  background: "linear-gradient(150deg, #0d7354 0%, #0a5f45 100%)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxShadow: "0 18px 32px rgba(10, 95, 69, 0.26)",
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
      <div className="ls-logo" style={gayaLogo} aria-hidden="true">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true">
          <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
          <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
          <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
        </svg>
      </div>
      <div className="ls-putar" style={gayaPutar} aria-hidden="true" />
      <p className="ls-teks" style={gayaTeks}>
        Memuat…
      </p>
    </div>
  );
}
