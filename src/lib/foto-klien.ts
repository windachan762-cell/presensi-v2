"use client";
import { useEffect, useState } from "react";
import { headerOtorisasi } from "./auth-klien";

/* Pembantu KLIEN foto server (Turso lewat route API).
   Semua fungsi GAGAL LEMBUT (mengembalikan null / false): kegagalan
   jaringan/server tidak pernah menggagalkan presensi atau ganti foto
   profil — data lokal yang sudah ada tetap menjadi cadangan. */

/** URL tampil foto bukti dari server. */
export function urlFotoBukti(fotoId: string): string {
  return `/api/db/foto/bukti/${encodeURIComponent(fotoId)}`;
}

/** Unggah foto bukti satu sesi; mengembalikan fotoId atau null. */
export async function unggahFotoBukti(
  sesiId: string,
  dataUrl: string
): Promise<string | null> {
  try {
    const r = await fetch("/api/db/foto/bukti", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ sesiId, dataUrl }),
    });
    if (!r.ok) return null;
    const data = (await r.json()) as { ok?: boolean; id?: string };
    return data.ok && typeof data.id === "string" ? data.id : null;
  } catch {
    return null;
  }
}

/** Unggah foto profil ke server; true bila server mengonfirmasi. */
export async function unggahFotoProfil(email: string, dataUrl: string): Promise<boolean> {
  try {
    const r = await fetch("/api/db/foto/profil", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ email, dataUrl }),
    });
    if (r.ok) perbaruiCacheFotoProfil(email, dataUrl);
    return r.ok;
  } catch {
    return false;
  }
}

/** Hapus foto profil di server (hanya email milik sesi/pasangan/admin
    — ditegakkan server); true bila server mengonfirmasi. */
export async function hapusFotoProfilServer(email: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/db/foto/profil/${encodeURIComponent(email)}`, {
      method: "DELETE",
      headers: { ...headerOtorisasi() },
    });
    if (r.ok) perbaruiCacheFotoProfil(email, null);
    return r.ok;
  } catch {
    return false;
  }
}

/* Cache foto profil per email selama sesi halaman: avatar Data Guru /
   Verifikasi banyak baris tidak menembak server berulang-ulang.
   Entri segar 60 detik; mesin realtime mengosongkan cache saat versi
   foto-profil berubah di server. */
const cacheFotoProfil = new Map<
  string,
  { pada: number; nilai: string | null; janji?: Promise<string | null> }
>();
const UMUR_CACHE_FOTO_MS = 60_000;

export function lupakanCacheFotoProfil(): void {
  cacheFotoProfil.clear();
}

function perbaruiCacheFotoProfil(email: string, nilai: string | null) {
  cacheFotoProfil.set((email ?? "").trim().toLowerCase(), {
    pada: Date.now(),
    nilai,
  });
}

/** Ambil foto profil versi server sebagai data URL; null bila belum
    ada. WAJIB header otorisasi — route mensyaratkan sesi (tanpa itu
    401 dan foto tidak pernah tersinkron antar akun/perangkat). */
export async function ambilFotoProfilServer(
  email: string,
  paksaSegar = false,
): Promise<string | null> {
  const kunci = (email ?? "").trim().toLowerCase();
  if (!kunci) return null;
  return ambilFotoProfilJalur(kunci, `/api/db/foto/profil/${encodeURIComponent(kunci)}`, paksaSegar);
}

/** Foto profil per slug nama guru — untuk permukaan sesi guru
    (daftar digantikan piket, pemilih pengganti) yang tidak menerima
    email guru lain dari server. Server memetakan slug ke akunnya. */
export async function ambilFotoProfilSlugServer(
  slug: string,
  paksaSegar = false,
): Promise<string | null> {
  const s = (slug ?? "").trim().toLowerCase();
  if (!s) return null;
  return ambilFotoProfilJalur(
    `slug:${s}`,
    `/api/db/foto/profil-slug/${encodeURIComponent(s)}`,
    paksaSegar,
  );
}

async function ambilFotoProfilJalur(
  kunci: string,
  jalur: string,
  paksaSegar: boolean,
): Promise<string | null> {
  const ada = cacheFotoProfil.get(kunci);
  if (!paksaSegar && ada && Date.now() - ada.pada < UMUR_CACHE_FOTO_MS) {
    return ada.janji ?? ada.nilai;
  }
  const janji = (async (): Promise<string | null> => {
    try {
      const r = await fetch(jalur, {
        cache: "no-store",
        headers: { ...headerOtorisasi() },
      });
      if (!r.ok) return ada?.nilai ?? null;
      /* Server menjawab 200 JSON { ada: false } bila akun belum punya
         foto — itu bukan gambar, perlakukan sebagai "belum ada". */
      if ((r.headers.get("content-type") ?? "").includes("application/json")) {
        perbaruiCacheFotoProfil(kunci, null);
        return null;
      }
      const blob = await r.blob();
      const dataUrl = await new Promise<string | null>((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(typeof fr.result === "string" ? fr.result : null);
        fr.onerror = () => resolve(null);
        fr.readAsDataURL(blob);
      });
      perbaruiCacheFotoProfil(kunci, dataUrl);
      return dataUrl;
    } catch {
      return ada?.nilai ?? null;
    }
  })();
  cacheFotoProfil.set(kunci, { pada: Date.now(), nilai: ada?.nilai ?? null, janji });
  return janji;
}

/* ---------- Baca foto server BER-HEADER OTORISASI ----------
   AKAR bug "foto unggahan tidak muncul": permukaan foto bukti dulu
   memakai <img src="/api/db/foto/bukti/<id>"> mentah. <img> tidak
   bisa membawa header Authorization, jadi satu-satunya jalan masuk
   adalah cookie sesi — cookie itu hanya ditanam saat login dan
   (tanpa "Ingat saya") berumur sesi peramban, sedangkan token login
   hidup di localStorage/sessionStorage. Sesudah aplikasi ditutup-
   dibuka (APK) cookie hilang tetapi sesi tetap sah: semua <img>
   foto bukti menjawab 401 dan permukaan menampilkannya sebagai
   "sudah dihapus >60 hari"/kosong, padahal foto ada di server.
   Jalur baca bersama ini mengambil foto lewat fetch ber-header
   otorisasi (pola yang sama dengan foto profil) lalu menyajikannya
   sebagai blob URL; cookie tidak lagi menentukan tampil/tidaknya
   foto di permukaan mana pun. */

export interface HasilFotoServer {
  /** Blob URL siap <img src>; null selama memuat / tidak ada. */
  src: string | null;
  /** Server menjawab 404: foto memang sudah tidak ada (mis. >60 hari). */
  terhapus: boolean;
  /** Gagal jaringan/izin — bukan bukti foto terhapus. */
  gagal: boolean;
  memuat: boolean;
}

const cacheFotoServer = new Map<string, Promise<HasilFotoServer>>();

function ambilFotoServer(path: string): Promise<HasilFotoServer> {
  const ada = cacheFotoServer.get(path);
  if (ada) return ada;
  const janji = (async (): Promise<HasilFotoServer> => {
    try {
      const r = await fetch(path, {
        cache: "no-store",
        headers: { ...headerOtorisasi() },
      });
      if (r.status === 404) {
        return { src: null, terhapus: true, gagal: false, memuat: false };
      }
      if (!r.ok) {
        cacheFotoServer.delete(path);
        return { src: null, terhapus: false, gagal: true, memuat: false };
      }
      const blob = await r.blob();
      return {
        src: URL.createObjectURL(blob),
        terhapus: false,
        gagal: false,
        memuat: false,
      };
    } catch {
      cacheFotoServer.delete(path);
      return { src: null, terhapus: false, gagal: true, memuat: false };
    }
  })();
  cacheFotoServer.set(path, janji);
  return janji;
}

/** Foto bukti presensi dari server (ber-header otorisasi). */
export function ambilFotoBuktiServer(fotoId: string): Promise<HasilFotoServer> {
  return ambilFotoServer(urlFotoBukti(fotoId));
}

/** Kunci lampiran bukti izin satu pengajuan. */
export function kunciLampiranIzin(izinId: string): string {
  return `izin:${izinId}`;
}

/** Kunci lampiran foto banding satu sesi (kode sesi tanpa '#'). */
export function kunciLampiranBanding(kodeSesi: string): string {
  return `banding:${kodeSesi.replace(/^#/, "")}`;
}

/** Unggah lampiran bukti (izin/banding) ke server; true bila terkonfirmasi. */
export async function unggahFotoLampiran(
  kunci: string,
  dataUrl: string,
): Promise<boolean> {
  try {
    const r = await fetch("/api/db/foto/lampiran", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ kunci, dataUrl }),
    });
    if (r.ok) {
      cacheFotoServer.delete(
        `/api/db/foto/lampiran/${encodeURIComponent(kunci)}`,
      );
    }
    return r.ok;
  } catch {
    return false;
  }
}

