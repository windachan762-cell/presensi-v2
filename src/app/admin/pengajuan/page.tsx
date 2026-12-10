"use client";
import { namaTampil } from "../../../lib/nama-gelar";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import {
  accPengajuanSandi,
  bacaPengajuanSandi,
  bacaSemuaIzinAdmin,
  formatTanggalInput,
  putuskanIzin,
  type IzinAdmin,
  type PengajuanSandi,
  type StatusPengajuan,
} from "../../../lib/admin-lain";
import { hitungHariKerja, sesiById } from "../../../lib/izin";
import { kirimNotif, tandaiSelesaiEntitas } from "../../../lib/notifikasi";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";
import { mintaPopupHasil } from "../../../lib/popup-hasil";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/* ---------- Komponen bantu ---------- */

function PilStatus({ status }: { status: StatusPengajuan }) {
  if (status === "Di-ACC") return <span className="a-pill a-pill-mint">Di-ACC</span>;
  if (status === "Ditolak") return <span className="a-pill a-pill-pink">Ditolak</span>;
  return <span className="a-pill a-pill-peach">Menunggu</span>;
}

function TombolKeputusan({
  onAcc,
  onTolak,
}: {
  onAcc: () => void;
  onTolak?: () => void;
}) {
  return (
    <div className="l-aksi-row">
      <button type="button" className="a-btn a-btn-hijau" onClick={onAcc}>
        <CheckIcon />
        ACC
      </button>
      {onTolak && (
        <button type="button" className="a-btn a-btn-outline-merah" onClick={onTolak}>
          <CrossIcon />
          Tolak
        </button>
      )}
    </div>
  );
}

/* ---------- Halaman ----------
   Audit T3 + R16: antrean menampilkan SEMUA pengajuan izin nyata
   dari semua guru (bukan hanya pengajuan terakhir), dan setiap
   pengajuan diputuskan berdasarkan id-nya. Item contoh statis
   (CONTOH_IZIN / CONTOH_DATA) DIHAPUS dari antrean produksi —
   data contoh tidak boleh bercampur antrean sungguhan. */

