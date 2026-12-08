"use client";

import { useEffect, useState } from "react";
import DetailSesiView from "../../components/DetailSesiView";
import { bacaSesi, type SesiPresensi } from "../../lib/sesi";
import { cariSesiGabungan, contohById } from "../../lib/sesi-tampil";

/* Detail Piket dari record sesi: ?id= dibaca dari URL; tanpa id tampil
   sesi piket nyata terakhir di perangkat ini, atau contoh lama.
   Hero & Rincian Piket mengikuti record (mapel/kelas/piketInfo). */
export default function DetailPiketPage() {
  const [sesi, setSesi] = useState<SesiPresensi>(() =>
    contohById("contoh-piket")
  );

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

  return <DetailSesiView sesi={sesi} />;
}
