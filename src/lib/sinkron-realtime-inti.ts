/* Logika murni mesin sinkron realtime praktis — keputusan domain
   mana yang ditarik ulang dan jeda backoff. Teruji di Node. */

export type PetaVersi = Record<string, number>;

/** Domain yang versinya di server berbeda dari yang dikenal klien
    dan tidak sedang punya dorongan lokal tertunda (anti-timpa:
    tulisan lokal yang belum terkirim tidak ditimpa tarikan;
    domain itu dicoba lagi putaran berikutnya sesudah dorongan
    selesai, lalu versi server yang menang). */
export function domainPerluTarik(
  versiServer: PetaVersi,
  versiDikenal: PetaVersi,
  domainTertunda: ReadonlySet<string>,
): string[] {
  const hasil: string[] = [];
  for (const [domain, versi] of Object.entries(versiServer)) {
    if (typeof versi !== "number") continue;
    if (versiDikenal[domain] === versi) continue;
    if (domainTertunda.has(domain)) continue;
    hasil.push(domain);
  }
  return hasil;
}

/** Jeda cek berikutnya: 10 detik normal; gagal beruntun menggandakan
    sampai 60 detik; 429 (terlalu banyak permintaan) minimal 60 detik. */
export function jedaCekBerikutnya(
  gagalBerturut: number,
  statusHttp?: number,
): number {
  if (statusHttp === 429) return 60_000;
  if (gagalBerturut <= 0) return 10_000;
  return Math.min(60_000, 10_000 * 2 ** gagalBerturut);
}
