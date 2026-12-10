/* Inti murni notifikasi Presensi V2 — tanpa akses peramban/server,
   agar logika pemisahan Admin/Guru, preferensi kategori, badge,
   anti-duplikat, dan penggabungan cermin dapat diuji di Node.
   Dipakai lib/notifikasi (klien), NotifBell, dan cron server. */

export type PeranNotif = "guru" | "admin";

export type TargetNotif =
  | { tipe: "peran"; peran: PeranNotif }
  | { tipe: "nama"; nama: string };

export type JenisNotif =
  | "presensi"
  | "acc"
  | "tolak"
  | "izin"
  | "banding"
  | "jadwal"
  | "sandi"
  | "data"
  | "gaji"
  | "umum";

/** Kategori saklar preferensi pengguna. */
export type KategoriNotif =
  | "presensi"
  | "izin"
  | "banding"
  | "sandi-data"
  | "gaji"
  | "jadwal"
  | "umum";

export const DAFTAR_KATEGORI_NOTIF: {
  kunci: KategoriNotif;
  label: string;
  sub: string;
}[] = [
  { kunci: "presensi", label: "Presensi", sub: "Presensi masuk, selesai/tidak selesai, dan keputusan verifikasi" },
  { kunci: "izin", label: "Izin", sub: "Pengajuan, pembatalan, dan keputusan izin" },
  { kunci: "banding", label: "Banding", sub: "Banding guru atas presensi yang ditolak" },
  { kunci: "sandi-data", label: "Sandi & Data", sub: "Pengajuan ubah/lupa kata sandi dan perubahan data profil" },
  { kunci: "gaji", label: "Gaji", sub: "Honor sudah dicairkan" },
  { kunci: "jadwal", label: "Jadwal", sub: "Jadwal baru atau jadwal guru diperbarui" },
  { kunci: "umum", label: "Umum", sub: "Pengumuman dan pedoman dari Admin Sekolah" },
];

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
  /** Saluran kotak masuk; absen pada notifikasi lama → diturunkan
      dari target (peran admin = admin, selain itu guru/pribadi). */
  saluran?: PeranNotif;
  /** Kategori saklar; absen pada notifikasi lama → dari jenis. */
  kategori?: KategoriNotif;
  /** Halaman tujuan saat item diketuk (jalur internal). */
  tautan?: string;
  /** Kunci entitas antrean (mis. "sesi:<id>") untuk anti-duplikat
      dan penandaan selesai saat Admin Sekolah memutuskan. */
  kunciEntitas?: string;
  /** Notifikasi keamanan penting (kode pemulihan dipakai, kata
      sandi sementara): TETAP tampil walau kategori/induk dimatikan,
      agar pengguna tidak kehilangan peringatan keamanan akunnya. */
  penting?: boolean;
  /** ISO waktu antrean ini selesai diputuskan; badge tidak lagi
      menghitungnya walau belum dibuka admin. */
  selesaiPada?: string;
}

const JENIS_SAH: JenisNotif[] = [
  "presensi",
  "acc",
  "tolak",
  "izin",
  "banding",
  "jadwal",
  "sandi",
  "data",
  "gaji",
  "umum",
];

/** Normalisasi satu item notifikasi dari simpanan mana pun (cermin
    lama, isi server, kiriman klien versi lain). Item yang bentuknya
    rusak TIDAK BOLEH menjatuhkan aplikasi: field yang hilang
    dilengkapi nilai aman, dan item tanpa id/target yang bisa
    dikenali dibuang (null) — satu notifikasi rusak tidak boleh
    memblokir login semua pengguna (crash 2026-12-11: pembaca baru
    mengakses item.target.tipe / item.pada.localeCompare /
    item.dibacaOleh.includes tanpa penjagaan). */
