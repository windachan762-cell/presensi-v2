"use client";
import { namaTampil } from "./nama-gelar";

/* SUMBER TUNGGAL PROFIL AKUN LOGIN.
   Semua permukaan yang menampilkan "saya / akun ini" (avatar, nama,
   NIP, kontak) WAJIB membaca dari sini — bukan konstanta template.
   Lapisan baca (yang menang di atas):
     1. Hasil edit user yang tersimpan di perangkat
        (foto: "presensi-v2:foto-profil:<email-asli akun>" — PER AKUN,
        lihat kunciFotoProfilAkun; kontak: "presensi-v2:kontak:<email-asli
        akun>" — PER AKUN juga, lihat kunciKontakAkun)
     2. Akun efektif sesi login (dummy + override kredensial)
   Perubahan profil disiarkan lewat event EVT_PROFIL_BERUBAH (dan
   event "storage" antar-tab) supaya permukaan yang sedang terbuka
   langsung ikut berubah tanpa reload paksa. */

import { useEffect, useState } from "react";
import {
  AKUN_ADMIN,
  AKUN_DUMMY,
  akunEfektif,
  akunLoginAktif,
  profilGuruLogin,
  type AkunDummy,
} from "./dummy";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  bacaMapelGuru,
  gabungGuru,
  inisialDariNama,
  penugasanDari,
  type PenugasanMapel,
} from "./admin-data";
import { KONTAK_BAWAAN, KUNCI_FOTO_PROFIL, KUNCI_KONTAK } from "./pengaturan";
import {
  ambilFotoProfilServer,
  hapusFotoProfilServer,
  unggahFotoProfil,
} from "./foto-klien";
import {
  dorongKeServer,
  EVENT_SINKRON_SERVER,
  tarikDariServerSekali,
} from "./sinkron-server";
import {
  bacaJabatan,
  bacaPenugasanJabatan,
  jabatanDariSlug,
  slugDariNama,
} from "./jabatan";

export const EVT_PROFIL_BERUBAH = "presensi-v2:profil-berubah";

export interface ProfilAkun {
  nama: string;
  email: string;
  nip: string | null;
  peran: string;
  /** Data URL foto hasil unggahan user; null bila belum pernah ganti foto. */
  foto: string | null;
  /** Inisial turunan dari nama TERBARU — cadangan avatar bila tak ada foto. */
  inisial: string;
  kontak: { wa: string; alamat: string };
  /** Penugasan mapel akun ini dari dataset guru admin (kosong bila
      akun tidak tercatat di dataset). */
  penugasan: PenugasanMapel[];
  /** Nama jabatan akun ini dari katalog + penugasan jabatan admin
      (domain jabatan/jabatan-guru); null bila belum ditetapkan
      Admin Sekolah. Tampil-saja di profil guru — jabatan berpengaruh
      ke tunjangan, jadi hanya Admin Sekolah yang menetapkannya. */
  jabatan: string | null;
  /** Id record guru dataset akun ini — kunci item domain mapel-guru
      untuk formulir Mapel yang Diampu. Null bila akun tidak tercatat
      di dataset (formulir memakai email akun sebagai kunci item). */
  idGuru: string | null;
  /** true bila akun berjalan adalah akun guru dummy bawaan — hanya
      akun itu yang memakai data contoh tampilannya (mis. kartu mapel
      kaya di Informasi Pribadi); guru dataset melihat datanya sendiri. */
  guruDummy: boolean;
  /** true bila profil ini hasil bacaan sesi berjalan yang sebenarnya;
      false untuk objek bawaan pra-effect pada render pertama
      useProfilAkun (permukaan per-akun menampilkan keadaan memuat
      netral selama false, bukan data akun bawaan/akun lain). */
  siap: boolean;
}

function akunDasar(): AkunDummy {
  const aktif = akunLoginAktif();
  if (aktif) return aktif;
  return profilGuruLogin();
}

