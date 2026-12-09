/* Penanda "DATA SUDAH DIKOSONGKAN" — perbaikan laporan user
   2026-12-10: sesudah Reset Total, "data bawaan web masih ada, gak
   kosong". Akar masalahnya: reset K1 sudah membersihkan SERVER dan
   kunci lokal, tetapi banyak pembaca lokal mengembalikan KONSTANTA
   BAWAAN (benih/contoh) bila store-nya kosong — halaman pun
   menampilkan lagi jadwal contoh, libur contoh, daftar guru contoh,
   dsb. seolah tidak terhapus.

   Penanda ini adalah keadaan bersama yang sah: disimpan di tabel
   `pengaturan` Turso (kunci "data-dikosongkan", diatur endpoint
   reset gateway saat cakupan "total") dan dicerminkan ke
   localStorage perangkat. SEMUA pembaca yang punya fallback
   benih/contoh wajib memeriksanya: penanda ada + store kosong →
   kembalikan KOSONG, bukan konstanta bawaan. Begitu data asli
   pertama dibuat, store tidak lagi kosong dan tampil normal —
   fallback memang hanya bekerja saat kosong, jadi tidak ada
   pencampuran benih + asli.

   Pola mengikuti lib/nama-sekolah: ambil server + cermin lokal +
   siaran perubahan (event jendela + "storage" antar-tab).
   Berkas ini TANPA impor React agar aman dipakai di mana pun. */

export const KUNCI_PENANDA_DIKOSONGKAN = "data-dikosongkan";
export const KUNCI_CERMIN_DIKOSONGKAN = "presensi-v2:data-dikosongkan";
export const EVT_DATA_DIKOSONGKAN = "presensi-v2:data-dikosongkan-berubah";

/** Urai nilai penanda (JSON {pada} atau string ISO polos) menjadi
    stempel ISO, atau null bila tidak ada/rusak. Murni — bisa diuji. */
export function uraiPenandaDikosongkan(data: unknown): string | null {
  let kandidat: unknown = data;
  if (typeof data === "string") {
    const bersih = data.trim();
    if (!bersih) return null;
    if (bersih.startsWith("{")) {
      try {
        kandidat = JSON.parse(bersih);
      } catch {
        return null;
      }
    } else {
      kandidat = bersih;
    }
  }
  const mentah =
    typeof kandidat === "string"
      ? kandidat
      : kandidat && typeof kandidat === "object"
        ? (kandidat as { pada?: unknown }).pada
        : undefined;
  if (typeof mentah === "string" && mentah.trim()) {
    const t = Date.parse(mentah);
    if (!Number.isNaN(t)) return new Date(t).toISOString();
  }
  return null;
}

/** Baca cermin perangkat secara sinkron (null bila belum ditandai). */
export function bacaPenandaDikosongkanCermin(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return uraiPenandaDikosongkan(
      window.localStorage.getItem(KUNCI_CERMIN_DIKOSONGKAN),
    );
  } catch {
    return null;
  }
}

/** true bila data aplikasi sudah pernah dikosongkan (Reset Total)
    dan belum ada keadaan yang membatalkannya. Inilah pemeriksaan
    yang dipakai semua pembaca ber-fallback benih/contoh. */
export function dataSudahDikosongkan(): boolean {
  return bacaPenandaDikosongkanCermin() !== null;
}

function siarkanPenandaDikosongkan() {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(EVT_DATA_DIKOSONGKAN));
  } catch {
    /* abaikan */
  }
}

/** Tulis/hapus cermin perangkat + siarkan perubahan. */
export function tulisPenandaDikosongkanCermin(pada: string | null): void {
  if (typeof window === "undefined") return;
  const lama = bacaPenandaDikosongkanCermin();
  try {
    if (pada) {
      window.localStorage.setItem(KUNCI_CERMIN_DIKOSONGKAN, pada);
    } else {
      window.localStorage.removeItem(KUNCI_CERMIN_DIKOSONGKAN);
    }
  } catch {
    /* abaikan */
  }
  if (lama !== pada) siarkanPenandaDikosongkan();
}

interface BalasanPenanda {
  pada?: unknown;
  ok?: unknown;
}

/** Ambil penanda dari server (GET publik gateway) dan samakan
    cermin perangkat. Mengembalikan stempel ISO atau null.
    Kegagalan jaringan → cermin tetap jadi sumber (dikembalikan
    apa adanya). */
export async function ambilPenandaDikosongkan(): Promise<string | null> {
  try {
    const r = await fetch("/api/db/data-dikosongkan", { cache: "no-store" });
    if (r.ok) {
      const data = (await r.json()) as BalasanPenanda;
      const pada = uraiPenandaDikosongkan(data.pada ?? null);
      tulisPenandaDikosongkanCermin(pada);
      return pada;
    }
  } catch {
    /* abaikan — cermin tetap sumber cepat */
  }
  return bacaPenandaDikosongkanCermin();
}
