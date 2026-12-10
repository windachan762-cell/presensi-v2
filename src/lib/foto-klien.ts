"use client";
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
  const ada = cacheFotoProfil.get(kunci);
  if (!paksaSegar && ada && Date.now() - ada.pada < UMUR_CACHE_FOTO_MS) {
    return ada.janji ?? ada.nilai;
  }
  const janji = (async (): Promise<string | null> => {
    try {
      const r = await fetch(`/api/db/foto/profil/${encodeURIComponent(kunci)}`, {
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
