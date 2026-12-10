import { headerOtorisasi } from "./auth-klien";
/* Nama sekolah/yayasan sebagai SETELAN aplikasi — bukan lagi teks
   tertanam di kode. Sumber nilai: tabel `pengaturan` Turso lewat
   gateway /api/db/nama-sekolah (GET publik + POST simpan dari admin).
   Di perangkat, nilai dicerminkan ke localStorage agar header tampil
   seketika, dan perubahan disiarkan lewat event
   EVT_NAMA_SEKOLAH_BERUBAH (+ event "storage" antar-tab dan fokus
   jendela) supaya permukaan yang sedang terbuka ikut berubah tanpa
   reload paksa — pola yang sama dengan lib/profil-akun.

   Nilai bawaan = nama yang selama ini tampil, dipakai bila server
   belum terhubung atau setelan belum pernah disimpan.
   Berkas ini TANPA impor React agar aman dipakai route server;
   hook React-nya tinggal di komponen NamaSekolah. */

export const NAMA_SEKOLAH_BAWAAN = "YPP Iqomatur Risalah";
export const PANJANG_MAKS_NAMA_SEKOLAH = 60;
export const KUNCI_CERMIN_NAMA_SEKOLAH = "presensi-v2:nama-sekolah";
export const EVT_NAMA_SEKOLAH_BERUBAH = "presensi-v2:nama-sekolah-berubah";

/** Validasi nama untuk formulir admin & gateway.
    Mengembalikan pesan galat, atau null bila sah. */
export function validasiNamaSekolah(nama: unknown): string | null {
  if (typeof nama !== "string") return "Nama wajib diisi.";
  const bersih = nama.trim();
  if (!bersih) return "Nama sekolah / yayasan tidak boleh kosong.";
  if (bersih.length > PANJANG_MAKS_NAMA_SEKOLAH) {
    return `Nama terlalu panjang (maksimal ${PANJANG_MAKS_NAMA_SEKOLAH} karakter).`;
  }
  return null;
}

/** Urai nilai tersimpan (JSON {nama} atau string polos) menjadi nama.
    Nilai rusak/kosong → nilai bawaan. */
export function uraiNamaSekolah(data: unknown): string {
  let kandidat: unknown = data;
  if (typeof data === "string") {
    try {
      kandidat = JSON.parse(data);
    } catch {
      /* String polos (bukan JSON) diterima sebagai nama warisan;
         string yang tampak seperti JSON tetapi rusak → tak sah. */
      kandidat = data.trim().startsWith("{") ? null : data;
    }
  }
  const mentah =
    typeof kandidat === "string"
      ? kandidat
      : kandidat && typeof kandidat === "object"
        ? (kandidat as { nama?: unknown }).nama
        : undefined;
  if (typeof mentah === "string" && mentah.trim()) {
    return mentah.trim().slice(0, PANJANG_MAKS_NAMA_SEKOLAH);
  }
  return NAMA_SEKOLAH_BAWAAN;
}

/** Baca cermin perangkat secara sinkron (bawaan bila belum ada). */
export function bacaNamaSekolahCermin(): string {
  if (typeof window === "undefined") return NAMA_SEKOLAH_BAWAAN;
  try {
    const mentah = window.localStorage.getItem(KUNCI_CERMIN_NAMA_SEKOLAH);
    if (mentah && mentah.trim()) {
      return mentah.trim().slice(0, PANJANG_MAKS_NAMA_SEKOLAH);
    }
  } catch {
    /* abaikan */
  }
  return NAMA_SEKOLAH_BAWAAN;
}

/** Tulis cermin perangkat + siarkan perubahan ke permukaan terbuka. */
export function tulisNamaSekolahCermin(nama: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_CERMIN_NAMA_SEKOLAH, nama);
  } catch {
    /* abaikan */
  }
  try {
    window.dispatchEvent(new Event(EVT_NAMA_SEKOLAH_BERUBAH));
  } catch {
    /* abaikan */
  }
}

interface BalasanNama {
  nama?: unknown;
  ok?: unknown;
  pesan?: unknown;
}

/** Ambil nama dari server (GET publik gateway). Bila server memberi
    nama yang berbeda dari cermin, cermin diperbarui & disiarkan.
    Mengembalikan nama terbaik yang diketahui (cermin bila server
    tidak terjangkau). */
export async function ambilNamaSekolahPublik(): Promise<string> {
  try {
    const r = await fetch("/api/db/nama-sekolah", { cache: "no-store", headers: { ...headerOtorisasi() } });
    if (r.ok) {
      const data = (await r.json()) as BalasanNama;
      const nama = uraiNamaSekolah(data.nama);
      if (nama !== bacaNamaSekolahCermin()) {
        tulisNamaSekolahCermin(nama);
      }
      return nama;
    }
  } catch {
    /* abaikan — cermin tetap sumber cepat */
  }
  return bacaNamaSekolahCermin();
}

/** Simpan nama baru lewat gateway (dipakai formulir admin).
    Sukses → cermin diperbarui & perubahan disiarkan.
    Gagal → melempar Error berpesan jelas untuk ditampilkan. */
export async function simpanNamaSekolahKeServer(nama: string): Promise<string> {
  const galat = validasiNamaSekolah(nama);
  if (galat) throw new Error(galat);
  let r: Response;
  try {
    r = await fetch("/api/db/nama-sekolah", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ nama: nama.trim() }),
    });
  } catch {
    throw new Error("Server tidak terjangkau. Periksa koneksi dan coba lagi.");
  }
  const data = (await r.json().catch(() => ({}))) as BalasanNama;
  if (!r.ok) {
    throw new Error(
      typeof data.pesan === "string" && data.pesan
        ? data.pesan
        : "Gagal menyimpan nama sekolah / yayasan."
    );
  }
  const tersimpan = uraiNamaSekolah(data.nama ?? nama);
  tulisNamaSekolahCermin(tersimpan);
  return tersimpan;
}
