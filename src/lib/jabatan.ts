// Katalog Jabatan & penugasan jabatan per guru — Presensi V2 (tahap frontend).
// Pola repo acuan: katalog `positions` + penugasan `teacher_positions`;
// tunjangan jabatan di repo mengikuti nilai per guru, katalog di sini
// menyimpan tunjangan bawaan sebagai nilai awal saat jabatan ditetapkan.

import { dataSudahDikosongkan } from "./data-dikosongkan";
import {
  dorongKeServer,
  dorongKeServerTunggu,
  tarikDariServerSekali,
  type HasilDorongTunggu,
} from "./sinkron-server";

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
  if (typeof nama !== "string") return "";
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
  const data = bacaJSON<unknown>(KUNCI_JABATAN);
  return Array.isArray(data)
    ? (data.filter(
        (j) =>
          !!j &&
          typeof j === "object" &&
          !Array.isArray(j) &&
          typeof (j as Jabatan).id === "string" &&
          typeof (j as Jabatan).nama === "string",
      ) as Jabatan[])
    : [];
}
function mentahPenugasan(): PetaJabatanGuru {
  const data = bacaJSON<unknown>(KUNCI_JABATAN_GURU);
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  const hasil: PetaJabatanGuru = {};
  for (const [id, jabatanId] of Object.entries(
    data as Record<string, unknown>,
  )) {
    if (typeof jabatanId === "string") hasil[id] = jabatanId;
  }
  return hasil;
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
  if (Array.isArray(data) && data.length > 0) {
    return data.filter(
      (j) => j && typeof j.id === "string" && typeof j.nama === "string",
    ).map((j) => ({ ...j, tunjangan: Number(j.tunjangan) || 0 }));
  }
  /* Simpanan kosong (perangkat baru menarik katalog server yang
     belum pernah diisi / benih lama tersaring): katalog bawaan
     tetap menjadi alas agar penugasan jabatan teresolusi namanya
     di perangkat mana pun. Sesudah Reset Total katalog memang
     kosong. Konsekuensi jujur: menghapus SELURUH katalog akan
     memunculkan kembali katalog bawaan; menghapus satu jabatan
     (sisa katalog tidak kosong) tetap berlaku. */
  return dataSudahDikosongkan() ? [] : [...JABATAN_AWAL];
}

export function simpanJabatan(daftar: Jabatan[]) {
  simpanJSON(KUNCI_JABATAN, daftar);
  dorongKeServer("jabatan", daftar);
}

/**
 * Simpan katalog jabatan dan TUNGGU konfirmasi server. Dipakai
 * form guru saat menetapkan jabatan: katalog (termasuk jabatan
 * bawaan) dipastikan sampai ke server agar perangkat guru dapat
 * meresolusi nama jabatan dari penugasannya.
 */
export async function simpanJabatanTunggu(
  daftar: Jabatan[],
): Promise<HasilDorongTunggu> {
  const lama = mentahJabatan();
  simpanJSON(KUNCI_JABATAN, daftar);
  const hasil = await dorongKeServerTunggu("jabatan", daftar);
  if (!hasil.ok) simpanJSON(KUNCI_JABATAN, lama);
  return hasil;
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
  const data = bacaJSON<unknown>(KUNCI_JABATAN_GURU);
  if (data && typeof data === "object" && !Array.isArray(data)) {
    return mentahPenugasan();
  }
  /* Kunci belum pernah ada di perangkat ini: penugasan contoh
     guru bawaan hanya CADANGAN BACA lokal. JANGAN pernah
     menanam/mendorongnya ke server dari sini — profil peramban
     segar yang membuka halaman Data dulu menimpa seluruh
     penugasan jabatan server dengan benih contoh ini
     (bug laten terbukti 2026-12-10). Tarikan server menulis
     cermin begitu selesai dan data nyata mengambil alih. */
  if (dataSudahDikosongkan()) return {};
  const benih: PetaJabatanGuru = {};
  const pasang = (nama: string, namaJabatan: string) => {
    const j = JABATAN_AWAL.find((x) => x.nama === namaJabatan);
    if (j) benih[slugDariNama(nama)] = j.id;
  };
  pasang("Ustadz Ahmad Fauzi, S.Pd", "Kepala Sekolah");
  pasang("Nurul Hidayah, M.Si", "Wakil Kepala Sekolah");
  pasang("Hendra Wijaya, S.Pd", "TU");
  return benih;
}

