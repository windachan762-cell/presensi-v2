"use client";

/* Saklar preferensi notifikasi PER AKUN (induk + per kategori),
   dipakai Pengaturan Guru dan Pengaturan Admin Sekolah. Tersimpan
   di server per email (setelan notif-pref:<email>) sehingga berlaku
   di semua perangkat. Kategori mati tidak tampil di lonceng dan
   tidak menambah badge; notifikasi keamanan penting tetap tampil. */

import { useEffect, useState } from "react";
import { bacaSnapshotAkunServer } from "../lib/akun-server";
import {
  DAFTAR_KATEGORI_NOTIF,
  PREFERENSI_NOTIF_AWAL,
  bacaPreferensiNotif,
  simpanPreferensiNotif,
  type KategoriNotif,
  type PreferensiNotif,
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

export default function PreferensiNotifikasi() {
  const [email, setEmail] = useState("");
  const [pref, setPref] = useState<PreferensiNotif>(PREFERENSI_NOTIF_AWAL);

  useEffect(() => {
    const e = (bacaSnapshotAkunServer()?.email ?? "").trim().toLowerCase() ?? "";
    setEmail(e);
    if (e) setPref(bacaPreferensiNotif(e));
    // Tarikan server preferensi tiba sesudah render pertama: baca
    // ulang berkala singkat agar saklar mengikuti nilai server.
    const id = window.setInterval(() => {
      if (e) setPref(bacaPreferensiNotif(e));
    }, 3000);
    const berhenti = window.setTimeout(() => window.clearInterval(id), 12000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(berhenti);
    };
  }, []);

  function ubah(baru: PreferensiNotif) {
    setPref(baru);
    if (email) simpanPreferensiNotif(email, baru);
  }

  return (
    <div className="pn-grup">
      <BarisSaklar
        label="Semua Notifikasi"
        sub="Saklar utama notifikasi akun Anda di semua perangkat"
        aktif={pref.induk}
        onUbah={(v) => ubah({ ...pref, induk: v })}
      />
      {DAFTAR_KATEGORI_NOTIF.map((k) => (
        <BarisSaklar
          key={k.kunci}
          label={k.label}
          sub={k.sub}
          aktif={pref.induk && pref.kategori[k.kunci]}
          nonaktif={!pref.induk}
          onUbah={(v) =>
            ubah({
              ...pref,
              kategori: { ...pref.kategori, [k.kunci as KategoriNotif]: v },
            })
          }
        />
      ))}
      <p className="pn-catatan">
        Kategori yang dimatikan tidak tampil di lonceng dan tidak menambah
        angka penanda. Peringatan keamanan akun (kode pemulihan dipakai,
        kata sandi sementara) tetap selalu tampil.
      </p>
    </div>
  );
}
