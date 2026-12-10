import type { CSSProperties } from "react";

/**
 * GERBANG LAYAR MUAT — perbaikan FOUC muat dingin (2026-12-10).
 *
 * Overlay bermerek yang dirender server sebagai elemen PERTAMA
 * <body>, dengan gaya sepenuhnya SEBARIS (tidak menunggu berkas CSS
 * apa pun): pada cat pertama pengguna melihat layar muat bermerek —
 * bukan halaman polos tanpa gaya — sementara globals.css (~94 KB)
 * masih dalam perjalanan. Tampilannya SENGAJA persis LoadingScreen
 * (loading.tsx) di atas latar yang sama dengan body, jadi tidak ada
 * kedip dobel: gerbang terangkat → di bawahnya layar muat/ halaman
 * yang sudah bergaya (CSS kritis sebaris menata cangkang awal).
 *
 * Pengangkatan: skrip sebaris kecil mengangkat gerbang pada window
 * load (transisi opacity 250 ms ease-out, lalu elemen dibuang),
 * dengan batas aman 2,8 detik; bila JS mati, animasi CSS murni
 * (#gerbang-muat di css-kritis.ts) menyembunyikannya pada 4 detik.
 * Gerbang tidak pernah mengunci halaman lebih lama dari itu.
 */

const gayaGerbang: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 2000,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 18,
  padding: 24,
  background:
    "radial-gradient(120% 55% at 88% 0%, rgba(206, 238, 226, 0.85) 0%, rgba(206, 238, 226, 0) 55%), radial-gradient(75% 45% at 0% 100%, rgba(247, 240, 224, 0.8) 0%, rgba(247, 240, 224, 0) 55%), linear-gradient(180deg, #f4f8f6 0%, #f7f8f6 100%)",
  transition: "opacity 250ms ease-out",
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
  animation: "ls-putar 750ms linear infinite",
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

const SKRIP_ANGKAT = `(function(){var g=document.getElementById("gerbang-muat");if(!g)return;var sudah=false;function angkat(){if(sudah)return;sudah=true;g.style.opacity="0";g.style.pointerEvents="none";setTimeout(function(){if(g.parentNode)g.parentNode.removeChild(g)},320)}if(document.readyState==="complete"){setTimeout(angkat,60)}else{window.addEventListener("load",function(){setTimeout(angkat,60)})}setTimeout(angkat,2800)})();`;

export default function GerbangMuat() {
  return (
    <>
      <div
        id="gerbang-muat"
        style={gayaGerbang}
        role="status"
        aria-live="polite"
        aria-label="Memuat…"
      >
        <div style={gayaLogo} aria-hidden="true">
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="#ffffff"
            aria-hidden="true"
          >
            <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
            <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
            <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
          </svg>
        </div>
        <div style={gayaPutar} aria-hidden="true" />
        <p style={gayaTeks}>Memuat…</p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKRIP_ANGKAT }} />
    </>
  );
}
