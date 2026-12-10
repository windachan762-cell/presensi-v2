"use client";

import "./riwayat-login.css";
import { useEffect, useState } from "react";
import {
  waktuLogin,
  type EntriRiwayatLogin,
} from "../lib/riwayat-login";
import { bacaSesiLogin } from "../lib/sesi-login";

/**
 * Daftar RIWAYAT LOGIN — tampilan menyamai web V1: avatar inisial,
 * nama tebal (+ lencana "Sesi ini" pada sesi yang sedang berjalan),
 * nama perangkat semibold + pil jenis perangkat + penanda
 * "via Aplikasi" untuk WebView APK, baris "{peramban} · {os}", lalu
 * IP utuh (mono, boleh membungkus) · waktu login bersahabat WIB.
 * Hanya login BERHASIL yang tercatat (semantik V1).
 */

function inisialNama(nama: string | null | undefined): string {
  const bersih = (nama ?? "").trim();
  if (!bersih) return "?";
  const kata = bersih.split(/\s+/).filter(Boolean);
  const huruf = (kata[0]?.[0] ?? "") + (kata.length > 1 ? kata[kata.length - 1][0] : "");
  return huruf.toUpperCase() || "?";
}

export default function RiwayatLogin({
  entri,
  teksKosong = "Belum ada riwayat login tercatat.",
}: {
  entri: EntriRiwayatLogin[];
  teksKosong?: string;
}) {
  /* Id sesi berjalan dibaca sesudah mount (penyimpanan peramban)
     untuk lencana "Sesi ini" — pola yang sama dengan V1 (baris yang
     session_id-nya sama dengan sesi pemanggil). */
  const [idSesiBerjalan, setIdSesiBerjalan] = useState<string | null>(null);
  useEffect(() => {
    setIdSesiBerjalan(bacaSesiLogin()?.idSesi ?? null);
  }, [entri]);

  if (entri.length === 0) {
    return <p className="rl-kosong">{teksKosong}</p>;
  }
  return (
    <div className="rl-list">
      {entri.map((e, i) => {
        const info = e.info;
        const metaPeramban = [info.peramban, info.os]
          .filter(Boolean)
          .join(" · ");
        return (
          <div className="rl-row" key={`${e.idSesi || e.pada}-${i}`}>
            <span className="rl-avatar" aria-hidden="true">
              {inisialNama(e.nama)}
            </span>
            <div className="rl-teks">
              <div className="rl-baris-nama">
                <span className="rl-nama">{e.nama || "—"}</span>
                {idSesiBerjalan && e.idSesi === idSesiBerjalan && (
                  <span className="rl-pill rl-pill-sesi">Sesi ini</span>
                )}
              </div>
              <div className="rl-baris-perangkat">
                <span className="rl-perangkat">{info.namaPerangkat}</span>
                {info.jenisPerangkat && (
                  <span className="rl-jenis">{info.jenisPerangkat}</span>
                )}
                {info.viaAplikasi && (
                  <span className="rl-via">via Aplikasi</span>
                )}
              </div>
              {metaPeramban && <div className="rl-sub">{metaPeramban}</div>}
              <div className="rl-sub rl-mono">
                {e.ip || "—"} · {waktuLogin(e.pada)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
