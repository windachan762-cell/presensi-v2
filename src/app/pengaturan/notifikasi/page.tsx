"use client";

import { useRouter } from "next/navigation";
import { SubHeader } from "../../../components/PengaturanBersama";
import PreferensiNotifikasi from "../../../components/PreferensiNotifikasi";

export default function NotifikasiGuruPage() {
  const router = useRouter();
  return (
    <main className="s-page s-page-sub">
      <SubHeader judul="Notifikasi" onKembali={() => router.back()} />
      <div className="s-content">
        <section className="s-card" aria-label="Preferensi notifikasi">
          <PreferensiNotifikasi />
        </section>
        <p className="s-foot-note">
          Pilihan ini tersimpan untuk akun Anda dan berlaku di semua
          perangkat. Akun Admin Sekolah juga mengatur notifikasi
          antrean persetujuan dari sini.
        </p>
      </div>
    </main>
  );
}