export default function PengajuanPage() {
  const router = useRouter();
  const [daftarIzin, setDaftarIzin] = useState<IzinAdmin[]>([]);
  const [sandi, setSandi] = useState<PengajuanSandi | null>(null);

  useEffect(() => {
    const muat = () => {
      setDaftarIzin(bacaSemuaIzinAdmin());
      setSandi(bacaPengajuanSandi());
    };
    muat();
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, muat);
  }, []);

  function putuskan(pengajuan: IzinAdmin, status: StatusPengajuan) {
    const hasil = putuskanIzin(pengajuan.id, status);
    if (!hasil) {
      mintaPopupHasil({
        sukses: false,
        judul: "Keputusan Gagal Disimpan",
        pesan: "Pengajuan izin tidak ditemukan lagi di daftar (mungkin sudah diputuskan atau dihapus). Muat ulang halaman lalu coba lagi.",
      });
      return;
    }
    tandaiSelesaiEntitas(`izin:${pengajuan.id}`);
    kirimNotif(
      { tipe: "nama", nama: pengajuan.guru },
      "izin",
      status === "Di-ACC" ? "Pengajuan izin Di-ACC" : "Pengajuan izin Ditolak",
      `Izin ${pengajuan.kategori} Anda ${status === "Di-ACC" ? "telah disetujui" : "ditolak"} Admin Sekolah.`,
      { tautan: "/izin", kunciEntitas: `keputusan-izin:${pengajuan.id}:${status}` }
    );
    setDaftarIzin((lama) =>
      lama.map((p) => (p.id === pengajuan.id ? { ...p, status } : p))
    );
    mintaPopupHasil({
      sukses: true,
      judul: status === "Di-ACC" ? "Izin Di-ACC" : "Izin Ditolak",
      pesan: `Pengajuan izin ${pengajuan.kategori} dari ${pengajuan.guru} ${status === "Di-ACC" ? "telah disetujui" : "telah ditolak"}.`,
    });
  }

  function kartuIzin(izin: IzinAdmin) {
    const status: StatusPengajuan = izin.status ?? "Menunggu";
    const sesiIzin = izin.sesiIds
      .map((id) => sesiById(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
    const hariIzin =
      izin.mode === "hari"
        ? Math.max(0, hitungHariKerja(izin.mulai, izin.selesai))
        : 1;
    return (
      <section className="a-card" key={izin.id}>
        <div className="l-pengajuan-kepala">
          <div style={{ flex: "1 1 auto", minWidth: 0 }}>
            <div className="l-pengajuan-judul">Izin · {izin.kategori}</div>
            <div className="l-pengajuan-guru">{namaTampil(izin.guru)}</div>
            <div className="l-pengajuan-meta">
              {izin.mode === "hari"
                ? `${izin.mulai} – ${izin.selesai} • ${hariIzin} hari kerja`
                : `${izin.mulai} • 1 hari`}
              {" • "}
              {sesiIzin.length} Sesi Izin
              {sesiIzin.length > 0 &&
                `: ${sesiIzin.map((s) => `${s.mapel} · ${s.kelas}`).join("; ")}`}
            </div>
          </div>
          <PilStatus status={status} />
        </div>
        <div className="a-kotak-info l-pengajuan-alasan">
          <span>{izin.alasan}</span>
        </div>
        {status === "Menunggu" && (
          <TombolKeputusan
            onAcc={() => putuskan(izin, "Di-ACC")}
            onTolak={() => putuskan(izin, "Ditolak")}
          />
        )}
      </section>
    );
  }

  const sandiDiAcc = sandi?.status === "Di-ACC";
  const tanggalSandi = sandi?.diajukanPada
    ? (() => {
        const d = new Date(sandi.diajukanPada);
        return Number.isNaN(d.getTime())
          ? null
          : formatTanggalInput(
              `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
            );
      })()
    : null;

  return (
    <>
      <div className="a-shell">
        <header className="l-subheader">
          <button
            type="button"
            className="l-back-btn"
            aria-label="Kembali"
            onClick={() => router.back()}
          >
            <ArrowLeftIcon />
          </button>
          <div>
            <h1>Pengajuan Masuk</h1>
            <div className="l-sub">Izin dan ubah kata sandi guru</div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <div className="a-judul-seksi" style={{ marginTop: 6 }}>
          <span>Pengajuan Izin</span>
        </div>

        <div className="l-tumpuk">
          {daftarIzin.length === 0 ? (
            <p className="a-kosong">Belum ada pengajuan izin dari guru.</p>
          ) : (
            daftarIzin.map(kartuIzin)
          )}
        </div>

        <div className="a-judul-seksi">
          <span>Pengajuan Lainnya</span>
        </div>

        <div className="l-tumpuk">
          {sandi && (
            <section className="a-card">
              <div className="l-pengajuan-kepala">
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <div className="l-pengajuan-judul">
                    Pengajuan Ubah Kata Sandi — {sandi.nama?.trim() ? namaTampil(sandi.nama) : "Akun Guru"}
                  </div>
                  <div className="l-pengajuan-meta">
                    Kata sandi baru aktif setelah di-ACC Admin Sekolah.
                    {tanggalSandi ? ` Diajukan ${tanggalSandi}.` : ""}
                  </div>
                </div>
                <PilStatus status={sandiDiAcc ? "Di-ACC" : "Menunggu"} />
              </div>
              {!sandiDiAcc && (
                <TombolKeputusan
                  onAcc={() => {
                    accPengajuanSandi();
                    setSandi((lama) => (lama ? { ...lama, status: "Di-ACC" } : lama));
                  }}
                />
              )}
            </section>
          )}

          {!sandi && (
            <p className="a-kosong">
              Belum ada pengajuan ubah kata sandi dari guru.
            </p>
          )}
        </div>
      </div>

      <AdminNav aktif="beranda" />
    </>
  );
}
