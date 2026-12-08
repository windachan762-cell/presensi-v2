"use client";

import { useEffect, useState } from "react";
import DetailSesiView from "../../components/DetailSesiView";
import type { SesiPresensi } from "../../lib/sesi";
import { cariSesiGabungan, contohById } from "../../lib/sesi-tampil";

/* Detail Presensi dari record sesi: ?id= dibaca dari URL (record store
   terpusat / contoh); tanpa id tampil contoh Di-ACC lama. */
export default function DetailPage() {
  const [sesi, setSesi] = useState<SesiPresensi>(() => contohById("contoh-acc"));

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) {
      const ketemu = cariSesiGabungan(id);
      if (ketemu) setSesi(ketemu);
    }
  }, []);

  return <DetailSesiView sesi={sesi} />;
}
