/* Sumber peta kartu lokasi sebagai SETELAN aplikasi — dipilih Admin
   Sekolah dari Pengaturan Admin → Peta Lokasi. Sumber nilai: tabel
   `pengaturan` Turso lewat gateway /api/db/sumber-peta (GET publik +
   POST simpan dari admin). Di perangkat, nilai dicerminkan ke
   localStorage agar kartu lokasi tampil seketika, dan perubahan
   disiarkan lewat event EVT_SUMBER_PETA_BERUBAH (+ event "storage"
   antar-tab dan fokus jendela) supaya permukaan yang sedang terbuka
   ikut berubah tanpa reload paksa — pola yang sama dengan
   lib/nama-sekolah.

   Dua provider, keduanya sematan tanpa kunci API:
   - "google": sematan Google Maps (maps.google.com?output=embed) —
     nilai bawaan pilihan user.
   - "osm": sematan OpenStreetMap yang selama ini dipakai.
   Bila sematan Google gagal dimuat, KartuLokasi jatuh sendiri ke OSM
   sebagai peta cadangan (logika itu di komponen, bukan di sini).

   Berkas ini TANPA impor React agar aman dipakai route server;
   hook React-nya tinggal di komponen SumberPeta. */

import { headerOtorisasi } from "./auth-klien";
import { urlPetaSematan, urlPetaSematanGoogle } from "./lokasi";

export type ProviderPeta = "google" | "osm";

export const PROVIDER_PETA_BAWAAN: ProviderPeta = "google";
export const KUNCI_CERMIN_SUMBER_PETA = "presensi-v2:sumber-peta";
export const EVT_SUMBER_PETA_BERUBAH = "presensi-v2:sumber-peta-berubah";

/** Nilai provider yang sah hanya "google" atau "osm". */
export function providerPetaSah(data: unknown): data is ProviderPeta {
  return data === "google" || data === "osm";
}

/** Urai nilai tersimpan (JSON {provider} atau string polos) menjadi
    provider. Nilai rusak/tidak dikenal → nilai bawaan. */
export function uraiProviderPeta(data: unknown): ProviderPeta {
  let kandidat: unknown = data;
  if (typeof data === "string") {
    try {
      kandidat = JSON.parse(data);
    } catch {
      kandidat = data;
    }
  }
  const mentah =
    typeof kandidat === "string"
      ? kandidat
      : kandidat && typeof kandidat === "object"
        ? (kandidat as { provider?: unknown }).provider
        : undefined;
  return providerPetaSah(mentah) ? mentah : PROVIDER_PETA_BAWAAN;
}

/** URL sematan peta untuk provider terpilih pada satu titik. */
export function urlSematanPeta(
  provider: ProviderPeta,
  lat: number,
  lng: number
): string {
  return provider === "google"
    ? urlPetaSematanGoogle(lat, lng)
    : urlPetaSematan(lat, lng);
}

/** Baca cermin perangkat secara sinkron (bawaan bila belum ada). */
export function bacaSumberPetaCermin(): ProviderPeta {
  if (typeof window === "undefined") return PROVIDER_PETA_BAWAAN;
  try {
    const mentah = window.localStorage.getItem(KUNCI_CERMIN_SUMBER_PETA);
    if (providerPetaSah(mentah)) return mentah;
  } catch {
    /* abaikan */
  }
  return PROVIDER_PETA_BAWAAN;
}

/** Tulis cermin perangkat + siarkan perubahan ke permukaan terbuka. */
export function tulisSumberPetaCermin(provider: ProviderPeta): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_CERMIN_SUMBER_PETA, provider);
  } catch {
    /* abaikan */
  }
  try {
    window.dispatchEvent(new Event(EVT_SUMBER_PETA_BERUBAH));
  } catch {
    /* abaikan */
  }
}

interface BalasanSumberPeta {
  provider?: unknown;
  ok?: unknown;
  pesan?: unknown;
}

/** Ambil provider dari server (GET publik gateway). Bila server
    memberi nilai yang berbeda dari cermin, cermin diperbarui &
    disiarkan. Mengembalikan nilai terbaik yang diketahui (cermin
    bila server tidak terjangkau). */
export async function ambilSumberPetaPublik(): Promise<ProviderPeta> {
  try {
    const r = await fetch("/api/db/sumber-peta", { cache: "no-store", headers: { ...headerOtorisasi() } });
    if (r.ok) {
      const data = (await r.json()) as BalasanSumberPeta;
      const provider = uraiProviderPeta(data.provider);
      if (provider !== bacaSumberPetaCermin()) {
        tulisSumberPetaCermin(provider);
      }
      return provider;
    }
  } catch {
    /* abaikan — cermin tetap sumber cepat */
  }
  return bacaSumberPetaCermin();
}

/** Simpan provider baru lewat gateway (dipakai formulir admin).
    Sukses → cermin diperbarui & perubahan disiarkan.
    Gagal → melempar Error berpesan jelas untuk ditampilkan. */
export async function simpanSumberPetaKeServer(
  provider: ProviderPeta
): Promise<ProviderPeta> {
  if (!providerPetaSah(provider)) {
    throw new Error("Sumber peta wajib 'google' atau 'osm'.");
  }
  let r: Response;
  try {
    r = await fetch("/api/db/sumber-peta", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ provider }),
    });
  } catch {
    throw new Error("Server tidak terjangkau. Periksa koneksi dan coba lagi.");
  }
  const data = (await r.json().catch(() => ({}))) as BalasanSumberPeta;
  if (!r.ok) {
    throw new Error(
      typeof data.pesan === "string" && data.pesan
        ? data.pesan
        : "Gagal menyimpan sumber peta."
    );
  }
  const tersimpan = uraiProviderPeta(data.provider ?? provider);
  tulisSumberPetaCermin(tersimpan);
  return tersimpan;
}
