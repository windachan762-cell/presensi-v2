/**
 * PENGATURAN HONOR, HITUNGAN JP EFEKTIF & PENYESUAIAN — Presensi V2
 * (tahap frontend, localStorage).
 *
 * Aturan persis repo acuan `aplikasi-presensi-sekolah`
 * (web/src/lib/selesai.ts `hitungJpSelesai`/`keteranganGaji` dan
 * web/src/lib/adjustments-server.ts):
 * - Tarif JP produksi terverifikasi Rp100.000 — BUKAN bawaan kode repo
 *   (Rp10.000). Jangan ubah angka bawaan di berkas ini.
 * - Hitungan pintar JP: JP dibayar dari DURASI NYATA; JP tuntas =
 *   floor(durasi ÷ menit per JP); sisa menuju JP penuh terakhir ≤
 *   toleransi efektif → dihitung penuh; toleransi efektif =
 *   min(toleransi, menit per JP − 1); HANYA JP yang belum tuntas yang
 *   hangus; selesai "Tidak Selesai" (tidak normal) membayar JP tuntas
 *   penuh yang sudah dijalani (aturan yang sama).
 * - Katalog jenis penyesuaian: 3 jenis bawaan TERKUNCI (Bonus +,
 *   Potongan −, Tunjangan Jabatan +); jenis terpakai tidak bisa
 *   dihapus; nama duplikat (tidak peka huruf) ditolak.
 *
 * Kunci localStorage:
 * - "presensi-v2:pengaturan-honor"   : PengaturanHonor
 * - "presensi-v2:katalog-penyesuaian": JenisPenyesuaian[]
 * - "presensi-v2:penyesuaian"        : PenyesuaianGuru[]
 */

import { dorongKeServer, tarikDariServerSekali } from "./sinkron-server";
import { dorongSetelan, tarikSetelanSekali } from "./setelan-klien";

/* ---------------- Pengaturan honor ---------------- */

export interface PengaturanHonor {
  /** Tarif honor per JP (Rp). Produksi terverifikasi: 100000. */
  tarifJp: number;
  /** Lama 1 JP dalam menit (sah 1–240). */
  menitPerJp: number;
  /** Toleransi selesai lebih awal, menit (sah 0–240). */
  toleransiMenit: number;
}

export const PENGATURAN_HONOR_BAWAAN: PengaturanHonor = {
  tarifJp: 100000,
  menitPerJp: 45,
  toleransiMenit: 10,
};

export const KUNCI_PENGATURAN_HONOR = "presensi-v2:pengaturan-honor";
export const KUNCI_KATALOG_PENYESUAIAN = "presensi-v2:katalog-penyesuaian";
export const KUNCI_PENYESUAIAN = "presensi-v2:penyesuaian";

function bacaJson<T>(kunci: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(kunci);
    if (mentah === null) return null;
    return JSON.parse(mentah) as T;
  } catch {
    return null;
  }
}

function simpanJson(kunci: string, nilai: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    /* penyimpanan penuh/ditolak — abaikan, nilai bawaan dipakai lagi */
  }
}

/* ---------- Sinkronisasi server (Migrasi Tahap A) ----------
   Setelan honor lewat jalur setelan generik; katalog penyesuaian &
   penyesuaian per guru lewat domain penuh. bacaLokal selalu isi
   mentah tersimpan. */

function tarikSetelanHonor() {
  tarikSetelanSekali("pengaturan-honor", {
    bacaCerminMentah: () =>
      typeof window === "undefined"
        ? null
        : window.localStorage.getItem(KUNCI_PENGATURAN_HONOR),
    tulisCerminMentah: (mentah) => {
      if (typeof window === "undefined") return;
      try {
        if (mentah === null) window.localStorage.removeItem(KUNCI_PENGATURAN_HONOR);
        else window.localStorage.setItem(KUNCI_PENGATURAN_HONOR, mentah);
      } catch {
        /* abaikan */
      }
    },
  });
}

function pastikanSinkronPenyesuaian() {
  tarikDariServerSekali("katalog-penyesuaian", {
    bacaLokal: () => {
      const data = bacaJson<JenisPenyesuaian[]>(KUNCI_KATALOG_PENYESUAIAN);
      return Array.isArray(data) ? data : [];
    },
    tulisCermin: (items) => simpanJson(KUNCI_KATALOG_PENYESUAIAN, items),
  });
  tarikDariServerSekali("penyesuaian", {
    bacaLokal: () => {
      const data = bacaJson<PenyesuaianGuru[]>(KUNCI_PENYESUAIAN);
      return Array.isArray(data) ? data : [];
    },
    tulisCermin: (items) => simpanJson(KUNCI_PENYESUAIAN, items),
  });
}

