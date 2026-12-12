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
 * ikon topi bawaan (perintah user 2026-12-10). Jalur utamanya kini
 * elemen <img src="/api/db/logo-sekolah/img"> yang DIRENDER SERVER
 * di dalam penahan: peramban memuat bytes gambarnya paralel sejak
 * cat pertama, TANPA menunggu JS/fetch JSON — jadi pada muat dingin
 * APK (cache web & cermin localStorage kosong setiap cold start)
 * foto logo tetap muncul di layar muat sebelum gerbang terangkat.
 * Skrip sebaris kecil hanya MENUKAR src ke data URL cermin
 * localStorage bila ada (lebih instan di peramban biasa) dan
 * menyembunyikan <img> bila endpoint menjawab 404 (logo belum
 * diatur) — penahan netral lingkaran kosong tetap tampil di
 * belakangnya dalam semua keadaan. Ikon topi TIDAK pernah muncul
 * di layar muat.
 *
 * UKURAN CAIR: wadah logo memakai clamp() mengikuti lebar viewport
 * (membesar di layar lebar, mengecil di HP sempit), persegi, gambar
 * contain dalam masker lingkaran — proporsional di perangkat apa
 * pun (perintah user 2026-12-10: "logo bisa membesar dan mengecil
 * mengikuti perangkat yg di buka").
 *
 * Pengangkatan: skrip sebaris mengangkat gerbang begitu dokumen
 * terurai dan seluruh stylesheet terbukti termuat (transisi
 * opacity 250 ms ease-out, lalu elemen dibuang + <style> penekan
 * ditanam agar node ciptaan ulang hidrasi tidak tampil lagi),
 * dengan batas aman 4 detik; bila JS mati, animasi CSS
 * murni (#gerbang-muat di css-kritis.ts) menyembunyikannya pada
 * 4 detik. Gerbang tidak pernah mengunci halaman lebih lama.
 */

/* Ukuran cair layar muat — WAJIB sama dengan .ls-logo-wadah di
   loading-screen.css & css-kritis.ts agar gerbang → LoadingScreen
   tidak meloncat ukuran. */
const UKURAN_LOGO_MUAT = "clamp(60px, 12vw, 140px)";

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

/* Penahan netral: lingkaran KOSONG seukuran logo (cair). Gambar
   logo (bila diatur) menutupinya penuh; cincin penahan dihilangkan
   skrip sesudah gambar terbukti termuat. */
const gayaPenahanLogo: CSSProperties = {
  width: UKURAN_LOGO_MUAT,
  height: UKURAN_LOGO_MUAT,
  borderRadius: "50%",
  border: "2px solid rgba(10, 95, 69, 0.22)",
  boxSizing: "border-box",
  position: "relative",
  flex: "none",
};

/* Gambar logo gerbang: memenuhi penahan, pas bulat, contain
   (proporsional), mulai tak terlihat lalu tampil halus sesudah
   onload membuktikan bytes-nya tiba (bukan ikon rusak). */
const gayaImgLogo: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  borderRadius: "50%",
  objectFit: "contain",
  display: "block",
  opacity: 0,
  transition: "opacity 150ms ease-out",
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

/* Pengangkatan gerbang. Sesudah pudar, selain membuang node, skrip
   menanam <style> penekan #gerbang-muat di <head>: bila hidrasi
   React sempat menciptakan ulang node gerbang (balapan muat sangat
   cepat — teramati saat endpoint logo 404 dan load mendahului
   hidrasi), node ciptaan ulang itu langsung tak terlihat dan tidak
   menahan halaman sampai animasi CSS 4 dtk. Gerbang memang tidak
   pernah tampil sah dua kali, jadi penekanan permanen ini aman. */
/* Pengangkatan gerbang (diperbaiki 2026-12-12, laporan kilatan
   FOUC masih terjadi): dulu gerbang terangkat pada window load
   dengan batas paksa 2,8 detik — di jaringan lambat batas itu
   tercapai SEBELUM berkas CSS tiba, sehingga halaman tanpa gaya
   sempat terlihat; sebaliknya window load juga menunggu gambar
   logo sehingga gerbang bisa menahan terlalu lama. Sekarang
   gerbang terangkat tepat saat dokumen terurai DAN seluruh
   stylesheet <link> terbukti termuat (link.sheet terisi) — tidak
   menunggu gambar/JS — dengan batas aman 4 detik agar tidak
   pernah mengunci halaman. */
const SKRIP_ANGKAT = `(function(){var g=document.getElementById("gerbang-muat");if(!g)return;var sudah=false;function angkat(){if(sudah)return;sudah=true;g.style.opacity="0";g.style.pointerEvents="none";setTimeout(function(){var st=document.createElement("style");st.textContent="#gerbang-muat{display:none!important}";document.head.appendChild(st);var gg=document.getElementById("gerbang-muat");if(gg&&gg.parentNode)gg.parentNode.removeChild(gg)},320)}function cssSiap(){var l=document.querySelectorAll('link[rel="stylesheet"]');for(var i=0;i<l.length;i++){if(!l[i].sheet)return false}return true}function periksa(){if(document.readyState!=="loading"&&cssSiap()){setTimeout(angkat,40)}else{setTimeout(periksa,50)}}periksa();setTimeout(angkat,4000)})();`;

/* Logo gerbang: <img> endpoint sudah dirender server & sedang
   dimuat peramban. Skrip ini hanya: (1) memasang penangan
   load/error — termuat → tampilkan + hilangkan cincin penahan;
   gagal (404 logo belum diatur) → buang <img>, penahan tetap;
   (2) menukar src ke data URL cermin localStorage bila ada
   (instan, tanpa jaringan). Kegagalan apa pun membiarkan penahan
   netral tampil — tidak ada ikon topi dalam keadaan apa pun. */
const SKRIP_LOGO = `(function(){try{var wadah=document.getElementById("gerbang-logo");var im=document.getElementById("gerbang-logo-img");if(!wadah||!im)return;function tampil(){wadah.style.border="none";im.style.opacity="1"}function buang(){if(im.parentNode)im.parentNode.removeChild(im)}im.addEventListener("load",function(){if(im.naturalWidth>0)tampil();else buang()});im.addEventListener("error",buang);var cermin=null;try{cermin=window.localStorage.getItem("presensi-v2:logo-sekolah")}catch(e){}if(cermin&&cermin.indexOf("data:image/")===0&&cermin.length<=300000){im.src=cermin}else if(im.complete){if(im.naturalWidth>0)tampil();else buang()}}catch(e){}})();`;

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
        <div id="gerbang-logo" style={gayaPenahanLogo} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            id="gerbang-logo-img"
            src="/api/db/logo-sekolah/img"
            alt=""
            style={gayaImgLogo}
          />
        </div>
        <div style={gayaPutar} aria-hidden="true" />
        <p style={gayaTeks}>Memuat…</p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKRIP_LOGO }} />
      <script dangerouslySetInnerHTML={{ __html: SKRIP_ANGKAT }} />
    </>
  );
}