/** Lampiran bukti (izin/banding) dari server (ber-header otorisasi). */
export function ambilFotoLampiranServer(
  kunci: string,
): Promise<HasilFotoServer> {
  return ambilFotoServer(`/api/db/foto/lampiran/${encodeURIComponent(kunci)}`);
}

const HASIL_MEMUAT: HasilFotoServer = {
  src: null,
  terhapus: false,
  gagal: false,
  memuat: true,
};
const HASIL_KOSONG: HasilFotoServer = {
  src: null,
  terhapus: true,
  gagal: false,
  memuat: false,
};

function useFotoServer(
  ambil: (() => Promise<HasilFotoServer>) | null,
  kunciEfek: string | null,
): HasilFotoServer {
  const [hasil, setHasil] = useState<HasilFotoServer>(
    kunciEfek ? HASIL_MEMUAT : HASIL_KOSONG,
  );
  useEffect(() => {
    if (!kunciEfek || !ambil) {
      setHasil(HASIL_KOSONG);
      return;
    }
    let batal = false;
    setHasil(HASIL_MEMUAT);
    void ambil().then((h) => {
      if (!batal) setHasil(h);
    });
    return () => {
      batal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunciEfek]);
  return hasil;
}

/** Hook foto bukti: satu jalur baca untuk semua permukaan. */
export function useFotoBuktiServer(
  fotoId: string | null | undefined,
): HasilFotoServer {
  return useFotoServer(
    fotoId ? () => ambilFotoBuktiServer(fotoId) : null,
    fotoId ?? null,
  );
}

/** Hook lampiran bukti izin/banding: satu jalur baca bersama. */
export function useFotoLampiranServer(
  kunci: string | null | undefined,
): HasilFotoServer {
  return useFotoServer(
    kunci ? () => ambilFotoLampiranServer(kunci) : null,
    kunci ?? null,
  );
}
