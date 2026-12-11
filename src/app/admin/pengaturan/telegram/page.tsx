"use client";

import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan } from "../bagian";
import { KartuTelegram } from "./kartu-telegram";

export default function TelegramPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan
          judul="Telegram"
          sub="ACC presensi, piket & izin langsung dari grup Telegram"
        />
        <div style={{ marginTop: 6 }}>
          <KartuTelegram />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