export function normalisasiItemNotif(mentah: unknown): ItemNotif | null {
  if (!mentah || typeof mentah !== "object" || Array.isArray(mentah)) {
    return null;
  }
  const o = mentah as Record<string, unknown>;
  const id = typeof o.id === "string" ? o.id.trim() : "";
  if (!id) return null;

  const saluranMentah =
    o.saluran === "admin" || o.saluran === "guru" ? o.saluran : undefined;
  let target: TargetNotif | null = null;
  const t =
    o.target && typeof o.target === "object" && !Array.isArray(o.target)
      ? (o.target as Record<string, unknown>)
      : null;
  if (t?.tipe === "peran" && (t.peran === "admin" || t.peran === "guru")) {
    target = { tipe: "peran", peran: t.peran };
  } else if (t?.tipe === "nama" && typeof t.nama === "string" && t.nama.trim()) {
    target = { tipe: "nama", nama: t.nama };
  } else if (saluranMentah) {
    // Target hilang/rusak tapi saluran dikenal: turunkan target
    // peran dari saluran agar item tetap sampai ke kotak yang benar.
    target = { tipe: "peran", peran: saluranMentah };
  }
  if (!target) return null;

  const pada =
    typeof o.pada === "string" && !Number.isNaN(Date.parse(o.pada))
      ? o.pada
      : new Date(0).toISOString();
  const dibacaOleh = Array.isArray(o.dibacaOleh)
    ? o.dibacaOleh.filter((e): e is string => typeof e === "string")
    : [];
  const jenis = JENIS_SAH.includes(o.jenis as JenisNotif)
    ? (o.jenis as JenisNotif)
    : "umum";
  const kategoriSah: KategoriNotif[] = [
    "presensi",
    "izin",
    "banding",
    "sandi-data",
    "gaji",
    "jadwal",
    "umum",
  ];
  return {
    id,
    target,
    jenis,
    judul: typeof o.judul === "string" ? o.judul : "",
    isi: typeof o.isi === "string" ? o.isi : "",
    pada,
    dibacaOleh,
    saluran: saluranMentah,
    kategori: kategoriSah.includes(o.kategori as KategoriNotif)
      ? (o.kategori as KategoriNotif)
      : undefined,
    tautan: typeof o.tautan === "string" ? o.tautan : undefined,
    kunciEntitas:
      typeof o.kunciEntitas === "string" ? o.kunciEntitas : undefined,
    penting: o.penting === true ? true : undefined,
    selesaiPada:
      typeof o.selesaiPada === "string" ? o.selesaiPada : undefined,
  };
}

/** Normalisasi daftar item (buang yang rusak, jaga urutan). */
export function normalisasiDaftarNotif(mentah: unknown): ItemNotif[] {
  if (!Array.isArray(mentah)) return [];
  const hasil: ItemNotif[] = [];
  for (const it of mentah) {
    const bersih = normalisasiItemNotif(it);
    if (bersih) hasil.push(bersih);
  }
  return hasil;
}

export interface AkunNotif {
  email: string;
  nama: string;
  /** Peran sesi ASLI: "guru" | "admin" | "pemilik". Mode tampilan
      (admin switch ke guru) TIDAK mengubah nilai ini. */
  peran: string;
}

export interface PreferensiNotif {
  induk: boolean;
  kategori: Record<KategoriNotif, boolean>;
}

export const PREFERENSI_NOTIF_AWAL: PreferensiNotif = {
  induk: true,
  kategori: {
    presensi: true,
    izin: true,
    banding: true,
    "sandi-data": true,
    gaji: true,
    jadwal: true,
    umum: true,
  },
};

/** Normalisasi preferensi tersimpan (parsial/rusak → bawaan aktif). */
export function normalisasiPreferensiNotif(
  mentah: unknown,
): PreferensiNotif {
  const hasil: PreferensiNotif = {
    induk: true,
    kategori: { ...PREFERENSI_NOTIF_AWAL.kategori },
  };
  if (!mentah || typeof mentah !== "object" || Array.isArray(mentah)) {
    return hasil;
  }
  const o = mentah as Record<string, unknown>;
  if (typeof o.induk === "boolean") hasil.induk = o.induk;
  const kat = o.kategori;
  if (kat && typeof kat === "object" && !Array.isArray(kat)) {
    for (const { kunci } of DAFTAR_KATEGORI_NOTIF) {
      const v = (kat as Record<string, unknown>)[kunci];
      if (typeof v === "boolean") hasil.kategori[kunci] = v;
    }
  }
  return hasil;
}

