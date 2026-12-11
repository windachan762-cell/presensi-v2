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


/** Peristiwa notifikasi GRANULAR — satu saklar ON/OFF per peristiwa
    di menu Admin Notifikasi (saklar global Admin Sekolah) dan di
    preferensi tiap akun. `jenis` lama tetap dipakai ikon/tautan;
    `peristiwa` menentukan saklar persisnya. */
export type PeristiwaNotif =
  | "presensi-masuk" | "presensi-piket-masuk" | "sesi-tidak-selesai"
  | "sesi-macet" | "pengajuan-izin" | "izin-dibatalkan" | "banding"
  | "pengajuan-sandi" | "lupa-sandi" | "perubahan-data"
  | "pengganti-menolak-admin" | "pengganti-manual" | "pengganti-bentrok"
  | "mode-piket-berubah" | "pengingat-antrean" | "ringkasan-pagi"
  | "presensi-acc" | "presensi-tolak" | "keputusan-izin" | "gaji-cair"
  | "jadwal-baru" | "jadwal-diperbarui" | "pengumuman" | "pedoman-diperbarui"
  | "pengganti-ditunjuk" | "pengganti-disetujui" | "pengganti-dibatalkan"
  | "pengganti-menolak-guru" | "mode-piket-bebas"
  | "keamanan-akun";

export interface DefinisiPeristiwaNotif {
  kunci: PeristiwaNotif;
  label: string;
  sub: string;
  saluran: PeranNotif;
  kategori: KategoriNotif;
  /** Keamanan akun: saklar terkunci ON, selalu tampil. */
  terkunci?: boolean;
}

