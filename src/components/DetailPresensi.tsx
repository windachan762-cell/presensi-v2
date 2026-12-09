import Link from "next/link";
import type { ReactNode } from "react";
import FotoBukti from "./FotoBukti";

/* Komponen bersama halaman Detail Presensi — pola persis /detail (Di-ACC),
   dipakai /detail-piket (Menunggu) dan /detail-ditolak (Ditolak). */

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg width={17} height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.8" />
      <path d="m8.4 12.4 2.5 2.5 4.8-5.2" />
    </svg>
  );
}

function XCircleIcon() {
  return (
    <svg width={17} height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.8" />
      <path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={22} height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
      <path d="M3.6 9.8h16.8" />
      <path d="M8 2.8V6M16 2.8V6" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width={23} height={23}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3 5 5.6v5.2c0 4.5 3 8 7 9.7 4-1.7 7-5.2 7-9.7V5.6L12 3Z" />
      <path d="m9.2 11.6 2 2 3.6-3.9" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width={23} height={23}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </svg>
  );
}

function NoteIcon() {
  return (
    <svg width={23} height={23}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6.5 3.5h11V20l-1.8-1.2-1.9 1.3-1.8-1.3-1.8 1.3-1.9-1.3L6.5 20V3.5Z" />
      <path d="m9.3 12.2 1.7 1.7 3.2-3.5" />
    </svg>
  );
}

/* ---------- Tipe ---------- */

export type DetailVariant = "acc" | "wait" | "reject";
export type RowIcon = "shield" | "clock" | "note";

export interface DetailRow {
  icon: RowIcon;
  label: string;
  value: string;
  valueClass?: string;
}

export interface DetailPresensiProps {
  variant: DetailVariant;
  code: string;
  title: string;
  sub: string;
  date: string;
  rows: DetailRow[];
  photoTitle: string;
  photoSrc: string;
  photoAlt: string;
  photoDate: string;
  /** Id foto bukti di server (Turso) — diteruskan ke FotoBukti. */
  fotoId?: string;
  afterHero?: ReactNode;
  children?: ReactNode;
}

function RowIconSvg({ icon }: { icon: RowIcon }) {
  if (icon === "shield") return <ShieldIcon />;
  if (icon === "clock") return <ClockIcon />;
  return <NoteIcon />;
}

export default function DetailPresensi({
  variant,
  code,
  title,
  sub,
  date,
  rows,
  photoTitle,
  photoSrc,
  photoAlt,
  photoDate,
  fotoId,
  afterHero,
  children,
}: DetailPresensiProps) {
  const isWait = variant === "wait";
  const isReject = variant === "reject";
  const tone = isWait ? "brown" : isReject ? "red" : "";

  return (
    <main className="b-page">
      <header className="b-header">
        <div className="d-header-inner">
          <Link href="/riwayat" className="d-back" aria-label="Kembali ke Riwayat Presensi">
            <ArrowLeftIcon />
          </Link>
          <h1 className="d-title">Detail Presensi</h1>
          <span aria-hidden="true" />
        </div>
      </header>

      <div className="b-content d-content">
        <section
          className={`d-hero${isWait ? " d-hero-wait" : isReject ? " d-hero-reject" : ""}`}
        >
          <div className="d-hero-top">
            <span
              className={`d-acc-pill${isWait ? " d-wait-pill" : isReject ? " d-reject-pill" : ""}`}
            >
              {isWait ? (
                <ClockIcon />
              ) : isReject ? (
                <XCircleIcon />
              ) : (
                <CheckCircleIcon />
              )}
              {isWait ? "Menunggu" : isReject ? "Ditolak" : "Di-ACC"}
            </span>
            <span className={`d-code ${tone}`}>{code}</span>
          </div>
          <h2 className="d-hero-title">{title}</h2>
          <p className={`d-hero-sub ${tone}`}>{sub}</p>
          <div className={`d-hero-divider ${tone}`} />
          <p className={`d-hero-date ${tone}`}>
            <CalendarIcon />
            {date}
          </p>
        </section>

        {afterHero}

        <h2 className="d-section-title">Rincian Verifikasi</h2>
        <section className="d-verify-card">
          {rows.map((row) => (
            <div className="d-verify-row" key={row.label}>
              <span className="d-verify-left">
                <RowIconSvg icon={row.icon} />
                {row.label}
              </span>
              <span className={`d-verify-value${row.valueClass ? ` ${row.valueClass}` : ""}`}>
                {row.value}
              </span>
            </div>
          ))}
        </section>

        <h2 className="d-section-title">{photoTitle}</h2>
        <FotoBukti photoSrc={photoSrc} photoAlt={photoAlt} photoDate={photoDate} fotoId={fotoId} />

        {children}
      </div>
    </main>
  );
}