/** Baca profil akun login saat ini (sinkron, dari penyimpanan perangkat). */
export function bacaProfilAkun(): ProfilAkun {
  const akun = akunDasar();
  /* Record dataset guru admin yang cocok dengan email akun berjalan.
     Guru yang ditambahkan admin masuk memakai akun dataset — profilnya
     WAJIB data dirinya sendiri (nama, NIP, penugasan mapel dari
     dataset), bukan data akun guru dummy. Record dataset juga menjadi
     rujukan nama/NIP terbaru untuk akun dummy yang tercatat di sana
     (admin mengelola guru lewat Data Guru). */
  const guruDataset = gabungGuru(
    bacaGuruTambahan(),
    bacaGuruEdit(),
    bacaGuruTerhapus(),
  ).find(
    (g) => g.email.trim().toLowerCase() === akun.email.trim().toLowerCase(),
  );
  const namaMentah =
    guruDataset?.nama?.trim() ||
    (akun.nama?.trim() ? akun.nama : AKUN_DUMMY.nama);
  /* Gelar ditulis kanonis saat tampil ("SPD" -> "S.Pd"); data
     tersimpan tidak diubah (slug jabatan memakai nama mentah). */
  const nama = namaTampil(namaMentah);
  const nip = guruDataset
    ? guruDataset.nip?.trim()
      ? guruDataset.nip.trim()
      : null
    : (akun.nip ?? null);
  /* Penugasan mapel: record dataset adalah rujukan utama (kunci id
     guru). Akun yang tidak tercatat di dataset (mis. wajah guru
     benih sesudah Reset Total) membaca item berkunci emailnya
     sendiri/pasangan — item yang ditulis formulir Mapel yang Diampu
     untuk akun seperti itu. */
  const petaMapel = bacaMapelGuru();
  const emailKecil = akun.email.trim().toLowerCase();
  const emailPasanganKecil =
    akun.emailAsli === AKUN_DUMMY.email
      ? AKUN_ADMIN.email
      : akun.emailAsli === AKUN_ADMIN.email
        ? AKUN_DUMMY.email
        : null;
  const penugasan = guruDataset
    ? penugasanDari(petaMapel, guruDataset)
    : (petaMapel[emailKecil] ??
      (emailPasanganKecil ? petaMapel[emailPasanganKecil] : undefined) ??
      []);
  /* Jabatan: penugasan jabatan admin berkunci slug nama dataset
     (pola yang sama dengan Honor & Data admin). */
  const jabatan = jabatanDariSlug(
    bacaJabatan(),
    bacaPenugasanJabatan(),
    slugDariNama(guruDataset?.nama ?? namaMentah),
  );
  return {
    nama,
    email: akun.email,
    nip,
    peran: akun.peran,
    foto: bacaFotoProfilAkun(),
    inisial: inisialDariNama(nama),
    kontak: bacaKontakAkun(),
    penugasan,
    jabatan: jabatan?.nama ?? null,
    idGuru: guruDataset?.id ?? null,
    guruDummy: akun.emailAsli === AKUN_DUMMY.email,
    siap: true,
  };
}

/**
 * Label penugasan ringkas untuk pil identitas ("Matematika ·
 * SMP/SMA") — diturunkan dari penugasan mapel akun di dataset guru,
 * BUKAN teks hardcoded milik guru dummy. Null bila akun belum punya
 * penugasan apa pun (pil disembunyikan, bukan diisi contoh).
 */
export function labelPenugasan(p: ProfilAkun): string | null {
  if (!p.penugasan || p.penugasan.length === 0) return null;
  const mapel = Array.from(new Set(p.penugasan.map((x) => x.mapel)));
  const jenjang = Array.from(new Set(p.penugasan.map((x) => x.jenjang)));
  return `${mapel.join(", ")} · ${jenjang.join("/")}`;
}

/**
 * Baris mapel per jenjang untuk profil ("SMP: Matematika, IPA
 * Terpadu"), urut SMP lalu SMA; kosong bila belum ada penugasan —
 * permukaan tidak menggambar baris hantu.
 */
export function barisMapelPerJenjang(p: ProfilAkun): string[] {
  const baris: string[] = [];
  for (const jenjang of ["SMP", "SMA"] as const) {
    const mapel = Array.from(
      new Set(
        (p.penugasan ?? [])
          .filter((x) => x.jenjang === jenjang)
          .map((x) => x.mapel),
      ),
    );
    if (mapel.length > 0) baris.push(`${jenjang}: ${mapel.join(", ")}`);
  }
  return baris;
}

/** Siarkan bahwa profil berubah (dipakai semua penulis kunci profil). */
export function siarkanProfilBerubah(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(EVT_PROFIL_BERUBAH));
  } catch {
    /* abaikan */
  }
}

