"use client";

import Link from "next/link";

export type AdminNavAktif = "beranda" | "verifikasi" | "gaji" | "data" | "pengaturan";

const ITEMS: { id: AdminNavAktif; label: string; href: string; ikon: JSX.Element }[] = [
  {
    id: "beranda",
    label: "Beranda",
    href: "/admin",
    ikon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M9.5 21v-6h5v6" />
      </svg>
    ),
  },
  {
    id: "verifikasi",
    label: "Verifikasi",
    href: "/admin/verifikasi",
    ikon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4.5V3h6v1.5" />
        <path d="m9 14 2 2 4-4.5" />
      </svg>
    ),
  },
  {
    id: "gaji",
    label: "Gaji",
    href: "/admin/gaji",
    ikon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.5" y="6" width="19" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.6" />
        <path d="M6 9.5h.01M18 14.5h.01" />
      </svg>
    ),
  },
  {
    id: "data",
    label: "Data",
    href: "/admin/data",
    ikon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3.5 19.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
        <path d="M16 5.4a3.2 3.2 0 0 1 0 5.9M17.8 15.3c1.5.7 2.4 2 2.7 4.2" />
      </svg>
    ),
  },
  {
    id: "pengaturan",
    label: "Pengaturan",
    href: "/admin/pengaturan",
    ikon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19 12a7 7 0 0 0-.14-1.4l2.1-1.63-2-3.46-2.49 1a7 7 0 0 0-2.42-1.4L13.66 2.6h-3.32l-.39 2.51a7 7 0 0 0-2.42 1.4l-2.49-1-2 3.46 2.1 1.63A7 7 0 0 0 5 12c0 .48.05.94.14 1.4l-2.1 1.63 2 3.46 2.49-1a7 7 0 0 0 2.42 1.4l.39 2.51h3.32l.39-2.51a7 7 0 0 0 2.42-1.4l2.49 1 2-3.46-2.1-1.63c.09-.46.14-.92.14-1.4Z" />
      </svg>
    ),
  },
];

export default function AdminNav({ aktif }: { aktif?: AdminNavAktif }) {
  return (
    <nav className="a-nav" aria-label="Navigasi admin">
      <div className="a-nav-inner">
        {ITEMS.map((it) => (
          <Link
            key={it.id}
            href={it.href}
            className={"a-nav-item" + (aktif === it.id ? " a-nav-aktif" : "")}
            aria-current={aktif === it.id ? "page" : undefined}
          >
            <span className="a-nav-ikon">{it.ikon}</span>
            <span className="a-nav-label">{it.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