export const DAFTAR_PERISTIWA_NOTIF: DefinisiPeristiwaNotif[] = [
  // ---- Saluran Admin Sekolah (antrean & peringatan pengelolaan) ----
  { kunci: "presensi-masuk", label: "Presensi Mengajar Masuk", sub: "Guru mulai presensi mengajar, menunggu verifikasi", saluran: "admin", kategori: "presensi" },
  { kunci: "presensi-piket-masuk", label: "Presensi Piket Masuk", sub: "Guru piket mulai menggantikan, menunggu verifikasi", saluran: "admin", kategori: "presensi" },
  { kunci: "sesi-tidak-selesai", label: "Sesi Tidak Selesai / JP Hangus", sub: "Sesi berakhir tidak tuntas dan ada JP hangus", saluran: "admin", kategori: "presensi" },
  { kunci: "sesi-macet", label: "Sesi Macet", sub: "Sesi masih tercatat berlangsung jauh melewati jam selesai", saluran: "admin", kategori: "presensi" },
  { kunci: "pengajuan-izin", label: "Pengajuan Izin Baru", sub: "Guru mengajukan izin, menunggu keputusan", saluran: "admin", kategori: "izin" },
  { kunci: "izin-dibatalkan", label: "Pengajuan Izin Dibatalkan", sub: "Guru membatalkan pengajuan izinnya", saluran: "admin", kategori: "izin" },
  { kunci: "banding", label: "Banding Presensi", sub: "Guru membanding presensi yang ditolak", saluran: "admin", kategori: "banding" },
  { kunci: "pengajuan-sandi", label: "Pengajuan Ubah Kata Sandi", sub: "Guru mengajukan kata sandi baru", saluran: "admin", kategori: "sandi-data" },
  { kunci: "lupa-sandi", label: "Pengajuan Lupa Kata Sandi", sub: "Permintaan lupa kata sandi dari halaman masuk", saluran: "admin", kategori: "sandi-data" },
  { kunci: "perubahan-data", label: "Pengajuan Perubahan Data", sub: "Guru mengajukan perubahan data profil", saluran: "admin", kategori: "sandi-data" },
  { kunci: "pengganti-menolak-admin", label: "Guru Pengganti Menolak (Admin)", sub: "Pengganti tertunjuk menolak; perlu tunjuk ulang", saluran: "admin", kategori: "izin" },
  { kunci: "pengganti-manual", label: "Perlu Penunjukan Manual", sub: "Sesi izin belum punya pengganti pada Mode Ditunjuk", saluran: "admin", kategori: "izin" },
  { kunci: "pengganti-bentrok", label: "Pengganti Tertunjuk Bentrok", sub: "Pengganti tertunjuk kini bentrok saat mulai piket", saluran: "admin", kategori: "izin" },
  { kunci: "mode-piket-berubah", label: "Mode Guru Piket Berubah", sub: "Peringatan Admin saat mode piket diganti", saluran: "admin", kategori: "izin" },
  { kunci: "pengingat-antrean", label: "Pengingat Antrean > 6 Jam", sub: "Antrean persetujuan menunggu lebih dari 6 jam", saluran: "admin", kategori: "umum" },
  { kunci: "ringkasan-pagi", label: "Ringkasan Antrean Pagi", sub: "Ringkasan antrean menunggu setiap pagi", saluran: "admin", kategori: "umum" },
  // ---- Saluran Guru (pribadi / siaran guru) ----
  { kunci: "presensi-acc", label: "Presensi Di-ACC", sub: "Presensi guru disetujui Admin Sekolah", saluran: "guru", kategori: "presensi" },
  { kunci: "presensi-tolak", label: "Presensi Ditolak", sub: "Presensi guru ditolak beserta alasannya", saluran: "guru", kategori: "presensi" },
  { kunci: "keputusan-izin", label: "Keputusan Izin", sub: "Pengajuan izin guru Di-ACC atau Ditolak", saluran: "guru", kategori: "izin" },
  { kunci: "pengganti-ditunjuk", label: "Ditunjuk Guru Pengganti", sub: "Guru dipilih guru lain menggantikannya (Mode Ditunjuk, menunggu ACC)", saluran: "guru", kategori: "izin" },
  { kunci: "pengganti-disetujui", label: "Penunjukan Pengganti Disetujui", sub: "Izin Di-ACC; sesi ter-reservasi untuk pengganti", saluran: "guru", kategori: "izin" },
  { kunci: "pengganti-dibatalkan", label: "Penunjukan Pengganti Dibatalkan", sub: "Penunjukan menggantikan dibatalkan/diganti", saluran: "guru", kategori: "izin" },
  { kunci: "pengganti-menolak-guru", label: "Guru Pengganti Menolak (Guru Izin)", sub: "Pengganti pilihan menolak, diberitahukan ke guru yang izin", saluran: "guru", kategori: "izin" },
  { kunci: "mode-piket-bebas", label: "Mode Piket Kini Bebas", sub: "Penunjukan lama tidak lagi mengikat karena mode diganti Bebas", saluran: "guru", kategori: "izin" },
  { kunci: "gaji-cair", label: "Honor Sudah Dicairkan", sub: "Honor periode guru sudah dicairkan", saluran: "guru", kategori: "gaji" },
  { kunci: "jadwal-baru", label: "Jadwal Baru Diterbitkan", sub: "Dokumen jadwal PDF baru tayang ke guru", saluran: "guru", kategori: "jadwal" },
  { kunci: "jadwal-diperbarui", label: "Jadwal Guru Diperbarui", sub: "Jadwal guru berubah lewat impor/aturan Admin", saluran: "guru", kategori: "jadwal" },
  { kunci: "pengumuman", label: "Pengumuman Admin Sekolah", sub: "Notifikasi khusus yang dikirim Admin ke guru", saluran: "guru", kategori: "umum" },
  { kunci: "pedoman-diperbarui", label: "Pedoman Diperbarui", sub: "Pedoman penggunaan versi terbaru diterbitkan", saluran: "guru", kategori: "umum" },
  { kunci: "keamanan-akun", label: "Keamanan Akun", sub: "Kode pemulihan dipakai / kata sandi sementara — selalu tampil", saluran: "guru", kategori: "sandi-data", terkunci: true },
];

export const PERISTIWA_SAH = new Set<string>(
  DAFTAR_PERISTIWA_NOTIF.map((d) => d.kunci),
);

