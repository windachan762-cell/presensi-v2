// Sesi Login Presensi V2 (tahap frontend, localStorage perangkat).
// - Kunci lama "presensi-v2:akun-aktif" TETAP ditulis persis seperti
//   sebelumnya agar semua pembaca lama tidak berubah.
// - Rincian sesi disimpan di kunci pendamping "presensi-v2:sesi-login".
// - Centang "Ingat saya": sesi berlaku 60 hari. Tanpa centang: sesi tab —
//   hanya sah selama penanda tab (sessionStorage) masih cocok.
// - Satu perangkat: registri "presensi-v2:sesi-aktif" menyimpan sesi
//   terakhir per akun; login yang lebih baru menimpa entri akun itu dan
//   PenjagaSesi mengakhiri sesi lama (di tahap frontend penegakan
//   berjalan antar tab/jendela pada penyimpanan yang sama; lintas
//   perangkat fisik aktif penuh pada tahap backend).
// - Sesi warisan (akun-aktif tanpa pendamping) dianggap SAH agar
//   perilaku lama tidak terputus.

import {
  catatRiwayatLogin,
  type JenisRiwayatLogin,
} from "./riwayat-login";

export const KUNCI_AKUN_AKTIF = "presensi-v2:akun-aktif";
export const KUNCI_SESI_LOGIN = "presensi-v2:sesi-login";
export const KUNCI_SESI_AKTIF = "presensi-v2:sesi-aktif";
export const KUNCI_ID_PERANGKAT = "presensi-v2:id-perangkat";
export const KUNCI_TAB_SESI = "presensi-v2:tab-sesi";
export const KUNCI_CATATAN_LOGIN = "presensi-v2:catatan-login";
export const LAMA_INGAT_HARI = 60;

export interface AkunSesi {
  email: string;
  peran: string;
  nama: string;
}

export interface SesiLogin {
  idSesi: string;
  idPerangkat: string;
  labelPerangkat: string;
  email: string;
  nama: string;
  peran: string;
  /** Waktu masuk (ISO). */
  masukPada: string;
  ingatSaya: boolean;
  /** ISO kedaluwarsa untuk sesi "Ingat saya"; null untuk sesi tab. */
  kedaluwarsa: string | null;
}

export interface EntriSesiAktif {
  idSesi: string;
  idPerangkat: string;
  labelPerangkat: string;
  /** Waktu masuk (ISO). */
  pada: string;
}

type PetaSesiAktif = Record<string, EntriSesiAktif>;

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

function hapusKunci(kunci: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(kunci);
  } catch {
    /* abaikan */
  }
}

function buatId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* lanjut ke cadangan */
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/* ---------- Perangkat ---------- */

/** Id perangkat unik per peramban, dibuat sekali lalu disimpan. */
export function idPerangkat(): string {
  if (typeof window === "undefined") return "server";
  try {
    const ada = window.localStorage.getItem(KUNCI_ID_PERANGKAT);
    if (ada) return ada;
    const baru = buatId();
    window.localStorage.setItem(KUNCI_ID_PERANGKAT, baru);
    return baru;
  } catch {
    return buatId();
  }
}

