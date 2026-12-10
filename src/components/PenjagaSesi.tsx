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
import { validasiSesiServer } from "../lib/auth-klien";
import { periksaGenerasiData } from "../lib/sinkron-server";
import { mulaiSinkronRealtime } from "../lib/sinkron-realtime";
import { jalankanMigrasiKredensialLokal } from "../lib/migrasi-kredensial";
import { daftarkanTokenFcmPerangkat } from "../lib/token-fcm-klien";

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

  /* Tahap B: (1) migrasi kredensial lokal → server berjalan sekali
     per muatan aplikasi (idempoten, gagal-lembut); (2) generasi data
     server diperiksa saat muat & fokus — berubah berarti pulihkan/
     reset terjadi di perangkat lain dan penanda "sudah tarik" semua
     domain dibatalkan agar cermin dibaca ulang dari server. */
  useEffect(() => {
    void jalankanMigrasiKredensialLokal();
    void periksaGenerasiData();
    mulaiSinkronRealtime();
    const saatFokus = () => void periksaGenerasiData();
    window.addEventListener("focus", saatFokus);
    return () => window.removeEventListener("focus", saatFokus);
  }, []);

  /* Validasi token sesi ke SERVER pada irama penjaga yang sama
     (15 detik / fokus): token gugur, kedaluwarsa, atau dicabut
     login perangkat lain → keluar bersih ke halaman login. */
  /* FCM: daftarkan token perangkat APK untuk akun sesi. Token
     Firebase bisa belum siap pada detik pertama — coba lagi
     berkala + saat fokus sampai terdaftar. Peramban biasa diam. */
  useEffect(() => {
    let batal = false;
    let selesai = false;
    const coba = () => {
      if (batal || selesai) return;
      void daftarkanTokenFcmPerangkat()
        .then((ok) => {
          if (ok) selesai = true;
        })
        .catch(() => {
          /* coba lagi putaran berikutnya */
        });
    };
    coba();
    const t1 = window.setTimeout(coba, 5000);
    const t2 = window.setTimeout(coba, 15000);
    const t3 = window.setTimeout(coba, 45000);
    window.addEventListener("focus", coba);
    return () => {
      batal = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener("focus", coba);
    };
  }, [pathname]);

  const validasiBerjalanRef = useRef(false);
  useEffect(() => {
    if (pathname === "/") return;
    let batal = false;
    const validasi = async () => {
      if (validasiBerjalanRef.current || selesaiRef.current) return;
      const sesi = bacaSesiLogin();
      if (!sesi?.token) return;
      validasiBerjalanRef.current = true;
      try {
        const hasil = await validasiSesiServer(sesi.token);
        if (batal || hasil.sah) return;
        // Pastikan catatan belum berganti sesi selama menunggu.
        if (bacaSesiLogin()?.idSesi !== sesi.idSesi) return;
        selesaiRef.current = true;
        bersihkanSesiLogin();
        simpanCatatanLogin("Sesi berakhir. Silakan masuk kembali.");
        router.replace("/");
      } finally {
        validasiBerjalanRef.current = false;
      }
    };
    void validasi();
    const id = window.setInterval(() => void validasi(), 15000);
    const saatFokus = () => void validasi();
    window.addEventListener("focus", saatFokus);
    return () => {
      batal = true;
      window.clearInterval(id);
      window.removeEventListener("focus", saatFokus);
    };
  }, [pathname, router]);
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
