"use client";

/* GERBANG RUTE (pengerasan keamanan total 2026-12-10).

   Akar tembusnya halaman admin di jendela incognito: TIDAK ada
   penjaga rute — layout memasang semua halaman apa adanya, dan
   resolusi identitas klien jatuh ke akun dummy bila tanpa sesi.

   Komponen ini membungkus {children} di layout: jalur publik hanya
   "/" (halaman masuk). Jalur lain TIDAK dirender sama sekali
   sebelum token sesi tersimpan divalidasi ke SERVER
   (validasiSesiServer → GET /api/db/auth/saya); selama memeriksa,
   yang tampil hanya LoadingScreen netral — HTML halaman tujuan
   tidak memuat UI-nya sama sekali. Tanpa sesi / token gugur:
   sesi dibersihkan dan peramban dialihkan ke "/".

   Peran untuk penjagaan /admin/* diambil dari respons SERVER
   (bukan dari catatan lokal): sesi guru yang membuka jalur admin
   dialihkan ke /beranda; sesi admin/pemilik di halaman guru tetap
   boleh (mode guru lewat switch memang sah).

   Validasi dikunci pada token+id sesi: navigasi SPA antar halaman
   tidak mengulang validasi dari nol; validasi ulang terjadi hanya
   bila sesi berganti (PenjagaSesi tetap memeriksa berkala). */

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import LoadingScreen from "./LoadingScreen";
import { bacaSesiLogin, bersihkanSesiLogin } from "../lib/sesi-login";
import { validasiSesiServer } from "../lib/auth-klien";
import { simpanSnapshotAkunServer } from "../lib/akun-server";
import { modeDariPathname, simpanModeTampilan } from "../lib/mode-tampilan";

export default function GerbangRute({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const publik = pathname === "/";
  // Keadaan awal selalu "belum sah": tidak ada jalur terproteksi
  // yang lolos render pertama, termasuk render server.
  const [sah, setSah] = useState(false);
  const kunciSahRef = useRef<string | null>(null);

  useEffect(() => {
    if (publik) return;
    let batal = false;
    const sesi = bacaSesiLogin();
    /* Mode tersimpan selalu mengikuti halaman yang benar-benar
       tampil untuk akun admin/pemilik, agar pendaratan berikutnya
       (buka aplikasi/login) sepakat dengan switch. Bukan keputusan
       keamanan — hanya preferensi tampilan perangkat. */
    if (sesi && (sesi.peran === "admin" || sesi.peran === "pemilik")) {
      simpanModeTampilan(modeDariPathname(pathname));
    }
    if (!sesi?.token) {
      bersihkanSesiLogin();
      router.replace("/");
      return;
    }
    const kunci = `${sesi.token}|${sesi.idSesi}`;
    if (kunciSahRef.current === kunci) {
      // Sesi ini sudah divalidasi server pada muatan ini — cukup
      // tegakkan peran jalur dari catatan sesi (peran di dalamnya
      // ditulis dari respons server saat masuk/validasi).
      if (
        pathname.startsWith("/admin") &&
        sesi.peran !== "admin" &&
        sesi.peran !== "pemilik"
      ) {
        router.replace("/beranda");
        return;
      }
      setSah(true);
      return;
    }
    setSah(false);
    void (async () => {
      const hasil = await validasiSesiServer(sesi.token as string);
      if (batal) return;
      if (!hasil.sah || !hasil.akun) {
        // Hanya bersihkan bila sesi yang gugur masih sesi yang sama
        // (tab lain bisa saja sudah masuk dengan sesi lebih baru).
        if (bacaSesiLogin()?.idSesi === sesi.idSesi) bersihkanSesiLogin();
        router.replace("/");
        return;
      }
      simpanSnapshotAkunServer({
        email: hasil.akun.email,
        nama: hasil.akun.nama,
        peran: hasil.akun.peran,
        nip: hasil.akun.nip ?? "",
      });
      kunciSahRef.current = kunci;
      if (
        pathname.startsWith("/admin") &&
        hasil.akun.peran !== "admin" &&
        hasil.akun.peran !== "pemilik"
      ) {
        router.replace("/beranda");
        return;
      }
      setSah(true);
    })();
    return () => {
      batal = true;
    };
  }, [pathname, publik, router]);

  if (publik) return <>{children}</>;
  if (!sah) return <LoadingScreen />;
  return <>{children}</>;
}