/* KUNCI FOTO PROFIL LOKAL PER AKUN (perbaikan kebocoran antar-akun,
   uji ulang live 2026-12-10): dulu foto disimpan pada SATU kunci
   global "presensi-v2:foto-profil", sehingga akun apa pun yang masuk
   di peramban yang sama mewarisi foto akun sebelumnya — guru yang
   baru dibuat tampil memakai foto orang lain padahal belum pernah
   memasang foto. Kini kuncinya diturunkan dari IDENTITAS ORANG yang
   sedang masuk (emailAsli akun sesi; pasangan pemilik↔guru bawaan
   memakai satu kunci bersama karena mereka satu orang), jadi setiap
   akun hanya pernah membaca kuncinya sendiri. */
export function kunciFotoProfilAkun(): string {
  const akun = akunDasar();
  const idOrang =
    akun.emailAsli === AKUN_ADMIN.email ? AKUN_DUMMY.email : akun.emailAsli;
  return `${KUNCI_FOTO_PROFIL}:${idOrang.trim().toLowerCase()}`;
}

/** Baca foto profil lokal MILIK akun sesi berjalan saja. Kunci lama
    global hanya diwarisi oleh pasangan pemilik↔guru bawaan (foto di
    sana dipasang orang itu sebelum kunci per-akun ada) lalu
    dipindahkan ke kunci per-akunnya; akun lain tidak pernah
    mewarisinya. */
function bacaFotoProfilAkun(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const kunci = kunciFotoProfilAkun();
    const tersimpan = window.localStorage.getItem(kunci);
    if (tersimpan) return tersimpan;
    const akun = akunDasar();
    if (
      akun.emailAsli === AKUN_DUMMY.email ||
      akun.emailAsli === AKUN_ADMIN.email
    ) {
      const lama = window.localStorage.getItem(KUNCI_FOTO_PROFIL);
      if (lama) {
        window.localStorage.setItem(kunci, lama);
        window.localStorage.removeItem(KUNCI_FOTO_PROFIL);
        return lama;
      }
    }
    return null;
  } catch {
    return null;
  }
}

/* KUNCI KONTAK LOKAL PER AKUN (pola yang sama persis dengan foto
   profil di atas, persetujuan user 2026-12-10): dulu kontak (nomor
   WhatsApp & alamat) disimpan pada SATU kunci global
   "presensi-v2:kontak", sehingga akun apa pun yang masuk di peramban
   yang sama mewarisi nomor & alamat akun sebelumnya. Kini kuncinya
   diturunkan dari identitas orang yang sama seperti foto: emailAsli
   akun sesi, pasangan pemilik↔guru bawaan memakai satu kunci bersama
   karena mereka satu orang. */
export function kunciKontakAkun(): string {
  const akun = akunDasar();
  const idOrang =
    akun.emailAsli === AKUN_ADMIN.email ? AKUN_DUMMY.email : akun.emailAsli;
  return `${KUNCI_KONTAK}:${idOrang.trim().toLowerCase()}`;
}

/** Kontak bawaan MILIK akun itu sendiri bila belum pernah menyimpan
    kontak: pasangan pemilik↔guru bawaan memakai KONTAK_BAWAAN (contoh
    profil desain akun guru dummy — memang data akun itu); akun lain
    mulai dari KOSONG, bukan nomor/alamat orang lain. */
function kontakBawaanAkun(): { wa: string; alamat: string } {
  const akun = akunDasar();
  if (
    akun.emailAsli === AKUN_DUMMY.email ||
    akun.emailAsli === AKUN_ADMIN.email
  ) {
    return KONTAK_BAWAAN;
  }
  return { wa: "", alamat: "" };
}

function uraiKontak(
  mentah: string | null,
  bawaan: { wa: string; alamat: string },
): { wa: string; alamat: string } | null {
  if (!mentah) return null;
  try {
    const data = JSON.parse(mentah) as Partial<{ wa: string; alamat: string }>;
    return {
      wa: typeof data.wa === "string" && data.wa ? data.wa : bawaan.wa,
      alamat:
        typeof data.alamat === "string" && data.alamat
          ? data.alamat
          : bawaan.alamat,
    };
  } catch {
    return null;
  }
}

/* Sinkronisasi server kontak per akun (Migrasi Tahap A): domain
   "kontak" berisi item { id: emailOrang, wa, alamat } untuk SEMUA
   akun yang kontaknya tersimpan di perangkat ini. bacaLokal
   mengenumerasi kunci per-akun yang ada + kunci global warisan
   (dipetakan ke orang pasangan pemilik↔guru bawaan); tulisCermin
   menulis ulang seluruh kunci per-akun dari isi server. */
interface ItemKontakAkun {
  id: string;
  wa: string;
  alamat: string;
}

