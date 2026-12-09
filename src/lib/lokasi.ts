/**
 * LOKASI PRESENSI — Presensi V2 (tahap frontend).
 *
 * Lokasi perangkat guru diambil realtime (watchPosition) saat mengisi
 * form presensi/piket dan disimpan menempel pada catatan sesi, agar
 * Admin Sekolah dapat memeriksanya saat verifikasi. Alamat diperoleh
 * dari reverse-geocode gratis BigDataCloud (tanpa kunci API); bila
 * gagal, cukup koordinat yang disimpan. Lokasi TIDAK pernah
 * menghalangi pengiriman presensi — bila izin ditolak / perangkat
 * tidak mendukung, sesi tersimpan dengan lokasi null dan ditampilkan
 * sebagai "Lokasi tidak tersedia".
 */

export interface LokasiPresensi {
  lat: number;
  lng: number;
  /** Akurasi GPS dalam meter (radius). */
  akurasi: number;
  /** Alamat hasil reverse-geocode; absen bila belum/tidak berhasil. */
  alamat?: string;
  /** Waktu titik lokasi ini diambil (ISO). */
  pada: string;
}

/** "-7.994430, 113.791550" — 6 desimal (±0,1 m) cukup untuk tampilan. */
export function teksKoordinat(lat: number, lng: number): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

/** Tautan peta eksternal untuk membuka titik lokasi. */
export function tautanPeta(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

/** URL sematan peta Google Maps (tanpa kunci API) dengan penanda.
    Jalur sematan umum maps.google.com?output=embed — gratis dan tidak
    memerlukan API key; sumber peta yang dipakai kartu lokasi dipilih
    admin lewat setelan `sumber-peta` (lib/sumber-peta). */
export function urlPetaSematanGoogle(lat: number, lng: number): string {
  return `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
}

/** URL sematan peta OpenStreetMap (tanpa kunci API) dengan penanda. */
export function urlPetaSematan(lat: number, lng: number): string {
  const dLng = 0.0026;
  const dLat = 0.0018;
  const bbox = `${lng - dLng},${lat - dLat},${lng + dLng},${lat + dLat}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
    bbox
  )}&layer=mapnik&marker=${encodeURIComponent(`${lat},${lng}`)}`;
}

interface JawabanGeocode {
  locality?: string;
  city?: string;
  principalSubdivision?: string;
  countryName?: string;
}

/**
 * Reverse-geocode gratis (BigDataCloud client API, bahasa Indonesia).
 * Mengembalikan alamat ringkas "Kelurahan, Kota/Kabupaten, Provinsi"
 * atau undefined bila layanan gagal — pemanggil cukup memakai
 * koordinat sebagai cadangan.
 */
export async function cariAlamat(
  lat: number,
  lng: number
): Promise<string | undefined> {
  try {
    const url =
      "https://api.bigdatacloud.net/data/reverse-geocode-client" +
      `?latitude=${encodeURIComponent(String(lat))}` +
      `&longitude=${encodeURIComponent(String(lng))}` +
      "&localityLanguage=id";
    const res = await fetch(url);
    if (!res.ok) return undefined;
    const j = (await res.json()) as JawabanGeocode;
    const bagian: string[] = [];
    for (const b of [j.locality, j.city, j.principalSubdivision]) {
      const t = (b ?? "").trim();
      if (t && !bagian.some((x) => x.toLowerCase() === t.toLowerCase())) {
        bagian.push(t);
      }
    }
    return bagian.length > 0 ? bagian.join(", ") : undefined;
  } catch {
    return undefined;
  }
}

/** Jarak dua titik koordinat (meter, haversine sederhana). */
export function jarakMeter(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
