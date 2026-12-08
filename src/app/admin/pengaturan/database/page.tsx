"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuDatabase } from "../bagian";

export default function DatabasePage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Database Turso" sub="Pemantau koneksi & kuota database (khusus admin)" />
        <div style={{ marginTop: 6 }}>
          <KartuDatabase />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
