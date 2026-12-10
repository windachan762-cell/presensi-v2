"use client";

/* Avatar guru lain (permukaan Admin Sekolah: Data Guru, Verifikasi):
   foto profil dari server per email dengan otorisasi + cache sesi
   (lib/foto-klien), fallback inisial bila belum ada foto. Segar
   tanpa reload saat versi foto-profil berubah (mesin realtime
   menyiarkan EVENT_SINKRON_SERVER domain "foto-profil"). */

import { useEffect, useState } from "react";
import { ambilFotoProfilServer } from "../lib/foto-klien";
import { EVENT_SINKRON_SERVER } from "../lib/sinkron-server";

export default function AvatarGuru({
  email,
  inisial,
  nama,
  kelas,
}: {
  email?: string | null;
  inisial: string;
  nama: string;
  kelas: string;
}) {
  const [foto, setFoto] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    const muat = (paksa: boolean) => {
      if (!email) {
        setFoto(null);
        return;
      }
      void ambilFotoProfilServer(email, paksa).then((hasil) => {
        if (!batal) setFoto(hasil);
      });
    };
    muat(false);
    const padaSinkron = (e: Event) => {
      const domain = (e as CustomEvent<{ domain?: string }>).detail?.domain;
      if (domain === "foto-profil") muat(true);
    };
    window.addEventListener(EVENT_SINKRON_SERVER, padaSinkron);
    return () => {
      batal = true;
      window.removeEventListener(EVENT_SINKRON_SERVER, padaSinkron);
    };
  }, [email]);

  if (foto) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={kelas}
        src={foto}
        alt={`Foto profil ${nama}`}
        style={{ objectFit: "cover", padding: 0 }}
      />
    );
  }
  return (
    <span className={kelas} aria-hidden="true">
      {inisial}
    </span>
  );
}