/** Peran sesi ("pemilik"/"admin") sama-sama kelompok "admin". */
export function peranNotifDari(peran: string): PeranNotif {
  return peran === "guru" ? "guru" : "admin";
}

export function kategoriDariJenis(jenis: JenisNotif): KategoriNotif {
  switch (jenis) {
    case "presensi":
    case "acc":
    case "tolak":
      return "presensi";
    case "izin":
      return "izin";
    case "banding":
      return "banding";
    case "sandi":
    case "data":
      return "sandi-data";
    case "gaji":
      return "gaji";
    case "jadwal":
      return "jadwal";
    default:
      return "umum";
  }
}

export function kategoriItem(item: ItemNotif): KategoriNotif {
  return item?.kategori ?? kategoriDariJenis(item?.jenis ?? "umum");
}

export function saluranItem(item: ItemNotif): PeranNotif {
  if (item?.saluran === "admin" || item?.saluran === "guru") {
    return item.saluran;
  }
  return item?.target?.tipe === "peran" && item.target.peran === "admin"
    ? "admin"
    : "guru";
}

/** Tautan bawaan per jenis+saluran (notifikasi lama tanpa tautan). */
export function tautanItem(item: ItemNotif): string | undefined {
  if (typeof item?.tautan === "string" && item.tautan.startsWith("/")) return item.tautan;
  if (saluranItem(item) === "admin") {
    switch (item.jenis) {
      case "presensi":
      case "banding":
        return "/admin/verifikasi";
      case "izin":
        return "/admin/pengajuan";
      case "sandi":
        return "/admin/pengajuan-sandi";
      case "data":
        return "/admin/data";
      default:
        return "/admin";
    }
  }
  switch (item.jenis) {
    case "acc":
    case "tolak":
    case "banding":
      return "/riwayat";
    case "izin":
      return "/izin";
    case "gaji":
      return "/honor";
    case "jadwal":
      return "/jadwal";
    case "sandi":
    case "data":
      return "/pengaturan";
    default:
      return undefined;
  }
}

