// Helper Modul Keamanan Presensi V2: antrean pengajuan kata sandi terpadu
// (reset dari Data Guru, ubah sandi dari akun guru, lupa sandi publik),
// riwayat keputusan, dan pengajuan lupa sandi dari halaman masuk.
// Tahap frontend: semua data di localStorage perangkat.

import {
  RESET_AWAL,
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  bacaResetTersisa,
  gabungGuru,
  simpanResetTersisa,
} from "./admin-data";
import {
  bacaPengajuanSandi,
  formatTanggalWaktu,
  putuskanPengajuanSandi,
} from "./admin-lain";
import {
  AKUN_ADMIN,
  AKUN_ADMIN_BIASA,
  AKUN_DUMMY,
} from "./dummy";
import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";
import { aturSandiServer } from "./auth-klien";

/* ---------- Kunci localStorage ---------- */

export const KUNCI_LUPA_SANDI = "presensi-v2:lupa-sandi";
export const KUNCI_RIWAYAT_KEAMANAN = "presensi-v2:keamanan-riwayat";
export const KUNCI_SANDI_ADMIN_DIUBAH = "presensi-v2:sandi-admin-diubah";

/* ---------- Helper umum ---------- */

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

function formatIso(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : formatTanggalWaktu(d);
}

/* ---------- Pengajuan lupa sandi (publik, dari halaman masuk) ---------- */

export interface PengajuanLupa {
  email: string;
  pada: string; // ISO
  status: string; // "menunggu" | "Di-ACC" | "Ditolak"
}

/* Sinkronisasi server (Migrasi Tahap A): pengajuan lupa sandi &
   riwayat keputusan menjadi domain penuh. Item lupa sandi tanpa id
   bawaan — identitas item = email|waktu pengajuan. */
function mentahLupaSandi(): PengajuanLupa[] {
  const data = bacaJson<PengajuanLupa[]>(KUNCI_LUPA_SANDI);
  return Array.isArray(data) ? data : [];
}
function mentahRiwayat(): EntriRiwayat[] {
  const data = bacaJson<EntriRiwayat[]>(KUNCI_RIWAYAT_KEAMANAN);
  return Array.isArray(data) ? data : [];
}

const lupaKeItems = (daftar: PengajuanLupa[]): unknown[] =>
  daftar.map((p) => ({ ...p, id: `${p.email}|${p.pada}` }));
const riwayatKeItems = (daftar: EntriRiwayat[]): unknown[] =>
  daftar.map((e) => ({ ...e, id: `${e.pada}#${e.item}` }));

function pastikanSinkronKeamanan() {
  tarikDariServerSekali("lupa-sandi", {
    bacaLokal: () => lupaKeItems(mentahLupaSandi()),
    tulisCermin: (items) => {
      const daftar = (items as (PengajuanLupa & { id?: string })[]).map(
        (it) => {
          const { id: _id, ...sisa } = it;
          return sisa as PengajuanLupa;
        }
      );
      simpanJson(KUNCI_LUPA_SANDI, daftar);
    },
  });
  tarikDariServerSekali("riwayat-keamanan", {
    bacaLokal: () => riwayatKeItems(mentahRiwayat()),
    tulisCermin: (items) => {
      const daftar = (items as (EntriRiwayat & { id?: string })[]).map(
        (it) => {
          const { id: _id, ...sisa } = it;
          return sisa as EntriRiwayat;
        }
      );
      simpanJson(KUNCI_RIWAYAT_KEAMANAN, daftar);
    },
  });
}

function simpanLupaSandiSemua(daftar: PengajuanLupa[]) {
  simpanJson(KUNCI_LUPA_SANDI, daftar);
  dorongKeServer("lupa-sandi", lupaKeItems(daftar));
}

export function bacaLupaSandi(): PengajuanLupa[] {
  pastikanSinkronKeamanan();
  return mentahLupaSandi();
}

/**
 * Buat pengajuan lupa sandi baru. Satu pengajuan menunggu per email:
 * mengembalikan false bila email itu sudah punya pengajuan menunggu.
 */