/** Label ringkas dari userAgent, mis. "Android · Chrome". */
export function labelPerangkatDariUA(ua?: string): string {
  const s = ua ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  let os = "Perangkat";
  if (/Android/i.test(s)) os = "Android";
  else if (/iPhone/i.test(s)) os = "iPhone";
  else if (/iPad/i.test(s)) os = "iPad";
  else if (/Windows/i.test(s)) os = "Windows";
  else if (/Macintosh|Mac OS/i.test(s)) os = "Mac";
  else if (/Linux/i.test(s)) os = "Linux";
  let peramban = "Peramban";
  if (/Edg\//i.test(s)) peramban = "Edge";
  else if (/OPR\/|Opera/i.test(s)) peramban = "Opera";
  else if (/Firefox\//i.test(s)) peramban = "Firefox";
  else if (/Chrome\//i.test(s)) peramban = "Chrome";
  else if (/Safari\//i.test(s)) peramban = "Safari";
  return `${os} · ${peramban}`;
}

/* ---------- Pembaca sesi ---------- */

export function bacaAkunAktif(): AkunSesi | null {
  const data = bacaJson<AkunSesi>(KUNCI_AKUN_AKTIF);
  if (!data || !data.email) return null;
  return data;
}

export function bacaSesiLogin(): SesiLogin | null {
  const data = bacaJson<SesiLogin>(KUNCI_SESI_LOGIN);
  if (!data || !data.idSesi || !data.email) return null;
  return data;
}

export function bacaRegistriSesiAktif(): PetaSesiAktif {
  const data = bacaJson<PetaSesiAktif>(KUNCI_SESI_AKTIF);
  return data && typeof data === "object" ? data : {};
}

/** Penanda tab (sessionStorage): id sesi milik tab ini. */
export function bacaPenandaTab(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(KUNCI_TAB_SESI);
  } catch {
    return null;
  }
}

function tulisPenandaTab(idSesi: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (idSesi) window.sessionStorage.setItem(KUNCI_TAB_SESI, idSesi);
    else window.sessionStorage.removeItem(KUNCI_TAB_SESI);
  } catch {
    /* abaikan */
  }
}

/* ---------- Mulai sesi (setelah login + 2FA berhasil) ---------- */

export function mulaiSesiLogin(akun: AkunSesi, ingatSaya: boolean): SesiLogin {
  const sekarang = new Date();
  const sesi: SesiLogin = {
    idSesi: buatId(),
    idPerangkat: idPerangkat(),
    labelPerangkat: labelPerangkatDariUA(),
    email: akun.email,
    nama: akun.nama,
    peran: akun.peran,
    masukPada: sekarang.toISOString(),
    ingatSaya,
    kedaluwarsa: ingatSaya
      ? new Date(
          sekarang.getTime() + LAMA_INGAT_HARI * 24 * 60 * 60 * 1000,
        ).toISOString()
      : null,
  };

  // Kunci lama ditulis persis seperti perilaku sebelumnya.
  simpanJson(KUNCI_AKUN_AKTIF, {
    email: akun.email,
    peran: akun.peran,
    nama: akun.nama,
  });
  simpanJson(KUNCI_SESI_LOGIN, sesi);

  // Registri satu perangkat: login ini menimpa sesi akun yang lama.
  const registri = bacaRegistriSesiAktif();
  registri[akun.email.trim().toLowerCase()] = {
    idSesi: sesi.idSesi,
    idPerangkat: sesi.idPerangkat,
    labelPerangkat: sesi.labelPerangkat,
    pada: sesi.masukPada,
  };
  simpanJson(KUNCI_SESI_AKTIF, registri);

  tulisPenandaTab(sesi.idSesi);

  catatRiwayatLogin({
    email: akun.email,
    nama: akun.nama,
    peran: akun.peran,
    pada: sesi.masukPada,
    jenis: "masuk",
    labelPerangkat: sesi.labelPerangkat,
    ingatSaya,
  });

  return sesi;
}

/* ---------- Pemeriksaan sesi tersimpan (halaman login) ---------- */

export type StatusSesiTersimpan =
  | { status: "sah"; akun: AkunSesi }
  | { status: "tidak-ada" }
  | { status: "berakhir" }
  | { status: "perangkat-lain"; sesi: SesiLogin };

export function periksaSesiTersimpan(): StatusSesiTersimpan {
  const akun = bacaAkunAktif();
  const sesi = bacaSesiLogin();
  if (!akun && !sesi) return { status: "tidak-ada" };
  // Sesi warisan: akun-aktif ada tanpa pendamping -> dianggap sah.
  if (akun && !sesi) return { status: "sah", akun };
  if (!sesi) return { status: "tidak-ada" };
  // Pendamping ada tetapi akun-aktif hilang -> sesi tidak utuh.
  if (!akun) return { status: "berakhir" };

  if (sesi.ingatSaya) {
    if (sesi.kedaluwarsa && Date.now() > Date.parse(sesi.kedaluwarsa)) {
      return { status: "berakhir" };
    }
  } else if (bacaPenandaTab() !== sesi.idSesi) {
    // Sesi tab: tab ditutup / penanda tidak cocok -> berakhir.
    return { status: "berakhir" };
  }

  const registri = bacaRegistriSesiAktif();
  const aktif = registri[sesi.email.trim().toLowerCase()];
  if (aktif && aktif.idSesi !== sesi.idSesi) {
    return { status: "perangkat-lain", sesi };
  }
  return { status: "sah", akun };
}

/* ---------- Mengakhiri sesi ---------- */

/** Bersihkan kunci sesi lokal (registri & riwayat TIDAK disentuh). */
export function bersihkanSesiLogin(): void {
  hapusKunci(KUNCI_AKUN_AKTIF);
  hapusKunci(KUNCI_SESI_LOGIN);
  tulisPenandaTab(null);
}

/**
 * Akhiri sesi secara resmi: catat riwayat (keluar / keluar-perangkat-lain),
 * lalu bersihkan sesi. Untuk "keluar", entri registri milik sesi ini ikut
 * dihapus; untuk "keluar-perangkat-lain" registri milik sesi yang lebih
 * baru TIDAK disentuh.
 * `potret` = rincian sesi yang diakhiri bila pendamping saat ini sudah
 * tertimpa sesi yang lebih baru (dipakai PenjagaSesi).
 */
export function akhiriSesiLogin(
  jenis: Extract<JenisRiwayatLogin, "keluar" | "keluar-perangkat-lain">,
  potret?: SesiLogin | null,
): void {
  const sesiSaatIni = bacaSesiLogin();
  const sesi = potret ?? sesiSaatIni;
  if (sesi) {
    catatRiwayatLogin({
      email: sesi.email,
      nama: sesi.nama,
      peran: sesi.peran,
      pada: new Date().toISOString(),
      jenis,
      labelPerangkat: sesi.labelPerangkat,
      ingatSaya: sesi.ingatSaya,
    });
    if (jenis === "keluar") {
      const registri = bacaRegistriSesiAktif();
      const kunci = sesi.email.trim().toLowerCase();
      if (registri[kunci]?.idSesi === sesi.idSesi) {
        delete registri[kunci];
        simpanJson(KUNCI_SESI_AKTIF, registri);
      }
    }
  }
  // Terusir oleh sesi yang lebih baru dan kunci lokal kini sudah menjadi
  // milik sesi baru itu (penyimpanan bersama antar tab): jangan hapus
  // miliknya — cukup lepaskan penanda tab ini.
  if (
    jenis === "keluar-perangkat-lain" &&
    potret &&
    sesiSaatIni &&
    sesiSaatIni.idSesi !== potret.idSesi
  ) {
    if (bacaPenandaTab() === potret.idSesi) tulisPenandaTab(null);
    return;
  }
  bersihkanSesiLogin();
}

/* ---------- Catatan sekali tampil di halaman login ---------- */

export function simpanCatatanLogin(teks: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KUNCI_CATATAN_LOGIN, teks);
  } catch {
    /* abaikan */
  }
}

/** Ambil catatan (sekali baca, langsung dihapus). */
export function ambilCatatanLogin(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const teks = window.sessionStorage.getItem(KUNCI_CATATAN_LOGIN);
    if (teks) window.sessionStorage.removeItem(KUNCI_CATATAN_LOGIN);
    return teks;
  } catch {
    return null;
  }
}