function tarifSah(raw: unknown): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : PENGATURAN_HONOR_BAWAAN.tarifJp;
}

function menitPerJpSah(raw: unknown): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 240
    ? n
    : PENGATURAN_HONOR_BAWAAN.menitPerJp;
}

function toleransiSah(raw: unknown): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 240
    ? n
    : PENGATURAN_HONOR_BAWAAN.toleransiMenit;
}

function normalisasiPengaturan(raw: Partial<PengaturanHonor> | null | undefined): PengaturanHonor {
  return {
    tarifJp: tarifSah(raw?.tarifJp),
    menitPerJp: menitPerJpSah(raw?.menitPerJp),
    toleransiMenit: toleransiSah(raw?.toleransiMenit),
  };
}

/** Pengaturan honor efektif (tersimpan bila sah, selain itu bawaan). */
export function bacaPengaturanHonor(): PengaturanHonor {
  // Migrasi Tahap A: setelan ini kini setelan server generik
  // ("pengaturan-honor") dengan cermin lokal pada kunci yang sama.
  tarikSetelanHonor();
  return normalisasiPengaturan(bacaJson<Partial<PengaturanHonor>>(KUNCI_PENGATURAN_HONOR));
}

/** Simpan (gabung + validasi rentang ala repo); mengembalikan nilai efektif. */
export function simpanPengaturanHonor(
  ubah: Partial<PengaturanHonor>
): PengaturanHonor {
  const efektif = normalisasiPengaturan({ ...bacaPengaturanHonor(), ...ubah });
  simpanJson(KUNCI_PENGATURAN_HONOR, efektif);
  dorongSetelan("pengaturan-honor", efektif);
  return efektif;
}

/* ---------------- Hitungan JP efektif ---------------- */

export interface MasukanJpEfektif {
  /** JP menurut jadwal/rencana sesi. */
  jpRencana: number;
  /** Durasi nyata yang dijalani, dalam menit (≥ 0). */
  menitAktual: number;
  /** true = tombol "Selesai" (normal); false = "Tidak Selesai" (dini). */
  selesaiNormal: boolean;
  /** Alasan Tidak Selesai (wajib di UI bila selesaiNormal = false). */
  alasanTidakSelesai?: string;
}

export interface HasilJpEfektif {
  /** JP yang dibayar menurut aturan (sudah dibatasi jpRencana). */
  jpDibayar: number;
  /** JP rencana yang tidak dibayar (jpRencana − jpDibayar). */
  jpHangus: number;
  /** Teks Keterangan Gaji ala repo (baris utama + catatan pengurangan). */
  keterangan: string;
  /** Toleransi yang benar-benar dipakai: min(pengaturan, menitPerJp − 1). */
  toleransiEfektif: number;
  /** JP tuntas penuh dari durasi, sebelum bonus toleransi & batas rencana. */
  jpTuntas: number;
  /** true bila JP terakhir yang belum penuh dihitung penuh berkat toleransi. */
  bonusToleransi: boolean;
  /** Kekurangan menit menuju JP penuh terakhir; null bila tak ada JP sebagian. */
  kekuranganMenit: number | null;
  /** Menit yang sudah dijalani pada JP terakhir yang belum penuh. */
  sisaMenit: number;
  /** Tarif per JP yang dipakai hitungan ini, DIBEKUKAN ke hasil
      (audit S2): slip & dokumen honor memakai tarif ini — bukan
      tarif berjalan — agar angka dokumen selalu cocok dengan teks
      Keterangan Gaji yang dibekukan bersama hasil ini. Opsional
      karena hasil beku lama (dan record contoh yang disusun manual)
      tidak memilikinya; pembaca jatuh ke tarif berjalan untuk itu. */
  tarifJp?: number;
}

/** "Rp100.000" — format rupiah repo (tanpa spasi sesudah Rp). */
export function formatRp(n: number): string {
  const bulat = Number.isFinite(n) ? Math.round(n) : 0;
  // Nominal minus tampil jujur: "-Rp50.000", bukan "Rp-50.000".
  return bulat < 0
    ? "-Rp" + Math.abs(bulat).toLocaleString("id-ID")
    : "Rp" + bulat.toLocaleString("id-ID");
}

