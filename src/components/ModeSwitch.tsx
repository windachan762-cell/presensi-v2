"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import "./mode-switch.css";
import { peranSesiServer } from "../lib/akun-server";
import {
  modeDariPathname,
  simpanModeTampilan,
  type ModeTampilan,
} from "../lib/mode-tampilan";

type Mode = ModeTampilan;

/* ---------- Ikon kenop ---------- */

function CapIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
      <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
      <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.8 5 5.4v5.5c0 4.6 3 7.9 7 9.7 4-1.8 7-5.1 7-9.7V5.4L12 2.8Z" />
      <path d="m9.1 11.7 2.1 2.1 3.7-3.9-1.3-1.2-2.4 2.5-.8-.9-1.3 1.4Z" fill="#fff" />
    </svg>
  );
}

/* ---------- Pembacaan sesi & mode ---------- */

/* Peran dari snapshot sesi SERVER (semua akun admin/pemilik,
   termasuk yang baru dibuat) — bukan daftar akun lokal. */
function bacaPeranSesi(): string | null {
  if (typeof window === "undefined") return null;
  return peranSesiServer();
}

/* Mode switch SELALU mode halaman yang sedang tampil (pathname),
   bukan simpanan localStorage. Simpanan hanya mengingat mode
   terakhir untuk pendaratan berikutnya (lihat mode-tampilan.ts) —
   membacanya di sini adalah akar bug switch GURU di halaman Admin
   saat pertama kali buka aplikasi. */

/* ---------- Komponen ---------- */

export default function ModeSwitch() {
  const router = useRouter();
  const pathname = usePathname();
  /* Inisialisasi SINKRON dari localStorage: saklar tampil seketika saat
     halaman dimuat untuk sesi admin/pemilik, tanpa menunggu effect
     (sebelumnya render pertama selalu kosong -> saklar terlambat/berkedip). */
  const [boleh, setBoleh] = useState<boolean>(() => {
    const peran = bacaPeranSesi();
    return peran === "admin" || peran === "pemilik";
  });
  useEffect(() => {
    const peran = bacaPeranSesi();
    setBoleh(peran === "admin" || peran === "pemilik");
  }, [pathname]);

  if (!boleh) return null;

  const mode: Mode = modeDariPathname(pathname);
  const modeGuru = mode === "guru";

  function alihkan() {
    const baru: Mode = modeGuru ? "admin" : "guru";
    simpanModeTampilan(baru);
    router.push(baru === "admin" ? "/admin" : "/beranda");
  }

  return (
    <button
      type="button"
      className="ms-btn"
      role="switch"
      aria-checked={modeGuru}
      aria-label={`Mode tampilan: ${modeGuru ? "Guru" : "Admin"}. Ketuk untuk beralih ke mode ${modeGuru ? "Admin" : "Guru"}.`}
      title={`Mode ${modeGuru ? "Guru" : "Admin"} — ketuk untuk beralih`}
      onClick={alihkan}
    >
      <span className={"ms-rel" + (modeGuru ? " ms-rel-guru" : " ms-rel-admin")}>
        <span className={"ms-label" + (modeGuru ? " ms-label-kiri" : " ms-label-kanan")}>
          {modeGuru ? "GURU" : "ADMIN"}
        </span>
        <span className={"ms-kenop" + (modeGuru ? " ms-kenop-kanan" : "")}>
          {modeGuru ? <CapIcon /> : <ShieldIcon />}
        </span>
      </span>
    </button>
  );
}
