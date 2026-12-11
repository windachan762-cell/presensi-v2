/* Mode Guru Piket — setelan server "mode-piket".
   - "bebas" (bawaan): sesi izin disetujui bisa diklaim guru mana
     pun yang tersedia; penunjukan pengganti tetap reservasi.
   - "ditunjuk": sesi izin hanya bisa diambil guru pengganti yang
     dipilih guru yang absen (atau ditunjuk Admin Sekolah).
   Cermin localStorage dibaca sinkron; server adalah kebenaran dan
   menegakkan mode saat klaim/mulai piket. */

import { headerOtorisasi } from "./auth-klien";
import { tarikSetelanSekali } from "./setelan-klien";

export type ModePiket = "bebas" | "ditunjuk";

export const KUNCI_MODE_PIKET = "presensi-v2:mode-piket";
export const EVENT_MODE_PIKET = "presensi-v2:mode-piket-berubah";

function dariMentah(mentah: string | null): ModePiket {
  return mentah === "ditunjuk" ? "ditunjuk" : "bebas";
}

/** Mode piket berjalan (cermin lokal; tarikan server menyusul). */
export function bacaModePiket(sesudahTarik?: () => void): ModePiket {
  if (typeof window === "undefined") return "bebas";
  tarikSetelanSekali("mode-piket", {
    bacaCerminMentah: () => {
      try {
        return window.localStorage.getItem(KUNCI_MODE_PIKET);
      } catch {
        return null;
      }
    },
    tulisCerminMentah: (mentah) => {
      try {
        if (mentah === null) window.localStorage.removeItem(KUNCI_MODE_PIKET);
        else window.localStorage.setItem(KUNCI_MODE_PIKET, mentah);
      } catch {
        /* abaikan */
      }
      window.dispatchEvent(new Event(EVENT_MODE_PIKET));
    },
    sesudahTarik,
  });
  try {
    return dariMentah(window.localStorage.getItem(KUNCI_MODE_PIKET));
  } catch {
    return "bebas";
  }
}

/** Simpan mode piket ke server dan TUNGGU konfirmasi (kartu admin). */
export async function simpanModePiketTunggu(
  mode: ModePiket,
): Promise<{ ok: boolean; pesan?: string }> {
  try {
    const r = await fetch("/api/db/setelan/mode-piket", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ nilai: mode }),
    });
    let pesan: string | undefined;
    try {
      const data = (await r.json()) as { pesan?: unknown };
      if (typeof data?.pesan === "string" && data.pesan) pesan = data.pesan;
    } catch {
      /* badan bukan JSON */
    }
    if (!r.ok) {
      return {
        ok: false,
        pesan: pesan ?? `Server menolak penyimpanan (HTTP ${r.status}).`,
      };
    }
    try {
      window.localStorage.setItem(KUNCI_MODE_PIKET, mode);
    } catch {
      /* abaikan */
    }
    window.dispatchEvent(new Event(EVENT_MODE_PIKET));
    return { ok: true };
  } catch {
    return {
      ok: false,
      pesan: "Tidak dapat menghubungi server. Periksa koneksi internet Anda.",
    };
  }
}

export function labelModePiket(mode: ModePiket): string {
  return mode === "ditunjuk" ? "Ditunjuk Guru yang Absen" : "Bebas";
}