function normalNama(nama: string): string {
  return nama.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Apakah item ini masuk kotak akun, dan di saluran mana.
    - Saluran admin: hanya akun admin/pemilik (peran sesi asli),
      apa pun mode tampilannya. Guru biasa tidak pernah melihatnya.
    - Saluran guru: siaran peran guru (termasuk admin yang juga
      guru) atau target nama akun ini sendiri. */
export function saluranUntukAkun(
  item: ItemNotif,
  akun: AkunNotif,
): PeranNotif | null {
  const saluran = saluranItem(item);
  if (saluran === "admin") {
    return peranNotifDari(akun.peran) === "admin" ? "admin" : null;
  }
  if (item?.target?.tipe === "peran") {
    return item.target.peran === "guru" ? "guru" : null;
  }
  if (item?.target?.tipe !== "nama" || typeof item.target.nama !== "string") {
    return null;
  }
  return normalNama(item.target.nama) === normalNama(akun.nama ?? "")
    ? "guru"
    : null;
}

/** Lolos saringan preferensi? Notifikasi keamanan penting selalu
    tampil; selain itu saklar induk + kategori harus aktif. */
export function lolosPreferensi(
  item: ItemNotif,
  pref: PreferensiNotif,
): boolean {
  if (item?.penting === true) return true;
  if (!pref.induk) return false;
  return pref.kategori[kategoriItem(item)] !== false;
}

export interface KotakSaluran {
  daftar: ItemNotif[];
  belumDibaca: number;
}

export interface KotakTerpilah {
  admin: KotakSaluran;
  guru: KotakSaluran;
  /** Total badge lonceng (admin + guru). */
  totalBelumDibaca: number;
  /** Akun admin/pemilik → lonceng menampilkan tab Admin | Guru. */
  punyaTabAdmin: boolean;
}

/** Pilah kotak masuk akun menjadi saluran Admin dan Guru, tersaring
    preferensi. Badge tidak menghitung item yang sudah selesai
    diputuskan (selesaiPada) walau belum dibuka. */
export function pilahKotakNotif(
  semua: ItemNotif[],
  akun: AkunNotif,
  pref: PreferensiNotif = PREFERENSI_NOTIF_AWAL,
): KotakTerpilah {
  const kunci = (akun.email ?? "").trim().toLowerCase();
  const kotak: Record<PeranNotif, ItemNotif[]> = { admin: [], guru: [] };
  for (const item of normalisasiDaftarNotif(semua)) {
    const saluran = saluranUntukAkun(item, akun);
    if (!saluran) continue;
    if (!lolosPreferensi(item, pref)) continue;
    kotak[saluran].push(item);
  }
  const ringkas = (daftar: ItemNotif[]): KotakSaluran => {
    const terurut = daftar
      .slice()
      .sort((a, b) => b.pada.localeCompare(a.pada));
    return {
      daftar: terurut,
      belumDibaca: terurut.filter(
        (it) => !it.selesaiPada && !it.dibacaOleh.includes(kunci),
      ).length,
    };
  };
  const admin = ringkas(kotak.admin);
  const guru = ringkas(kotak.guru);
  return {
    admin,
    guru,
    totalBelumDibaca: admin.belumDibaca + guru.belumDibaca,
    punyaTabAdmin: peranNotifDari(akun.peran) === "admin",
  };
}

/** Apakah pengajuan dengan kunci entitas ini sudah ada dan belum
    selesai → kiriman duplikat tidak perlu dibuat lagi. */
export function entitasSudahAda(
  semua: ItemNotif[],
  kunciEntitas: string,
): boolean {
  return normalisasiDaftarNotif(semua).some(
    (it) => it.kunciEntitas === kunciEntitas && !it.selesaiPada,
  );
}

/** Tandai notifikasi antrean berkunci entitas sebagai selesai
    diputuskan. Mengembalikan daftar baru + apakah ada perubahan. */
export function tandaiSelesaiEntitasPada(
  semua: ItemNotif[],
  kunciEntitas: string,
  padaIso: string,
): { daftar: ItemNotif[]; berubah: boolean } {
  let berubah = false;
  const daftar = normalisasiDaftarNotif(semua).map((it) => {
    if (it.kunciEntitas === kunciEntitas && !it.selesaiPada) {
      berubah = true;
      return { ...it, selesaiPada: padaIso };
    }
    return it;
  });
  return { daftar, berubah };
}

/** Gabung cermin lokal dengan isi server (tarikan berkala): gabungan
    per id, dibacaOleh disatukan, selesaiPada dipertahankan dari
    sisi mana pun. Tulisan lokal yang belum terkirim (tandai dibaca,
    notifikasi baru) tidak hilang tertimpa potret server. */
export function gabungItemNotif(
  lokal: ItemNotif[],
  server: ItemNotif[],
): ItemNotif[] {
  const peta = new Map<string, ItemNotif>();
  for (const it of normalisasiDaftarNotif(server)) {
    peta.set(it.id, it);
  }
  for (const it of normalisasiDaftarNotif(lokal)) {
    const ada = peta.get(it.id);
    if (!ada) {
      peta.set(it.id, it);
      continue;
    }
    const dibaca = Array.from(
      new Set([...(ada.dibacaOleh ?? []), ...(it.dibacaOleh ?? [])]),
    );
    peta.set(it.id, {
      ...ada,
      dibacaOleh: dibaca,
      selesaiPada: ada.selesaiPada ?? it.selesaiPada,
    });
  }
  return Array.from(peta.values())
    .sort((a, b) => b.pada.localeCompare(a.pada))
    .slice(0, 200);
}
