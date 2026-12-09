"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan, KartuCron } from "../bagian";

export default function CronPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan judul="Cron Eksternal" sub="Tugas terjadwal server (pembersihan foto bukti) & persiapan cron eksternal" />
        <div style={{ marginTop: 6 }}>
          <KartuCron />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
