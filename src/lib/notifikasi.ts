// Sistem notifikasi Presensi V2 — kotak masuk per akun.
// Tahap frontend: semua data di localStorage perangkat ini
// (kunci "presensi-v2:notifikasi"). Produsen memanggil kirimNotif();
// lonceng di kepala halaman membaca lewat untukAkun().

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

/* ---------- Benih contoh (hanya saat kunci belum ada sama sekali) ---------- */

function buatBenih(): ItemNotif[] {
  const sekarang = Date.now();
  const jam = (n: number) => new Date(sekarang - n * 3600_000).toISOString();
  return [
    {
      id: "benih-admin-presensi",
      target: { tipe: "peran", peran: "admin" },
      jenis: "presensi",
      judul: "Presensi masuk — Siti Aminah, S.Pd.",
      isi: "Bahasa Inggris · Kelas 9B · 09.00–10.30 WIB (2 JP) menunggu verifikasi.",
      pada: jam(1),
      dibacaOleh: [],
    },
    {
      id: "benih-guru-acc",
      target: { tipe: "peran", peran: "guru" },
      jenis: "acc",
      judul: "Presensi Di-ACC",
      isi: "Matematika · Kelas 8A · 2 JP telah disetujui Admin Sekolah.",
      pada: jam(3),
      dibacaOleh: [],
    },
    {
      id: "benih-guru-jadwal",
      target: { tipe: "peran", peran: "guru" },
      jenis: "jadwal",
      judul: "Jadwal baru diterbitkan",
      isi: "Jadwal Mengajar Genap 2025 (Jadwal_Mengajar_Genap_2025.pdf) kini tayang di menu Jadwal.",
      pada: jam(26),
      dibacaOleh: [],
    },
  ];
}

function bacaSemua(): ItemNotif[] {
  const data = bacaJson<ItemNotif[]>(KUNCI_NOTIFIKASI);
  if (data === null) {
    const benih = buatBenih();
    simpanJson(KUNCI_NOTIFIKASI, benih);
    return benih;
  }
  return Array.isArray(data) ? data : [];
}

function simpanSemua(daftar: ItemNotif[]) {
  // Batasi pertumbuhan kotak masuk tahap contoh ini.
  simpanJson(KUNCI_NOTIFIKASI, daftar.slice(0, 100));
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
