// Katalog Jabatan & penugasan jabatan per guru — Presensi V2 (tahap frontend).
// Pola repo acuan: katalog `positions` + penugasan `teacher_positions`;
// tunjangan jabatan di repo mengikuti nilai per guru, katalog di sini
// menyimpan tunjangan bawaan sebagai nilai awal saat jabatan ditetapkan.

import { dataSudahDikosongkan } from "./data-dikosongkan";
import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";

export interface Jabatan {
  id: string;
  nama: string;
  /** Tunjangan bawaan jabatan (Rp per periode gajian). */
  tunjangan: number;
}

export const KUNCI_JABATAN = "presensi-v2:jabatan";
export const KUNCI_JABATAN_GURU = "presensi-v2:jabatan-guru";

export const JABATAN_AWAL: Jabatan[] = [
  { id: "jabatan-kepala-sekolah", nama: "Kepala Sekolah", tunjangan: 500000 },
  { id: "jabatan-wakil-kepala-sekolah", nama: "Wakil Kepala Sekolah", tunjangan: 350000 },
  { id: "jabatan-tu", nama: "TU", tunjangan: 300000 },
  { id: "jabatan-guru-mapel", nama: "Guru Mapel", tunjangan: 0 },
];

/** Slug stabil dari nama guru — kunci penugasan jabatan & pencocokan riwayat. */
export function slugDariNama(nama: string): string {
  return nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function bacaJSON<T>(kunci: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(kunci);
    return mentah ? (JSON.parse(mentah) as T) : null;
  } catch {
    return null;
  }
}

function simpanJSON(kunci: string, nilai: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    /* abaikan */
  }
}

// ---------- Sinkronisasi server (Migrasi Tahap A) ----------

function mentahJabatan(): Jabatan[] {
  const data = bacaJSON<Jabatan[]>(KUNCI_JABATAN);
  return Array.isArray(data) ? data : [];
}
function mentahPenugasan(): PetaJabatanGuru {
  const data = bacaJSON<PetaJabatanGuru>(KUNCI_JABATAN_GURU);
  return data && typeof data === "object" ? data : {};
}

function pastikanSinkronJabatan() {
  tarikDariServerSekali("jabatan", {
    bacaLokal: () => mentahJabatan(),
    tulisCermin: (items) => simpanJSON(KUNCI_JABATAN, items),
  });
  tarikDariServerSekali("jabatan-guru", {
    bacaLokal: () =>
      Object.entries(mentahPenugasan()).map(([id, jabatanId]) => ({
        id,
        jabatanId,
      })),
    tulisCermin: (items) => {
      const peta: PetaJabatanGuru = {};
      for (const it of items as { id?: unknown; jabatanId?: unknown }[]) {
        if (it && typeof it.id === "string" && typeof it.jabatanId === "string") {
          peta[it.id] = it.jabatanId;
        }
      }
      simpanJSON(KUNCI_JABATAN_GURU, peta);
    },
  });
}

// ---------- Katalog jabatan (CRUD) ----------

export function bacaJabatan(): Jabatan[] {
  pastikanSinkronJabatan();
  const data = bacaJSON<Jabatan[]>(KUNCI_JABATAN);
  if (Array.isArray(data)) {
    return data.filter(
      (j) => j && typeof j.id === "string" && typeof j.nama === "string",
    ).map((j) => ({ ...j, tunjangan: Number(j.tunjangan) || 0 }));
  }
  // Penanda dikosongkan (Reset Total): katalog contoh tidak tampil lagi.
  return dataSudahDikosongkan() ? [] : [...JABATAN_AWAL];
}

export function simpanJabatan(daftar: Jabatan[]) {
  simpanJSON(KUNCI_JABATAN, daftar);
  dorongKeServer("jabatan", daftar);
}

export interface HasilJabatan {
  ok: boolean;
  pesan?: string;
  jabatan?: Jabatan;
}

/** Tambah jabatan ke katalog; nama duplikat (tidak peka huruf) ditolak. */
export function tambahJabatan(
  daftar: Jabatan[],
  nama: string,
  tunjangan: number,
): HasilJabatan {
  const bersih = String(nama || "").trim().replace(/\s+/g, " ");
  if (!bersih) return { ok: false, pesan: "Nama jabatan wajib diisi." };
  if (daftar.some((j) => j.nama.toLowerCase() === bersih.toLowerCase())) {
    return { ok: false, pesan: `Jabatan ${bersih} sudah ada di katalog.` };
  }
  const jabatan: Jabatan = {
    id: `jabatan-${slugDariNama(bersih)}-${Date.now()}`,
    nama: bersih,
    tunjangan: Math.max(0, Math.round(Number(tunjangan) || 0)),
  };
  return { ok: true, jabatan };
}

