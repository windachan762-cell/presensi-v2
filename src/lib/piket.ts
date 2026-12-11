import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
  inisialDariNama,
} from "./admin-data";
import { bacaJadwalGuru, slugGuru } from "./jadwal-guru";
import { dataSudahDikosongkan } from "./data-dikosongkan";
import { profilGuruLogin } from "./dummy";
import { urutAbjadNama } from "./nama-gelar";
import {
  dorongKeServer,
  dorongKeServerTunggu,
  tarikDariServerSekali,
} from "./sinkron-server";

/* Data contoh terstruktur untuk Form Piket (tahap frontend).
   Logika pintar tahap ini berjalan di perangkat (localStorage):
   - Daftar jadwal yang tampil hanya berisi JP yang BELUM diisi siapa pun:
     sesi yang sudah diisi guru bersangkutan sendiri tidak ditampilkan,
     sesi yang sudah diklaim guru piket lain tampil nonaktif.
   - Klaim yang dikirim dari perangkat ini disimpan di localStorage dan
     sesi itu tidak akan pernah bisa dipilih ulang di perangkat ini.
   Nanti diganti data + klaim dari backend asli. */

export interface GuruPiket {
  id: string;
  nama: string;
  inisial: string;
  mapel: string;
  /** Email dataset untuk foto profil (AvatarGuru). */
  email?: string;
}

export interface SesiPiket {
  id: string;
  jam: string;
  jp: string;
  kelas: string;
  ruang: string;
  /* tersedia = belum diisi siapa pun; terklaim = sudah diisi guru piket
     lain (benih awal); sendiri = sudah diisi guru yang bersangkutan
     (tidak ditampilkan, hanya dihitung untuk catatan). */
  status: "tersedia" | "terklaim" | "sendiri";
}

export const GURU_PIKET: GuruPiket[] = [
  {
    id: "ahmad-fauzi",
    nama: "Ustadz Ahmad Fauzi, S.Pd.",
    inisial: "AF",
    mapel: "Matematika · SMP",
  },
  {
    id: "syakiyah",
    nama: "Syakiyah",
    inisial: "SY",
    mapel: "Bahasa Indonesia · SMP",
  },
  {
    id: "nur-windasari",
    nama: "Nur Windasari, S.Pd.",
    inisial: "NW",
    mapel: "Matematika · SMP/SMA",
  },
];

/**
 * Daftar guru yang bisa digantikan, DIBANGUN dari dataset Data Guru
 * admin (gabungGuru) ditambah nama unik dari Setting Jadwal Guru —
 * pola yang sama dengan opsiGuru di halaman Atur Jadwal admin, bukan
 * daftar nama statis. Id guru = slugGuru(nama) agar cocok dengan
 * guruSlug entri jadwal & kunci sesi izin. GURU_PIKET statis hanya
 * cadangan bila kedua sumber kosong DAN penanda Reset Total tidak
 * aktif — sesudah Reset Total daftar harus KOSONG sungguhan (pola
 * data-dikosongkan yang sama dengan pembaca ber-fallback benih lain),
 * bukan guru contoh yang tidak nyata.
 */
export function daftarGuruPiket(): GuruPiket[] {
  const hasil: GuruPiket[] = [];
  const terlihat = new Set<string>();
  try {
    const dataset = gabungGuru(
      bacaGuruTambahan(),
      bacaGuruEdit(),
      bacaGuruTerhapus()
    );
    for (const g of dataset) {
      const id = slugGuru(g.nama);
      if (!id || terlihat.has(id)) continue;
      terlihat.add(id);
      hasil.push({
        id,
        nama: g.nama,
        inisial: inisialDariNama(g.nama),
        mapel: `${g.mapel} · ${g.jenjang}`,
        email: g.email,
      });
    }
    for (const e of bacaJadwalGuru()) {
      if (terlihat.has(e.guruSlug)) continue;
      terlihat.add(e.guruSlug);
      hasil.push({
        id: e.guruSlug,
        nama: e.guruNama,
        inisial: inisialDariNama(e.guruNama),
        mapel: `${e.mapel} · ${e.jenjang}`,
      });
    }
  } catch {
    /* sumber tidak terbaca — jatuh ke keputusan cadangan di bawah */
  }
  /* Urut abjad A→Z termasuk nama yang hanya ada di jadwal —
     dataset saja yang terurut tidak cukup karena nama jadwal
     ditambahkan sesudahnya. */
  if (hasil.length > 0) return urutAbjadNama(hasil, (g) => g.nama);
  /* Kedua sumber kosong. Penanda Reset Total aktif → kosong
     sungguhan; tanpa penanda (pemasangan baru) perilaku lama utuh:
     cadangan statis GURU_PIKET. */
  return dataSudahDikosongkan() ? [] : urutAbjadNama(GURU_PIKET, (g) => g.nama);
}

export const TANGGAL_PIKET: string[] = [
  "Senin, 12 Mei 2026",
  "Selasa, 13 Mei 2026",
  "Rabu, 14 Mei 2026",
];

