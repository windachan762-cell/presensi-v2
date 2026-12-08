"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuLogo } from "../bagian";

export default function LogoPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Logo Sekolah" sub="Logo di halaman masuk & kepala halaman aplikasi" />
        <div style={{ marginTop: 6 }}>
          <KartuLogo />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
