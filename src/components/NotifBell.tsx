"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AKUN_DUMMY, akunLoginAktif } from "../lib/dummy";
import { bacaSnapshotAkunServer } from "../lib/akun-server";
import {
  tandaiDibaca,
  tandaiSemuaDibaca,
  untukAkun,
  type AkunNotif,
  type ItemNotif,
  type JenisNotif,
} from "../lib/notifikasi";
import "./notif.css";

/* ---------- Ikon ---------- */

function BellIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z" />
      <path d="M10 20a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function IkonJenis({ jenis }: { jenis: JenisNotif }) {
  const umum = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (jenis) {
    case "acc":
      return (
        <svg {...umum}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m8.5 12.2 2.4 2.4 4.6-5" />
        </svg>
      );
    case "tolak":
      return (
        <svg {...umum}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m9 9 6 6M15 9l-6 6" />
        </svg>
      );
    case "presensi":
      return (
        <svg {...umum}>
          <rect x="5" y="4.5" width="14" height="16" rx="2" />
          <path d="M9 4.5a3 3 0 0 1 6 0" />
          <path d="m9 14.5 2 2 4-4.5" />
        </svg>
      );
    case "izin":
      return (
        <svg {...umum}>
          <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
          <path d="M3.6 9.8h16.8" />
          <path d="M8 2.8V6M16 2.8V6" />
          <path d="m9.5 15.5 2 2 3.5-4" />
        </svg>
      );
    case "jadwal":
      return (
        <svg {...umum}>
          <path d="M6 3.5h8L19 8.5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5A1.5 1.5 0 0 1 6 3.5Z" />
          <path d="M13.5 3.5v5.5H19" />
          <path d="M8.5 13h7M8.5 16.5h7" />
        </svg>
      );
    case "gaji":
      return (
        <svg {...umum}>
          <rect x="3" y="6.5" width="18" height="11" rx="2" />
          <circle cx="12" cy="12" r="2.8" />
          <path d="M6.5 9.5h.01M17.5 14.5h.01" />
        </svg>
      );
    case "sandi":
      return (
        <svg {...umum}>
          <circle cx="8.5" cy="15.5" r="4.5" />
          <path d="m11.7 12.3 8-8" />
          <path d="M16 7.5l3 3M13.5 10l2 2" />
        </svg>
      );
    default:
      return (
        <svg {...umum}>
          <path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z" />
          <path d="M10 20a2.2 2.2 0 0 0 4 0" />
        </svg>
      );
  }
}

/* ---------- Waktu relatif ---------- */

const BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

