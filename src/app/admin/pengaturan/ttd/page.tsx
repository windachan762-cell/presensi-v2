"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuTtdAdmin } from "../bagian";

export default function TtdPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Tanda Tangan Admin" sub="Tanda tangan penanda tangan slip gaji" />
        <div style={{ marginTop: 6 }}>
          <KartuTtdAdmin />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
