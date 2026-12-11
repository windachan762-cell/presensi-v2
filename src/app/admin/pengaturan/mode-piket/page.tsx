"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuModePiket } from "../bagian";

export default function ModePiketPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan
          judul="Pengaturan Guru Piket"
          sub="Mode Bebas atau Ditunjuk Guru yang Absen"
        />
        <div style={{ marginTop: 6 }}>
          <KartuModePiket />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