export function tambahLupaSandi(email: string): boolean {
  const bersih = email.trim().toLowerCase();
  const semua = bacaLupaSandi();
  const sudahAda = semua.some(
    (p) => p.email.toLowerCase() === bersih && p.status === "menunggu",
  );
  if (sudahAda) return false;
  semua.push({ email: bersih, pada: new Date().toISOString(), status: "menunggu" });
  simpanLupaSandiSemua(semua);
  return true;
}

function namaDariEmail(email: string): string {
  const target = email.toLowerCase();
  const akun = [AKUN_DUMMY, AKUN_ADMIN, AKUN_ADMIN_BIASA].find(
    (a) => a.email.toLowerCase() === target,
  );
  if (akun) return akun.nama;
  // Dataset guru PENUH (bawaan + tambahan + edit − terhapus), bukan
  // hanya contoh bawaan — guru yang ditambahkan admin pun bernama.
  const guru = gabungGuru(
    bacaGuruTambahan(),
    bacaGuruEdit(),
    bacaGuruTerhapus(),
  ).find((g) => g.email.toLowerCase() === target);
  if (guru) return guru.nama;
  return "—";
}

/* ---------- Antrean pengajuan kata sandi terpadu ---------- */

export type JenisPengajuan = "Reset" | "Ubah" | "Lupa";
export type KeputusanSandi = "Di-ACC" | "Ditolak";

export interface ItemAntrean {
  /** Kunci unik item di antrean gabungan. */
  kunci: string;
  jenis: JenisPengajuan;
  nama: string;
  email: string;
  /** Teks waktu siap tampil. */
  waktu: string;
  sumber: "reset" | "ubah" | "lupa";
  /** Id permintaan reset (sumber "reset"). */
  idReset?: string;
}

export function bangunAntrean(): ItemAntrean[] {
  const item: ItemAntrean[] = [];

  // 1) Permintaan reset dari halaman Data Guru & Mapel.
  const tersisa = bacaResetTersisa();
  for (const r of RESET_AWAL) {
    if (!tersisa.includes(r.id)) continue;
    item.push({
      kunci: `reset:${r.id}`,
      jenis: "Reset",
      nama: r.nama,
      email: r.email,
      waktu: r.waktu,
      sumber: "reset",
      idReset: r.id,
    });
  }

  // 2) Pengajuan ubah kata sandi dari akun guru (Pengaturan Guru).
  //    Identitas pengaju diambil dari record pengajuannya sendiri —
  //    guru dataset pun tampil dengan nama/emailnya, bukan ditempel
  //    akun guru dummy. Record lama tanpa email memakai bawaan dummy
  //    (satu-satunya pengaju yang mungkin pada masa itu).
  const ubah = bacaPengajuanSandi();
  if (ubah && ubah.status !== "Di-ACC" && ubah.status !== "Ditolak") {
    item.push({
      kunci: "ubah:guru",
      jenis: "Ubah",
      nama: ubah.nama?.trim() ? ubah.nama.trim() : AKUN_DUMMY.nama,
      email: ubah.email?.trim() ? ubah.email.trim() : AKUN_DUMMY.email,
      waktu: formatIso(ubah.diajukanPada),
      sumber: "ubah",
    });
  }

  // 3) Pengajuan lupa kata sandi dari halaman masuk (publik).
  for (const p of bacaLupaSandi()) {
    if (p.status !== "menunggu") continue;
    item.push({
      kunci: `lupa:${p.email.toLowerCase()}:${p.pada}`,
      jenis: "Lupa",
      nama: namaDariEmail(p.email),
      email: p.email,
      waktu: formatIso(p.pada),
      sumber: "lupa",
    });
  }

  return item;
}

/* ---------- Riwayat keputusan ---------- */

export interface EntriRiwayat {
  item: string;
  keputusan: KeputusanSandi;
  pada: string; // ISO
}

export function bacaRiwayatKeamanan(): EntriRiwayat[] {
  pastikanSinkronKeamanan();
  return mentahRiwayat();
}

function catatRiwayat(item: ItemAntrean, keputusan: KeputusanSandi) {
  const semua = bacaRiwayatKeamanan();
  semua.unshift({
    item: `${item.jenis} — ${item.nama} (${item.email})`,
    keputusan,
    pada: new Date().toISOString(),
  });
  simpanJson(KUNCI_RIWAYAT_KEAMANAN, semua);
  dorongKeServer("riwayat-keamanan", riwayatKeItems(semua));
}

