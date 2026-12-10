"use client";

/* Logo sekolah dari setelan server (lib/logo-sekolah) untuk semua
   permukaan bermerek: kotak logo halaman masuk, kotak merek kepala
   halaman guru (b-brand-box), kotak logo kepala admin (a-logo), dan
   ikon judul halaman presensi/jadwal. Bila admin belum pernah
   mengatur logo, komponen menampilkan anaknya (ikon topi wisuda
   bawaan) — ikon itu cadangan, BUKAN logo yang tertanam permanen.
   Render awal memakai cermin perangkat, lalu satu ambilan publik
   (tanpa sesi) per muatan halaman menyegarkannya dari server;
   perubahan mengikuti event siaran, event storage antar-tab, dan
   fokus jendela — pola yang sama dengan komponen NamaSekolah.
   FaviconLogoSekolah (dipasang di layout akar) membuat ikon situs
   (favicon & apple-touch-icon) ikut berubah mengikuti logo yang
   sama, langsung tanpa muat ulang penuh. */

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  EVT_LOGO_SEKOLAH_BERUBAH,
  ambilLogoSekolahPublik,
  bacaLogoSekolahCermin,
} from "../lib/logo-sekolah";
import "./logo-sekolah.css";

let sudahAmbilServer = false;

export function useLogoSekolah(): string | null {
  const [logo, setLogo] = useState<string | null>(null);

  useEffect(() => {
    const segarkan = () => setLogo(bacaLogoSekolahCermin());
    segarkan();
    if (!sudahAmbilServer) {
      sudahAmbilServer = true;
      void ambilLogoSekolahPublik().then(segarkan);
    }
    window.addEventListener(EVT_LOGO_SEKOLAH_BERUBAH, segarkan);
    window.addEventListener("storage", segarkan);
    window.addEventListener("focus", segarkan);
    return () => {
      window.removeEventListener(EVT_LOGO_SEKOLAH_BERUBAH, segarkan);
      window.removeEventListener("storage", segarkan);
      window.removeEventListener("focus", segarkan);
    };
  }, []);

  return logo;
}

interface PropsLogoSekolah {
  /** Kelas gambar logo (bawaan: memenuhi kotak induk). */
  kelasImg?: string;
  /** Cadangan ikon bawaan selama logo belum diatur. */
  children: ReactNode;
}

export default function LogoSekolah({ kelasImg, children }: PropsLogoSekolah) {
  const logo = useLogoSekolah();
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={kelasImg ?? "logo-sekolah-img"}
        src={logo}
        alt="Logo sekolah"
      />
    );
  }
  return <>{children}</>;
}

/* ---------- Logo untuk layar muat (LoadingScreen) ---------- */

/** Logo sekolah untuk layar muat. Jalur utama: elemen <img> dengan
    src endpoint bytes publik /api/db/logo-sekolah/img — peramban
    memuatnya langsung sebagai gambar, TANPA menunggu fetch JSON
    { logo } seperti permukaan lain; pada muat dingin APK (cache &
    cermin localStorage kosong setiap cold start) jalur JSON kalah
    cepat dari gerbang sehingga foto tidak sempat tampil — bug yang
    dilaporkan user. Cermin lokal (bila ada) hanya MENUKAR src agar
    instan di peramban biasa. Di belakang <img> selalu ada PENAHAN
    NETRAL lingkaran kosong seukuran logo: selama gambar belum
    tiba — atau logo memang belum diatur (endpoint 404 → <img>
    disembunyikan) — penahan itulah yang tampil, TANPA ikon topi
    bawaan dalam keadaan apa pun. Ukuran wadah CAIR (clamp
    mengikuti viewport, sama dengan gerbang muat): membesar &
    mengecil mengikuti perangkat; gambar contain dalam masker
    lingkaran — proporsional, tidak gepeng. */
export function LogoLayarMuat() {
  const [src, setSrc] = useState("/api/db/logo-sekolah/img");
  const [termuat, setTermuat] = useState(false);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    const cermin = bacaLogoSekolahCermin();
    if (cermin) setSrc(cermin);
  }, []);

  return (
    <div className="ls-logo-wadah" aria-hidden="true">
      <div className="ls-logo-tahan" />
      {!gagal && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="ls-logo-img"
          src={src}
          alt=""
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 0) setTermuat(true);
            else setGagal(true);
          }}
          onError={() => setGagal(true)}
          style={{ opacity: termuat ? 1 : 0 }}
        />
      )}
    </div>
  );
}

/* ---------- Favicon dinamis mengikuti logo sekolah ---------- */

interface TautanIkonAsli {
  el: HTMLLinkElement;
  href: string | null;
  type: string | null;
  dibuat: boolean;
}

const PILIHAN_TAUTAN_IKON =
  'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]';

function cariAtauBuatTautan(rel: string): HTMLLinkElement {
  let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.rel = rel;
    document.head.appendChild(el);
  }
  return el;
}

/** Ikon situs mengikuti logo sekolah: setiap logo termuat/berubah,
    href semua <link rel="icon"> & <link rel="apple-touch-icon"> di
    document.head ditimpa dengan data URL logo (elemen dibuat bila
    belum ada — Next menyajikan /icon.svg & /apple-icon.png statis,
    href-nya ditimpa di klien). Bila logo belum pernah diatur (atau
    dikosongkan lagi), href asli bawaan dipulihkan persis. Karena
    memakai useLogoSekolah, perubahan logo dari admin mengganti
    favicon seketika TANPA muat ulang penuh. Tidak merender apa pun. */
export function FaviconLogoSekolah() {
  const logo = useLogoSekolah();
  const asliRef = useRef<TautanIkonAsli[] | null>(null);

  useEffect(() => {
    if (logo) {
      if (!asliRef.current) {
        // Rekam keadaan bawaan sekali, sebelum penimpaan pertama.
        const terekam: TautanIkonAsli[] = [];
        for (const el of Array.from(
          document.querySelectorAll<HTMLLinkElement>(PILIHAN_TAUTAN_IKON),
        )) {
          terekam.push({
            el,
            href: el.getAttribute("href"),
            type: el.getAttribute("type"),
            dibuat: false,
          });
        }
        for (const rel of ["icon", "apple-touch-icon"]) {
          if (!document.querySelector(`link[rel="${rel}"]`)) {
            const el = cariAtauBuatTautan(rel);
            terekam.push({ el, href: null, type: null, dibuat: true });
          }
        }
        asliRef.current = terekam;
      }
      for (const el of Array.from(
        document.querySelectorAll<HTMLLinkElement>(PILIHAN_TAUTAN_IKON),
      )) {
        el.setAttribute("href", logo);
        if (el.rel !== "apple-touch-icon") el.setAttribute("type", "image/png");
      }
    } else if (asliRef.current) {
      for (const t of asliRef.current) {
        if (t.dibuat) {
          t.el.remove();
        } else {
          if (t.href === null) t.el.removeAttribute("href");
          else t.el.setAttribute("href", t.href);
          if (t.type === null) t.el.removeAttribute("type");
          else t.el.setAttribute("type", t.type);
        }
      }
      asliRef.current = null;
    }
  }, [logo]);

  return null;
}
