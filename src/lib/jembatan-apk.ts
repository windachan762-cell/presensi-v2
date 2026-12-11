/* Jembatan APK Presensi (window.PresensiNative) — pembaca kecil
   tanpa ketergantungan, dipakai registrasi token FCM dan jalur
   keluar. Di peramban biasa jembatan tidak ada: semua fungsi
   mengembalikan null dengan diam, tanpa error. */

export interface JembatanPresensiNative {
  getToken?: () => unknown;
  getDeviceInfo?: () => unknown;
  /* Simpan berkas unduhan (APK v2.6+): mulai → potongan base64 →
     selesai/batal. Balasan string JSON {ok, pesan?, lokasi?, id?}. */
  saveFileBegin?: (namaBerkas: string, mime: string) => unknown;
  saveFileChunk?: (id: string, base64: string) => unknown;
  saveFileEnd?: (id: string, batal: boolean) => unknown;
  /* Kunci gestur native (APK v2.7+): true menonaktifkan
     pull-to-refresh + geser-tepi-kembali APK selama permukaan
     gambar/sentuh web aktif (kanvas TTD, penampil foto/PDF).
     Tanpa ini, usap menurun saat menggambar di paling atas
     halaman diambil alih APK menjadi refresh dan coretan hilang. */
  setGestureLock?: (kunci: boolean) => unknown;
}

function jembatan(): JembatanPresensiNative | null {
  if (typeof window === "undefined") return null;
  try {
    const j = (window as unknown as { PresensiNative?: unknown })
      .PresensiNative;
    if (j && (typeof j === "object" || typeof j === "function")) {
      return j as JembatanPresensiNative;
    }
  } catch {
    /* abaikan */
  }
  return null;
}

/** true bila halaman berjalan di dalam WebView APK Presensi. */
export function diDalamApkFcm(): boolean {
  return jembatan() !== null;
}

/** Jembatan mentah untuk jalur unduhan (lib/unduh-berkas). */
export function jembatanApk(): JembatanPresensiNative | null {
  return jembatan();
}

/* Penghitung kunci gestur: beberapa permukaan bisa mengunci
   bersamaan; APK hanya dibuka kuncinya saat penghitung nol. */
let jumlahKunciGestur = 0;

function terapkanKunciGestur(): void {
  const j = jembatan();
  if (!j || typeof j.setGestureLock !== "function") return;
  try {
    j.setGestureLock(jumlahKunciGestur > 0);
  } catch {
    /* APK lama tanpa metode ini: diam, perilaku lama */
  }
}

/**
 * Kunci gestur native APK (pull-to-refresh + geser-tepi-kembali)
 * selama permukaan gambar/sentuh web aktif. Kembalikan fungsi
 * pelepas; panggil saat permukaan ditutup/dilepas. Di peramban
 * biasa dan APK lama ini tidak melakukan apa-apa.
 */
export function kunciGesturApk(): () => void {
  jumlahKunciGestur += 1;
  terapkanKunciGestur();
  let dilepas = false;
  return () => {
    if (dilepas) return;
    dilepas = true;
    jumlahKunciGestur = Math.max(0, jumlahKunciGestur - 1);
    terapkanKunciGestur();
  };
}

/** Token registrasi FCM perangkat ini dari APK. Token bisa belum
    siap pada detik pertama aplikasi dibuka (Firebase masih
    mendaftar) — pemanggil mencoba lagi berkala. */
export function bacaTokenFcmApk(): string | null {
  const j = jembatan();
  if (!j || typeof j.getToken !== "function") return null;
  try {
    const t = j.getToken();
    return typeof t === "string" && t.trim().length >= 20 ? t.trim() : null;
  } catch {
    return null;
  }
}

/** Label perangkat ringkas dari getDeviceInfo APK (untuk daftar
    perangkat terdaftar di server); kosong bila tidak tersedia. */
export function labelPerangkatApk(): string {
  const j = jembatan();
  if (!j || typeof j.getDeviceInfo !== "function") return "";
  try {
    let data: unknown = j.getDeviceInfo();
    if (typeof data === "string") data = JSON.parse(data);
    if (!data || typeof data !== "object") return "";
    const o = data as Record<string, unknown>;
    const bagian = [o.namaPerangkat, o.model, o.versiAplikasi]
      .filter((v): v is string => typeof v === "string" && !!v.trim())
      .map((v) => v.trim());
    return bagian.join(" · ").slice(0, 200);
  } catch {
    return "";
  }
}