/** Isi cermin penugasan apa adanya (tanpa cadangan benih) —
    basis yang aman untuk tulisan ke server. */
export function bacaPenugasanJabatanMentah(): PetaJabatanGuru {
  pastikanSinkronJabatan();
  return mentahPenugasan();
}

export function simpanPenugasanJabatan(peta: PetaJabatanGuru) {
  simpanJSON(KUNCI_JABATAN_GURU, peta);
  dorongKeServer(
    "jabatan-guru",
    Object.entries(peta).map(([id, jabatanId]) => ({ id, jabatanId }))
  );
}

/**
 * Simpan penugasan jabatan dan TUNGGU konfirmasi server (form guru
 * satu jalur — dasar popup jujur + pemulihan bila domain lain
 * gagal). Cermin lokal ditulis lebih dulu; bila server menolak,
 * cermin dikembalikan ke keadaan semula.
 */
export async function simpanPenugasanJabatanTunggu(
  peta: PetaJabatanGuru,
): Promise<HasilDorongTunggu> {
  const lama = mentahPenugasan();
  simpanJSON(KUNCI_JABATAN_GURU, peta);
  const hasil = await dorongKeServerTunggu(
    "jabatan-guru",
    Object.entries(peta).map(([id, jabatanId]) => ({ id, jabatanId })),
  );
  if (!hasil.ok) simpanJSON(KUNCI_JABATAN_GURU, lama);
  return hasil;
}

/* ---------- Aturan tunggal tunjangan jabatan ----------
 *
 * Audit 2026-12-10: tiga permukaan menghitung tunjangan dengan
 * aturan BERBEDA — Honor guru memakai kolom tunjanganJabatan
 * dataset apa adanya (0 tetap 0), Rekap DH memakai kolom itu lalu
 * cadangan tunjangan katalog jabatan bila 0, halaman Gaji admin
 * hanya kolom dataset. Guru berjabatan dengan kolom 0 menerima
 * angka berbeda di slip vs rekap resmi.
 *
 * Aturan tunggal yang dipakai SEMUA permukaan mulai sekarang
 * (persis aturan Rekap DH yang selama ini menjadi dokumen resmi):
 *   1. jumlah eksplisit per guru (tunjanganJabatan > 0) menang —
 *      termasuk tunjangan tanpa jabatan pada data lama;
 *   2. bila 0 dan guru memegang jabatan, tunjangan katalog
 *      jabatan itu yang berlaku;
 *   3. selain itu 0.
 * Akibatnya hanya bentuk data (berjabatan + kolom 0) yang berubah
 * di Honor/Gaji — naik menyamai Rekap DH; bentuk lain identik.
 */
export interface HasilTunjanganJabatan {
  nominal: number;
  /** Dari mana nominal berasal — untuk penjelasan transparan di form. */
  sumber: "guru" | "jabatan" | "tidak-ada";
  jabatan: Jabatan | null;
}

export function tunjanganJabatanGuru(
  guru: { nama: string; tunjanganJabatan?: number },
  katalog: Jabatan[],
  penugasan: PetaJabatanGuru,
): HasilTunjanganJabatan {
  const jabatan = jabatanDariSlug(katalog, penugasan, slugDariNama(guru.nama));
  const eksplisit = Math.max(0, Math.round(Number(guru.tunjanganJabatan) || 0));
  if (eksplisit > 0) return { nominal: eksplisit, sumber: "guru", jabatan };
  if (jabatan && jabatan.tunjangan > 0) {
    return { nominal: jabatan.tunjangan, sumber: "jabatan", jabatan };
  }
  return { nominal: 0, sumber: "tidak-ada", jabatan };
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
