import { headerOtorisasi } from "./auth-klien";
/* Kontak Bantuan WhatsApp sebagai SETELAN aplikasi (audit R15) —
   menggantikan nomor contoh 6281234567890 yang tertanam di halaman
   Bantuan guru. Sumber nilai: tabel `pengaturan` Turso lewat gateway
   /api/db/kontak-bantuan (GET publik + POST simpan dari admin).
   Di perangkat, nilai dicerminkan ke localStorage agar halaman
   Bantuan tampil seketika, dan perubahan disiarkan lewat event —
   pola yang sama dengan lib/nama-sekolah & lib/sumber-peta.

   Nilai berupa nomor WhatsApp format internasional TANPA tanda +,
   spasi, atau strip (mis. "6281234567890") — langsung dipakai sebagai
   https://wa.me/<nomor>. Kosong = belum diatur admin: tombol
   WhatsApp di Bantuan guru TIDAK ditampilkan sama sekali.

   Berkas ini TANPA impor React agar aman dipakai route server. */

export const KUNCI_CERMIN_KONTAK_BANTUAN = "presensi-v2:kontak-bantuan";
export const EVT_KONTAK_BANTUAN_BERUBAH = "presensi-v2:kontak-bantuan-berubah";

/** Hasil validasi & normalisasi nomor kontak bantuan. */
export type HasilValidasiKontak =
  | { ok: true; nomor: string }
  | { ok: false; pesan: string };

/**
 * Normalisasi + validasi nomor WhatsApp untuk formulir admin &
 * gateway. Menerima ketikan manusiawi (spasi, strip, tanda +, awalan
 * 08…) dan mengembalikan bentuk wa.me ("628…"). String kosong SAH —
 * artinya kontak dikosongkan. Mengembalikan pesan galat bila bentuk
 * nomor tidak masuk akal.
 */
export function validasiKontakBantuan(nilai: unknown): HasilValidasiKontak {
  if (nilai === null || nilai === undefined) {
    return { ok: true, nomor: "" };
  }
  if (typeof nilai !== "string") {
    return { ok: false, pesan: "Nomor WhatsApp wajib berupa teks." };
  }
  let nomor = nilai.replace(/[\s().-]/g, "");
  if (nomor.startsWith("+")) nomor = nomor.slice(1);
  if (!nomor) return { ok: true, nomor: "" };
  if (!/^\d+$/.test(nomor)) {
    return { ok: false, pesan: "Nomor WhatsApp hanya boleh berisi angka." };
  }
  // Awalan lokal 08… → internasional 628…
  if (nomor.startsWith("0")) nomor = "62" + nomor.slice(1);
  if (!nomor.startsWith("62")) {
    return {
      ok: false,
      pesan: "Nomor WhatsApp wajib nomor Indonesia (awalan 08… atau 628…).",
    };
  }
  if (nomor.length < 10 || nomor.length > 15) {
    return {
      ok: false,
      pesan: "Panjang nomor WhatsApp tidak wajar (10–15 digit termasuk kode negara).",
    };
  }
  return { ok: true, nomor };
}

/** Urai nilai tersimpan (JSON {nomor} atau string polos) menjadi
    nomor bersih; nilai rusak → kosong. */
export function uraiKontakBantuan(data: unknown): string {
  let kandidat: unknown = data;
  if (typeof data === "string") {
    try {
      kandidat = JSON.parse(data);
    } catch {
      kandidat = data.trim().startsWith("{") ? null : data;
    }
  }
  const mentah =
    typeof kandidat === "string"
      ? kandidat
      : kandidat && typeof kandidat === "object"
        ? (kandidat as { nomor?: unknown }).nomor
        : undefined;
  if (typeof mentah !== "string") return "";
  const hasil = validasiKontakBantuan(mentah);
  return hasil.ok ? hasil.nomor : "";
}

/** Baca cermin perangkat secara sinkron (kosong bila belum ada). */
export function bacaKontakBantuanCermin(): string {
  if (typeof window === "undefined") return "";
  try {
    const mentah = window.localStorage.getItem(KUNCI_CERMIN_KONTAK_BANTUAN);
    if (mentah && mentah.trim()) return uraiKontakBantuan(mentah);
  } catch {
    /* abaikan */
  }
  return "";
}

/** Tulis cermin perangkat + siarkan perubahan ke permukaan terbuka. */
export function tulisKontakBantuanCermin(nomor: string): void {
  if (typeof window === "undefined") return;
  try {
    if (nomor) {
      window.localStorage.setItem(KUNCI_CERMIN_KONTAK_BANTUAN, nomor);
    } else {
      window.localStorage.removeItem(KUNCI_CERMIN_KONTAK_BANTUAN);
    }
  } catch {
    /* abaikan */
  }
  try {
    window.dispatchEvent(new Event(EVT_KONTAK_BANTUAN_BERUBAH));
  } catch {
    /* abaikan */
  }
}

interface BalasanKontak {
  nomor?: unknown;
  ok?: unknown;
  pesan?: unknown;
}

/** Ambil nomor dari server (GET publik gateway). Bila berbeda dari
    cermin, cermin diperbarui & disiarkan. Mengembalikan nomor
    terbaik yang diketahui (cermin bila server tidak terjangkau). */
export async function ambilKontakBantuanPublik(): Promise<string> {
  try {
    const r = await fetch("/api/db/kontak-bantuan", { cache: "no-store", headers: { ...headerOtorisasi() } });
    if (r.ok) {
      const data = (await r.json()) as BalasanKontak;
      const nomor = uraiKontakBantuan(data.nomor);
      if (nomor !== bacaKontakBantuanCermin()) {
        tulisKontakBantuanCermin(nomor);
      }
      return nomor;
    }
  } catch {
    /* abaikan — cermin tetap sumber cepat */
  }
  return bacaKontakBantuanCermin();
}

/** Simpan nomor baru lewat gateway (dipakai formulir admin).
    Sukses → cermin diperbarui & perubahan disiarkan.
    Gagal → melempar Error berpesan jelas untuk ditampilkan. */
export async function simpanKontakBantuanKeServer(nomor: string): Promise<string> {
  const hasil = validasiKontakBantuan(nomor);
  if (!hasil.ok) throw new Error(hasil.pesan);
  let r: Response;
  try {
    r = await fetch("/api/db/kontak-bantuan", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ nomor: hasil.nomor }),
    });
  } catch {
    throw new Error("Server tidak terjangkau. Periksa koneksi dan coba lagi.");
  }
  const data = (await r.json().catch(() => ({}))) as BalasanKontak;
  if (!r.ok) {
    throw new Error(
      typeof data.pesan === "string" && data.pesan
        ? data.pesan
        : "Gagal menyimpan kontak bantuan."
    );
  }
  const tersimpan = uraiKontakBantuan(data.nomor ?? hasil.nomor);
  tulisKontakBantuanCermin(tersimpan);
  return tersimpan;
}