/**
 * HITUNGAN PINTAR JP — aturan persis `hitungJpSelesai` repo:
 * - jpTuntas = floor(menitAktual ÷ menitPerJp);
 * - bila ada sisa menit yang belum penuh satu JP dan kekurangan menuju
 *   JP penuh itu ≤ toleransiEfektif, sisa itu dihitung 1 JP;
 * - toleransiEfektif = min(toleransi, menitPerJp − 1);
 * - jpDibayar = min(hasil, jpRencana) — hanya JP yang belum tuntas
 *   yang hangus, JP tuntas selalu dibayar. Berlaku sama untuk selesai
 *   normal maupun "Tidak Selesai": yang tidak normal dibayar JP tuntas
 *   penuh yang sudah dijalani (hasil rumus yang sama).
 *
 * Contoh wajib repo (2 JP × 30 menit, toleransi 10): berhenti pada
 * 30 menit = 1 JP; 54 menit = 2 JP (kurang 6 ≤ toleransi); 10 menit = 0 JP.
 */
export function hitungJpEfektif(
  masukan: MasukanJpEfektif,
  pengaturan: PengaturanHonor = bacaPengaturanHonor()
): HasilJpEfektif {
  const mpj = menitPerJpSah(pengaturan.menitPerJp);
  const toleransiEfektif = Math.min(
    toleransiSah(pengaturan.toleransiMenit),
    Math.max(0, mpj - 1)
  );
  const tarif = tarifSah(pengaturan.tarifJp);
  const jpRencana = Math.max(0, Math.floor(Number(masukan.jpRencana) || 0));
  const menitAktual = Math.max(0, Math.floor(Number(masukan.menitAktual) || 0));

  const jpTuntasPenuh = Math.floor(menitAktual / mpj);
  const sisaMenit = menitAktual - jpTuntasPenuh * mpj;
  let kekuranganMenit: number | null = null;
  let bonusToleransi = false;
  let jpHasil = jpTuntasPenuh;
  if (sisaMenit > 0) {
    kekuranganMenit = mpj - sisaMenit;
    if (kekuranganMenit <= toleransiEfektif) {
      jpHasil += 1;
      bonusToleransi = true;
    }
  }
  const jpDibayar = Math.min(jpHasil, jpRencana);
  const jpHangus = jpRencana - jpDibayar;

  // Keterangan Gaji ala repo: baris utama selalu dari hasil beku ini;
  // baris pengurangan hanya dari fakta hitungan (tidak mengarang).
  const total = jpDibayar * tarif;
  let keterangan =
    `Dihitung ${jpDibayar} JP dari ${jpRencana} JP × ${formatRp(tarif)} = ${formatRp(total)}`;
  if (jpHangus > 0) {
    const sebab = !masukan.selesaiNormal
      ? `Sesi ditandai Tidak Selesai` +
        (masukan.alasanTidakSelesai?.trim()
          ? ` (${masukan.alasanTidakSelesai.trim()})`
          : ``)
      : `Selesai lebih awal`;
    const detail =
      kekuranganMenit != null && !bonusToleransi
        ? `sisa waktu ${kekuranganMenit} menit pada JP terakhir melebihi toleransi ${toleransiEfektif} menit`
        : `durasi baru ${menitAktual} menit`;
    keterangan += `. ${jpHangus} JP tidak dihitung — ${sebab}; ${detail}.`;
  } else if (bonusToleransi) {
    keterangan += `. Sisa waktu ${kekuranganMenit ?? 0} menit masih dalam toleransi ${toleransiEfektif} menit — dihitung penuh.`;
  }
  if (!masukan.selesaiNormal && jpHangus === 0) {
    keterangan += `. Sesi ditandai Tidak Selesai` +
      (masukan.alasanTidakSelesai?.trim()
        ? ` (${masukan.alasanTidakSelesai.trim()})`
        : ``) +
      ` — JP yang dijalani tuntas semua.`;
  }

  return {
    jpDibayar,
    jpHangus,
    keterangan,
    toleransiEfektif,
    jpTuntas: jpTuntasPenuh,
    bonusToleransi,
    kekuranganMenit,
    sisaMenit,
    tarifJp: tarif,
  };
}

/* ---------------- Katalog jenis penyesuaian ---------------- */

export type ArahPenyesuaian = "tambah" | "kurang";

