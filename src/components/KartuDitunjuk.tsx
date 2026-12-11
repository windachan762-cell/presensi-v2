"use client";

/* Kartu "Ditunjuk Menggantikan" — hanya hidup di Mode Ditunjuk.
   Menampilkan penunjukan guru pengganti untuk guru yang login
   (menunggu persetujuan / sudah disetujui), tombol Tolak, dan
   jalan masuk presensi piket. Di Mode Bebas komponen ini tidak
   menampilkan apa pun (penunjukan tidak mengikat). */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { bacaDaftarIzin, simpanDaftarIzinTunggu } from "../lib/izin";
import { bacaJadwalGuru } from "../lib/jadwal-guru";
import { slugGuru } from "../lib/jadwal-guru";
import { bacaModePiket, EVENT_MODE_PIKET } from "../lib/mode-piket";
import {
  penunjukanUntukPengganti,
  type ReservasiPengganti,
} from "../lib/pengganti-inti";
import { identitasGuruBerjalan } from "../lib/identitas-guru";
import { hariIniWIB } from "../lib/periode";
import { mintaPopupHasil } from "../lib/popup-hasil";
import { EVENT_SINKRON_SERVER } from "../lib/sinkron-server";
import { namaTampil } from "../lib/nama-gelar";
import "./kartu-ditunjuk.css";

export default function KartuDitunjuk() {
  const [daftar, setDaftar] = useState<ReservasiPengganti[]>([]);
  const [menolak, setMenolak] = useState<string | null>(null);

  const muat = useCallback(() => {
    if (bacaModePiket() !== "ditunjuk") {
      setDaftar([]);
      return;
    }
    const saya = identitasGuruBerjalan();
    if (!saya) {
      setDaftar([]);
      return;
    }
    const hariIni = hariIniWIB();
    const semua = penunjukanUntukPengganti(
      slugGuru(saya.nama),
      bacaDaftarIzin(),
      bacaJadwalGuru(),
    ).filter((r) => r.tanggal >= hariIni);
    setDaftar(semua);
  }, []);

  useEffect(() => {
    muat();
    const dengar = () => muat();
    window.addEventListener(EVENT_SINKRON_SERVER, dengar);
    window.addEventListener(EVENT_MODE_PIKET, dengar);
    window.addEventListener("focus", dengar);
    return () => {
      window.removeEventListener(EVENT_SINKRON_SERVER, dengar);
      window.removeEventListener(EVENT_MODE_PIKET, dengar);
      window.removeEventListener("focus", dengar);
    };
  }, [muat]);

  if (daftar.length === 0) return null;

  const tolak = async (r: ReservasiPengganti) => {
    setMenolak(`${r.izinId}:${r.sesiId}`);
    try {
      const semua = bacaDaftarIzin();
      const baru = semua.map((iz) => {
        if (iz.id !== r.izinId) return iz;
        const peta = { ...(iz.pengganti ?? {}) };
        const kini = peta[r.sesiId];
        if (!kini) return iz;
        peta[r.sesiId] = {
          ...kini,
          status: "ditolak" as const,
          ditolakPada: new Date().toISOString(),
        };
        return { ...iz, pengganti: peta };
      });
      const hasil = await simpanDaftarIzinTunggu(baru);
      if (!hasil.ok) {
        mintaPopupHasil({
          sukses: false,
          judul: "Penolakan Gagal Terkirim",
          pesan: hasil.pesan ?? "Server menolak penolakan penunjukan.",
        });
        return;
      }
      mintaPopupHasil({
        sukses: true,
        judul: "Penunjukan Ditolak",
        pesan: `Reservasi sesi ${r.mapel} kelas ${r.kelas} dilepas. Guru yang absen dan Admin Sekolah sudah diberi tahu.`,
      });
      muat();
    } finally {
      setMenolak(null);
    }
  };

  return (
    <section className="kd-bungkus" aria-label="Ditunjuk Menggantikan">
      <h2 className="kd-judul">Ditunjuk Menggantikan</h2>
      {daftar.map((r) => {
        const kunci = `${r.izinId}:${r.sesiId}`;
        const hariIni = r.tanggal === hariIniWIB();
        return (
          <article className="kd-kartu" key={kunci}>
            <div className="kd-atas">
              <strong>
                {r.mapel} · Kelas {r.kelas}
                {r.ruang ? ` · ${r.ruang}` : ""}
              </strong>
              <span
                className={
                  r.statusIzin === "Di-ACC" ? "kd-pil kd-pil-acc" : "kd-pil"
                }
              >
                {r.statusIzin === "Di-ACC"
                  ? "Izin Disetujui"
                  : "Menunggu Persetujuan Admin Sekolah"}
              </span>
            </div>
            <p className="kd-isi">
              Menggantikan {namaTampil(r.guruIzinNama)} — {r.tanggal},{" "}
              {r.jamMulai}–{r.jamSelesai} WIB
              {r.ditunjukOleh
                ? ` · Ditunjuk oleh ${namaTampil(r.ditunjukOleh)}`
                : ""}
            </p>
            <div className="kd-aksi">
              {r.statusIzin === "Di-ACC" && hariIni ? (
                <Link
                  className="kd-tombol kd-tombol-utama"
                  href={`/piket?izin=${encodeURIComponent(r.izinId)}&sesi=${encodeURIComponent(r.sesiId)}`}
                >
                  Mulai Presensi Piket
                </Link>
              ) : (
                <span className="kd-catatan">
                  {r.statusIzin === "Di-ACC"
                    ? "Presensi piket dibuka pada hari sesi berlangsung."
                    : "Sesi ter-reservasi untuk Anda setelah izin disetujui."}
                </span>
              )}
              <button
                type="button"
                className="kd-tombol kd-tombol-tolak"
                disabled={menolak === kunci}
                onClick={() => void tolak(r)}
              >
                {menolak === kunci ? "Mengirim…" : "Tolak"}
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