/** Hapus jabatan dari katalog; diguard bila masih dipakai guru mana pun. */
export function hapusJabatan(
  daftar: Jabatan[],
  penugasan: Record<string, string>,
  id: string,
): HasilJabatan {
  const target = daftar.find((j) => j.id === id);
  if (!target) return { ok: false, pesan: "Jabatan tidak ditemukan." };
  const pemakai = hitungPemakaiJabatan(penugasan, id);
  if (pemakai > 0) {
    return {
      ok: false,
      pesan: `Jabatan ${target.nama} masih dipakai ${pemakai} guru dan tidak dapat dihapus.`,
    };
  }
  return { ok: true };
}

// ---------- Penugasan jabatan per guru ----------

/** Peta slugNama guru -> id jabatan. */
export type PetaJabatanGuru = Record<string, string>;

export function bacaPenugasanJabatan(): PetaJabatanGuru {
  pastikanSinkronJabatan();
  const data = bacaJSON<PetaJabatanGuru>(KUNCI_JABATAN_GURU);
  if (data && typeof data === "object") return data;
  return {};
}

export function simpanPenugasanJabatan(peta: PetaJabatanGuru) {
  simpanJSON(KUNCI_JABATAN_GURU, peta);
  dorongKeServer(
    "jabatan-guru",
    Object.entries(peta).map(([id, jabatanId]) => ({ id, jabatanId }))
  );
}

/** Tetapkan jabatan untuk guru (slugNama); jabatanId null = lepaskan. */
export function tetapkanJabatanGuru(
  peta: PetaJabatanGuru,
  slugNama: string,
  jabatanId: string | null,
): PetaJabatanGuru {
  const baru = { ...peta };
  if (jabatanId) baru[slugNama] = jabatanId;
  else delete baru[slugNama];
  return baru;
}

export function jabatanDariSlug(
  katalog: Jabatan[],
  penugasan: PetaJabatanGuru,
  slugNama: string,
): Jabatan | null {
  const id = penugasan[slugNama];
  if (!id) return null;
  return katalog.find((j) => j.id === id) ?? null;
}

export function hitungPemakaiJabatan(
  penugasan: PetaJabatanGuru,
  jabatanId: string,
): number {
  return Object.values(penugasan).filter((id) => id === jabatanId).length;
}

/**
 * Slug guru pemegang jabatan bernama `namaJabatan` (tidak peka huruf) —
 * dipakai penanda tangan slip (repo: pemegang jabatan "Kepala Sekolah").
 * Mengembalikan null bila jabatan tidak ada atau belum ada pemegangnya.
 */
export function pemegangJabatan(
  katalog: Jabatan[],
  penugasan: PetaJabatanGuru,
  namaJabatan: string,
): string | null {
  const target = katalog.find(
    (j) => j.nama.toLowerCase() === namaJabatan.trim().toLowerCase(),
  );
  if (!target) return null;
  for (const [slug, id] of Object.entries(penugasan)) {
    if (id === target.id) return slug;
  }
  return null;
}

/** Normalisasi nama jabatan untuk pencocokan tahan kapital/spasi. */
export function normalisasiNamaJabatan(nama: string): string {
  return nama.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Record guru/admin pertama (urutan dataset) yang jabatannya
 * "Kepala Sekolah" — penanda tangan "Mengetahui" pada slip gaji
 * (penegasan user 2026-12-10: bukan Admin Sekolah generik).
 * Null bila belum ada yang ditetapkan berjabatan itu.
 */
export function kepalaSekolahDariDataset<T extends { nama: string }>(
  dataset: T[],
  katalog: Jabatan[],
  penugasan: PetaJabatanGuru,
): T | null {
  for (const g of dataset) {
    const jab = jabatanDariSlug(katalog, penugasan, slugDariNama(g.nama));
    if (jab && normalisasiNamaJabatan(jab.nama) === "kepala sekolah") {
      return g;
    }
  }
  return null;
}
