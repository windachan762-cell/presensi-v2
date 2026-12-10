"use client";

import { useEffect, useState } from "react";

/**
 * Footer hak cipta bersama (halaman login).
 * Tahun mengikuti tahun berjalan perangkat pengguna, berganti sendiri
 * tiap 1 Januari — tidak tertanam keras. Dihitung sesudah mount agar
 * HTML hasil prerender tidak bentrok dengan hidrasi klien.
 */
export default function FooterHakCipta() {
  const [tahun, setTahun] = useState<number | null>(null);

  useEffect(() => {
    setTahun(new Date().getFullYear());
  }, []);

  return (
    <div className="login-footer">
      <p className="line1">Sistem Informasi Presensi &amp; Gaji Guru</p>
      <p className="line2">
        <a
          href="https://andxin.eu.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          {tahun ? `© ${tahun} ANDXIN CORP` : "© ANDXIN CORP"}
        </a>
      </p>
    </div>
  );
}
