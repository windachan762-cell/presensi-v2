/* Logika BERSAMA fitur Pedoman (Bantuan) — murni, tanpa DOM/server,
   dipakai klien, route gateway, dan uji logika.
   Satu berkas PDF per peran ('guru' | 'admin') disimpan di Turso:
   metadata di tabel `pedoman`, isi base64 dipecah ke `pedoman_chunk`
   karena satu permintaan/nilai yang terlalu besar tidak aman. */

export type PeranPedoman = "guru" | "admin";

export const DAFTAR_PERAN_PEDOMAN: PeranPedoman[] = ["guru", "admin"];

/** Batas ukuran berkas pedoman — sama seperti Jadwal PDF (15 MB). */
export const BATAS_PEDOMAN_BYTES = 15 * 1024 * 1024;

/** Panjang maksimum satu potongan base64 per permintaan unggah. */
export const UKURAN_CHUNK_PEDOMAN = 400_000;

export interface MetaPedoman {
  peran: PeranPedoman;
  namaFile: string;
  /** Ukuran berkas asli dalam byte. */
  ukuran: number;
  /** ISO waktu unggahan tuntas terakhir. */
  diubahPada: string;
  /** Jumlah chunk yang membentuk berkas; 0 = belum tuntas. */
  jumlahChunk: number;
  /** Id unggahan yang menuntaskan berkas ini (skema v4, audit S3);
      kosong pada berkas warisan sebelum v4. */
  unggahanId?: string;
}

/** Buat id unggahan pedoman baru (satu per proses unggah klien). */
export function buatIdUnggahanPedoman(): string {
  return `pd-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export function peranPedomanSah(nilai: unknown): nilai is PeranPedoman {
  return nilai === "guru" || nilai === "admin";
}

/**
 * Validasi berkas yang akan diunggah sebagai pedoman.
 * Mengembalikan pesan kesalahan (bahasa pengguna) atau null bila sah.
 */
export function validasiBerkasPedoman(berkas: {
  nama: string;
  tipe: string;
  ukuran: number;
}): string | null {
  const pdf =
    berkas.tipe === "application/pdf" ||
    berkas.nama.toLowerCase().endsWith(".pdf");
  if (!pdf) return "Berkas harus berformat PDF.";
  if (!Number.isFinite(berkas.ukuran) || berkas.ukuran <= 0) {
    return "Berkas kosong atau tidak terbaca.";
  }
  if (berkas.ukuran > BATAS_PEDOMAN_BYTES) {
    return "Ukuran file melebihi 15 MB.";
  }
  return null;
}

/** Pecah teks base64 menjadi potongan-potongan berurutan. */
export function pecahBase64(
  dataBase64: string,
  ukuranChunk: number = UKURAN_CHUNK_PEDOMAN
): string[] {
  const ukuran = Math.max(1, Math.floor(ukuranChunk));
  const potongan: string[] = [];
  for (let i = 0; i < dataBase64.length; i += ukuran) {
    potongan.push(dataBase64.slice(i, i + ukuran));
  }
  return potongan;
}

/** Rakit kembali potongan base64 (harus sudah terurut) menjadi utuh. */
export function rakitBase64(potongan: string[]): string {
  return potongan.join("");
}
