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
  type IzinAdmin,
  type PengajuanSandi,
  type StatusPengajuan,
} from "../../../lib/admin-lain";
import {
  bacaDaftarIzin,
  hitungHariKerja,
  sesiById,
  simpanDaftarIzinTunggu,
  type PetaPengganti,
} from "../../../lib/izin";
import { bacaModePiket, EVENT_MODE_PIKET, type ModePiket } from "../../../lib/mode-piket";
import {
  kandidatPenggantiKlien,
  konteksPenggantiKlien,
} from "../../../lib/pengganti-klien";
import {
  daftarPenggantiTersedia,
  labelKecocokanPengganti,
  targetDariSesiIzin,
} from "../../../lib/pengganti-inti";
import { useProfilAkun } from "../../../lib/profil-akun";
import { kirimNotif, tandaiSelesaiEntitas } from "../../../lib/notifikasi";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import AvatarGuru from "../../../components/AvatarGuru";
import BuktiLampiran from "../../../components/BuktiLampiran";
import { kunciLampiranIzin } from "../../../lib/foto-klien";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
  inisialDariNama,
} from "../../../lib/admin-data";
import { slugDariNama } from "../../../lib/jabatan";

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
  const [modePiket, setModePiket] = useState<ModePiket>("bebas");
  const [drafPengganti, setDrafPengganti] = useState<
    Record<string, string>
  >({});
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [emailPerSlug, setEmailPerSlug] = useState<Record<string, string>>({});
  const profil = useProfilAkun();

  useEffect(() => {
    const muat = () => {
      setDaftarIzin(bacaSemuaIzinAdmin());
      setSandi(bacaPengajuanSandi());
      const peta: Record<string, string> = {};
      for (const g of gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus())) {
        if (g.email) peta[slugDariNama(g.nama)] = g.email;
      }
      setEmailPerSlug(peta);
    };
    muat();
    setModePiket(bacaModePiket());
    const dengar = () => {
      muat();
      setModePiket(bacaModePiket());
    };
    window.addEventListener(EVENT_SINKRON_SERVER, dengar);
    window.addEventListener(EVENT_MODE_PIKET, dengar);
    return () => {
      window.removeEventListener(EVENT_SINKRON_SERVER, dengar);
      window.removeEventListener(EVENT_MODE_PIKET, dengar);
    };
  }, []);

  async function putuskan(pengajuan: IzinAdmin, status: StatusPengajuan) {
    const daftar = bacaDaftarIzin();
    if (!daftar.some((p) => p.id === pengajuan.id)) {
      mintaPopupHasil({
        sukses: false,
        judul: "Keputusan Gagal Disimpan",
        pesan: "Pengajuan izin tidak ditemukan lagi di daftar (mungkin sudah diputuskan atau dihapus). Muat ulang halaman lalu coba lagi.",
      });
      return;
    }
    setSibuk(pengajuan.id);
    const hasil = await simpanDaftarIzinTunggu(
      daftar.map((p) =>
        p.id === pengajuan.id ? { ...p, status } : p,
      ),
    );
    setSibuk(null);
    if (!hasil.ok) {
      mintaPopupHasil({
        sukses: false,
        judul: "Keputusan Gagal Disimpan",
        pesan: hasil.pesan ?? "Server menolak keputusan izin.",
      });
      return;
    }
    tandaiSelesaiEntitas(`izin:${pengajuan.id}`);
    kirimNotif(
      { tipe: "nama", nama: pengajuan.guru },
      "izin",
      status === "Di-ACC" ? "Pengajuan izin Di-ACC" : "Pengajuan izin Ditolak",
      `Izin ${pengajuan.kategori} Anda ${status === "Di-ACC" ? "telah disetujui" : "ditolak"} Admin Sekolah.`,
      { tautan: "/izin", kunciEntitas: `keputusan-izin:${pengajuan.id}:${status}`, peristiwa: "keputusan-izin" }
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

  async function simpanPengganti(
    pengajuan: IzinAdmin,
    sesiId: string,
    slug: string,
  ) {
    const kunciDraf = `${pengajuan.id}:${sesiId}`;
    const kandidat = kandidatPenggantiKlien().find((k) => k.slug === slug);
    const daftar = bacaDaftarIzin();
    const baru = daftar.map((p) => {
      if (p.id !== pengajuan.id) return p;
      const peta: PetaPengganti = { ...(p.pengganti ?? {}) };
      if (!slug || !kandidat) {
        delete peta[sesiId];
      } else {
        peta[sesiId] = {
          nama: kandidat.nama,
          slug: kandidat.slug,
          status: "ditunjuk",
          ditunjukOleh: profil.nama || "Admin Sekolah",
        };
      }
      return { ...p, pengganti: peta };
    });
    setSibuk(kunciDraf);
    const hasil = await simpanDaftarIzinTunggu(baru);
    setSibuk(null);
    if (!hasil.ok) {
      mintaPopupHasil({
        sukses: false,
        judul: "Guru Pengganti Gagal Disimpan",
        pesan: hasil.pesan ?? "Server menolak penunjukan guru pengganti.",
      });
      return;
    }
    setDaftarIzin(bacaSemuaIzinAdmin());
    mintaPopupHasil({
      sukses: true,
      judul: "Guru Pengganti Tersimpan",
      pesan: kandidat
        ? `${namaTampil(kandidat.nama)} ditunjuk menggantikan ${namaTampil(pengajuan.guru)} dan menerima notifikasi penunjukan.`
        : "Penunjukan guru pengganti dihapus.",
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
          <AvatarGuru
            email={emailPerSlug[slugDariNama(izin.guru)]}
            inisial={inisialDariNama(izin.guru)}
            nama={izin.guru}
            kelas="a-avatar"
          />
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
        {izin.buktiNama ? (
          <div style={{ marginTop: 10 }}>
            <strong>Bukti Pendukung:</strong> {izin.buktiNama}
            <BuktiLampiran
              kunci={kunciLampiranIzin(izin.id)}
              nama={izin.buktiNama}
              alt={`Bukti pendukung izin ${izin.guru}`}
            />
          </div>
        ) : null}
        {modePiket === "ditunjuk" &&
          status !== "Ditolak" &&
          sesiIzin.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <strong>Guru Pengganti (Mode Ditunjuk)</strong>
              {sesiIzin.map((sesi) => {
                const kini = izin.pengganti?.[sesi.id];
                const konteks = konteksPenggantiKlien(izin.id);
                const target = targetDariSesiIzin(izin, sesi.id, konteks.jadwal);
                const tersedia = target
                  ? daftarPenggantiTersedia(
                      kandidatPenggantiKlien(),
                      target,
                      konteks,
                    )
                  : [];
                const kunciDraf = `${izin.id}:${sesi.id}`;
                const nilaiDraf =
                  drafPengganti[kunciDraf] ??
                  (kini?.status === "ditunjuk" ? kini.slug : "");
                return (
                  <div key={sesi.id} style={{ marginTop: 10 }}>
                    <div className="l-pengajuan-meta">
                      {sesi.mapel} · {sesi.kelas} · {sesi.jam} —{" "}
                      {kini?.status === "ditunjuk"
                        ? `ditunjuk: ${namaTampil(kini.nama)}${kini.ditunjukOleh ? ` (oleh ${namaTampil(kini.ditunjukOleh)})` : ""}`
                        : kini?.status === "ditolak"
                          ? `${namaTampil(kini.nama)} menolak — perlu penunjukan ulang`
                          : "belum ada pengganti tertunjuk"}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 12,
                        marginTop: 8,
                      }}
                    >
                      <select
                        aria-label={`Guru pengganti ${sesi.mapel} kelas ${sesi.kelas}`}
                        value={nilaiDraf}
                        onChange={(e) =>
                          setDrafPengganti((lama) => ({
                            ...lama,
                            [kunciDraf]: e.target.value,
                          }))
                        }
                        style={{
                          flex: "1 1 220px",
                          minHeight: 48,
                          padding: "10px 12px",
                          borderRadius: 10,
                          border: "1.5px solid #cbd5e1",
                          background: "#fff",
                          fontSize: "1rem",
                        }}
                      >
                        <option value="">— Belum ditunjuk —</option>
                        {tersedia.map((k) => (
                          <option key={k.slug} value={k.slug}>
                            {namaTampil(k.nama)}
                            {target && labelKecocokanPengganti(k, target)
                              ? ` — ${labelKecocokanPengganti(k, target)}`
                              : ""}
                          </option>
                        ))}
                        {kini?.status === "ditunjuk" &&
                          !tersedia.some((k) => k.slug === kini.slug) && (
                            <option value={kini.slug}>
                              {namaTampil(kini.nama)} (tertunjuk saat ini)
                            </option>
                          )}
                      </select>
                      <button
                        type="button"
                        className="a-btn a-btn-hijau"
                        disabled={sibuk === kunciDraf}
                        onClick={() =>
                          void simpanPengganti(izin, sesi.id, nilaiDraf)
                        }
                      >
                        {sibuk === kunciDraf ? "Menyimpan…" : "Simpan Pengganti"}
                      </button>
                    </div>
                    {tersedia.length === 0 &&
                      kini?.status !== "ditunjuk" && (
                        <p className="l-pengajuan-meta" style={{ marginTop: 6 }}>
                          Tidak ada guru kosong di jam ini menurut jadwal,
                          izin, dan penunjukan lain.
                        </p>
                      )}
                  </div>
                );
              })}
            </div>
          )}
        {status === "Menunggu" && (
          <TombolKeputusan
            onAcc={() => void putuskan(izin, "Di-ACC")}
            onTolak={() => void putuskan(izin, "Ditolak")}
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
