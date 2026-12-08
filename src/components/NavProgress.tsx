"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import "./nav-progress.css";

/**
 * Penanda navigasi global: bilah progres tipis di tepi atas + chip
 * "Memuat…" di tengah atas, muncul saat tautan internal diklik dan
 * halaman tujuan berbeda. Murni penanda visual — pointer-events: none,
 * tidak menghalangi interaksi.
 *
 * DURASI TAMPIL MINIMUM 600 ms: navigasi SPA sering selesai dalam
 * hitungan milidetik, jadi tanpa durasi minimum penanda hilang sebelum
 * sempat terlihat. Setelah muncul, penanda wajib terlihat minimal
 * 600 ms walaupun pathname sudah berubah lebih dulu; pengaman
 * otomatis maksimal 3 detik tetap berlaku.
 */
const DURASI_MINIMUM_MS = 600;
const DURASI_MAKSIMUM_MS = 3000;

export default function NavProgress() {
  const pathname = usePathname();
  const [aktif, setAktif] = useState(false);
  const mulaiRef = useRef<number>(0);
  const sembunyiRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pengamanRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aktifRef = useRef(false);
  aktifRef.current = aktif;
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  function bersihkanTimer() {
    if (sembunyiRef.current) {
      clearTimeout(sembunyiRef.current);
      sembunyiRef.current = null;
    }
    if (pengamanRef.current) {
      clearTimeout(pengamanRef.current);
      pengamanRef.current = null;
    }
  }

  function sembunyikan() {
    bersihkanTimer();
    setAktif(false);
  }

  /* Minta sembunyi: hormati durasi tampil minimum 600 ms sejak muncul. */
  function mintaSembunyi() {
    if (!aktifRef.current) return;
    const sisa = DURASI_MINIMUM_MS - (Date.now() - mulaiRef.current);
    if (sisa <= 0) {
      sembunyikan();
      return;
    }
    if (sembunyiRef.current) clearTimeout(sembunyiRef.current);
    sembunyiRef.current = setTimeout(sembunyikan, sisa);
  }
  const mintaSembunyiRef = useRef(mintaSembunyi);
  mintaSembunyiRef.current = mintaSembunyi;

  /* Navigasi selesai (pathname berubah): minta sembunyi — penanda
     tetap terlihat sampai durasi minimum terpenuhi. */
  useEffect(() => {
    mintaSembunyiRef.current();
  }, [pathname]);

  useEffect(() => {
    function padaKlik(e: MouseEvent) {
      if (e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as Element | null;
      const tautan = target?.closest?.("a");
      if (!tautan) return;
      if (tautan.hasAttribute("download")) return;
      const targetAttr = tautan.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;
      const href = tautan.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      let tujuan: URL;
      try {
        tujuan = new URL(href, window.location.origin);
      } catch {
        return;
      }
      /* Abaikan anchor/modal dan tautan ke halaman yang sama. */
      if (tujuan.pathname === pathnameRef.current) return;
      bersihkanTimer();
      mulaiRef.current = Date.now();
      setAktif(true);
      /* Pengaman: hilang sendiri maksimal 3 detik. */
      pengamanRef.current = setTimeout(sembunyikan, DURASI_MAKSIMUM_MS);
    }

    document.addEventListener("click", padaKlik, true);
    return () => {
      document.removeEventListener("click", padaKlik, true);
      bersihkanTimer();
    };
  }, []);

  return (
    <>
      <div className={"np-bilah" + (aktif ? " np-tampil" : "")} aria-hidden="true">
        <div className="np-bilah-isi" />
      </div>
      <div className={"np-chip" + (aktif ? " np-tampil" : "")} role="status" aria-live="polite">
        <span className="np-putar" aria-hidden="true" />
        <span>Memuat…</span>
      </div>
    </>
  );
}
