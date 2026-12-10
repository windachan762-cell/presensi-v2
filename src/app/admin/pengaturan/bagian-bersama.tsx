"use client";

import type { CSSProperties } from "react";

/* Pembantu bersama subhalaman Pengaturan Admin — dipisah dari
   bagian.tsx (2026-12-10, Migrasi Tahap A) supaya berkas kartu
   pengaturan tidak membengkak: gaya judul, akses cermin setelan
   server, penanda "Tersimpan", pemformat waktu, dan ikon yang
   dipakai lebih dari satu berkas kartu. */

export const KUNCI_AKUN_AKTIF = "presensi-v2:akun-aktif";

export const GAYA_JUDUL: CSSProperties = {
  margin: 0,
  fontSize: "clamp(16px, 4.6vw, 19px)",
  color: "#14201c",
};

/* Akses cermin lokal untuk setelan server generik (Migrasi Tahap A):
   kunci localStorage kartu-kartu di berkas ini tetap CERMIN yang
   dibaca/ditulis persis seperti sebelumnya; lib/setelan-klien
   menyelaraskannya dengan server. */
export function aksesCerminKunci(kunci: string, sesudahTarik?: () => void) {
  return {
    bacaCerminMentah: () => {
      try {
        return window.localStorage.getItem(kunci);
      } catch {
        return null;
      }
    },
    tulisCerminMentah: (mentah: string | null) => {
      try {
        if (mentah === null) window.localStorage.removeItem(kunci);
        else window.localStorage.setItem(kunci, mentah);
      } catch {
        /* abaikan */
      }
    },
    sesudahTarik,
  };
}

export function formatWaktu(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Tampilkan tanda "Tersimpan" sesaat pada kartu terkait. */
export function tandaiTersimpan(atur: (v: boolean) => void) {
  atur(true);
  window.setTimeout(() => atur(false), 2600);
}

export function CloseIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function RefreshIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 3.5V8h-4.5" />
    </svg>
  );
}
