"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuModeGajian } from "../bagian";

export default function ModeGajianPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Mode Gajian" sub="Mode perhitungan & tanggal awal periode gajian" />
        <div style={{ marginTop: 6 }}>
          <KartuModeGajian />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