export function definisiPeristiwa(
  kunci: string,
): DefinisiPeristiwaNotif | undefined {
  return DAFTAR_PERISTIWA_NOTIF.find((d) => d.kunci === kunci);
}

/** Saklar global Admin Sekolah per peristiwa (setelan server
    "notif-jenis-global"): mati = jenis itu tidak tampil, tidak
    menambah badge, dan tidak di-push untuk akun mana pun.
    Keamanan akun tidak pernah bisa dimatikan. */
export type SaklarJenisGlobal = Record<string, boolean>;

export function normalisasiSaklarJenisGlobal(
  mentah: unknown,
): SaklarJenisGlobal {
  const hasil: SaklarJenisGlobal = {};
  for (const d of DAFTAR_PERISTIWA_NOTIF) hasil[d.kunci] = true;
  if (mentah && typeof mentah === "object" && !Array.isArray(mentah)) {
    const o = mentah as Record<string, unknown>;
    for (const d of DAFTAR_PERISTIWA_NOTIF) {
      if (d.terkunci) continue;
      if (typeof o[d.kunci] === "boolean") hasil[d.kunci] = o[d.kunci] as boolean;
    }
  }
  return hasil;
}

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
  /** Peristiwa granular untuk saklar per jenis; absen pada
      notifikasi lama → diturunkan peristiwaItem(). */
  peristiwa?: PeristiwaNotif;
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
    peristiwa:
      typeof o.peristiwa === "string" && PERISTIWA_SAH.has(o.peristiwa)
        ? (o.peristiwa as PeristiwaNotif)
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
  /** Saklar per peristiwa (granular). Setelan lama tanpa field ini
      diwarisi dari saklar kategori agar pilihan lama tidak hilang. */
  peristiwa: Record<string, boolean>;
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
  peristiwa: Object.fromEntries(
    DAFTAR_PERISTIWA_NOTIF.map((d) => [d.kunci, true]),
  ),
};

