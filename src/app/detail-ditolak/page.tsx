"use client";

import { useEffect, useState } from "react";
import DetailSesiView from "../../components/DetailSesiView";
import BandingForm from "../../components/BandingForm";
import type { SesiPresensi } from "../../lib/sesi";
import {
  cariSesiGabungan,
  kodeSesi,
} from "../../lib/sesi-tampil";

/* Detail Ditolak dari record sesi: ?id= dibaca dari URL (record store
   terpusat / contoh); tanpa id tampil contoh Ditolak lama.
   Ajukan Banding (tambahan V2) tampil selama record berstatus tolak. */
export default function DetailDitolakPage() {
  const [sesi, setSesi] = useState<SesiPresensi | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) {
      const ketemu = cariSesiGabungan(id);
      if (ketemu) setSesi(ketemu);
    }
  }, []);

  if (!sesi) {
    return (
      <main className="b-page">
        <section className="p-card" style={{ margin: 16, padding: 20 }}>
          <h1>Data Sesi Tidak Ditemukan</h1>
          <p>Sesi yang dicari tidak ada di perangkat ini. Buka Riwayat lalu pilih sesi yang tersedia.</p>
        </section>
      </main>
    );
  }
  return (
    <DetailSesiView sesi={sesi}>
      {sesi.statusVerifikasi === "tolak" && (
        <BandingForm kunciSesi={kodeSesi(sesi).replace(/^#/, "")} />
      )}
    </DetailSesiView>
  );
}