function enumerasiKontakLokal(): ItemKontakAkun[] {
  const hasil = new Map<string, ItemKontakAkun>();
  if (typeof window === "undefined") return [];
  try {
    const awalan = `${KUNCI_KONTAK}:`;
    for (let i = 0; i < window.localStorage.length; i++) {
      const kunci = window.localStorage.key(i);
      if (!kunci || !kunci.startsWith(awalan)) continue;
      const id = kunci.slice(awalan.length);
      const data = uraiKontak(window.localStorage.getItem(kunci), {
        wa: "",
        alamat: "",
      });
      if (id && data) hasil.set(id, { id, wa: data.wa, alamat: data.alamat });
    }
    // Kunci global warisan: milik pasangan pemilik↔guru bawaan.
    if (!hasil.has(AKUN_DUMMY.email)) {
      const lama = uraiKontak(window.localStorage.getItem(KUNCI_KONTAK), {
        wa: "",
        alamat: "",
      });
      if (lama && (lama.wa || lama.alamat)) {
        hasil.set(AKUN_DUMMY.email, {
          id: AKUN_DUMMY.email,
          wa: lama.wa,
          alamat: lama.alamat,
        });
      }
    }
  } catch {
    /* abaikan */
  }
  return Array.from(hasil.values());
}

function tulisCerminKontak(items: unknown[]) {
  if (typeof window === "undefined") return;
  try {
    const awalan = `${KUNCI_KONTAK}:`;
    const idServer = new Set<string>();
    for (const it of items as ItemKontakAkun[]) {
      if (!it || typeof it.id !== "string" || !it.id) continue;
      idServer.add(it.id);
      window.localStorage.setItem(
        `${awalan}${it.id}`,
        JSON.stringify({ wa: it.wa ?? "", alamat: it.alamat ?? "" })
      );
    }
    // Kunci per-akun lokal yang tidak ada di server dihapus:
    // server adalah keadaan sah sesudah tarikan.
    const hapus: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const kunci = window.localStorage.key(i);
      if (kunci && kunci.startsWith(awalan) && !idServer.has(kunci.slice(awalan.length))) {
        hapus.push(kunci);
      }
    }
    for (const kunci of hapus) window.localStorage.removeItem(kunci);
  } catch {
    /* abaikan */
  }
}

function pastikanSinkronKontak() {
  tarikDariServerSekali("kontak", {
    bacaLokal: () => enumerasiKontakLokal(),
    tulisCermin: (items) => tulisCerminKontak(items),
  });
}

/** Baca kontak MILIK akun sesi berjalan saja. Kunci lama global hanya
    diwarisi oleh pasangan pemilik↔guru bawaan (kontak di sana disimpan
    orang itu sebelum kunci per-akun ada) lalu dipindahkan ke kunci
    per-akunnya; akun lain tidak pernah mewarisinya. */
export function bacaKontakAkun(): { wa: string; alamat: string } {
  pastikanSinkronKontak();
  if (typeof window === "undefined") return KONTAK_BAWAAN;
  try {
    const bawaan = kontakBawaanAkun();
    const kunci = kunciKontakAkun();
    const tersimpan = uraiKontak(window.localStorage.getItem(kunci), bawaan);
    if (tersimpan) return tersimpan;
    const akun = akunDasar();
    if (
      akun.emailAsli === AKUN_DUMMY.email ||
      akun.emailAsli === AKUN_ADMIN.email
    ) {
      const lamaMentah = window.localStorage.getItem(KUNCI_KONTAK);
      const lama = uraiKontak(lamaMentah, bawaan);
      if (lamaMentah && lama) {
        window.localStorage.setItem(kunci, lamaMentah);
        window.localStorage.removeItem(KUNCI_KONTAK);
        return lama;
      }
    }
    return bawaan;
  } catch {
    return KONTAK_BAWAAN;
  }
}

/** Simpan kontak HANYA ke kunci per akun milik sesi berjalan +
    siarkan perubahan profil + dorong seluruh kontak ke server. */
export function simpanKontakAkun(wa: string, alamat: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      kunciKontakAkun(),
      JSON.stringify({ wa, alamat }),
    );
  } catch {
    /* abaikan */
  }
  dorongKeServer("kontak", enumerasiKontakLokal());
  siarkanProfilBerubah();
}

/** Tulis foto profil HANYA ke penyimpanan lokal (kunci per akun milik
    sesi berjalan) + siarkan perubahan. */
