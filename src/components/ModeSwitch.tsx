"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import "./mode-switch.css";

type Mode = "guru" | "admin";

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

function bacaPeranSesi(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem("presensi-v2:akun-aktif");
    if (!mentah) return null;
    const sesi = JSON.parse(mentah) as { peran?: string };
    return sesi.peran?.trim() ? sesi.peran : null;
  } catch {
    return null;
  }
}

function bacaMode(pathname: string | null): Mode {
  if (typeof window !== "undefined") {
    try {
      const tersimpan = window.localStorage.getItem("presensi-v2:mode-tampilan");
      if (tersimpan === "guru" || tersimpan === "admin") return tersimpan;
    } catch {
      /* abaikan */
    }
  }
  return pathname && pathname.startsWith("/admin") ? "admin" : "guru";
}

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
  const [mode, setMode] = useState<Mode>(() => bacaMode(pathname));

  useEffect(() => {
    const peran = bacaPeranSesi();
    setBoleh(peran === "admin" || peran === "pemilik");
    setMode(bacaMode(pathname));
  }, [pathname]);

  if (!boleh) return null;

  const modeGuru = mode === "guru";

  function alihkan() {
    const baru: Mode = modeGuru ? "admin" : "guru";
    try {
      window.localStorage.setItem("presensi-v2:mode-tampilan", baru);
    } catch {
      /* abaikan */
    }
    setMode(baru);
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
