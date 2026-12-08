"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import {
  accPengajuanSandi,
  bacaIzinAdmin,
  bacaKeputusanContoh,
  bacaPengajuanSandi,
  formatTanggalInput,
  putuskanIzin,
  simpanKeputusanContoh,
  type IzinAdmin,
  type PengajuanSandi,
  type StatusPengajuan,
} from "../../../lib/admin-lain";
import { hitungHariKerja, sesiById } from "../../../lib/izin";
import { kirimNotif } from "../../../lib/notifikasi";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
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

/* ---------- Item contoh statis ---------- */

interface ContohItem {
  id: string;
  judul: string;
  guru: string;
  meta: string;
  alasan?: string;
}

const CONTOH_IZIN: ContohItem[] = [
  {
    id: "contoh-izin-sakit",
    judul: "Izin · Sakit",
    guru: "Siti Nurhaliza, M.Pd",
    meta: "1 hari • Besok",
    alasan: "Demam, istirahat di rumah.",
  },
  {
    id: "contoh-izin-dinas",
    judul: "Izin · Tugas Luar / Dinas",
    guru: "Budi Santoso, S.Si",
    meta: "2 hari",
    alasan: "Mengikuti pelatihan guru di kabupaten.",
  },
];

const CONTOH_DATA: ContohItem = {
  id: "contoh-data-wa",
  judul: "Pengajuan Perubahan Data — Dewi Sartika, S.Si",
  guru: "",
  meta: "Mengubah nomor WhatsApp",
};

/* ---------- Halaman ---------- */

export default function PengajuanPage() {
  const router = useRouter();
  const [izin, setIzin] = useState<IzinAdmin | null>(null);
  const [sandi, setSandi] = useState<PengajuanSandi | null>(null);
  const [keputusan, setKeputusan] = useState<Record<string, StatusPengajuan>>({});

  useEffect(() => {
    setIzin(bacaIzinAdmin());
    setSandi(bacaPengajuanSandi());
    setKeputusan(bacaKeputusanContoh());
  }, []);

  function putuskanContoh(id: string, status: StatusPengajuan) {
    simpanKeputusanContoh(id, status);
    setKeputusan((lama) => ({ ...lama, [id]: status }));
  }

  function kartuContoh(item: ContohItem) {
    const status = keputusan[item.id] ?? "Menunggu";
    return (
      <section className="a-card" key={item.id}>
        <div className="l-pengajuan-kepala">
          <div style={{ flex: "1 1 auto", minWidth: 0 }}>
            <div className="l-pengajuan-judul">{item.judul}</div>
            {item.guru && <div className="l-pengajuan-guru">{item.guru}</div>}
            <div className="l-pengajuan-meta">{item.meta}</div>
          </div>
          <PilStatus status={status} />
        </div>
        {item.alasan && (
          <div className="a-kotak-info l-pengajuan-alasan">
            <span>{item.alasan}</span>
          </div>
        )}
        {status === "Menunggu" && (
          <TombolKeputusan
            onAcc={() => putuskanContoh(item.id, "Di-ACC")}
            onTolak={() => putuskanContoh(item.id, "Ditolak")}
          />
        )}
      </section>
    );
  }

  const statusIzin: StatusPengajuan = izin?.status ?? "Menunggu";
  const sesiIzin = izin
    ? izin.sesiIds
        .map((id) => sesiById(id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
    : [];
  const hariIzin =
    izin && izin.mode === "hari" ? Math.max(0, hitungHariKerja(izin.mulai, izin.selesai)) : 1;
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
            <div className="l-sub">Izin, ubah kata sandi, dan perubahan data guru</div>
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
          {izin && (
            <section className="a-card">
              <div className="l-pengajuan-kepala">
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <div className="l-pengajuan-judul">Izin · {izin.kategori}</div>
                  <div className="l-pengajuan-guru">{izin.guru}</div>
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
                <PilStatus status={statusIzin} />
              </div>
              <div className="a-kotak-info l-pengajuan-alasan">
                <span>{izin.alasan}</span>
              </div>
              {statusIzin === "Menunggu" && (
                <TombolKeputusan
                  onAcc={() => {
                    putuskanIzin("Di-ACC");
                    kirimNotif(
                      { tipe: "nama", nama: izin.guru },
                      "izin",
                      "Pengajuan izin Di-ACC",
                      `Izin ${izin.kategori} Anda telah disetujui Admin Sekolah.`
                    );
                    setIzin((lama) => (lama ? { ...lama, status: "Di-ACC" } : lama));
                  }}
                  onTolak={() => {
                    putuskanIzin("Ditolak");
                    kirimNotif(
                      { tipe: "nama", nama: izin.guru },
                      "izin",
                      "Pengajuan izin Ditolak",
                      `Izin ${izin.kategori} Anda ditolak Admin Sekolah.`
                    );
                    setIzin((lama) => (lama ? { ...lama, status: "Ditolak" } : lama));
                  }}
                />
              )}
            </section>
          )}

          {CONTOH_IZIN.map(kartuContoh)}
        </div>

        <div className="a-judul-seksi">
          <span>Pengajuan Lainnya</span>
        </div>

        <div className="l-tumpuk">
          {sandi && (
            <section className="a-card">
              <div className="l-pengajuan-kepala">
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <div className="l-pengajuan-judul">Pengajuan Ubah Kata Sandi — Akun Guru</div>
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

          {kartuContoh(CONTOH_DATA)}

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
