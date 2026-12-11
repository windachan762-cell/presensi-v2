// Sistem notifikasi Presensi V2 — kotak masuk per akun, terpisah
// saluran Admin (antrean persetujuan) dan Guru (pribadi).
// Server-first di Turso (domain "notifikasi") dengan cermin
// localStorage. Domain ini ditarik ulang berkala (~20 detik saat
// aplikasi terbuka) agar notifikasi dari perangkat lain cepat
// muncul; hasil tarikan DIGABUNG dengan cermin agar tulisan lokal
// yang belum terkirim (tandai dibaca) tidak hilang.
// Logika murni (pilah saluran, preferensi, badge) ada di
// lib/notifikasi-inti dan teruji di Node.

import {
  dorongKeServer,
  tarikDariServerSekali,
  tarikUlangDomain,
  type OpsiTarik,
} from "./sinkron-server";
import { dorongSetelan, tarikSetelanSekali } from "./setelan-klien";
import {
  entitasSudahAda,
  gabungItemNotif,
  kategoriDariJenis,
  normalisasiDaftarNotif,
  normalisasiPreferensiNotif,
  normalisasiSaklarJenisGlobal,
  pilahKotakNotif,
  saluranItem,
  tandaiSelesaiEntitasPada,
  type AkunNotif,
  type DefinisiPeristiwaNotif,
  type ItemNotif,
  type JenisNotif,
  type KategoriNotif,
  type PeristiwaNotif,
  type PreferensiNotif,
  type SaklarJenisGlobal,
  type TargetNotif,
} from "./notifikasi-inti";

export {
  DAFTAR_KATEGORI_NOTIF,
  DAFTAR_PERISTIWA_NOTIF,
  definisiPeristiwa,
  normalisasiSaklarJenisGlobal,
  peristiwaItem,
  PREFERENSI_NOTIF_AWAL,
  kategoriDariJenis,
  kategoriItem,
  lolosPreferensi,
  normalisasiPreferensiNotif,
  peranNotifDari,
  pilahKotakNotif,
  saluranItem,
  tautanItem,
  type AkunNotif,
  type DefinisiPeristiwaNotif,
  type ItemNotif,
  type JenisNotif,
  type KategoriNotif,
  type KotakTerpilah,
  type PeranNotif,
  type PeristiwaNotif,
  type PreferensiNotif,
  type SaklarJenisGlobal,
  type TargetNotif,
} from "./notifikasi-inti";

export const KUNCI_NOTIFIKASI = "presensi-v2:notifikasi";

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

function bacaCermin(): ItemNotif[] {
  // Cermin lama/rusak dinormalisasi saat dibaca — item tanpa
  // target/pada/dibacaOleh tidak boleh menjatuhkan aplikasi.
  return normalisasiDaftarNotif(bacaJson<unknown>(KUNCI_NOTIFIKASI));
}

function opsiSinkronNotif(): OpsiTarik {
  return {
    bacaLokal: () => bacaCermin(),
    tulisCermin: (items) => simpanJson(KUNCI_NOTIFIKASI, items),
    gabung: (lokal, server) =>
      gabungItemNotif(lokal as ItemNotif[], server as ItemNotif[]),
  };
}

function bacaSemua(): ItemNotif[] {
  tarikDariServerSekali("notifikasi", opsiSinkronNotif());
  return bacaCermin();
}

/** Tarik ulang notifikasi dari server sekarang (satu GET kecil).
    Dipanggil berkala oleh lonceng, saat fokus kembali, dan saat
    panel dibuka — bukan lagi sekali per sesi. */
export function segarkanNotifikasiDariServer(): void {
  tarikUlangDomain("notifikasi", opsiSinkronNotif());
}

function simpanSemua(daftar: ItemNotif[]) {
  const terbatas = normalisasiDaftarNotif(daftar)
    .sort((a, b) => b.pada.localeCompare(a.pada))
    .slice(0, 200);
  simpanJson(KUNCI_NOTIFIKASI, terbatas);
  dorongKeServer("notifikasi", terbatas);
}

/* ---------- API publik ---------- */

export interface OpsiKirimNotif {
  tautan?: string;
  kunciEntitas?: string;
  penting?: boolean;
  kategori?: KategoriNotif;
  peristiwa?: PeristiwaNotif;
}

/** Kirim satu notifikasi ke kotak masuk target. Bila kunciEntitas
    diberikan dan antrean yang sama masih belum selesai, kiriman
    duplikat dilewati (anti-spam pengajuan yang sama). */
export function kirimNotif(
  target: TargetNotif,
  jenis: JenisNotif,
  judul: string,
  isi: string,
  opsi: OpsiKirimNotif = {},
): void {
  const semua = bacaSemua();
  if (opsi.kunciEntitas && entitasSudahAda(semua, opsi.kunciEntitas)) {
    return;
  }
  semua.unshift({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    target,
    jenis,
    judul,
    isi,
    pada: new Date().toISOString(),
    dibacaOleh: [],
    saluran:
      target.tipe === "peran" && target.peran === "admin"
        ? "admin"
        : "guru",
    kategori: opsi.kategori ?? kategoriDariJenis(jenis),
    peristiwa: opsi.peristiwa,
    tautan: opsi.tautan,
    kunciEntitas: opsi.kunciEntitas,
    penting: opsi.penting === true ? true : undefined,
  });
  simpanSemua(semua);
}

/** Tandai notifikasi antrean berkunci entitas selesai diputuskan
    Admin Sekolah — badge admin tidak lagi menghitungnya. */
