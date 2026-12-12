"use client";

/* PENINJAU BERKAS EXCEL REKAP DH — pratinjau isi berkas persis
 * seperti yang akan diunduh (kop, kepala kolom hijau, baris nomor
 * kuning, guru→mapel→JP per tanggal→honor, JUMLAH TOTAL, blok tanda
 * tangan), digambar dari ModelLembarRekap yang sama dengan pembangun
 * workbook — pratinjau dan berkas tidak bisa beda isi.
 *
 * Periode belum terisi tetap ditinjau (permintaan user 2026-12-12:
 * "ada peninjau filenya walaupun belum di isi"; "meski belum di isi
 * atau di atur jika sudah ada data guru dan mapelnya di tulis"):
 * semua guru aktif + mapelnya tertulis, angka kosong, baris
 * penanda jujur di bawahnya, unduhan sama persis. */

import { useEffect, useState } from "react";
import { namaTampil } from "../lib/nama-gelar";
import {
  teksKotaTanggalTtd,
  unduhModelLembarRekapDH,
  type ModelLembarRekap,
} from "../lib/rekap-dh";
import "./peninjau-rekap.css";

/** Angka uang gaya akuntansi Excel berkas: 1.000.000,00; nol "-";
 *  minus dalam kurung. */
function angkaAkuntansi(n: number): string {
  if (!Number.isFinite(n) || n === 0) return "-";
  const teks = Math.abs(n).toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `(${teks})` : teks;
}

function DownloadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11m0 0 4.5-4.5M12 15 7.5 10.5" />
      <path d="M4 19.5h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export default function PeninjauRekapExcel({
  model,
  onTutup,
}: {
  model: ModelLembarRekap;
  onTutup: () => void;
}) {
  const [mengekspor, setMengekspor] = useState(false);
  const { kolom, teachers, settings } = model;
  const tarif = settings.tarifJp;
  const jumlahKolom = 4 + kolom.length + 4;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onTutup();
    };
    window.addEventListener("keydown", onKey);
    const overflowLama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflowLama;
    };
  }, [onTutup]);

  async function unduh() {
    if (mengekspor) return;
    setMengekspor(true);
    try {
      const namaBerkas = await unduhModelLembarRekapDH(model);
      const { mintaPopupHasil } = await import("../lib/popup-hasil");
      mintaPopupHasil({
        sukses: true,
        judul: "Ekspor Excel Berhasil",
        pesan: model.catatanKosong
          ? `Berkas ${namaBerkas} (${model.periodeLabel}, ${model.jumlahGuru} guru) sudah diunduh. Nama guru dan mata pelajaran tertulis; JP dan honor masih kosong karena belum ada sesi Di-ACC.`
          : `Berkas ${namaBerkas} (${model.periodeLabel}, ${model.jumlahGuru} guru) sudah diunduh.`,
      });
    } catch (e) {
      const { mintaPopupHasil } = await import("../lib/popup-hasil");
      mintaPopupHasil({
        sukses: false,
        judul: "Ekspor Excel Gagal",
        pesan:
          e instanceof Error && e.message
            ? e.message
            : "Terjadi kesalahan tak terduga saat membuat berkas Excel.",
      });
    } finally {
      setMengekspor(false);
    }
  }

  /* Hitungan persis pembangun workbook: honor baris = total JP baris
     (seluruh perDay) × tarif; total guru = honor + tunjangan + bonus
     − potongan. */
  const barisGuru = teachers.map((t) => {
    const baris = t.baris.map((b) => {
      const totalJp = b.perDay.reduce((s, v) => s + (v || 0), 0);
      return { ...b, totalJp, honor: totalJp * tarif };
    });
    const honorGuru = baris.reduce((s, b) => s + b.honor, 0);
    return {
      ...t,
      baris,
      total: honorGuru + t.tunjangan + t.bonus - t.potongan,
    };
  });
  const grandTotal = barisGuru.reduce((s, g) => s + g.total, 0);
  const totalJpSemua = barisGuru.reduce(
    (s, g) => s + g.baris.reduce((x, b) => x + b.totalJp, 0),
    0,
  );
  const formatRp = (n: number) =>
    `${n < 0 ? "−" : ""}Rp${Math.abs(Math.round(n)).toLocaleString("id-ID")}`;

  return (
    <div className="pr-latar" onClick={onTutup}>
      <div
        className="pr-lembar"
        role="dialog"
        aria-modal="true"
        aria-label="Peninjau berkas Excel rekap"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pr-kepala">
          <div className="pr-kepala-teks">
            <h2>Peninjau Berkas Excel</h2>
            <div className="pr-chip-baris">
              <span className="pr-chip">{model.periodeLabel}</span>
              <span className="pr-chip">{model.jumlahGuru} guru</span>
              {model.catatanKosong ? (
                <span className="pr-chip pr-chip-awas">
                  Belum ada sesi Di-ACC
                </span>
              ) : (
                <span className="pr-chip pr-chip-ok">Sudah terisi</span>
              )}
            </div>
          </div>
          <button
            type="button"
            className="pr-x"
            aria-label="Tutup peninjau"
            onClick={onTutup}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="pr-ringkasan" aria-label="Ringkasan rekap">
          <div className="pr-ringkas-item">
            <span className="pr-ringkas-label">Total JP</span>
            <strong>{totalJpSemua} JP</strong>
          </div>
          <div className="pr-ringkas-item">
            <span className="pr-ringkas-label">Jumlah Guru</span>
            <strong>{model.jumlahGuru} guru</strong>
          </div>
          <div className="pr-ringkas-item pr-ringkas-total">
            <span className="pr-ringkas-label">Jumlah Total</span>
            <strong>{formatRp(grandTotal)}</strong>
          </div>
        </div>

        <div className="pr-gulir">
          <div className="pr-kertas">
            <div className="pr-kop">
              <div className="pr-judul">{settings.judulRekap}</div>
              <div className="pr-yayasan">{settings.namaYayasan}</div>
              <div className="pr-periode">Periode: {model.periodeLabel}</div>
            </div>
            <p className="pr-petunjuk-geser">
              Geser tabel ke samping untuk melihat kolom berikutnya.
              Nama guru tetap terlihat di kiri.
            </p>
            <div className="pr-tabel-bungkus">
              <table className="pr-tabel">
                <thead>
                  <tr>
                    <th rowSpan={2}>No.</th>
                    <th rowSpan={2}>NAMA GURU</th>
                    <th rowSpan={2}>KELAS</th>
                    <th rowSpan={2}>BID. STUDY</th>
                    <th colSpan={kolom.length}>Tanggal</th>
                    <th rowSpan={2}>Jumlah JP</th>
                    <th rowSpan={2}>Tunjangan Jabatan</th>
                    <th rowSpan={2}>Jumlah Honor</th>
                    <th rowSpan={2}>Total</th>
                  </tr>
                  <tr>
                    {kolom.map((k, i) => (
                      <th key={i}>{k.nomor}</th>
                    ))}
                  </tr>
                  <tr className="pr-nomor-kolom">
                    {Array.from({ length: jumlahKolom }, (_, i) => (
                      <th key={i}>{i + 1}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {barisGuru.map((g, gi) =>
                    g.baris.map((b, bi) => (
                      <tr
                        key={`${gi}-${bi}`}
                        className={
                          (gi % 2 === 1 ? "pr-grup-genap " : "") +
                          (bi === 0 ? "pr-grup-awal" : "")
                        }
                      >
                        {bi === 0 ? (
                          <>
                            <td
                              rowSpan={g.baris.length}
                              className="pr-tengah pr-no"
                            >
                              {gi + 1}
                            </td>
                            <td rowSpan={g.baris.length} className="pr-nama">
                              <span className="pr-nama-teks">
                                {namaTampil(g.nama)}
                              </span>
                              {g.baris.every((x) => x.totalJp === 0) ? (
                                <span className="pr-nama-sub">
                                  Belum ada JP periode ini
                                </span>
                              ) : null}
                            </td>
                          </>
                        ) : null}
                        <td className="pr-tengah">{b.jenjang}</td>
                        <td
                          className={
                            "pr-mapel" +
                            (b.mapel.startsWith("—") ? " pr-mapel-kosong" : "")
                          }
                        >
                          {b.mapel}
                        </td>
                        {kolom.map((k, i) => {
                          const v = model.bulanKalender
                            ? (b.perDay[k.nomor - 1] ?? 0)
                            : (b.perDay[i] ?? 0);
                          return (
                            <td
                              key={i}
                              className={
                                "pr-tengah" + (k.merah ? " pr-merah" : "")
                              }
                            >
                              {v ? v : ""}
                            </td>
                          );
                        })}
                        <td className="pr-tengah pr-jp">{b.totalJp}</td>
                        {bi === 0 ? (
                          <td rowSpan={g.baris.length} className="pr-uang">
                            {g.tunjangan ? angkaAkuntansi(g.tunjangan) : ""}
                          </td>
                        ) : null}
                        <td className="pr-uang">{angkaAkuntansi(b.honor)}</td>
                        {bi === 0 ? (
                          <td rowSpan={g.baris.length} className="pr-uang">
                            {angkaAkuntansi(g.total)}
                          </td>
                        ) : null}
                      </tr>
                    )),
                  )}
                  {model.catatanKosong ? (
                    <tr>
                      <td colSpan={jumlahKolom} className="pr-kosong">
                        {model.catatanKosong}
                      </td>
                    </tr>
                  ) : null}
                  <tr className="pr-total">
                    <td colSpan={jumlahKolom - 1}>JUMLAH TOTAL</td>
                    <td className="pr-uang">{angkaAkuntansi(grandTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="pr-ttd">
              <div>{teksKotaTanggalTtd(model)}</div>
              <div>Mengetahui</div>
              <div>{settings.jabatanTtd}</div>
              <div className="pr-ttd-ruang" />
              <div className="pr-ttd-nama">{settings.namaTtd}</div>
            </div>
          </div>
        </div>

        <div className="pr-kaki">
          <p>
            {model.catatanKosong
              ? "Nama guru dan mata pelajaran sudah tertulis; JP dan honor terisi sesudah presensi Di-ACC. Unduhan sama persis dengan pratinjau ini."
              : "Isi pratinjau ini sama persis dengan berkas Excel yang diunduh."}
          </p>
          <div className="pr-kaki-tombol">
            <button
              type="button"
              className="pr-tutup"
              onClick={onTutup}
            >
              Tutup
            </button>
            <button
              type="button"
              className="a-btn a-btn-oranye pr-unduh"
              onClick={unduh}
              disabled={mengekspor}
              aria-busy={mengekspor}
            >
              <DownloadIcon />{" "}
              {mengekspor ? "Menyiapkan..." : "Unduh Excel"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
