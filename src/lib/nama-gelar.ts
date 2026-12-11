/* NORMALISASI PENULISAN GELAR untuk TAMPILAN nama guru/admin.

   Data tersimpan bisa menulis gelar menyimpang ("Nur Windasari, SPD").
   Helper ini menuliskan gelar akademik Indonesia secara kanonis
   ("Nur Windasari, S.Pd") HANYA saat nama ditampilkan — data
   tersimpan tidak diubah, jadi kunci pencocokan berbasis nama
   (slug penugasan jabatan dsb.) tidak bergeser.

   Aturan aman:
   - Hanya segmen sesudah koma yang cocok gelar DIKENAL yang diubah;
     segmen tak dikenal dibiarkan persis apa adanya.
   - Nama orangnya sendiri tidak pernah diubah ejaannya.
   - Awalan gelar di depan nama (Dr., Drs., Prof., H., Hj., KH.)
     dikanoniskan bila tertulis menyimpang. */

/** Kunci: gelar tanpa titik/spasi, huruf kecil. Nilai: tulisan kanonis. */
const GELAR_KANONIS: Record<string, string> = {
  // Kependidikan & agama
  spd: "S.Pd",
  mpd: "M.Pd",
  spdi: "S.Pd.I",
  mpdi: "M.Pd.I",
  sag: "S.Ag",
  mag: "M.Ag",
  ssy: "S.Sy",
  msy: "M.Sy",
  shi: "S.H.I",
  mhi: "M.H.I",
  sth: "S.Th",
  mth: "M.Th",
  sfil: "S.Fil",
  mfil: "M.Fil",
  lc: "Lc",
  gr: "Gr.",
  // Hukum, ekonomi, sosial, humaniora
  sh: "S.H",
  mh: "M.H",
  se: "S.E",
  me: "M.E",
  mm: "M.M",
  ssos: "S.Sos",
  msos: "M.Sos",
  spsi: "S.Psi",
  mpsi: "M.Psi",
  shum: "S.Hum",
  mhum: "M.Hum",
  ss: "S.S",
  ms: "M.S",
  sa: "S.A",
  ma: "M.A",
  sip: "S.IP",
  mip: "M.IP",
  sap: "S.AP",
  map: "M.AP",
  // Sains, teknik, komputer
  ssi: "S.Si",
  msi: "M.Si",
  skom: "S.Kom",
  mkom: "M.Kom",
  st: "S.T",
  mt: "M.T",
  str: "S.Tr",
  mtr: "M.Tr",
  amd: "A.Md",
  // Kesehatan
  skep: "S.Kep",
  mkep: "M.Kep",
  ns: "Ns.",
  sfarm: "S.Farm",
  mfarm: "M.Farm",
  apt: "Apt.",
  skm: "S.KM",
  mkm: "M.KM",
  sst: "S.ST",
  // Pertanian, peternakan, kehutanan, kelautan
  spt: "S.Pt",
  mpt: "M.Pt",
  spi: "S.Pi",
  mpi: "M.Pi",
  shut: "S.Hut",
  skh: "S.KH",
  drh: "drh.",
  // Internasional
  phd: "Ph.D",
  edd: "Ed.D",
  msc: "M.Sc",
  bsc: "B.Sc",
  mba: "M.B.A",
  mph: "M.P.H",
};

/** Awalan gelar di depan nama: kunci tanpa titik, huruf kecil. */
const AWALAN_KANONIS: Record<string, string> = {
  dr: "Dr.",
  drs: "Drs.",
  dra: "Dra.",
  prof: "Prof.",
  ir: "Ir.",
  h: "H.",
  hj: "Hj.",
  kh: "KH.",
};

function kunciGelar(segmen: string): string {
  return segmen.toLowerCase().replace(/[^a-z]/g, "");
}

/** Satu segmen sesudah koma: gelar dikenal -> kanonis; selain itu utuh.
    Segmen berisi beberapa gelar tanpa koma ("S.Pd M.Pd") ditangani
    per kata bila SEMUA katanya gelar dikenal. */
function normalisasiSegmen(segmen: string): string {
  const bersih = segmen.trim().replace(/\s+/g, " ");
  if (!bersih) return bersih;
  const utuh = GELAR_KANONIS[kunciGelar(bersih)];
  if (utuh) return utuh;
  const kata = bersih.split(" ");
  if (kata.length > 1 && kata.every((k) => GELAR_KANONIS[kunciGelar(k)])) {
    return kata.map((k) => GELAR_KANONIS[kunciGelar(k)]).join(", ");
  }
  return bersih;
}

/** Awalan gelar di depan nama (boleh bertumpuk: "Prof. Dr. …"). */
function normalisasiAwalan(namaInti: string): string {
  const kata = namaInti.trim().replace(/\s+/g, " ").split(" ");
  let i = 0;
  while (i < kata.length - 1) {
    const kanonis = AWALAN_KANONIS[kunciGelar(kata[i])];
    if (!kanonis) break;
    kata[i] = kanonis;
    i += 1;
  }
  return kata.join(" ");
}

/**
 * Nama siap tampil dengan gelar tertulis kanonis.
 * "Nur Windasari, SPD" -> "Nur Windasari, S.Pd".
 * Nama tanpa koma / segmen tak dikenal dibiarkan apa adanya.
 */
export function namaTampil(nama: string | null | undefined): string {
  if (!nama) return "";
  const segmen = nama.split(",");
  const inti = normalisasiAwalan(segmen[0] ?? "");
  if (segmen.length === 1) return inti;
  const gelar = segmen.slice(1).map(normalisasiSegmen).filter(Boolean);
  return gelar.length ? `${inti}, ${gelar.join(", ")}` : inti;
}

/* ---------- Urutan abjad nama guru (permintaan user 2026-12-11) ----------
   SATU helper untuk SEMUA daftar guru di web agar urutannya tidak
   beda-beda antar permukaan: abjad Indonesia A→Z, tanpa peka
   kapital, gelar sesudah koma tidak menentukan urutan, awalan
   gelar (KH./H./Dr. …) dikanoniskan dulu lewat namaTampil lalu
   ikut menentukan urutan apa adanya (KH. Musthafa di huruf K) —
   konsisten di semua permukaan. Tanda baca diabaikan
   ("M. Irhamni" dibaca "m irhamni"). Nama yang kuncinya sama
   diurutkan dari nama tampil utuh sebagai penentu akhir. */

export function kunciUrutNama(nama: string | null | undefined): string {
  const tampil = namaTampil(nama);
  const inti = tampil.split(",")[0] ?? "";
  return inti
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function bandingNamaAbjad(
  a: string | null | undefined,
  b: string | null | undefined,
): number {
  const ka = kunciUrutNama(a);
  const kb = kunciUrutNama(b);
  const beda = ka.localeCompare(kb, "id-ID");
  if (beda !== 0) return beda;
  return namaTampil(a).localeCompare(namaTampil(b), "id-ID");
}

/** Salinan daftar terurut abjad nama A→Z (daftar asal tidak diubah). */
export function urutAbjadNama<T>(
  daftar: readonly T[],
  ambilNama: (item: T) => string | null | undefined,
): T[] {
  return [...daftar].sort((a, b) =>
    bandingNamaAbjad(ambilNama(a), ambilNama(b)),
  );
}
