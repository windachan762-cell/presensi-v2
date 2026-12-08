"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuFirebase } from "../bagian";

export default function FirebasePage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Firebase — Notifikasi Push" sub="Hubungkan Firebase untuk notifikasi push" />
        <div style={{ marginTop: 6 }}>
          <KartuFirebase />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
