/* Catatan banding per sesi — Presensi V2.
   Migrasi Tahap A: sebelumnya catatan ini HANYA hidup di
   localStorage perangkat guru (kunci dinamis
   "presensi-v2:banding:<kodeSesi>", nilai {alasan, fotoNama}) —
   Admin Sekolah di perangkat lain tidak pernah melihatnya. Kini
   server-first di Turso lewat domain "banding" (item per kode sesi),
   dengan kunci lokal yang sama persis sebagai cermin: BandingForm
   menulis lewat lib ini, DetailSesiModal membaca lewat lib ini. */

import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";

export interface BandingTersimpan {
  alasan: string;
  fotoNama: string | null;
  /** ISO waktu pengajuan (pengingat antrean cron). */
  diajukanPada?: string;
  /** "selesai" sesudah Admin Sekolah memutuskan sesi ini. */
  status?: string;
}

export const AWALAN_KUNCI_BANDING = "presensi-v2:banding:";
/** Kode sesi contoh bawaan formulir (tanpa prop kunciSesi). */
export const KODE_BANDING_BAWAAN = "PRS-20261216";

export function kunciBandingDariKode(kode: string): string {
  return `${AWALAN_KUNCI_BANDING}${kode}`;
}

interface ItemBanding extends BandingTersimpan {
  id: string;
}

function uraiBanding(mentah: string | null): BandingTersimpan | null {
  if (!mentah) return null;
  try {
    const parsed = JSON.parse(mentah) as BandingTersimpan;
    if (parsed && typeof parsed.alasan === "string") {
      return {
        alasan: parsed.alasan,
        fotoNama: typeof parsed.fotoNama === "string" ? parsed.fotoNama : null,
        diajukanPada:
          typeof parsed.diajukanPada === "string" ? parsed.diajukanPada : undefined,
        status: typeof parsed.status === "string" ? parsed.status : undefined,
      };
    }
  } catch {
    /* abaikan data rusak */
  }
  return null;
}

/** Semua catatan banding di cermin lokal, sebagai item domain. */
function enumerasiBandingLokal(): ItemBanding[] {
  const hasil: ItemBanding[] = [];
  if (typeof window === "undefined") return hasil;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const kunci = window.localStorage.key(i);
      if (!kunci || !kunci.startsWith(AWALAN_KUNCI_BANDING)) continue;
      const data = uraiBanding(window.localStorage.getItem(kunci));
      const id = kunci.slice(AWALAN_KUNCI_BANDING.length);
      if (id && data) hasil.push({ id, ...data });
    }
  } catch {
    /* abaikan */
  }
  return hasil;
}

function tulisCerminBanding(items: unknown[]) {
  if (typeof window === "undefined") return;
  try {
    const idServer = new Set<string>();
    for (const it of items as ItemBanding[]) {
      if (!it || typeof it.id !== "string" || !it.id) continue;
      idServer.add(it.id);
      window.localStorage.setItem(
        kunciBandingDariKode(it.id),
        JSON.stringify({
          alasan: it.alasan ?? "",
          fotoNama: it.fotoNama ?? null,
          diajukanPada: it.diajukanPada,
          status: it.status,
        })
      );
    }
    // Kunci banding lokal yang tidak ada di server dihapus —
    // server adalah keadaan sah sesudah tarikan.
    const hapus: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const kunci = window.localStorage.key(i);
      if (
        kunci &&
        kunci.startsWith(AWALAN_KUNCI_BANDING) &&
        !idServer.has(kunci.slice(AWALAN_KUNCI_BANDING.length))
      ) {
        hapus.push(kunci);
      }
    }
    for (const kunci of hapus) window.localStorage.removeItem(kunci);
  } catch {
    /* abaikan */
  }
}

/** Picu tarikan server domain banding (sekali per sesi peramban). */
export function pastikanSinkronBanding() {
  tarikDariServerSekali("banding", {
    bacaLokal: () => enumerasiBandingLokal(),
    tulisCermin: (items) => tulisCerminBanding(items),
  });
}

/** Baca catatan banding satu sesi dari cermin (sesudah tarikan dipicu). */
export function bacaBandingKode(kode: string): BandingTersimpan | null {
  pastikanSinkronBanding();
  if (typeof window === "undefined") return null;
  try {
    return uraiBanding(window.localStorage.getItem(kunciBandingDariKode(kode)));
  } catch {
    return null;
  }
}

/** Simpan catatan banding satu sesi + dorong seluruh domain. */
export function simpanBandingKode(kode: string, data: BandingTersimpan): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      kunciBandingDariKode(kode),
      JSON.stringify(data)
    );
  } catch {
    /* penyimpanan penuh/ditolak — status tetap tampil di sesi ini */
  }
  dorongKeServer("banding", enumerasiBandingLokal());
}

/** Hapus catatan banding satu sesi (batalkan) + dorong seluruh domain. */
export function hapusBandingKode(kode: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(kunciBandingDariKode(kode));
  } catch {
    /* abaikan */
  }
  dorongKeServer("banding", enumerasiBandingLokal());
}

/** Tandai banding satu sesi selesai diputuskan Admin Sekolah. */
export function tandaiBandingSelesai(kode: string): void {
  const ada = bacaBandingKode(kode);
  if (!ada || ada.status === "selesai") return;
  simpanBandingKode(kode, { ...ada, status: "selesai" });
}
