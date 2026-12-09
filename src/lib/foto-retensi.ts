/* Logika MURNI retensi foto bukti — tanpa impor apa pun supaya bisa
   diuji langsung (Node) dan dipakai route server.
   Aturan user: foto bukti otomatis dihapus setelah 60 hari; foto
   profil TIDAK PERNAH dihapus oleh logika ini (tabel terpisah). */

export const BATAS_HARI_FOTO_BUKTI = 60;

const MS_PER_HARI = 24 * 60 * 60 * 1000;

/**
 * Batas waktu penghapusan: foto bukti KEDALUWARSA bila dibuat LEBIH
 * dari 60 hari sebelum `sekarang` (tepat 60 hari masih dipertahankan).
 */
export function fotoBuktiKedaluwarsa(dibuatPadaIso: string, sekarang: Date): boolean {
  const dibuat = Date.parse(dibuatPadaIso);
  if (!Number.isFinite(dibuat)) return false;
  return sekarang.getTime() - dibuat > BATAS_HARI_FOTO_BUKTI * MS_PER_HARI;
}

/** Nilai batas ISO untuk kueri SQL: hapus bila dibuat_pada < batas ini. */
export function batasIsoFotoBukti(sekarang: Date): string {
  return new Date(sekarang.getTime() - BATAS_HARI_FOTO_BUKTI * MS_PER_HARI).toISOString();
}
