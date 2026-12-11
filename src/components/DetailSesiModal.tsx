"use client";

import { useEffect, useState } from "react";
import {
  jpEfektifSesi,
  rentangJamSesi,
  type SesiPresensi,
} from "../lib/sesi";
import { kodeSesi } from "../lib/sesi-tampil";
import { tautanPeta, teksKoordinat } from "../lib/lokasi";
import { kunciLampiranBanding, useFotoBuktiServer, useFotoLampiranServer } from "../lib/foto-klien";
import {
  bacaBandingKode,
  type BandingTersimpan,
} from "../lib/banding";

/* Modal Detail Sesi (LIHAT SAJA) — pola & isi sama persis dengan modal
   detail di Verifikasi (kelas v-* dari admin/verifikasi.css), tetapi
   tanpa tombol ACC/Tolak: dipakai halaman Riwayat Semua Guru untuk
   menampilkan data lengkap satu sesi dari simpanan sesi nyata. */

function CrossIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8h2.2l1.7-2.5h8.2L17.8 8H20a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8Z" />
      <circle cx="12" cy="13" r="3.4" />
    </svg>
  );
}

function SwapIcon() {
  return (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h13l-3.5-3.5" />
      <path d="M20 17H7l3.5 3.5" />
    </svg>
  );
}

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function formatTanggal(iso: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!cocok) return iso;
  const bulan = NAMA_BULAN[Number(cocok[2]) - 1] ?? cocok[2];
  return `${Number(cocok[3])} ${bulan} ${cocok[1]}`;
}

/* Foto bukti besar: foto server (fotoId) didahulukan, selain itu foto
   lokal; foto server yang sudah terhapus otomatis (>60 hari) tampil
   sebagai placeholder jelas, bukan gambar rusak — sama seperti
   Verifikasi. */
function FotoBesar({ sesi }: { sesi: SesiPresensi }) {
  const [gagalImg, setGagalImg] = useState(false);
  /* Jalur baca bersama ber-header otorisasi (lib/foto-klien). */
  const fotoServer = useFotoBuktiServer(sesi.fotoId ?? null);
  const src = sesi.fotoId ? fotoServer.src : (sesi.fotoDataUrl ?? null);
  if (sesi.fotoId && fotoServer.memuat) {
    return (
      <div className="v-foto-kosong">
        <CameraIcon />
        <span>Memuat foto bukti…</span>
      </div>
    );
  }
  if (src && !gagalImg) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="v-foto-besar"
        src={src}
        alt={`Foto bukti ${sesi.guruNama}`}
        onError={() => setGagalImg(true)}
      />
    );
  }
  return (
    <div className="v-foto-kosong">
      <CameraIcon />
      <span>
        {sesi.fotoId && fotoServer.terhapus
          ? "Foto bukti sudah dihapus (lebih dari 60 hari)."
          : sesi.fotoId
            ? "Foto bukti gagal dimuat. Periksa koneksi lalu coba lagi."
            : "Foto bukti tidak tersimpan di perangkat ini."}
      </span>
    </div>
  );
}

/* Foto lampiran banding guru (isi berkasnya kini tersimpan di server
   sebagai lampiran "banding:<kodeSesi>" — dulu hanya nama berkas). */