export function tandaiSelesaiEntitas(kunciEntitas: string): void {
  const { daftar, berubah } = tandaiSelesaiEntitasPada(
    bacaSemua(),
    kunciEntitas,
    new Date().toISOString(),
  );
  if (berubah) simpanSemua(daftar);
}

/** Daftar notifikasi untuk akun (terbaru dulu) + jumlah belum
    dibaca — gabungan kedua saluran, tersaring preferensi akun. */
export function untukAkun(akun: AkunNotif): {
  daftar: ItemNotif[];
  belumDibaca: number;
} {
  const kotak = pilahKotakNotif(
    bacaSemua(),
    akun,
    bacaPreferensiNotif(akun.email),
    bacaSaklarJenisGlobal(),
  );
  const daftar = [...kotak.admin.daftar, ...kotak.guru.daftar].sort(
    (a, b) => b.pada.localeCompare(a.pada),
  );
  return { daftar, belumDibaca: kotak.totalBelumDibaca };
}

/** Kotak terpilah Admin | Guru untuk lonceng (tab + badge terpisah).
    Berdasar peran sesi ASLI akun — mode tampilan tidak berpengaruh,
    jadi admin yang switch ke mode guru tetap menerima saluran Admin. */
export function kotakNotifAkun(akun: AkunNotif) {
  return pilahKotakNotif(
    bacaSemua(),
    akun,
    bacaPreferensiNotif(akun.email),
    bacaSaklarJenisGlobal(),
  );
}

/* ---------- Saklar global per jenis (Admin Sekolah) ---------- */

const KUNCI_CERMIN_GLOBAL = "presensi-v2:notif-jenis-global";
export const EVENT_NOTIF_GLOBAL = "presensi-v2:notif-jenis-global-berubah";

/** Saklar global per peristiwa dari cermin (tarikan server menyusul).
    Jenis mati tidak tampil/badge di akun mana pun. */
export function bacaSaklarJenisGlobal(): SaklarJenisGlobal {
  if (typeof window !== "undefined") {
    tarikSetelanSekali("notif-jenis-global", {
      bacaCerminMentah: () => window.localStorage.getItem(KUNCI_CERMIN_GLOBAL),
      tulisCerminMentah: (mentah) => {
        try {
          if (mentah === null) window.localStorage.removeItem(KUNCI_CERMIN_GLOBAL);
          else window.localStorage.setItem(KUNCI_CERMIN_GLOBAL, mentah);
        } catch { /* abaikan */ }
        window.dispatchEvent(new Event(EVENT_NOTIF_GLOBAL));
      },
    });
  }
  return normalisasiSaklarJenisGlobal(bacaJson(KUNCI_CERMIN_GLOBAL));
}

/** Simpan saklar global (khusus Admin Sekolah; server menegakkan). */
export function simpanSaklarJenisGlobal(global: SaklarJenisGlobal): void {
  const bersih = normalisasiSaklarJenisGlobal(global);
  simpanJson(KUNCI_CERMIN_GLOBAL, bersih);
  dorongSetelan("notif-jenis-global", bersih);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENT_NOTIF_GLOBAL));
  }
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

/** Tandai semua notifikasi satu saluran (atau semua) sudah dibaca. */
export function tandaiSemuaDibaca(
  akun: AkunNotif,
  saluran?: "admin" | "guru",
): void {
  const kunci = akun.email.trim().toLowerCase();
  const kotak = kotakNotifAkun(akun);
  const idTarget = new Set(
    (saluran
      ? kotak[saluran].daftar
      : [...kotak.admin.daftar, ...kotak.guru.daftar]
    ).map((it) => it.id),
  );
  const semua = bacaSemua();
  let berubah = false;
  for (const item of semua) {
    if (idTarget.has(item.id) && !item.dibacaOleh.includes(kunci)) {
      item.dibacaOleh.push(kunci);
      berubah = true;
    }
  }
  if (berubah) simpanSemua(semua);
}

/* ---------- Preferensi per akun (setelan server per email) ---------- */

function namaSetelanPref(email: string): string {
  return `notif-pref:${email.trim().toLowerCase()}`;
}

function kunciCerminPref(email: string): string {
  return `presensi-v2:notif-pref:${email.trim().toLowerCase()}`;
}

/** Baca preferensi notifikasi akun (memicu tarikan server sekali
    per sesi; cermin lokal dibaca sinkron). Default semua aktif. */
export function bacaPreferensiNotif(email: string): PreferensiNotif {
  const e = email.trim().toLowerCase();
  if (!e) return normalisasiPreferensiNotif(null);
  if (typeof window !== "undefined") {
    tarikSetelanSekali(namaSetelanPref(e), {
      bacaCerminMentah: () => window.localStorage.getItem(kunciCerminPref(e)),
      tulisCerminMentah: (mentah) => {
        try {
          if (mentah === null) {
            window.localStorage.removeItem(kunciCerminPref(e));
          } else {
            window.localStorage.setItem(kunciCerminPref(e), mentah);
          }
        } catch {
          /* abaikan */
        }
      },
    });
  }
  return normalisasiPreferensiNotif(bacaJson(kunciCerminPref(e)));
}

/** Simpan preferensi notifikasi akun ke cermin + server. */
export function simpanPreferensiNotif(
  email: string,
  pref: PreferensiNotif,
): void {
  const e = email.trim().toLowerCase();
  if (!e) return;
  const bersih = normalisasiPreferensiNotif(pref);
  simpanJson(kunciCerminPref(e), bersih);
  dorongSetelan(namaSetelanPref(e), bersih);
}

export { saluranItem as saluranDariItem };