/* ---------- Keputusan admin ---------- */

function tulisBalik(item: ItemAntrean, keputusan: KeputusanSandi) {
  if (item.sumber === "reset" && item.idReset) {
    // Hapus id dari daftar permintaan reset yang masih tersisa.
    simpanResetTersisa(bacaResetTersisa().filter((id) => id !== item.idReset));
  } else if (item.sumber === "ubah") {
    // Catat keputusan pada record pemiliknya. Sandi usulannya sudah
    // diterapkan ke server oleh putuskanPengajuan SEBELUM tulis
    // balik ini (Tahap B) — di sini hanya status record yang berubah.
    putuskanPengajuanSandi(keputusan);
  } else if (item.sumber === "lupa") {
    const semua = bacaLupaSandi().map((p) =>
      p.email.toLowerCase() === item.email.toLowerCase() && p.status === "menunggu"
        ? { ...p, status: keputusan }
        : p,
    );
    simpanLupaSandiSemua(semua);
  }
}

/** Sandi sementara acak 8 karakter (huruf/angka yang tidak ambigu). */
function buatSandiSementara(): string {
  const abjad = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let hasil = "";
  try {
    const buf = new Uint32Array(8);
    window.crypto.getRandomValues(buf);
    for (let i = 0; i < 8; i++) hasil += abjad[buf[i] % abjad.length];
  } catch {
    for (let i = 0; i < 8; i++) {
      hasil += abjad[Math.floor(Math.random() * abjad.length)];
    }
  }
  return hasil;
}

export interface HasilKeputusan {
  /** Sandi sementara yang diterbitkan (hanya pada ACC lupa/reset). */
  sandiSementara?: string;
  /** Bila penerapan sandi di server gagal: keputusan TIDAK dicatat
      dan item tetap di antrean; pesan ini sebab jujurnya. */
  gagal?: string;
}

/**
 * Putuskan satu item antrean: terapkan sandi di SERVER dulu (Tahap
 * B), baru tulis balik ke kunci asalnya + catat riwayat.
 * - ACC "ubah": sandi usulan pengaju (dari record pengajuannya)
 *   ditulis sebagai sandi_hash akunnya di server.
 * - ACC "lupa sandi"/"reset": sandi sementara acak 8 karakter
 *   diterbitkan di server dan dikembalikan SEKALI lewat hasil ini
 *   agar admin bisa menyampaikannya ke guru; tidak disimpan di
 *   tempat lain.
 * Keputusan "Ditolak" tidak mengubah kredensial apa pun. Bila
 * server menolak (mis. akun tidak ditemukan), keputusan tidak
 * dicatat — hasil.gagal membawa sebabnya.
 */
export async function putuskanPengajuan(
  item: ItemAntrean,
  keputusan: KeputusanSandi,
): Promise<HasilKeputusan> {
  let sandiSementara: string | undefined;
  if (keputusan === "Di-ACC" && item.sumber === "ubah") {
    const record = bacaPengajuanSandi();
    const sandiBaru = record?.sandiBaru;
    if (!sandiBaru) {
      return { gagal: "Sandi usulan pengaju tidak ditemukan pada record pengajuan." };
    }
    const hasil = await aturSandiServer(item.email, sandiBaru);
    if (!hasil.ok) {
      return { gagal: hasil.pesan ?? "Penerapan sandi baru di server gagal." };
    }
  } else if (
    keputusan === "Di-ACC" &&
    (item.sumber === "lupa" || item.sumber === "reset")
  ) {
    sandiSementara = buatSandiSementara();
    const hasil = await aturSandiServer(item.email, sandiSementara);
    if (!hasil.ok) {
      return { gagal: hasil.pesan ?? "Penerbitan sandi sementara di server gagal." };
    }
  }
  tulisBalik(item, keputusan);
  catatRiwayat(item, keputusan);
  return sandiSementara ? { sandiSementara } : {};
}

export function formatWaktuIso(iso: string): string {
  return formatIso(iso);
}
