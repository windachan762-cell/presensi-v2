"use client";

import { useEffect, useState } from "react";

/* Jam hidup WIB lengkap dengan detik — satu komponen untuk semua
   permukaan (profil guru + admin).
   - Selalu Asia/Jakarta apa pun zona perangkat; format titik
     HH.MM.SS mengikuti tipografi waktu aplikasi + label WIB.
   - Berdetak selaras batas detik: tiap detak dihitung ulang dari
     Date.now() (tanpa drift menumpuk), jeda dihitung ke batas
     detik berikutnya.
   - Berhenti saat tab/aplikasi tidak terlihat, lanjut tepat saat
     kembali; bersih saat komponen dilepas (tanpa interval bocor
     di navigasi SPA).
   - Angka tabular: lebar pil tetap, tidak bergoyang tiap detik. */

const FORMAT_JAM_WIB = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function jamWibSekarang(): string {
  // id-ID memisahkan dengan titik: "17.31.04".
  return FORMAT_JAM_WIB.format(new Date());
}

function IkonJam() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export default function JamWib({
  varian = "terang",
}: {
  /** terang = di atas kartu putih; gelap = di atas hero hijau. */
  varian?: "terang" | "gelap";
}) {
  const [jam, setJam] = useState<string | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    let hidup = true;

    const detak = () => {
      if (!hidup) return;
      setJam(jamWibSekarang());
      // Selaras batas detik berikutnya, dihitung dari jam dinding
      // saat ini — keterlambatan satu detak tidak menumpuk.
      const sisa = 1000 - (Date.now() % 1000);
      timer = window.setTimeout(detak, sisa + 20);
    };
    const berhenti = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };
    const padaVisibilitas = () => {
      if (document.visibilityState === "visible") {
        berhenti();
        detak();
      } else {
        berhenti();
      }
    };

    if (document.visibilityState === "visible") detak();
    else setJam(jamWibSekarang());
    document.addEventListener("visibilitychange", padaVisibilitas);
    return () => {
      hidup = false;
      berhenti();
      document.removeEventListener("visibilitychange", padaVisibilitas);
    };
  }, []);

  return (
    <span
      className={"jam-wib" + (varian === "gelap" ? " jam-wib-gelap" : "")}
      role="timer"
      aria-label={jam ? `Jam ${jam} WIB` : "Jam WIB"}
    >
      <IkonJam />
      <span className="jam-wib-angka">{jam ?? "--.--.--"}</span>
      <span className="jam-wib-label">WIB</span>
    </span>
  );
}
