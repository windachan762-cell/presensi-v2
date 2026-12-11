"use client";

/* Avatar guru lain (permukaan Admin Sekolah: Data Guru, Verifikasi):
   foto profil dari server per email dengan otorisasi + cache sesi
   (lib/foto-klien), fallback inisial bila belum ada foto. Segar
   tanpa reload saat versi foto-profil berubah (mesin realtime
   menyiarkan EVENT_SINKRON_SERVER domain "foto-profil"). */

import { useEffect, useState } from "react";
import {
  ambilFotoProfilServer,
  ambilFotoProfilSlugServer,
} from "../lib/foto-klien";
import { EVENT_SINKRON_SERVER } from "../lib/sinkron-server";

export default function AvatarGuru({
  email,
  slug,
  inisial,
  nama,
  kelas,
}: {
  email?: string | null;
  /* Slug nama guru: jalur cadangan bila email tidak tersedia
     (sesi guru tidak menerima email guru lain dari server). */
  slug?: string | null;
  inisial: string;
  nama: string;
  kelas: string;
}) {
  const [foto, setFoto] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    const muat = (paksa: boolean) => {
      const janji = email
        ? ambilFotoProfilServer(email, paksa)
        : slug
          ? ambilFotoProfilSlugServer(slug, paksa)
          : null;
      if (!janji) {
        setFoto(null);
        return;
      }
      void janji.then((hasil) => {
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
  }, [email, slug]);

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