/** Normalisasi preferensi tersimpan (parsial/rusak → bawaan aktif). */
export function normalisasiPreferensiNotif(
  mentah: unknown,
): PreferensiNotif {
  const hasil: PreferensiNotif = {
    induk: true,
    kategori: { ...PREFERENSI_NOTIF_AWAL.kategori },
    peristiwa: { ...PREFERENSI_NOTIF_AWAL.peristiwa },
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
  // Warisi saklar kategori lama ke peristiwa-peristiwanya, lalu
  // timpa dengan saklar granular tersimpan bila ada.
  for (const d of DAFTAR_PERISTIWA_NOTIF) {
    hasil.peristiwa[d.kunci] = d.terkunci
      ? true
      : hasil.kategori[d.kategori] !== false;
  }
  const per = o.peristiwa;
  if (per && typeof per === "object" && !Array.isArray(per)) {
    for (const d of DAFTAR_PERISTIWA_NOTIF) {
      if (d.terkunci) continue;
      const v = (per as Record<string, unknown>)[d.kunci];
      if (typeof v === "boolean") hasil.peristiwa[d.kunci] = v;
    }
  }
  // Kategori turunan untuk klien lama: aktif bila ada peristiwa
  // sekategori yang aktif.
  for (const { kunci } of DAFTAR_KATEGORI_NOTIF) {
    hasil.kategori[kunci] = DAFTAR_PERISTIWA_NOTIF.some(
      (d) => d.kategori === kunci && hasil.peristiwa[d.kunci] !== false,
    );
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

/** Peristiwa granular item: field eksplisit bila ada; notifikasi
    lama diturunkan dari kunci entitas/judul/jenis+saluran agar
    saklar per jenis tetap berlaku untuk isi kotak lama. */
export function peristiwaItem(item: ItemNotif): PeristiwaNotif {
  if (item?.peristiwa && PERISTIWA_SAH.has(item.peristiwa)) {
    return item.peristiwa;
  }
  if (item?.penting === true) return "keamanan-akun";
  const kunci = item?.kunciEntitas ?? "";
  const judul = item?.judul ?? "";
  const saluran = saluranItem(item);
  if (kunci.startsWith("sesi-tidak-selesai:")) return "sesi-tidak-selesai";
  if (kunci.startsWith("sesi-macet:")) return "sesi-macet";
  if (kunci.startsWith("sesi:")) {
    return /piket/i.test(judul) ? "presensi-piket-masuk" : "presensi-masuk";
  }
  if (kunci.startsWith("izin-batal:")) return "izin-dibatalkan";
  if (kunci.startsWith("izin:")) return "pengajuan-izin";
  if (kunci.startsWith("banding:")) return "banding";
  if (kunci.startsWith("pengajuan-sandi:")) return "pengajuan-sandi";
  if (kunci.startsWith("lupa-sandi:")) return "lupa-sandi";
  if (kunci.startsWith("perubahan-data:")) return "perubahan-data";
  if (kunci.startsWith("pengganti-manual:")) return "pengganti-manual";
  if (kunci.startsWith("pengganti-bentrok:")) return "pengganti-bentrok";
  if (kunci.startsWith("pengganti-admin:")) return "pengganti-menolak-admin";
  if (kunci.startsWith("pengganti:")) {
    if (kunci.includes(":ditunjuk")) return "pengganti-ditunjuk";
    if (kunci.includes(":disetujui")) return "pengganti-disetujui";
    if (kunci.includes(":dibatalkan")) return "pengganti-dibatalkan";
    if (kunci.includes(":ditolak")) return "pengganti-menolak-guru";
  }
  if (kunci.startsWith("mode-piket-bebas:")) return "mode-piket-bebas";
  if (kunci.startsWith("mode-piket-")) return "mode-piket-berubah";
  if (kunci.startsWith("pengingat-antrean:")) return "pengingat-antrean";
  if (kunci.startsWith("ringkasan-antrean:")) return "ringkasan-pagi";
  if (kunci.startsWith("keputusan-sesi:") && kunci.endsWith(":acc")) return "presensi-acc";
  if (kunci.startsWith("keputusan-sesi:")) return "presensi-tolak";
  if (kunci.startsWith("keputusan-izin:")) return "keputusan-izin";
  switch (item?.jenis) {
    case "acc": return "presensi-acc";
    case "tolak": return "presensi-tolak";
    case "gaji": return "gaji-cair";
    case "jadwal":
      return /diperbarui/i.test(judul) ? "jadwal-diperbarui" : "jadwal-baru";
    case "sandi":
      return saluran === "admin" ? "pengajuan-sandi" : "keamanan-akun";
    case "data": return "perubahan-data";
    case "banding": return "banding";
    case "izin":
      return saluran === "admin" ? "pengajuan-izin" : "keputusan-izin";
    case "presensi":
      return saluran === "admin" ? "presensi-masuk" : "presensi-acc";
    default:
      return /pedoman/i.test(judul) ? "pedoman-diperbarui" : "pengumuman";
  }
}

/** Lolos saringan preferensi akun + saklar global Admin Sekolah?
    Notifikasi keamanan penting selalu tampil; selain itu saklar
    global per peristiwa, saklar induk, dan saklar per peristiwa
    akun harus aktif. */
export function lolosPreferensi(
  item: ItemNotif,
  pref: PreferensiNotif,
  global?: SaklarJenisGlobal,
): boolean {
  if (item?.penting === true) return true;
  const peristiwa = peristiwaItem(item);
  if (peristiwa === "keamanan-akun") return true;
  if (global && global[peristiwa] === false) return false;
  if (!pref.induk) return false;
  if (pref.peristiwa && peristiwa in pref.peristiwa) {
    return pref.peristiwa[peristiwa] !== false;
  }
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
  global?: SaklarJenisGlobal,
): KotakTerpilah {
  const kunci = (akun.email ?? "").trim().toLowerCase();
  const kotak: Record<PeranNotif, ItemNotif[]> = { admin: [], guru: [] };
  for (const item of normalisasiDaftarNotif(semua)) {
    const saluran = saluranUntukAkun(item, akun);
    if (!saluran) continue;
    if (!lolosPreferensi(item, pref, global)) continue;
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
