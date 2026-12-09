"use client";

import "./riwayat-login.css";
import {
  formatWaktuWib,
  type EntriRiwayatLogin,
  type JenisRiwayatLogin,
} from "../lib/riwayat-login";

/* ---------- Ikon per jenis ---------- */

function MasukIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 4h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-8" />
      <path d="M3.5 12h11" />
      <path d="m11 6.5 5.5 5.5L11 17.5" />
    </svg>
  );
}

function KeluarIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h-8a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8" />
      <path d="M20.5 12h-11" />
      <path d="m13 6.5-5.5 5.5L13 17.5" />
    </svg>
  );
}

function PerangkatLainIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6.5" y="2.8" width="11" height="18.4" rx="2" />
      <path d="M10.5 18.6h3" />
      <path d="M12 7v4" strokeWidth="2.1" />
      <path d="M12 14h.01" strokeWidth="2.4" />
    </svg>
  );
}

const META: Record<
  JenisRiwayatLogin,
  { label: string; kelasIkon: string; kelasPill: string; Ikon: () => JSX.Element }
> = {
  masuk: {
    label: "Masuk",
    kelasIkon: "rl-ikon rl-ikon-masuk",
    kelasPill: "rl-pill rl-pill-masuk",
    Ikon: MasukIcon,
  },
  keluar: {
    label: "Keluar",
    kelasIkon: "rl-ikon rl-ikon-keluar",
    kelasPill: "rl-pill rl-pill-keluar",
    Ikon: KeluarIcon,
  },
  "keluar-perangkat-lain": {
    label: "Perangkat Lain",
    kelasIkon: "rl-ikon rl-ikon-lain",
    kelasPill: "rl-pill rl-pill-lain",
    Ikon: PerangkatLainIcon,
  },
};

/* ---------- Komponen daftar ---------- */

export default function RiwayatLogin({
  entri,
  teksKosong = "Belum ada riwayat login tercatat.",
}: {
  entri: EntriRiwayatLogin[];
  teksKosong?: string;
}) {
  if (entri.length === 0) {
    return <p className="rl-kosong">{teksKosong}</p>;
  }
  return (
    <div className="rl-list">
      {entri.map((e, i) => {
        const meta = META[e.jenis];
        const Ikon = meta.Ikon;
        return (
          <div className="rl-row" key={`${e.pada}-${e.jenis}-${i}`}>
            <span className={meta.kelasIkon}>
              <Ikon />
            </span>
            <div className="rl-teks">
              <div className="rl-waktu">{formatWaktuWib(e.pada)}</div>
              <div className="rl-sub">
                {e.labelPerangkat}
                {e.jenis === "masuk" && e.ingatSaya
                  ? " · Dengan Ingat Saya (60 hari)"
                  : ""}
              </div>
            </div>
            <span className={meta.kelasPill}>{meta.label}</span>
          </div>
        );
      })}
    </div>
  );
}
