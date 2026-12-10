// Data & helper bersama sisi Admin Presensi V2 (tahap frontend: data contoh + localStorage).

import { bacaSesi } from "./sesi";
import { dataSudahDikosongkan } from "./data-dikosongkan";
import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";

/** "Rp100.000" — format rupiah seragam (tanpa spasi sesudah Rp),
 *  identik dengan formatRp di lib/pengaturan-honor. */
export function formatRp(n: number): string {
  const bulat = Math.round(n);
  // Nominal minus tampil jujur: "-Rp50.000", bukan "Rp-50.000".
  return bulat < 0
    ? "-Rp" + Math.abs(bulat).toLocaleString("id-ID")
    : "Rp" + bulat.toLocaleString("id-ID");
}

export function formatRpRingkas(n: number): string {
  return n.toLocaleString("id-ID");
}

// ---------- Verifikasi Presensi & Piket ----------

export type JenisPresensi = "mengajar" | "piket";
export type StatusVerif = "menunggu" | "acc" | "tolak";

export interface ItemVerifikasi {
  id: string;
  nama: string;
  inisial: string;
  mapel: string;
  jenjang: string;
  jenis: JenisPresensi;
  jam: string;
  kelas: string;
  jp: number;
  menggantikan?: string;
  alasanPiket?: string;
}

export const VERIFIKASI_AWAL: ItemVerifikasi[] = [
  { id: "v1", nama: "Ahmad Fauzi, S.Pd", inisial: "AF", mapel: "Matematika", jenjang: "SMP/SMA", jenis: "mengajar", jam: "07:30 - 09:00", kelas: "Kelas IX-A", jp: 2 },
  { id: "v2", nama: "Siti Nurhaliza, M.Pd", inisial: "SN", mapel: "Bahasa Indonesia", jenjang: "SMP", jenis: "piket", jam: "08:00 - 09:30", kelas: "Kelas VIII-B", jp: 2, menggantikan: "Budi Santoso", alasanPiket: "Sakit" },
  { id: "v3", nama: "Rahmat Hidayat, S.Si", inisial: "RH", mapel: "IPA Fisika", jenjang: "SMA", jenis: "mengajar", jam: "09:15 - 10:45", kelas: "Kelas XI-IPA 1", jp: 2 },
  { id: "v4", nama: "Dewi Anggraini, S.Pd.I", inisial: "DA", mapel: "Pendidikan Agama Islam", jenjang: "SMA", jenis: "piket", jam: "10:00 - 11:30", kelas: "Kelas X-IPS 2", jp: 2, menggantikan: "Ust. Hendra Wijaya", alasanPiket: "Tugas Luar" },
  { id: "v5", nama: "Muhammad Rizky, S.Pd", inisial: "MR", mapel: "Bahasa Inggris", jenjang: "SMP", jenis: "mengajar", jam: "11:00 - 12:30", kelas: "Kelas VII-C", jp: 2 },
];

const KUNCI_VERIF = "presensi-v2:admin-verifikasi";
const KUNCI_ALASAN_TOLAK = "presensi-v2:admin-alasan-tolak";

/* Sinkronisasi server keputusan item CONTOH (Migrasi Tahap A):
   status + alasan tolak dua kunci lokal digabung menjadi satu
   domain "verifikasi-contoh" berisi item {id, status?, alasan?}.
   Keputusan sesi NYATA tidak lewat sini — ia hidup di payload sesi
   (domain "sesi") lewat simpanStatusSesi. */
interface ItemVerifikasiContoh {
  id: string;
  status?: StatusVerif;
  alasan?: string;
}

function gabungVerifikasiContoh(): ItemVerifikasiContoh[] {
  const status = bacaStatusVerifikasiMentah();
  let alasan: Record<string, string> = {};
  if (typeof window !== "undefined") {
    try {
      alasan = JSON.parse(window.localStorage.getItem(KUNCI_ALASAN_TOLAK) || "{}") as Record<string, string>;
    } catch {
      alasan = {};
    }
  }
  const ids = new Set([...Object.keys(status), ...Object.keys(alasan)]);
  return Array.from(ids).map((id) => ({
    id,
    ...(status[id] ? { status: status[id] } : {}),
    ...(alasan[id] ? { alasan: alasan[id] } : {}),
  }));
}

function tulisCerminVerifikasiContoh(items: unknown[]) {
  if (typeof window === "undefined") return;
  const status: Record<string, StatusVerif> = {};
  const alasan: Record<string, string> = {};
  for (const it of items as ItemVerifikasiContoh[]) {
    if (!it || typeof it.id !== "string") continue;
    if (it.status) status[it.id] = it.status;
    if (it.alasan) alasan[it.id] = it.alasan;
  }
  try {
    window.localStorage.setItem(KUNCI_VERIF, JSON.stringify(status));
    window.localStorage.setItem(KUNCI_ALASAN_TOLAK, JSON.stringify(alasan));
  } catch {
    /* abaikan */
  }
}

function pastikanSinkronVerifikasiContoh() {
  tarikDariServerSekali("verifikasi-contoh", {
    bacaLokal: () => gabungVerifikasiContoh(),
    tulisCermin: (items) => tulisCerminVerifikasiContoh(items),
  });
}

function bacaStatusVerifikasiMentah(): Record<string, StatusVerif> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KUNCI_VERIF) || "{}") as Record<string, StatusVerif>;
  } catch {
    return {};
  }
}

export function bacaStatusVerifikasi(): Record<string, StatusVerif> {
  pastikanSinkronVerifikasiContoh();
  return bacaStatusVerifikasiMentah();
}

export function simpanStatusVerifikasi(id: string, status: StatusVerif, alasanTolak?: string) {
  if (typeof window === "undefined") return;
  const semua = bacaStatusVerifikasi();
  semua[id] = status;
  window.localStorage.setItem(KUNCI_VERIF, JSON.stringify(semua));
  let alasan: Record<string, string> = {};
  try {
    alasan = JSON.parse(window.localStorage.getItem(KUNCI_ALASAN_TOLAK) || "{}") as Record<string, string>;
  } catch {
    alasan = {};
  }
  if (status === "tolak" && alasanTolak) {
    alasan[id] = alasanTolak;
  } else {
    // Aturan repo: ACC membersihkan alasan tolak item itu
    // (Batalkan → menunggu juga memulai dari alasan bersih).
    delete alasan[id];
  }
  window.localStorage.setItem(KUNCI_ALASAN_TOLAK, JSON.stringify(alasan));
  dorongKeServer("verifikasi-contoh", gabungVerifikasiContoh());
}

/**
 * Jumlah antrean verifikasi (statistik Beranda Admin): item contoh yang
 * masih menunggu + sesi nyata guru yang statusVerifikasi-nya menunggu.
 */
export function hitungMenungguVerifikasi(): number {
  const status = bacaStatusVerifikasi();
  // Penanda dikosongkan (Reset Total): item contoh tidak dihitung lagi.
  const dariContoh = dataSudahDikosongkan()
    ? 0
    : VERIFIKASI_AWAL.filter(
        (v) => (status[v.id] ?? "menunggu") === "menunggu"
      ).length;
  const dariSesi = bacaSesi().filter((s) => s.statusVerifikasi === "menunggu").length;
  return dariContoh + dariSesi;
}
