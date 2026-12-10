// Sistem notifikasi Presensi V2 — kotak masuk per akun.
// Migrasi Tahap A: server-first di Turso (domain "notifikasi")
// dengan cermin localStorage perangkat ini
// (kunci "presensi-v2:notifikasi"). Produsen memanggil kirimNotif();
// lonceng di kepala halaman membaca lewat untukAkun().

import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";

export const KUNCI_NOTIFIKASI = "presensi-v2:notifikasi";

export type PeranNotif = "guru" | "admin";

export type TargetNotif =
  | { tipe: "peran"; peran: PeranNotif }
  | { tipe: "nama"; nama: string };

export type JenisNotif =
  | "presensi"
  | "acc"
  | "tolak"
  | "izin"
  | "jadwal"
  | "sandi"
  | "gaji"
  | "umum";

export interface ItemNotif {
  id: string;
  target: TargetNotif;
  jenis: JenisNotif;
  judul: string;
  isi: string;
  /** Waktu kirim, format ISO. */
  pada: string;
  /** Kunci akun (email sesi) yang sudah membaca item ini. */
  dibacaOleh: string[];
}

export interface AkunNotif {
  email: string;
  nama: string;
  /** Peran sesi apa adanya: "guru" | "admin" | "pemilik". */
  peran: string;
}

/* ---------- Helper penyimpanan ---------- */

function bacaJson<T>(kunci: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(kunci);
    if (!mentah) return null;
    return JSON.parse(mentah) as T;
  } catch {
    return null;
  }
}

function simpanJson(kunci: string, nilai: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

/* Kotak masuk perangkat baru KOSONG (audit R1): tiga notifikasi
   contoh yang dulu ditanam otomatis di perangkat baru dihapus —
   pengguna pertama tidak lagi menerima pemberitahuan karangan
   seolah sungguhan. Notifikasi hanya lahir dari kirimNotif(). */

function bacaSemua(): ItemNotif[] {
  // Tarik server sekali per sesi; hasil tarikan menggantikan cermin.
  tarikDariServerSekali("notifikasi", {
    bacaLokal: () => {
      const data = bacaJson<ItemNotif[]>(KUNCI_NOTIFIKASI);
      return Array.isArray(data) ? data : [];
    },
    tulisCermin: (items) => simpanJson(KUNCI_NOTIFIKASI, items),
  });
  const data = bacaJson<ItemNotif[]>(KUNCI_NOTIFIKASI);
  if (data === null) return [];
  return Array.isArray(data) ? data : [];
}

function simpanSemua(daftar: ItemNotif[]) {
  // Batasi pertumbuhan kotak masuk tahap contoh ini.
  const terbatas = daftar.slice(0, 100);
  simpanJson(KUNCI_NOTIFIKASI, terbatas);
  dorongKeServer("notifikasi", terbatas);
}

/* ---------- Pencocokan target ---------- */

/** Peran sesi ("pemilik"/"admin") sama-sama kelompok "admin". */
export function peranNotifDari(peran: string): PeranNotif {
  return peran === "guru" ? "guru" : "admin";
}

function normalNama(nama: string): string {
  return nama.trim().replace(/\s+/g, " ").toLowerCase();
}

function cocokUntuk(item: ItemNotif, akun: AkunNotif): boolean {
  if (item.target.tipe === "peran") {
    return item.target.peran === peranNotifDari(akun.peran);
  }
  return normalNama(item.target.nama) === normalNama(akun.nama);
}

/* ---------- API publik ---------- */

/** Kirim satu notifikasi ke kotak masuk target. */
export function kirimNotif(
  target: TargetNotif,
  jenis: JenisNotif,
  judul: string,
  isi: string,
): void {
  const semua = bacaSemua();
  semua.unshift({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    target,
    jenis,
    judul,
    isi,
    pada: new Date().toISOString(),
    dibacaOleh: [],
  });
  simpanSemua(semua);
}

/** Daftar notifikasi untuk akun (terbaru dulu) + jumlah belum dibaca. */
export function untukAkun(akun: AkunNotif): {
  daftar: ItemNotif[];
  belumDibaca: number;
} {
  const kunci = akun.email.trim().toLowerCase();
  const daftar = bacaSemua()
    .filter((item) => cocokUntuk(item, akun))
    .sort((a, b) => b.pada.localeCompare(a.pada));
  const belumDibaca = daftar.filter(
    (item) => !item.dibacaOleh.includes(kunci),
  ).length;
  return { daftar, belumDibaca };
}

/** Tandai satu notifikasi sudah dibaca oleh akun (kunci = email sesi). */
export function tandaiDibaca(id: string, kunciAkun: string): void {
  const kunci = kunciAkun.trim().toLowerCase();
  const semua = bacaSemua();
  let berubah = false;
  for (const item of semua) {
    if (item.id === id && !item.dibacaOleh.includes(kunci)) {
      item.dibacaOleh.push(kunci);
      berubah = true;
    }
  }
  if (berubah) simpanSemua(semua);
}

/** Tandai semua notifikasi milik akun sebagai sudah dibaca. */
export function tandaiSemuaDibaca(akun: AkunNotif): void {
  const kunci = akun.email.trim().toLowerCase();
  const semua = bacaSemua();
  let berubah = false;
  for (const item of semua) {
    if (cocokUntuk(item, akun) && !item.dibacaOleh.includes(kunci)) {
      item.dibacaOleh.push(kunci);
      berubah = true;
    }
  }
  if (berubah) simpanSemua(semua);
}