function waktuRelatif(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const selisih = Date.now() - d.getTime();
  const menit = Math.floor(selisih / 60000);
  if (menit < 1) return "Baru saja";
  if (menit < 60) return `${menit} mnt lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari < 7) return `${hari} hari lalu`;
  return `${d.getDate()} ${BULAN_SINGKAT[d.getMonth()]} ${d.getFullYear()}`;
}

/* ---------- Akun sesi ---------- */

function bacaAkunSesi(): AkunNotif {
  const bawaan: AkunNotif = {
    email: AKUN_DUMMY.email,
    nama: AKUN_DUMMY.nama,
    peran: "guru",
  };
  if (typeof window === "undefined") return bawaan;
  try {
    const snap = bacaSnapshotAkunServer();
    const mentah = window.localStorage.getItem("presensi-v2:akun-aktif");
    if (!snap && !mentah) return bawaan;
    const sesi = (snap ?? JSON.parse(mentah as string)) as Partial<AkunNotif>;
    /* Nama target notifikasi = nama AKUN SESI EFEKTIF (F1): diselesaikan
       dari email sesi lewat rantai akun yang sama seperti login
       (dummy/dataset/override), BUKAN nama dummy bawaan — guru dataset
       tidak lagi menerima notifikasi yang ditujukan ke guru dummy. */
    const akunEfektif = akunLoginAktif();
    return {
      email: sesi.email?.trim() ? sesi.email : bawaan.email,
      nama: akunEfektif?.nama ?? (sesi.nama?.trim() ? sesi.nama : bawaan.nama),
      peran: sesi.peran?.trim() ? sesi.peran : bawaan.peran,
    };
  } catch {
    return bawaan;
  }
}

/* ---------- Komponen ---------- */

export default function NotifBell() {
  const [akun, setAkun] = useState<AkunNotif | null>(null);
  const [daftar, setDaftar] = useState<ItemNotif[]>([]);
  const [belum, setBelum] = useState(0);
  const [terbuka, setTerbuka] = useState(false);
  const tutupRef = useRef<HTMLButtonElement>(null);

  const segarkan = useCallback(() => {
    const a = bacaAkunSesi();
    setAkun(a);
    const hasil = untukAkun(a);
    setDaftar(hasil.daftar);
    setBelum(hasil.belumDibaca);
  }, []);

  useEffect(() => {
    segarkan();
    const id = window.setInterval(segarkan, 15000);
    window.addEventListener("focus", segarkan);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", segarkan);
    };
  }, [segarkan]);

  useEffect(() => {
    if (!terbuka) return;
    segarkan();
    /* Fokus awal ke tombol tutup panel (aksesibilitas dialog). */
    tutupRef.current?.focus();
    function padaTombol(e: KeyboardEvent) {
      if (e.key === "Escape") setTerbuka(false);
    }
    window.addEventListener("keydown", padaTombol);
    return () => window.removeEventListener("keydown", padaTombol);
  }, [terbuka, segarkan]);

  function ketukItem(item: ItemNotif) {
    if (!akun) return;
    if (!item.dibacaOleh.includes(akun.email.trim().toLowerCase())) {
      tandaiDibaca(item.id, akun.email);
      segarkan();
    }
  }

  function tandaiSemua() {
    if (!akun) return;
    tandaiSemuaDibaca(akun);
    segarkan();
  }

  const kunciAkun = akun?.email.trim().toLowerCase() ?? "";

  return (
    <div className="nb-root">
      <button
        type="button"
        className="nb-bell"
        aria-label={belum > 0 ? `Notifikasi, ${belum} belum dibaca` : "Notifikasi"}
        aria-expanded={terbuka}
        onClick={() => setTerbuka((v) => !v)}
      >
        <BellIcon />
        {belum > 0 && (
          <span className="nb-badge" aria-hidden="true">
            {belum > 9 ? "9+" : belum}
          </span>
        )}
      </button>

      {terbuka && (
        <>
          <div className="nb-latar" onClick={() => setTerbuka(false)} />
          <section className="nb-panel" role="dialog" aria-modal="false" aria-label="Notifikasi">
            <header className="nb-panel-kepala">
              <h2>Notifikasi</h2>
              <button
                type="button"
                className="nb-teks-btn"
                onClick={tandaiSemua}
                disabled={belum === 0}
              >
                Tandai semua dibaca
              </button>
              <button
                ref={tutupRef}
                type="button"
                className="nb-x"
                aria-label="Tutup notifikasi"
                onClick={() => setTerbuka(false)}
              >
                <CloseIcon />
              </button>
            </header>
            <div className="nb-daftar">
              {daftar.length === 0 ? (
                <p className="nb-kosong">Belum ada notifikasi.</p>
              ) : (
                daftar.map((item) => {
                  const sudah = item.dibacaOleh.includes(kunciAkun);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      className={"nb-item" + (sudah ? "" : " nb-item-baru")}
                      onClick={() => ketukItem(item)}
                    >
                      <span className={`nb-ikon nb-ikon-${item.jenis}`}>
                        <IkonJenis jenis={item.jenis} />
                      </span>
                      <span className="nb-item-isi">
                        <span className="nb-item-judul">{item.judul}</span>
                        <span className="nb-item-teks">{item.isi}</span>
                        <span className="nb-item-waktu">{waktuRelatif(item.pada)}</span>
                      </span>
                      {!sudah && <span className="nb-titik" aria-hidden="true" />}
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