function tulisFotoProfilLokal(dataUrl: string | null): boolean {  if (typeof window === "undefined") return false;
  try {
    const kunci = kunciFotoProfilAkun();
    if (dataUrl) {
      window.localStorage.setItem(kunci, dataUrl);
    } else {
      window.localStorage.removeItem(kunci);
    }
  } catch {
    return false;
  }
  siarkanProfilBerubah();
  return true;
}

/** Daftar email kunci foto profil untuk ORANG yang sedang login, urut
    prioritas (email akun sesi lebih dulu). Model identitas aplikasi:
    akun guru dummy dan akun pemilik adalah dua wajah orang yang sama —
    dummy.ts sendiri memetakannya dua arah lewat profilGuruLogin() /
    profilAdminLogin() — jadi foto profil mengikuti ORANGNYA, bukan
    wajah/mode yang sedang aktif: foto yang dipasang dari mode guru
    tampil juga di mode admin dan sebaliknya. Akun tanpa wajah pasangan
    (mis. staf) hanya memakai emailnya sendiri. Memakai email EFEKTIF
    (sesudah override ganti email) yang dicocokkan lewat emailAsli. */
export function daftarEmailFotoProfil(): string[] {
  const akun = akunDasar();
  const daftar = [akun.email];
  const emailAsliPasangan =
    akun.emailAsli === AKUN_DUMMY.email
      ? AKUN_ADMIN.email
      : akun.emailAsli === AKUN_ADMIN.email
        ? AKUN_DUMMY.email
        : null;
  if (emailAsliPasangan) {
    const pasangan = akunEfektif().find((a) => a.emailAsli === emailAsliPasangan);
    if (pasangan && pasangan.email.toLowerCase() !== akun.email.toLowerCase()) {
      daftar.push(pasangan.email);
    }
  }
  return daftar;
}

/* Sidik foto terakhir yang DIKONFIRMASI server untuk akun ini —
   membedakan "foto lokal belum tersinkron" (unggah ulang) dari
   "foto dihapus di perangkat lain" (hapus lokal juga). */
function kunciSidikFotoTersinkron(): string {
  return `${kunciFotoProfilAkun()}:tersinkron`;
}
function sidikFoto(dataUrl: string | null): string {
  if (!dataUrl) return "";
  let h = 5381;
  for (let i = 0; i < dataUrl.length; i++) {
    h = ((h << 5) + h + dataUrl.charCodeAt(i)) >>> 0;
  }
  return `${dataUrl.length}:${h.toString(36)}`;
}
function catatFotoTersinkron(dataUrl: string | null) {
  try {
    const kunci = kunciSidikFotoTersinkron();
    if (dataUrl) window.localStorage.setItem(kunci, sidikFoto(dataUrl));
    else window.localStorage.removeItem(kunci);
  } catch {
    /* abaikan */
  }
}

export interface HasilSimpanFotoProfil {
  lokal: boolean;
  /** true bila server mengonfirmasi unggah/hapus email utama. */
  server: boolean;
}

/** Simpan/hapus foto profil akun (satu-satunya penulis kunci foto).
    Lokal ditulis segera; unggah/hapus server DITUNGGU untuk email
    utama agar UI bisa jujur bila belum tersinkron. Email wajah
    pasangan menyusul di latar. Hapus benar-benar menghapus di
    server agar foto tidak hidup lagi lewat sinkronisasi. */
export async function simpanFotoProfil(
  dataUrl: string | null,
): Promise<HasilSimpanFotoProfil> {
  const lokal = tulisFotoProfilLokal(dataUrl);
  if (!lokal) return { lokal: false, server: false };
  const daftar = daftarEmailFotoProfil().filter(Boolean);
  const [utama, ...pasangan] = daftar;
  let server = false;
  if (utama) {
    server = dataUrl
      ? await unggahFotoProfil(utama, dataUrl)
      : await hapusFotoProfilServer(utama);
    if (server) catatFotoTersinkron(dataUrl);
    for (const email of pasangan) {
      void (dataUrl
        ? unggahFotoProfil(email, dataUrl)
        : hapusFotoProfilServer(email));
    }
  }
  return { lokal: true, server };
}

/** Sinkron turun foto profil dari server. Segar lagi saat fokus /
    visibility kembali / versi foto-profil berubah (mesin realtime),
    dengan rem 30 detik per email agar tidak spam permintaan.
    - Server punya foto berbeda → pakai versi server.
    - Server kosong tapi lokal ada & belum pernah terkonfirmasi →
      unggah lokal (penyembuhan unggah yang dulu gagal).
    - Server kosong & lokal sama dengan yang pernah terkonfirmasi →
      foto dihapus di perangkat lain; hapus lokal juga. */
