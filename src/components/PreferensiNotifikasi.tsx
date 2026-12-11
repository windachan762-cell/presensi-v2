"use client";

/* Saklar notifikasi PER JENIS (peristiwa granular):
   - PreferensiNotifikasi: preferensi akun sendiri, tersimpan server
     per email (notif-pref:<email>), berlaku semua perangkat.
     Akun admin/pemilik melihat kelompok Admin Sekolah + Guru;
     guru biasa hanya kelompok Guru.
   - SaklarJenisGlobalAdmin: saklar global Admin Sekolah per jenis
     (setelan notif-jenis-global) — jenis mati tidak tampil, tidak
     menambah badge, dan tidak di-push untuk akun mana pun.
   Keamanan akun terkunci ON di kedua lapisan. */

import { useEffect, useState } from "react";
import { bacaSnapshotAkunServer } from "../lib/akun-server";
import {
  DAFTAR_PERISTIWA_NOTIF,
  EVENT_NOTIF_GLOBAL,
  PREFERENSI_NOTIF_AWAL,
  bacaPreferensiNotif,
  bacaSaklarJenisGlobal,
  normalisasiSaklarJenisGlobal,
  peranNotifDari,
  simpanPreferensiNotif,
  simpanSaklarJenisGlobal,
  type DefinisiPeristiwaNotif,
  type PreferensiNotif,
  type SaklarJenisGlobal,
} from "../lib/notifikasi";
import "./preferensi-notifikasi.css";

function BarisSaklar({
  label,
  sub,
  aktif,
  nonaktif,
  onUbah,
}: {
  label: string;
  sub: string;
  aktif: boolean;
  nonaktif?: boolean;
  onUbah: (v: boolean) => void;
}) {
  return (
    <div className="pn-baris">
      <div className="pn-teks">
        <span className="pn-label">{label}</span>
        <span className="pn-sub">{sub}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={aktif}
        aria-label={label}
        className={"pn-saklar" + (aktif ? " pn-nyala" : "")}
        disabled={nonaktif}
        onClick={() => onUbah(!aktif)}
      >
        <span className="pn-kenop" />
      </button>
    </div>
  );
}

function KelompokPeristiwa({
  judul,
  daftar,
  nilai,
  indukAktif,
  global,
  onUbah,
}: {
  judul: string;
  daftar: DefinisiPeristiwaNotif[];
  nilai: Record<string, boolean>;
  indukAktif: boolean;
  global?: SaklarJenisGlobal;
  onUbah: (kunci: string, v: boolean) => void;
}) {
  return (
    <>
      <h3 className="pn-judul-grup">{judul}</h3>
      {daftar.map((d) => {
        const globalMati = global !== undefined && global[d.kunci] === false;
        return (
          <BarisSaklar
            key={d.kunci}
            label={d.label}
            sub={
              d.terkunci
                ? `${d.sub} (terkunci aktif)`
                : globalMati
                  ? `${d.sub} — dimatikan Admin Sekolah untuk semua akun`
                  : d.sub
            }
            aktif={d.terkunci ? true : indukAktif && !globalMati && nilai[d.kunci] !== false}
            nonaktif={d.terkunci || !indukAktif || globalMati}
            onUbah={(v) => onUbah(d.kunci, v)}
          />
        );
      })}
    </>
  );
}