export interface JenisPenyesuaian {
  id: string;
  nama: string;
  arah: ArahPenyesuaian;
  /** Jenis bawaan repo — terkunci, tidak bisa dihapus. */
  bawaan: boolean;
}

/** 3 jenis bawaan repo (terkunci): Bonus +, Potongan −, Tunjangan Jabatan +. */
export const JENIS_BAWAAN: JenisPenyesuaian[] = [
  { id: "builtin-bonus", nama: "Bonus", arah: "tambah", bawaan: true },
  { id: "builtin-potongan", nama: "Potongan", arah: "kurang", bawaan: true },
  { id: "builtin-tunjangan", nama: "Tunjangan Jabatan", arah: "tambah", bawaan: true },
];

function urutJenis(a: JenisPenyesuaian, b: JenisPenyesuaian): number {
  // Pola repo: arah tambah dulu, bawaan dulu, lalu nama.
  if (a.arah !== b.arah) return a.arah === "tambah" ? -1 : 1;
  if (a.bawaan !== b.bawaan) return a.bawaan ? -1 : 1;
  return a.nama.localeCompare(b.nama, "id-ID");
}

/** Seluruh katalog (bawaan selalu ada; simpanan lama digabung & diurut). */
export function bacaKatalogPenyesuaian(): JenisPenyesuaian[] {
  pastikanSinkronPenyesuaian();
  const tersimpan = bacaJson<JenisPenyesuaian[]>(KUNCI_KATALOG_PENYESUAIAN);
  const gabung = new Map<string, JenisPenyesuaian>();
  for (const j of JENIS_BAWAAN) gabung.set(j.id, { ...j });
  if (Array.isArray(tersimpan)) {
    for (const j of tersimpan) {
      if (!j || typeof j.id !== "string" || typeof j.nama !== "string") continue;
      if (gabung.has(j.id)) continue; // bawaan tidak bisa ditimpa simpanan
      gabung.set(j.id, {
        id: j.id,
        nama: j.nama,
        arah: j.arah === "kurang" ? "kurang" : "tambah",
        bawaan: false,
      });
    }
  }
  return Array.from(gabung.values()).sort(urutJenis);
}

function simpanKatalog(semua: JenisPenyesuaian[]): void {
  // Hanya jenis non-bawaan yang disimpan; bawaan selalu diturunkan kode.
  const tersimpan = semua.filter((j) => !j.bawaan);
  simpanJson(KUNCI_KATALOG_PENYESUAIAN, tersimpan);
  dorongKeServer("katalog-penyesuaian", tersimpan);
}

