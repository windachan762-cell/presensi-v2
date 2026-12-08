"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuBackup } from "../bagian";

export default function BackupPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Backup & Data" sub="Backup, pulihkan, hapus & reset data" />
        <div style={{ marginTop: 6 }}>
          <KartuBackup />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
