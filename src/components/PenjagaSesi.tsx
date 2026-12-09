"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  akhiriSesiLogin,
  bacaAkunAktif,
  bacaPenandaTab,
  bacaRegistriSesiAktif,
  bacaSesiLogin,
  bersihkanSesiLogin,
  simpanCatatanLogin,
  type SesiLogin,
} from "../lib/sesi-login";
import { periksaSelesaiOtomatis } from "../lib/sesi";
import { ambilPenandaDikosongkan } from "../lib/data-dikosongkan";

/**
 * Penjaga sesi satu perangkat (dipasang di layout akar).
 * Diam di halaman login dan bila tidak ada sesi pendamping (sesi
 * warisan / belum masuk tidak diganggu). Setiap 15 detik dan saat
 * jendela kembali fokus, id sesi registri akun aktif dibandingkan
 * dengan id sesi tab ini; bila ada login yang lebih baru untuk akun
 * yang sama, sesi ini diakhiri otomatis dan pengguna dialihkan ke
 * halaman login dengan catatan. Tahap frontend: penegakan berjalan
 * antar tab/jendela pada penyimpanan yang sama.
 */
export default function PenjagaSesi() {
  const router = useRouter();
  const pathname = usePathname();

  /* Selesai-otomatis sesi presensi (audit R4): dulu hanya dipanggil
     dari Beranda & Presensi — sesi guru yang tidak membuka dua
     halaman itu menggantung "berlangsung" tanpa batas dan terkunci
     dari ACC admin. Kini penjaga global ini menjalankannya berkala
     di SEMUA halaman (termasuk halaman masuk — pemeriksaan ini hanya
     menyentuh store sesi lokal, tidak bergantung sesi login). */
  useEffect(() => {
    const jalankan = () => {
      try {
        periksaSelesaiOtomatis();
      } catch {
        /* store belum siap — abaikan putaran ini */
      }
    };
    jalankan();
    const id = window.setInterval(jalankan, 30000);
    window.addEventListener("focus", jalankan);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", jalankan);
    };
  }, []);

  /* Penanda "data sudah dikosongkan" (Reset Total): samakan cermin
     perangkat dengan server saat aplikasi dimuat & jendela kembali
     fokus, agar perangkat LAIN yang membuka aplikasi sesudah admin
     me-reset juga berhenti menampilkan data bawaan/contoh. */
  useEffect(() => {
    let batal = false;
    const samakan = () => {
      void ambilPenandaDikosongkan().then(() => {
        if (batal) return;
      });
    };
    samakan();
    window.addEventListener("focus", samakan);
    return () => {
      batal = true;
      window.removeEventListener("focus", samakan);
    };
  }, []);
  // Potret sesi milik tab ini, ditangkap sekali saat pertama terlihat.
  const potretRef = useRef<SesiLogin | null>(null);
  const idSesiSayaRef = useRef<string | null>(null);
  const selesaiRef = useRef(false);

  useEffect(() => {
    if (pathname === "/") return;

    function periksa() {
      if (selesaiRef.current) return;
      const akun = bacaAkunAktif();
      const sesi = bacaSesiLogin();
      // Belum masuk / sesi warisan tanpa pendamping -> jangan diganggu.
      if (!akun || !sesi) return;

      // Tangkap potret sesi tab ini. Bila tab ini sendiri baru saja
      // masuk lagi (penanda tab cocok dengan pendamping saat ini),
      // potret diperbarui ke sesi yang baru.
      const penanda = bacaPenandaTab();
      if (
        !potretRef.current ||
        (penanda !== null &&
          penanda === sesi.idSesi &&
          sesi.idSesi !== idSesiSayaRef.current)
      ) {
        potretRef.current = sesi;
        idSesiSayaRef.current = penanda ?? sesi.idSesi;
        selesaiRef.current = false;
      }
      const saya = potretRef.current;
      if (!saya || sesi.email.toLowerCase() !== saya.email.toLowerCase()) {
        return;
      }

      // Sesi "Ingat saya" yang sudah kedaluwarsa di tengah jalan.
      if (
        saya.ingatSaya &&
        saya.kedaluwarsa &&
        Date.now() > Date.parse(saya.kedaluwarsa)
      ) {
        selesaiRef.current = true;
        bersihkanSesiLogin();
        simpanCatatanLogin("Sesi berakhir. Silakan masuk kembali.");
        router.replace("/");
        return;
      }

      // Ada login yang lebih baru untuk akun yang sama?
      const registri = bacaRegistriSesiAktif();
      const aktif = registri[saya.email.trim().toLowerCase()];
      if (aktif && aktif.idSesi !== idSesiSayaRef.current) {
        selesaiRef.current = true;
        akhiriSesiLogin("keluar-perangkat-lain", saya);
        simpanCatatanLogin(
          "Akun Anda masuk di perangkat lain, sesi ini diakhiri.",
        );
        router.replace("/");
      }
    }

    periksa();
    const id = window.setInterval(periksa, 15000);
    const saatFokus = () => periksa();
    window.addEventListener("focus", saatFokus);
    document.addEventListener("visibilitychange", saatFokus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", saatFokus);
      document.removeEventListener("visibilitychange", saatFokus);
    };
  }, [pathname, router]);

  return null;
}
