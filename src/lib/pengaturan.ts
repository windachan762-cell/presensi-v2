/* Data contoh + penyimpanan perangkat untuk paket Pengaturan Guru
   (tahap frontend). Semua nilai di bawah ini contoh dari desain user;
   nanti diganti data akun asli dari backend. */

export const KUNCI_FOTO_PROFIL = "presensi-v2:foto-profil";
/* Basis kunci kontak; baca/tulis kontak kini PER AKUN lewat
   bacaKontakAkun/simpanKontakAkun di lib/profil-akun (kunci penuh
   "presensi-v2:kontak:<email-asli akun>") — jangan membaca kunci
   global ini langsung. */
export const KUNCI_KONTAK = "presensi-v2:kontak";
/* Kunci saklar 2FA GLOBAL lama — TIDAK lagi menentukan apa pun.
   Keadaan 2FA kini per akun di lib/totp; nilai kunci ini hanya dibaca
   totp (penyiapan2FABelumSelesai) untuk mengenali keadaan warisan
   "saklar menyala tanpa penyiapan selesai" pada tiga akun dummy
   dasar agar kartu Keamanan menampilkannya dengan jujur sebagai
   tidak aktif — ia tidak pernah menuntut kode saat login. */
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

/* bacaKontak/simpanKontak global lama DIHAPUS: kontak kini per akun
   (bacaKontakAkun/simpanKontakAkun di lib/profil-akun) agar akun baru
   tidak mewarisi nomor WA & alamat akun sebelumnya di peramban yang
   sama. KONTAK_BAWAAN di atas tetap menjadi bawaan milik pasangan
   pemilik↔guru bawaan saja. */

/* bacaStatus2FA/simpanStatus2FA global lama DIHAPUS: keadaan 2FA kini
   per akun (status2FAAkun/nonaktifkan2FAAkun di lib/totp) agar akun
   baru tidak mewarisi tuntutan kode 2FA dari saklar bersama. */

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
