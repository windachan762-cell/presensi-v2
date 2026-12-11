"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuNotifikasi } from "../bagian";

export default function NotifikasiPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Notifikasi" sub="Semua jenis notifikasi Admin & Guru + saklar ON/OFF" />
        <div style={{ marginTop: 6 }}>
          <KartuNotifikasi />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