/* Guru pengganti = akun yang sedang login (sumber tunggal: profil
   akun login di lib/dummy). */
export function penggantiLogin(): { nama: string; inisial: string } {
  const nama = profilGuruLogin().nama;
  return { nama, inisial: inisialDariNama(nama) };
}

export function kunciJadwal(guruId: string, tanggal: string): string {
  return `${guruId}|${tanggal}`;
}

export function kunciSesi(
  guruId: string,
  tanggal: string,
  sesiId: string
): string {
  return `${guruId}|${tanggal}|${sesiId}`;
}

/* Jadwal per guru/tanggal. Kombinasi yang tidak ada di sini berarti
   tidak ada JP yang belum diisi (keadaan kosong yang jujur). */
export const JADWAL_PIKET: Record<string, SesiPiket[]> = {
  [kunciJadwal("ahmad-fauzi", "Senin, 12 Mei 2026")]: [
    {
      id: "s1",
      jam: "07.15 – 08.45 WIB",
      jp: "2 JP",
      kelas: "Kelas 7A SMP",
      ruang: "Ruang R.04",
      status: "tersedia",
    },
    {
      id: "s2",
      jam: "09.00 – 10.30 WIB",
      jp: "2 JP",
      kelas: "Kelas 8A SMP",
      ruang: "Ruang R.08",
      status: "terklaim",
    },
    {
      id: "s3",
      jam: "10.45 – 12.15 WIB",
      jp: "2 JP",
      kelas: "Kelas 9B SMP",
      ruang: "Ruang R.12",
      status: "tersedia",
    },
    {
      id: "s4",
      jam: "13.00 – 14.30 WIB",
      jp: "2 JP",
      kelas: "Kelas 9A SMP",
      ruang: "Ruang R.09",
      status: "sendiri",
    },
  ],
};

export function teksJadwal(sesi: SesiPiket): string {
  return `${sesi.jam} · ${sesi.jp} · ${sesi.kelas}`;
}

/* ---------- localStorage ---------- */

export const KLAIM_KEY = "presensi-v2:piket-klaim";
export const TERAKHIR_KEY = "presensi-v2:piket-terakhir";

export interface PiketTerakhir {
  guruDigantikan: string;
  mapel: string;
  jadwalTeks: string;
  tanggal: string;
  alasan: string;
  pengganti: string;
}

/* Klaim piket server-first (Migrasi Tahap A): daftar id sesi yang
   diklaim menjadi domain "piket-klaim" berisi item { id } — klaim
   dari perangkat lain kini juga menahan sesi yang sama di sini. */
function mentahKlaim(): string[] {
  try {
    const mentah = window.localStorage.getItem(KLAIM_KEY);
    const data: unknown = mentah ? JSON.parse(mentah) : [];
    return Array.isArray(data)
      ? data.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export function bacaKlaim(): string[] {
  tarikDariServerSekali("piket-klaim", {
    bacaLokal: () => mentahKlaim().map((id) => ({ id })),
    tulisCermin: (items) => {
      const ids = (items as { id?: unknown }[])
        .map((it) => (it && typeof it.id === "string" ? it.id : ""))
        .filter(Boolean);
      try {
        window.localStorage.setItem(KLAIM_KEY, JSON.stringify(ids));
      } catch {
        /* abaikan */
      }
    },
  });
  return mentahKlaim();
}

export function simpanKlaim(daftar: string[]) {
  try {
    window.localStorage.setItem(KLAIM_KEY, JSON.stringify(daftar));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
  dorongKeServer(
    "piket-klaim",
    daftar.map((id) => ({ id }))
  );
}

/** Simpan klaim dan TUNGGU server (penolakan mode/reservasi tampil). */
export async function simpanKlaimTunggu(
  daftar: string[],
): Promise<{ ok: boolean; pesan?: string }> {
  const sebelum = mentahKlaim();
  try {
    window.localStorage.setItem(KLAIM_KEY, JSON.stringify(daftar));
  } catch {
    /* abaikan */
  }
  const hasil = await dorongKeServerTunggu(
    "piket-klaim",
    daftar.map((id) => ({ id })),
  );
  if (!hasil.ok) {
    try {
      window.localStorage.setItem(KLAIM_KEY, JSON.stringify(sebelum));
    } catch {
      /* abaikan */
    }
    return { ok: false, pesan: hasil.pesan };
  }
  return { ok: true };
}

export function bacaTerakhir(): PiketTerakhir | null {
  try {
    const mentah = window.localStorage.getItem(TERAKHIR_KEY);
    if (!mentah) return null;
    const data: unknown = JSON.parse(mentah);
    if (
      data &&
      typeof data === "object" &&
      typeof (data as PiketTerakhir).guruDigantikan === "string"
    ) {
      return data as PiketTerakhir;
    }
    return null;
  } catch {
    return null;
  }
}

export function simpanTerakhir(data: PiketTerakhir) {
  try {
    window.localStorage.setItem(TERAKHIR_KEY, JSON.stringify(data));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}
