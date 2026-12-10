"use client";

import { useEffect, useState } from "react";
import DetailSesiView from "../../components/DetailSesiView";
import { bacaSesi, type SesiPresensi } from "../../lib/sesi";
import { cariSesiGabungan } from "../../lib/sesi-tampil";

/* Detail Piket dari record sesi: ?id= dibaca dari URL; tanpa id tampil
   sesi piket nyata terakhir di perangkat ini, atau contoh lama.
   Hero & Rincian Piket mengikuti record (mapel/kelas/piketInfo). */
export default function DetailPiketPage() {
  const [sesi, setSesi] = useState<SesiPresensi | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) {
      const ketemu = cariSesiGabungan(id);
      if (ketemu) {
        setSesi(ketemu);
        return;
      }
    }
    const piketNyata = bacaSesi().filter((s) => s.jenis === "piket");
    const terakhir = piketNyata[piketNyata.length - 1];
    if (terakhir) setSesi(terakhir);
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
  return <DetailSesiView sesi={sesi} />;
}