const sinkronFotoTerakhir = new Map<string, number>();
const REM_SINKRON_FOTO_MS = 30_000;

export async function sinkronFotoProfilDariServer(
  paksa = false,
): Promise<void> {
  try {
    const daftar = daftarEmailFotoProfil().filter(Boolean);
    const kunci = daftar[0];
    if (!kunci) return;
    const terakhir = sinkronFotoTerakhir.get(kunci) ?? 0;
    if (!paksa && Date.now() - terakhir < REM_SINKRON_FOTO_MS) return;
    sinkronFotoTerakhir.set(kunci, Date.now());
    for (const email of daftar) {
      const dariServer = await ambilFotoProfilServer(email, paksa);
      if (!dariServer) continue;
      catatFotoTersinkron(dariServer);
      if (dariServer !== bacaFotoProfilAkun()) {
        tulisFotoProfilLokal(dariServer);
      }
      return;
    }
    // Server tidak punya foto untuk email mana pun.
    const lokal = bacaFotoProfilAkun();
    if (!lokal) return;
    let sidikTersinkron = "";
    try {
      sidikTersinkron =
        window.localStorage.getItem(kunciSidikFotoTersinkron()) ?? "";
    } catch {
      sidikTersinkron = "";
    }
    if (sidikTersinkron && sidikTersinkron === sidikFoto(lokal)) {
      tulisFotoProfilLokal(null);
      catatFotoTersinkron(null);
    } else if (kunci) {
      const ok = await unggahFotoProfil(kunci, lokal);
      if (ok) catatFotoTersinkron(lokal);
    }
  } catch {
    /* abaikan — lokal tetap sumber cepat */
  }
}

/** Hook profil akun: baca saat mount, lalu hidup mengikuti perubahan
    profil (event siaran, event storage antar-tab, dan fokus jendela). */
export function useProfilAkun(): ProfilAkun {
  const [profil, setProfil] = useState<ProfilAkun | null>(null);

  useEffect(() => {
    const segarkan = () => setProfil(bacaProfilAkun());
    segarkan();
    void sinkronFotoProfilDariServer();
    const segarkanFoto = () => void sinkronFotoProfilDariServer();
    const padaSinkronFoto = (e: Event) => {
      const domain = (e as CustomEvent<{ domain?: string }>).detail?.domain;
      if (domain === "foto-profil") void sinkronFotoProfilDariServer(true);
      segarkan();
    };
    const padaVisibilitas = () => {
      if (document.visibilityState === "visible") segarkanFoto();
    };
    window.addEventListener(EVT_PROFIL_BERUBAH, segarkan);
    window.addEventListener("storage", segarkan);
    window.addEventListener("focus", segarkan);
    window.addEventListener("focus", segarkanFoto);
    document.addEventListener("visibilitychange", padaVisibilitas);
    /* Cermin domain identitas (jabatan/mapel/dataset) yang baru
       tiba dari server sesudah mount wajib langsung tampil —
       tanpa ini jabatan/mapel hanya muncul sesudah fokus/reload. */
    window.addEventListener(EVENT_SINKRON_SERVER, padaSinkronFoto);
    return () => {
      window.removeEventListener(EVT_PROFIL_BERUBAH, segarkan);
      window.removeEventListener("storage", segarkan);
      window.removeEventListener("focus", segarkan);
      window.removeEventListener("focus", segarkanFoto);
      document.removeEventListener("visibilitychange", padaVisibilitas);
      window.removeEventListener(EVENT_SINKRON_SERVER, padaSinkronFoto);
    };
  }, []);

  // Render pertama (server + hidrasi) memakai nilai bawaan akun guru
  // TANPA membaca localStorage — sama seperti pola halaman lain — lalu
  // effect di atas menggantinya dengan profil tersimpan yang sebenarnya.
  if (profil) return profil;
  return {
    nama: AKUN_DUMMY.nama,
    email: AKUN_DUMMY.email,
    nip: AKUN_DUMMY.nip,
    peran: AKUN_DUMMY.peran,
    foto: null,
    inisial: inisialDariNama(AKUN_DUMMY.nama),
    kontak: bacaKontakAkun(),
    penugasan: [],
    jabatan: null,
    idGuru: null,
    guruDummy: true,
    siap: false,
  };
}
