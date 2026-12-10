import { headerOtorisasi } from "./auth-klien";
/* Metode pembayaran honor sebagai SETELAN aplikasi — dipilih Admin
   Sekolah dari Honor & Penyesuaian → Metode Pembayaran. Sumber nilai:
   tabel `pengaturan` Turso lewat gateway /api/db/metode-pembayaran
   (GET publik + POST simpan dari admin), jadi pilihan admin berlaku
   untuk SEMUA perangkat guru, bukan hanya peramban admin. Di
   perangkat, nilai dicerminkan ke localStorage agar kartu total
   Honor tampil seketika, dan perubahan disiarkan lewat event
   EVT_METODE_PEMBAYARAN_BERUBAH (+ event "storage" antar-tab dan
   fokus jendela) supaya permukaan yang sedang terbuka ikut berubah
   tanpa reload paksa — pola yang sama dengan lib/sumber-peta.

   Dua keadaan:
   - "tunai": honor dibayarkan tunai — pil kartu total bertuliskan
     "Pembayaran Tunai", subteks "Dibayarkan tunai • …". Ini nilai
     BAWAAN (permintaan user 2026-12-10: tampilan diganti dari
     "Transfer Bank" menjadi "Pembayaran Tunai").
   - "transfer": pil "Transfer Bank", subteks "Ditransfer ke
     rekening terdaftar • …".
   Setelan ini HANYA mengubah tulisan metode — angka & logika honor
   tidak disentuh sama sekali.

   Berkas ini TANPA impor React agar aman dipakai route server;
   hook React-nya tinggal di komponen MetodePembayaran. */

export type MetodePembayaran = "transfer" | "tunai";

export const METODE_PEMBAYARAN_BAWAAN: MetodePembayaran = "tunai";
export const KUNCI_CERMIN_METODE_PEMBAYARAN =
  "presensi-v2:metode-pembayaran";
export const EVT_METODE_PEMBAYARAN_BERUBAH =
  "presensi-v2:metode-pembayaran-berubah";

/** Nilai metode yang sah hanya "transfer" atau "tunai". */
export function metodePembayaranSah(
  data: unknown,
): data is MetodePembayaran {
  return data === "transfer" || data === "tunai";
}

/** Urai nilai tersimpan (JSON {metode} atau string polos) menjadi
    metode. Nilai rusak/tidak dikenal → nilai bawaan. */
export function uraiMetodePembayaran(data: unknown): MetodePembayaran {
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
        ? (kandidat as { metode?: unknown }).metode
        : undefined;
  return metodePembayaranSah(mentah) ? mentah : METODE_PEMBAYARAN_BAWAAN;
}

/** Tulisan pil pada kartu total Honor guru. */
export function labelMetodePembayaran(metode: MetodePembayaran): string {
  return metode === "transfer" ? "Transfer Bank" : "Pembayaran Tunai";
}

/** Awalan subteks di bawah total pada kartu total Honor guru —
    sisa kalimat (ringkasan JP) menyusul persis seperti sebelumnya. */
export function subteksMetodePembayaran(metode: MetodePembayaran): string {
  return metode === "transfer"
    ? "Ditransfer ke rekening terdaftar"
    : "Dibayarkan tunai";
}

/** Baca cermin perangkat secara sinkron (bawaan bila belum ada). */
export function bacaMetodePembayaranCermin(): MetodePembayaran {
  if (typeof window === "undefined") return METODE_PEMBAYARAN_BAWAAN;
  try {
    const mentah = window.localStorage.getItem(
      KUNCI_CERMIN_METODE_PEMBAYARAN,
    );
    if (metodePembayaranSah(mentah)) return mentah;
  } catch {
    /* abaikan */
  }
  return METODE_PEMBAYARAN_BAWAAN;
}

/** Tulis cermin perangkat + siarkan perubahan ke permukaan terbuka. */
export function tulisMetodePembayaranCermin(
  metode: MetodePembayaran,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_CERMIN_METODE_PEMBAYARAN, metode);
  } catch {
    /* abaikan */
  }
  try {
    window.dispatchEvent(new Event(EVT_METODE_PEMBAYARAN_BERUBAH));
  } catch {
    /* abaikan */
  }
}

interface BalasanMetodePembayaran {
  metode?: unknown;
  ok?: unknown;
  pesan?: unknown;
}

/** Ambil metode dari server (GET publik gateway). Bila server
    memberi nilai yang berbeda dari cermin, cermin diperbarui &
    disiarkan. Mengembalikan nilai terbaik yang diketahui (cermin
    bila server tidak terjangkau). */
export async function ambilMetodePembayaranPublik(): Promise<MetodePembayaran> {
  try {
    const r = await fetch("/api/db/metode-pembayaran", {
      cache: "no-store",
    });
    if (r.ok) {
      const data = (await r.json()) as BalasanMetodePembayaran;
      const metode = uraiMetodePembayaran(data.metode);
      if (metode !== bacaMetodePembayaranCermin()) {
        tulisMetodePembayaranCermin(metode);
      }
      return metode;
    }
  } catch {
    /* abaikan — cermin tetap sumber cepat */
  }
  return bacaMetodePembayaranCermin();
}

/** Simpan metode baru lewat gateway (dipakai formulir admin).
    Sukses → cermin diperbarui & perubahan disiarkan.
    Gagal → melempar Error berpesan jelas untuk ditampilkan. */
export async function simpanMetodePembayaranKeServer(
  metode: MetodePembayaran,
): Promise<MetodePembayaran> {
  if (!metodePembayaranSah(metode)) {
    throw new Error("Metode pembayaran wajib 'tunai' atau 'transfer'.");
  }
  let r: Response;
  try {
    r = await fetch("/api/db/metode-pembayaran", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ metode }),
    });
  } catch {
    throw new Error(
      "Server tidak terjangkau. Periksa koneksi dan coba lagi.",
    );
  }
  const data = (await r.json().catch(() => ({}))) as BalasanMetodePembayaran;
  if (!r.ok) {
    throw new Error(
      typeof data.pesan === "string" && data.pesan
        ? data.pesan
        : "Gagal menyimpan metode pembayaran.",
    );
  }
  const tersimpan = uraiMetodePembayaran(data.metode ?? metode);
  tulisMetodePembayaranCermin(tersimpan);
  return tersimpan;
}