function buatId(awalan: string): string {
  return `${awalan}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export type HasilKatalog =
  | { ok: true; jenis: JenisPenyesuaian }
  | { ok: false; pesan: string };

/** Tambah jenis ke katalog; nama duplikat (tidak peka huruf) ditolak. */
export function tambahJenisPenyesuaian(
  nama: string,
  arah: ArahPenyesuaian
): HasilKatalog {
  const bersih = String(nama || "").trim().replace(/\s+/g, " ");
  if (!bersih) return { ok: false, pesan: "Nama jenis wajib diisi." };
  if (arah !== "tambah" && arah !== "kurang") {
    return { ok: false, pesan: "Arah jenis tidak valid: pilih Penambah (+) atau Pengurang (−)." };
  }
  const semua = bacaKatalogPenyesuaian();
  if (semua.some((j) => j.nama.toLowerCase() === bersih.toLowerCase())) {
    return { ok: false, pesan: `Jenis penyesuaian ${bersih} sudah ada di katalog.` };
  }
  const jenis: JenisPenyesuaian = {
    id: buatId("jenis"),
    nama: bersih,
    arah,
    bawaan: false,
  };
  simpanKatalog([...semua, jenis]);
  return { ok: true, jenis };
}

/** Jumlah entri penyesuaian yang memakai jenis katalog ini. */
export function hitungPemakaiJenis(jenisId: string): number {
  return bacaPenyesuaian().filter((p) => p.jenisId === jenisId).length;
}

/**
 * Hapus jenis dari katalog dengan penjaga repo: bawaan terkunci;
 * jenis yang sudah dipakai entri penyesuaian mana pun tidak bisa
 * dihapus.
 */
export function hapusJenisPenyesuaian(
  id: string
): { ok: true } | { ok: false; pesan: string } {
  const semua = bacaKatalogPenyesuaian();
  const jenis = semua.find((j) => j.id === id);
  if (!jenis) return { ok: false, pesan: "Jenis penyesuaian tidak ditemukan di katalog." };
  if (jenis.bawaan) {
    return { ok: false, pesan: `Jenis ${jenis.nama} adalah jenis bawaan dan tidak bisa dihapus.` };
  }
  const dipakai = hitungPemakaiJenis(id);
  if (dipakai > 0) {
    return {
      ok: false,
      pesan: `Jenis ${jenis.nama} sudah dipakai ${dipakai} penyesuaian, tidak bisa dihapus dari katalog.`,
    };
  }
  simpanKatalog(semua.filter((j) => j.id !== id));
  return { ok: true };
}

/* ---------------- Penyesuaian per guru ---------------- */

export interface PenyesuaianGuru {
  id: string;
  guruId: string;
  /** Id jenis dari katalog (snapshot arah diambil dari sini bila ada). */
  jenisId?: string;
  /** Ember agregasi: "bonus" (penambah) | "potongan" (pengurang). */
  jenis: "bonus" | "potongan";
  /** Alasan/nama tampil (nama jenis katalog atau alasan bebas "Lainnya"). */
  alasan: string;
  nominal: number;
  /** Tanggal efektif (yyyy-mm-dd) — menentukan keanggotaan periode gajian. */
  tanggal: string;
}

/** Seluruh entri penyesuaian tersimpan (semua guru). */
export function bacaPenyesuaian(): PenyesuaianGuru[] {
  pastikanSinkronPenyesuaian();
  const tersimpan = bacaJson<PenyesuaianGuru[]>(KUNCI_PENYESUAIAN);
  if (!Array.isArray(tersimpan)) return [];
  return tersimpan.filter(
    (p) =>
      p &&
      typeof p.id === "string" &&
      typeof p.guruId === "string" &&
      (p.jenis === "bonus" || p.jenis === "potongan") &&
      typeof p.nominal === "number" &&
      typeof p.tanggal === "string"
  );
}

/** Entri penyesuaian milik satu guru. */
export function bacaPenyesuaianGuru(guruId: string): PenyesuaianGuru[] {
  return bacaPenyesuaian().filter((p) => p.guruId === guruId);
}

/**
 * Entri penyesuaian satu guru dalam satu periode: tanggal efektif di
 * [dari, sampaiEksklusif) — pola keanggotaan periode repo.
 */
export function bacaPenyesuaianPeriode(
  guruId: string,
  dari: string,
  sampaiEksklusif: string
): PenyesuaianGuru[] {
  return bacaPenyesuaianGuru(guruId).filter(
    (p) => p.tanggal >= dari && p.tanggal < sampaiEksklusif
  );
}

/** Tambah satu entri penyesuaian; mengembalikan entri yang tersimpan. */
export function tambahPenyesuaian(
  masukan: Omit<PenyesuaianGuru, "id">
): PenyesuaianGuru {
  const entri: PenyesuaianGuru = {
    ...masukan,
    nominal: Math.max(0, Math.round(Number(masukan.nominal) || 0)),
    alasan: String(masukan.alasan || "").trim(),
    id: buatId("adj"),
  };
  const semua = [...bacaPenyesuaian(), entri];
  simpanJson(KUNCI_PENYESUAIAN, semua);
  dorongKeServer("penyesuaian", semua);
  return entri;
}

/** Hapus satu entri penyesuaian; true bila ada yang terhapus. */
export function hapusPenyesuaian(id: string): boolean {
  const semua = bacaPenyesuaian();
  const sisa = semua.filter((p) => p.id !== id);
  if (sisa.length === semua.length) return false;
  simpanJson(KUNCI_PENYESUAIAN, sisa);
  dorongKeServer("penyesuaian", sisa);
  return true;
}

/**
 * Label ringkasan siap tampil SATU entri penyesuaian — pola repo
 * `labelPenyesuaian`: "{Bonus|Pengurangan Gaji}" bila alasan sama
 * dengan label arahnya, selain itu "{label arah} — {alasan}".
 */
export function labelPenyesuaian(p: PenyesuaianGuru): string {
  const labelArah = p.jenis === "potongan" ? "Pengurangan Gaji" : "Bonus";
  const alasan = String(p.alasan || "").trim();
  if (!alasan || alasan === labelArah) return labelArah;
  return `${labelArah} — ${alasan}`;
}
