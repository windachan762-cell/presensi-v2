/* Data contoh + penyimpanan perangkat untuk paket Pengaturan Guru
   (tahap frontend). Semua nilai di bawah ini contoh dari desain user;
   nanti diganti data akun asli dari backend. */

export const KUNCI_FOTO_PROFIL = "presensi-v2:foto-profil";
export const KUNCI_KONTAK = "presensi-v2:kontak";
export const KUNCI_2FA = "presensi-v2:2fa-aktif";
export const KUNCI_KODE_CADANGAN = "presensi-v2:kode-cadangan";
export const KUNCI_PENGAJUAN_SANDI = "presensi-v2:pengajuan-sandi";

export const KONTAK_BAWAAN = {
  wa: "+62 812-3456-7890",
  alamat:
    "Jl. Pondok Pesantren No. 14, Kel. Sukamaju, Kec. Cilodong, Kota Depok, Jawa Barat 16415",
};

export const KODE_CADANGAN_BAWAAN: string[] = [
  "8492-1042",
  "3910-5821",
  "5729-0418",
  "9104-7362",
  "2847-6193",
  "6381-9504",
  "4920-1837",
  "7513-4689",
];

export function bacaFotoProfil(): string | null {
  try {
    return window.localStorage.getItem(KUNCI_FOTO_PROFIL);
  } catch {
    return null;
  }
}

export function bacaKontak(): { wa: string; alamat: string } {
  try {
    const mentah = window.localStorage.getItem(KUNCI_KONTAK);
    if (mentah) {
      const data = JSON.parse(mentah) as Partial<typeof KONTAK_BAWAAN>;
      return {
        wa: typeof data.wa === "string" && data.wa ? data.wa : KONTAK_BAWAAN.wa,
        alamat:
          typeof data.alamat === "string" && data.alamat
            ? data.alamat
            : KONTAK_BAWAAN.alamat,
      };
    }
  } catch {
    /* abaikan */
  }
  return KONTAK_BAWAAN;
}

export function simpanKontak(wa: string, alamat: string) {
  try {
    window.localStorage.setItem(KUNCI_KONTAK, JSON.stringify({ wa, alamat }));
    // Siarkan perubahan profil (nama event sama dengan EVT_PROFIL_BERUBAH
    // di lib/profil-akun — ditulis literal agar tidak ada impor melingkar).
    window.dispatchEvent(new Event("presensi-v2:profil-berubah"));
  } catch {
    /* abaikan */
  }
}

/* Status 2FA: bawaan aktif; hanya berubah lewat saklar + modal sandi. */
export function bacaStatus2FA(): boolean {
  try {
    return window.localStorage.getItem(KUNCI_2FA) !== "nonaktif";
  } catch {
    return true;
  }
}

export function simpanStatus2FA(aktif: boolean) {
  try {
    window.localStorage.setItem(KUNCI_2FA, aktif ? "aktif" : "nonaktif");
  } catch {
    /* abaikan */
  }
}

export function bacaKodeCadangan(): string[] {
  try {
    const mentah = window.localStorage.getItem(KUNCI_KODE_CADANGAN);
    if (mentah) {
      const data = JSON.parse(mentah) as unknown;
      if (
        Array.isArray(data) &&
        data.length === 8 &&
        data.every((k) => typeof k === "string")
      ) {
        return data as string[];
      }
    }
  } catch {
    /* abaikan */
  }
  return KODE_CADANGAN_BAWAAN;
}

export function simpanKodeCadangan(kode: string[]) {
  try {
    window.localStorage.setItem(KUNCI_KODE_CADANGAN, JSON.stringify(kode));
  } catch {
    /* abaikan */
  }
}

/* Satu segmen kode: 4 digit, digit pertama tidak nol supaya format
   selalu ####-#### yang rapi. */
function segmenKode(): string {
  const pertama = 1 + Math.floor(Math.random() * 9);
  const sisa = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0");
  return `${pertama}${sisa}`;
}

export function buatKodeCadanganBaru(): string[] {
  return Array.from({ length: 8 }, () => `${segmenKode()}-${segmenKode()}`);
}