export default function PreferensiNotifikasi() {
  const [email, setEmail] = useState("");
  const [peranAdmin, setPeranAdmin] = useState(false);
  const [pref, setPref] = useState<PreferensiNotif>(PREFERENSI_NOTIF_AWAL);
  const [global, setGlobal] = useState<SaklarJenisGlobal>(() =>
    normalisasiSaklarJenisGlobal(null),
  );

  useEffect(() => {
    const snap = bacaSnapshotAkunServer();
    const e = (snap?.email ?? "").trim().toLowerCase();
    setEmail(e);
    setPeranAdmin(peranNotifDari(snap?.peran ?? "guru") === "admin");
    if (e) setPref(bacaPreferensiNotif(e));
    setGlobal(bacaSaklarJenisGlobal());
    const segarkan = () => {
      if (e) setPref(bacaPreferensiNotif(e));
      setGlobal(bacaSaklarJenisGlobal());
    };
    window.addEventListener(EVENT_NOTIF_GLOBAL, segarkan);
    const id = window.setInterval(segarkan, 3000);
    const berhenti = window.setTimeout(() => window.clearInterval(id), 12000);
    return () => {
      window.removeEventListener(EVENT_NOTIF_GLOBAL, segarkan);
      window.clearInterval(id);
      window.clearTimeout(berhenti);
    };
  }, []);

  function ubah(baru: PreferensiNotif) {
    setPref(baru);
    if (email) simpanPreferensiNotif(email, baru);
  }

  const ubahPeristiwa = (kunci: string, v: boolean) =>
    ubah({ ...pref, peristiwa: { ...pref.peristiwa, [kunci]: v } });

  return (
    <div className="pn-grup">
      <BarisSaklar
        label="Semua Notifikasi"
        sub="Saklar utama notifikasi akun Anda di semua perangkat"
        aktif={pref.induk}
        onUbah={(v) => ubah({ ...pref, induk: v })}
      />
      {peranAdmin && (
        <KelompokPeristiwa
          judul="Notifikasi Admin Sekolah"
          daftar={DAFTAR_PERISTIWA_NOTIF.filter((d) => d.saluran === "admin")}
          nilai={pref.peristiwa}
          indukAktif={pref.induk}
          global={global}
          onUbah={ubahPeristiwa}
        />
      )}
      <KelompokPeristiwa
        judul="Notifikasi Guru"
        daftar={DAFTAR_PERISTIWA_NOTIF.filter((d) => d.saluran === "guru")}
        nilai={pref.peristiwa}
        indukAktif={pref.induk}
        global={global}
        onUbah={ubahPeristiwa}
      />
      <p className="pn-catatan">
        Jenis yang dimatikan tidak tampil di lonceng, tidak menambah angka
        penanda, dan tidak dikirim sebagai push ke akun Anda. Peringatan
        keamanan akun (kode pemulihan dipakai, kata sandi sementara) tetap
        selalu tampil.
      </p>
    </div>
  );
}

/** Saklar global per jenis — hanya dirender di menu Admin Notifikasi.
    Berlaku untuk SEMUA akun: jenis mati hilang dari lonceng, badge,
    dan push siapa pun (kecuali keamanan akun yang terkunci). */
export function SaklarJenisGlobalAdmin() {
  const [global, setGlobal] = useState<SaklarJenisGlobal>(() =>
    normalisasiSaklarJenisGlobal(null),
  );

  useEffect(() => {
    setGlobal(bacaSaklarJenisGlobal());
    const segarkan = () => setGlobal(bacaSaklarJenisGlobal());
    window.addEventListener(EVENT_NOTIF_GLOBAL, segarkan);
    const id = window.setInterval(segarkan, 3000);
    const berhenti = window.setTimeout(() => window.clearInterval(id), 12000);
    return () => {
      window.removeEventListener(EVENT_NOTIF_GLOBAL, segarkan);
      window.clearInterval(id);
      window.clearTimeout(berhenti);
    };
  }, []);

  function ubah(kunci: string, v: boolean) {
    const baru = { ...global, [kunci]: v };
    setGlobal(normalisasiSaklarJenisGlobal(baru));
    simpanSaklarJenisGlobal(baru);
  }

  return (
    <div className="pn-grup">
      <KelompokPeristiwa
        judul="Notifikasi Admin Sekolah"
        daftar={DAFTAR_PERISTIWA_NOTIF.filter((d) => d.saluran === "admin")}
        nilai={global}
        indukAktif
        onUbah={ubah}
      />
      <KelompokPeristiwa
        judul="Notifikasi Guru"
        daftar={DAFTAR_PERISTIWA_NOTIF.filter((d) => d.saluran === "guru")}
        nilai={global}
        indukAktif
        onUbah={ubah}
      />
    </div>
  );
}
