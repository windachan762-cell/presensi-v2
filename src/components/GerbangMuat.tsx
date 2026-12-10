import type { CSSProperties } from "react";

/**
 * GERBANG LAYAR MUAT — perbaikan FOUC muat dingin (2026-12-10).
 *
 * Overlay bermerek yang dirender server sebagai elemen PERTAMA
 * <body>, dengan gaya sepenuhnya SEBARIS (tidak menunggu berkas CSS
 * apa pun): pada cat pertama pengguna melihat layar muat bermerek —
 * bukan halaman polos tanpa gaya — sementara globals.css (~94 KB)
 * masih dalam perjalanan. Tampilannya SENGAJA sama dengan
 * LoadingScreen (loading.tsx) di atas latar yang sama dengan body,
 * jadi tidak ada kedip dobel: gerbang terangkat → di bawahnya layar
 * muat/ halaman yang sudah bergaya (CSS kritis sebaris menata
 * cangkang awal).
 *
 * LOGO: gerbang menampilkan LOGO SEKOLAH dari setelan server, bukan
 * ikon topi bawaan (perintah user 2026-12-10). Karena gerbang adalah
 * cat pertama pra-hidrasi, skrip sebaris kecil memasang logo dari
 * cermin localStorage perangkat secepatnya; bila cermin kosong ia
 * mengambil GET publik /api/db/logo-sekolah (tanpa sesi) dan
 * memasangnya bila jawaban tiba sebelum gerbang terangkat, sambil
 * menulis cermin untuk kunjungan berikut. Selama logo belum ada,
 * yang tampil adalah PENAHAN NETRAL: lingkaran kosong seukuran
 * logo (76×76) — ikon topi tidak pernah muncul di layar muat.
 *
 * Pengangkatan: skrip sebaris mengangkat gerbang pada window load
 * (transisi opacity 250 ms ease-out, lalu elemen dibuang), dengan
 * batas aman 2,8 detik; bila JS mati, animasi CSS murni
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

/* Penahan netral: lingkaran KOSONG seukuran logo. Bila skrip logo
   menemukan logo sekolah, gambar (bulat, contain, tanpa latar)
   dipasang di dalamnya dan cincin penahan dihilangkan. */
const gayaPenahanLogo: CSSProperties = {
  width: 76,
  height: 76,
  borderRadius: "50%",
  border: "2px solid rgba(10, 95, 69, 0.22)",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flex: "none",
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

/* Logo sekolah untuk gerbang: cermin perangkat dulu (seketika),
   GET publik kemudian (bila cermin kosong). Semua dibungkus
   try/catch — kegagalan apa pun membiarkan penahan netral tampil. */
const SKRIP_LOGO = `(function(){try{var wadah=document.getElementById("gerbang-logo");if(!wadah)return;var kunci="presensi-v2:logo-sekolah";function pasang(src){if(!src||src.indexOf("data:image/")!==0||src.length>300000)return;wadah.style.border="none";wadah.innerHTML="";var im=document.createElement("img");im.src=src;im.alt="";im.setAttribute("aria-hidden","true");im.style.cssText="width:76px;height:76px;border-radius:50%;object-fit:contain;display:block";wadah.appendChild(im)}var cermin=null;try{cermin=window.localStorage.getItem(kunci)}catch(e){}if(cermin){pasang(cermin);return}if(window.fetch){fetch("/api/db/logo-sekolah",{cache:"no-store"}).then(function(r){return r&&r.ok?r.json():null}).then(function(d){if(d&&typeof d.logo==="string"){try{window.localStorage.setItem(kunci,d.logo)}catch(e){}pasang(d.logo)}}).catch(function(){})}}catch(e){}})();`;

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
        <div id="gerbang-logo" style={gayaPenahanLogo} aria-hidden="true" />
        <div style={gayaPutar} aria-hidden="true" />
        <p style={gayaTeks}>Memuat…</p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKRIP_LOGO }} />
      <script dangerouslySetInnerHTML={{ __html: SKRIP_ANGKAT }} />
    </>
  );
}
