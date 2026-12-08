"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuNotifikasi } from "../bagian";

export default function NotifikasiPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Notifikasi" sub="Notifikasi otomatis & kirim notifikasi khusus" />
        <div style={{ marginTop: 6 }}>
          <KartuNotifikasi />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
