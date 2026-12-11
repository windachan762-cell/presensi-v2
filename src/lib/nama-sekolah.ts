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

/* Identitas kop dokumen (slip gaji): nama sekolah di atas adalah
   baris utama kop; nama yayasan & alamat kop adalah setelan admin
   yang sama (satu baris pengaturan "nama-sekolah", JSON
   {nama, yayasan, alamat}) agar kop slip tidak tertanam di kode.
   Bawaan mengikuti dokumen jadwal sekolah; admin dapat mengubahnya
   di Pengaturan Admin → Logo & Nama Sekolah. */
export const NAMA_YAYASAN_BAWAAN = "Yayasan Iqomatur Risalah";
export const ALAMAT_KOP_BAWAAN = "Pekauman, Grujugan, Bondowoso";
export const PANJANG_MAKS_NAMA_YAYASAN = 80;
export const PANJANG_MAKS_ALAMAT_KOP = 140;
export const KUNCI_CERMIN_KOP_SEKOLAH = "presensi-v2:kop-sekolah";

export interface IdentitasKopSekolah {
  /** Baris utama kop (nama sekolah dari setelan nama-sekolah). */
  nama: string;
  /** Baris yayasan di atas nama sekolah; "" = baris disembunyikan. */
  yayasan: string;
  /** Baris alamat kop; "" = baris disembunyikan. */
  alamat: string;
}

export function validasiNamaYayasan(nama: unknown): string | null {
  if (nama == null) return null;
  if (typeof nama !== "string") return "Nama yayasan tidak sah.";
  if (nama.trim().length > PANJANG_MAKS_NAMA_YAYASAN) {
    return `Nama yayasan terlalu panjang (maksimal ${PANJANG_MAKS_NAMA_YAYASAN} karakter).`;
  }
  return null;
}

export function validasiAlamatKop(alamat: unknown): string | null {
  if (alamat == null) return null;
  if (typeof alamat !== "string") return "Alamat kop tidak sah.";
  if (alamat.trim().length > PANJANG_MAKS_ALAMAT_KOP) {
    return `Alamat kop terlalu panjang (maksimal ${PANJANG_MAKS_ALAMAT_KOP} karakter).`;
  }
  return null;
}

/** Urai identitas kop dari nilai tersimpan/balasan server. Nilai lama
    yang hanya memuat {nama} dilengkapi bawaan yayasan & alamat;
    string kosong yang memang disimpan admin dihormati (baris kop
    disembunyikan), bukan diganti bawaan. */
export function uraiKopSekolah(data: unknown): IdentitasKopSekolah {
  let kandidat: unknown = data;
  if (typeof data === "string") {
    try {
      kandidat = JSON.parse(data);
    } catch {
      kandidat = data.trim().startsWith("{") ? null : data;
    }
  }
  const obj =
    kandidat && typeof kandidat === "object"
      ? (kandidat as { nama?: unknown; yayasan?: unknown; alamat?: unknown })
      : null;
  const teks = (v: unknown, maks: number, bawaan: string): string =>
    typeof v === "string" ? v.trim().slice(0, maks) : bawaan;
  return {
    nama: uraiNamaSekolah(obj ?? kandidat),
    yayasan: teks(obj?.yayasan, PANJANG_MAKS_NAMA_YAYASAN, NAMA_YAYASAN_BAWAAN),
    alamat: teks(obj?.alamat, PANJANG_MAKS_ALAMAT_KOP, ALAMAT_KOP_BAWAAN),
  };
}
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

/** Baca identitas kop dari cermin perangkat (bawaan bila belum ada).
    Nama utama selalu mengikuti cermin nama-sekolah yang sama. */
export function bacaKopSekolahCermin(): IdentitasKopSekolah {
  const nama = bacaNamaSekolahCermin();
  if (typeof window === "undefined") {
    return { nama, yayasan: NAMA_YAYASAN_BAWAAN, alamat: ALAMAT_KOP_BAWAAN };
  }
  try {
    const mentah = window.localStorage.getItem(KUNCI_CERMIN_KOP_SEKOLAH);
    if (mentah) return { ...uraiKopSekolah(mentah), nama };
  } catch {
    /* abaikan */
  }
  return { nama, yayasan: NAMA_YAYASAN_BAWAAN, alamat: ALAMAT_KOP_BAWAAN };
}

/** Tulis cermin identitas kop + cermin nama + siarkan perubahan. */
export function tulisKopSekolahCermin(kop: IdentitasKopSekolah): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KUNCI_CERMIN_KOP_SEKOLAH, JSON.stringify(kop));
    } catch {
      /* abaikan */
    }
  }
  tulisNamaSekolahCermin(kop.nama);
}

interface BalasanNama {
  nama?: unknown;
  yayasan?: unknown;
  alamat?: unknown;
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
      const kop = uraiKopSekolah(data);
      const cermin = bacaKopSekolahCermin();
      if (
        kop.nama !== cermin.nama ||
        kop.yayasan !== cermin.yayasan ||
        kop.alamat !== cermin.alamat
      ) {
        tulisKopSekolahCermin(kop);
      }
      return kop.nama;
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

/** Ambil identitas kop lengkap dari server (GET publik yang sama);
    cermin diperbarui bila berbeda. */
export async function ambilKopSekolahPublik(): Promise<IdentitasKopSekolah> {
  try {
    const r = await fetch("/api/db/nama-sekolah", {
      cache: "no-store",
      headers: { ...headerOtorisasi() },
    });
    if (r.ok) {
      const kop = uraiKopSekolah((await r.json()) as BalasanNama);
      tulisKopSekolahCermin(kop);
      return kop;
    }
  } catch {
    /* abaikan — cermin tetap sumber cepat */
  }
  return bacaKopSekolahCermin();
}

/** Simpan identitas kop lengkap lewat gateway (formulir admin). */
export async function simpanKopSekolahKeServer(
  kop: IdentitasKopSekolah
): Promise<IdentitasKopSekolah> {
  const galat =
    validasiNamaSekolah(kop.nama) ??
    validasiNamaYayasan(kop.yayasan) ??
    validasiAlamatKop(kop.alamat);
  if (galat) throw new Error(galat);
  let r: Response;
  try {
    r = await fetch("/api/db/nama-sekolah", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({
        nama: kop.nama.trim(),
        yayasan: kop.yayasan.trim(),
        alamat: kop.alamat.trim(),
      }),
    });
  } catch {
    throw new Error("Server tidak terjangkau. Periksa koneksi dan coba lagi.");
  }
  const data = (await r.json().catch(() => ({}))) as BalasanNama;
  if (!r.ok) {
    throw new Error(
      typeof data.pesan === "string" && data.pesan
        ? data.pesan
        : "Gagal menyimpan identitas kop sekolah."
    );
  }
  const tersimpan = uraiKopSekolah({
    nama: data.nama ?? kop.nama,
    yayasan: data.yayasan ?? kop.yayasan,
    alamat: data.alamat ?? kop.alamat,
  });
  tulisKopSekolahCermin(tersimpan);
  return tersimpan;
}
