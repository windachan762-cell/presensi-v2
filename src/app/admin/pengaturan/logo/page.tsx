"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuLogo, KartuNamaSekolah } from "../bagian";

export default function LogoPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Logo & Nama Sekolah" sub="Logo dan nama sekolah/yayasan di halaman masuk & kepala halaman aplikasi" />
        <div style={{ marginTop: 6 }}>
          <KartuNamaSekolah />
        </div>
        <div style={{ marginTop: 6 }}>
          <KartuLogo />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