function FotoBanding({ sesi }: { sesi: SesiPresensi }) {
  const kode = kodeSesi(sesi).replace(/^#/, "");
  const lampiran = useFotoLampiranServer(kunciLampiranBanding(kode));
  if (lampiran.memuat || !lampiran.src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="v-foto-besar"
      src={lampiran.src}
      alt={`Foto bukti banding ${sesi.guruNama}`}
      style={{ marginTop: 10 }}
    />
  );
}

/* Status banding sesi ini: catatan banding per sesi kini server-first
   di Turso lewat lib/banding (cermin lokal kunci
   presensi-v2:banding:<kode> yang sama seperti BandingForm). */
function bacaBanding(sesi: SesiPresensi): BandingTersimpan | null {
  return bacaBandingKode(kodeSesi(sesi).replace(/^#/, ""));
}

export default function DetailSesiModal({
  sesi,
  onTutup,
}: {
  sesi: SesiPresensi;
  onTutup: () => void;
}) {
  const [banding, setBanding] = useState<BandingTersimpan | null>(null);

  /* Tutup dengan tombol Escape, seperti modal lain. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onTutup();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onTutup]);

  useEffect(() => {
    setBanding(bacaBanding(sesi));
  }, [sesi]);

  const jp = jpEfektifSesi(sesi);
  const kelas = sesi.kelas ?? sesi.ruang ?? "-";
  const ruang = sesi.ruang ?? sesi.kelas;
  const berlangsung = sesi.statusSesi === "berlangsung";
  const menggantikan = sesi.menggantikan ?? sesi.piketInfo?.digantiNama;
  const alasanPiket = sesi.alasanPiket ?? sesi.piketInfo?.alasan;

  return (
    <div
      className="a-modal-latar"
      role="dialog"
      aria-modal="true"
      aria-label="Detail sesi presensi"
      onClick={onTutup}
    >
      <div
        className="a-modal"
        style={{ position: "relative" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="v-modal-x"
          aria-label="Tutup detail sesi"
          onClick={onTutup}
        >
          <CrossIcon />
        </button>
        <h2>Detail Sesi</h2>
        <p className="a-modal-sub">
          {sesi.guruNama} — {sesi.mapel}
          {sesi.jenjang ? ` · ${sesi.jenjang}` : ""}
        </p>

        <FotoBesar sesi={sesi} />

        <div className="v-info-grid">
          <div className="v-info-baris">
            <span className="v-info-label">Jenis</span>
            <span className="v-info-nilai">
              {sesi.jenis === "piket" ? "Guru Piket" : "Presensi Mengajar"}
            </span>
          </div>
          <div className="v-info-baris">
            <span className="v-info-label">Status Verifikasi</span>
            <span className="v-info-nilai">
              {sesi.statusVerifikasi === "acc"
                ? "Di-ACC"
                : sesi.statusVerifikasi === "tolak"
                  ? "Ditolak"
                  : "Menunggu Verifikasi"}
            </span>
          </div>
          <div className="v-info-baris">
            <span className="v-info-label">Tanggal</span>
            <span className="v-info-nilai">{formatTanggal(sesi.tanggal)}</span>
          </div>
          <div className="v-info-baris">
            <span className="v-info-label">Jam</span>
            <span className="v-info-nilai">{rentangJamSesi(sesi)} WIB</span>
          </div>
          <div className="v-info-baris">
            <span className="v-info-label">Kelas</span>
            <span className="v-info-nilai">{kelas}</span>
          </div>
          {ruang ? (
            <div className="v-info-baris">
              <span className="v-info-label">Ruang</span>
              <span className="v-info-nilai">{ruang}</span>
            </div>
          ) : null}
          {sesi.materi ? (
            <div className="v-info-baris">
              <span className="v-info-label">Materi</span>
              <span className="v-info-nilai">{sesi.materi}</span>
            </div>
          ) : null}
          <div className="v-info-baris">
            <span className="v-info-label">JP Efektif</span>
            <span className="v-info-nilai">
              {jp} JP dari {sesi.jpRencana} JP rencana
            </span>
          </div>
          {sesi.statusSesi ? (
            <div className="v-info-baris">
              <span className="v-info-label">Penyelesaian</span>
              <span className="v-info-nilai">
                {sesi.statusSesi === "berlangsung"
                  ? "Masih Berlangsung"
                  : sesi.statusSesi === "tidak-selesai"
                    ? "Tidak Selesai"
                    : sesi.statusSesi === "selesai-otomatis"
                      ? "Selesai (Otomatis)"
                      : "Selesai"}
              </span>
            </div>
          ) : null}
          <div className="v-info-baris">
            <span className="v-info-label">Lokasi</span>
            <span className="v-info-nilai">
              {sesi.lokasi
                ? (sesi.lokasi.alamat ??
                  teksKoordinat(sesi.lokasi.lat, sesi.lokasi.lng))
                : "Lokasi tidak tersedia"}
            </span>
          </div>
          {sesi.lokasi ? (
            <>
              <div className="v-info-baris">
                <span className="v-info-label">Koordinat</span>
                <span className="v-info-nilai">
                  {teksKoordinat(sesi.lokasi.lat, sesi.lokasi.lng)} ·
                  akurasi ±{Math.round(sesi.lokasi.akurasi)} m
                </span>
              </div>
              <div className="v-info-baris">
                <span className="v-info-label">Peta</span>
                <span className="v-info-nilai">
                  <a
                    className="v-info-link"
                    href={tautanPeta(sesi.lokasi.lat, sesi.lokasi.lng)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Lihat di Peta
                  </a>
                </span>
              </div>
            </>
          ) : null}
        </div>

        {sesi.jenis === "piket" ? (
          <div className="a-kotak-info v-blok-tambahan">
            <div className="a-baris">
              <SwapIcon />
              <span>
                Menggantikan: {menggantikan ?? "-"} · Alasan: {alasanPiket ?? "-"}
              </span>
            </div>
          </div>
        ) : null}

        {sesi.alasanTidakSelesai ? (
          <div className="v-blok-tambahan">
            <span className="a-label">Alasan Tidak Selesai</span>
            <div className="a-kotak-info">
              <p className="v-keterangan">{sesi.alasanTidakSelesai}</p>
            </div>
          </div>
        ) : null}

        {sesi.hasilBeku?.keterangan ? (
          <div className="v-blok-tambahan">
            <span className="a-label">Keterangan Gaji</span>
            <div className="a-kotak-info">
              <p className="v-keterangan">{sesi.hasilBeku.keterangan}</p>
            </div>
          </div>
        ) : null}

        {sesi.statusVerifikasi === "tolak" && sesi.alasanTolak ? (
          <div className="a-error v-blok-tambahan">Alasan penolakan: {sesi.alasanTolak}</div>
        ) : null}

        {banding ? (
          <div className="v-blok-tambahan">
            <span className="a-pill a-pill-peach">Banding Diajukan</span>{" "}
            <span className="v-keterangan">
              Guru mengajukan banding atas penolakan ini — menunggu peninjauan
              Admin Sekolah.
              {banding.alasan ? ` Alasan: ${banding.alasan}` : ""}
              {banding.fotoNama ? ` Foto bukti tambahan: ${banding.fotoNama}.` : ""}
            </span>
            {banding.fotoNama ? <FotoBanding sesi={sesi} /> : null}
          </div>
        ) : null}

        {berlangsung && sesi.statusVerifikasi === "menunggu" ? (
          <div className="v-blok-tambahan">
            <span className="a-pill a-pill-peach">Masih Berjalan</span>{" "}
            <span className="v-keterangan">
              Sesi ini masih berlangsung — JP belum final.
            </span>
          </div>
        ) : null}

        <div className="a-modal-aksi">
          <button
            type="button"
            className="a-btn a-btn-abu a-btn-penuh"
            onClick={onTutup}
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
