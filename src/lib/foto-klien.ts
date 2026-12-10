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

/** Unggah foto profil ke server (fire-and-forget dari simpan profil). */
export async function unggahFotoProfil(email: string, dataUrl: string): Promise<boolean> {
  try {
    const r = await fetch("/api/db/foto/profil", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ email, dataUrl }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** Ambil foto profil versi server sebagai data URL; null bila belum ada. */
export async function ambilFotoProfilServer(email: string): Promise<string | null> {
  try {
    const r = await fetch(`/api/db/foto/profil/${encodeURIComponent(email)}`, {
      cache: "no-store",
    });
    if (!r.ok) return null;
    /* Server menjawab 200 JSON { ada: false } bila akun belum punya
       foto — itu bukan gambar, perlakukan sebagai "belum ada". */
    if ((r.headers.get("content-type") ?? "").includes("application/json")) {
      return null;
    }
    const blob = await r.blob();
    return await new Promise<string | null>((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(typeof fr.result === "string" ? fr.result : null);
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
