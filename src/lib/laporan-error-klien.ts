/* Pengirim laporan error klien + penanganan chunk basi sesudah
   deploy. Laporan dikirim ke endpoint server terbatas agar
   exception persis dari HP pengguna tertangkap untuk diagnosis —
   tanpa token/sandi/data pribadi (server menyaring lagi).
   Kegagalan mengirim TIDAK PERNAH menimbulkan error baru. */

const KUNCI_MUAT_ULANG_CHUNK = "presensi-v2:muat-ulang-chunk";
const JENDELA_ANTI_LOOP_MS = 60_000;

/** Apakah error ini gagal-muat-chunk (chunk basi sesudah deploy /
    jaringan putus saat mengambil chunk)? Bentuk webpack/Next 14:
    nama ChunkLoadError, pesan "Loading chunk N failed",
    "Failed to fetch dynamically imported module", CSS chunk. */
export function apakahGalatChunk(error: unknown): boolean {
  if (!error) return false;
  const e = error as { name?: unknown; message?: unknown };
  const nama = typeof e.name === "string" ? e.name : "";
  const pesan = typeof e.message === "string" ? e.message : String(error);
  return (
    nama === "ChunkLoadError" ||
    /loading chunk [\w-]+ failed/i.test(pesan) ||
    /failed to fetch dynamically imported module/i.test(pesan) ||
    /error loading dynamically imported module/i.test(pesan) ||
    /importing a module script failed/i.test(pesan) ||
    /loading css chunk/i.test(pesan) ||
    /chunkloaderror/i.test(pesan)
  );
}

/** Muat ulang halaman SEKALI untuk chunk basi; penanda
    sessionStorage mencegah loop (bila sesudah muat ulang chunk
    masih gagal, error boundary yang tampil, bukan reload terus).
    Mengembalikan true bila muat ulang dilakukan. */
export function muatUlangSekaliUntukChunk(): boolean {
  // Luring: chunk gagal karena jaringan, muat ulang hanya
  // menghancurkan halaman yang masih hidup.
  try {
    if (typeof navigator !== "undefined" && !navigator.onLine) return false;
  } catch {
    /* abaikan */
  }
  try {
    const terakhir = Number(
      window.sessionStorage.getItem(KUNCI_MUAT_ULANG_CHUNK) ?? 0,
    );
    if (terakhir && Date.now() - terakhir < JENDELA_ANTI_LOOP_MS) {
      return false;
    }
    window.sessionStorage.setItem(KUNCI_MUAT_ULANG_CHUNK, String(Date.now()));
  } catch {
    // Tanpa sessionStorage anti-loop tidak bisa dijamin:
    // gagal-tertutup, biarkan error boundary manual yang tampil.
    return false;
  }
  try {
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/** Kirim laporan error ke server (best-effort, senyap). */
export function laporkanErrorKlien(error: unknown): void {
  try {
    const e = (error ?? {}) as {
      message?: unknown;
      stack?: unknown;
      digest?: unknown;
      name?: unknown;
    };
    const pesan =
      typeof e.message === "string" && e.message
        ? e.message
        : typeof e.name === "string" && e.name
          ? e.name
          : String(error ?? "Error tidak dikenal");
    const badan = JSON.stringify({
      pesan: pesan.slice(0, 500),
      stack: typeof e.stack === "string" ? e.stack.slice(0, 2000) : "",
      digest: typeof e.digest === "string" ? e.digest.slice(0, 100) : "",
      halaman:
        typeof window !== "undefined" ? window.location.pathname : "",
    });
    // keepalive agar laporan tetap terkirim walau halaman segera
    // dimuat ulang (jalur chunk basi).
    void fetch("/api/db/laporan-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: badan,
      keepalive: true,
      cache: "no-store",
    }).catch(() => {
      /* senyap — laporan gagal tidak boleh jadi error baru */
    });
  } catch {
    /* senyap */
  }
}
