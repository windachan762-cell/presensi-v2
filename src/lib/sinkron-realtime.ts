"use client";

/* Mesin sinkron REALTIME PRAKTIS (satu-satunya penarik berkala):
   saat aplikasi terlihat, cek peta versi domain ke server tiap
   ~10 detik (satu GET kecil /api/db/generasi); hanya domain yang
   versinya berubah yang ditarik ulang lewat registri penarik
   sinkron-server/setelan-klien, lalu EVENT_SINKRON_SERVER disiarkan
   per domain agar halaman yang mendengar langsung segar.
   Fokus/visibility kembali → cek segera. Tab tersembunyi → berhenti.
   Gagal/offline → backoff sampai 60 detik; 429 dihormati.
   Batas jujur: realtime ±10 detik saat aplikasi TERBUKA; aplikasi
   tertutup tetap butuh push FCM. Ini bukan websocket. */

import { headerOtorisasi } from "./auth-klien";
import {
  EVENT_SINKRON_SERVER,
  KUNCI_GENERASI_DATA,
  SEMUA_DOMAIN,
  domainAdaDoronganTertunda,
  domainTerdaftarSinkron,
  lupakanSinkronDomain,
  tarikUlangDomain,
  type DomainData,
} from "./sinkron-server";
import {
  lupakanSinkronSetelan,
  setelanAdaDoronganTertunda,
  setelanTerdaftarSinkron,
  tarikUlangSetelan,
} from "./setelan-klien";
import {
  domainPerluTarik,
  jedaCekBerikutnya,
  type PetaVersi,
} from "./sinkron-realtime-inti";
import { lupakanCacheFotoProfil } from "./foto-klien";

let berjalan = false;
let versiDikenal: PetaVersi | null = null;
let gagalBerturut = 0;
let pewaktu: number | null = null;
const tarikTerakhir = new Map<string, number>();

function siarkanDomain(domain: string) {
  try {
    window.dispatchEvent(
      new CustomEvent(EVENT_SINKRON_SERVER, { detail: { domain } }),
    );
  } catch {
    /* abaikan */
  }
}

async function cekVersi(): Promise<void> {
  if (typeof window === "undefined") return;
  if (document.visibilityState !== "visible") {
    jadwalkan(10_000);
    return;
  }
  let statusHttp: number | undefined;
  try {
    const r = await fetch("/api/db/generasi", {
      cache: "no-store",
      headers: { ...headerOtorisasi() },
    });
    statusHttp = r.status;
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = (await r.json()) as {
      generasi?: unknown;
      versi?: PetaVersi;
    };
    gagalBerturut = 0;

    // Generasi pulihkan/reset berubah → lupakan penanda tarik dan
    // tarik ulang semua yang terdaftar.
    if (typeof data.generasi === "number") {
      const tersimpan = window.localStorage.getItem(KUNCI_GENERASI_DATA);
      if (tersimpan === null) {
        window.localStorage.setItem(KUNCI_GENERASI_DATA, String(data.generasi));
      } else if (Number(tersimpan) !== data.generasi) {
        window.localStorage.setItem(KUNCI_GENERASI_DATA, String(data.generasi));
        for (const d of SEMUA_DOMAIN) lupakanSinkronDomain(d);
        for (const d of domainTerdaftarSinkron()) tarikUlangDomain(d);
        for (const n of setelanTerdaftarSinkron()) {
          lupakanSinkronSetelan(n);
          tarikUlangSetelan(n);
        }
        lupakanCacheFotoProfil();
        siarkanDomain("foto-profil");
      }
    }

    const versiServer: PetaVersi =
      data.versi && typeof data.versi === "object" ? data.versi : {};
    if (versiDikenal === null) {
      // Putaran pertama hanya menetapkan garis dasar; muat awal
      // domain sudah ditangani tarikDariServerSekali lib masing-masing.
      versiDikenal = { ...versiServer };
    } else {
      const tertunda = new Set<string>();
      for (const d of domainTerdaftarSinkron()) {
        if (domainAdaDoronganTertunda(d)) tertunda.add(d);
      }
      for (const n of setelanTerdaftarSinkron()) {
        if (setelanAdaDoronganTertunda(n)) tertunda.add(`setelan:${n}`);
      }
      const perlu = domainPerluTarik(versiServer, versiDikenal, tertunda);
      const sekarang = Date.now();
      for (const kunci of perlu) {
        const tanda = `${kunci}:${versiServer[kunci]}`;
        const terakhir = tarikTerakhir.get(tanda) ?? 0;
        // Tarikan versi yang sama tidak diulang lebih rapat dari
        // 30 detik (mis. tarikan gagal karena jaringan).
        if (sekarang - terakhir < 30_000) continue;
        tarikTerakhir.set(tanda, sekarang);
        versiDikenal[kunci] = versiServer[kunci];
        if (kunci === "foto-profil") {
          lupakanCacheFotoProfil();
          siarkanDomain("foto-profil");
        } else if (kunci.startsWith("setelan:")) {
          tarikUlangSetelan(kunci.slice("setelan:".length));
        } else if (
          (SEMUA_DOMAIN as string[]).includes(kunci)
        ) {
          tarikUlangDomain(kunci as DomainData);
        }
      }
    }
    jadwalkan(jedaCekBerikutnya(0));
  } catch {
    gagalBerturut += 1;
    jadwalkan(jedaCekBerikutnya(gagalBerturut, statusHttp));
  }
}

function jadwalkan(jedaMs: number) {
  if (pewaktu !== null) window.clearTimeout(pewaktu);
  pewaktu = window.setTimeout(() => void cekVersi(), jedaMs);
}

/** Mulai mesin realtime (idempoten; dipasang PenjagaSesi di layout). */
export function mulaiSinkronRealtime(): void {
  if (typeof window === "undefined" || berjalan) return;
  berjalan = true;
  const segera = () => {
    if (document.visibilityState === "visible") void cekVersi();
  };
  window.addEventListener("focus", segera);
  document.addEventListener("visibilitychange", segera);
  void cekVersi();
}
