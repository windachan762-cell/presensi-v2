/* Data paket & tipe status Turso — modul MURNI (tanpa impor server/klien)
   supaya aman dipakai route API (server) maupun halaman admin (klien).

   Angka batas paket mengikuti halaman harga resmi Turso (turso.tech/pricing)
   sebagaimana diterbitkan & diverifikasi ulang dari beberapa sumber pada
   Des 2026: Free 5 GB/500 jt baca/10 jt tulis per bulan, Developer 9 GB/
   2,5 M baca/25 jt tulis, Scaler 24 GB/100 M baca/100 jt tulis.
   Batas ini BUKAN hasil bacaan API akun — Platform API Turso (usage,
   langganan, tanggal reset pasti) hanya menerima Token Platform API,
   sedangkan token database (SQL) terverifikasi DITOLAK (HTTP 401).
   Karena itu UI menandai sumber angka ini secara jujur dan admin boleh
   mengganti paket/batasnya bila akunnya berbeda. */

export interface PaketTurso {
  id: string;
  nama: string;
  penyimpananBytes: number;
  barisDibaca: number;
  barisDitulis: number;
}

const GB = 1024 * 1024 * 1024;

export const PAKET_TURSO: PaketTurso[] = [
  { id: "free", nama: "Free (Gratis)", penyimpananBytes: 5 * GB, barisDibaca: 500_000_000, barisDitulis: 10_000_000 },
  { id: "developer", nama: "Developer", penyimpananBytes: 9 * GB, barisDibaca: 2_500_000_000, barisDitulis: 25_000_000 },
  { id: "scaler", nama: "Scaler", penyimpananBytes: 24 * GB, barisDibaca: 100_000_000_000, barisDitulis: 100_000_000 },
];

export const CATATAN_SUMBER_BATAS =
  "Batas paket mengikuti halaman harga resmi Turso (turso.tech/pricing). Baris dibaca/ditulis periode ini dan tanggal reset pasti hanya tersedia lewat Platform API Turso dengan Token Platform API — token database (SQL) yang terpasang saat ini terverifikasi ditolak Platform API (HTTP 401), jadi angka itu belum bisa ditampilkan.";

export interface StatusTabel {
  nama: string;
  baris: number;
}

export interface StatusTurso {
  terhubung: boolean;
  /** true bila env TURSO_* belum terpasang di server. */
  belumDikonfigurasi?: boolean;
  /** Pesan galat ringkas bila pemeriksaan gagal. */
  pesan?: string;
  namaDatabase?: string;
  wilayah?: string;
  host?: string;
  diperiksaPada: string;
  ukuranBytes?: number;
  versiSkema?: string | null;
  tabel?: StatusTabel[];
  totalBaris?: number;
  /** Agregat foto di database (jumlah & ukuran saja, tanpa isi foto). */
  foto?: {
    buktiJumlah: number;
    buktiUkuranBytes: number;
    /** ISO waktu foto bukti tertua yang masih tersimpan; null bila kosong. */
    buktiTertua: string | null;
    profilJumlah: number;
    profilUkuranBytes: number;
  };
  /** Platform API (usage baris baca/tulis & reset pasti) tidak dapat diakses token database. */
  platformApiTersedia: boolean;
  periode: {
    /** Label periode kalender berjalan, mis. "Desember 2026". */
    label: string;
    /** Perkiraan tanggal reset kuota (awal bulan berikutnya) — perkiraan, bukan dari API. */
    perkiraanReset: string;
  };
}

/** Format ukuran berkas gaya id-ID: 4096 -> "4,0 KB", 5 GB -> "5,00 GB". */
export function formatUkuran(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const satuan = ["KB", "MB", "GB", "TB"];
  let nilai = bytes / 1024;
  let i = 0;
  while (nilai >= 1024 && i < satuan.length - 1) {
    nilai /= 1024;
    i++;
  }
  return `${nilai.toLocaleString("id-ID", { maximumFractionDigits: 2 })} ${satuan[i]}`;
}

/** Format angka ringkas id-ID: 500000000 -> "500 jt", 2500000000 -> "2,5 M". */
export function formatAngkaRingkas(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (n >= 1_000) return `${(n / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`;
  return `${n}`;
}
