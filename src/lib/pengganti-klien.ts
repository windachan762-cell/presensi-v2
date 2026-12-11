/* Sisi klien Guru Pengganti: membangun kandidat + konteks
   ketersediaan dari cermin lokal (dataset guru, penugasan mapel,
   jadwal resmi, daftar izin, klaim piket, sesi presensi), lalu
   memakai resolver murni yang sama dengan server
   (lib/pengganti-inti). Daftar klien hanya bantuan tampilan —
   server tetap memvalidasi ulang saat kirim. */

import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  bacaMapelGuru,
  gabungGuru,
  penugasanDari,
} from "./admin-data";
import { bacaJadwalGuru, slugGuru } from "./jadwal-guru";
import { bacaDaftarIzin } from "./izin";
import { bacaKlaim } from "./piket";
import { bacaSesi } from "./sesi";
import type {
  GuruKandidatPengganti,
  KonteksPengganti,
} from "./pengganti-inti";

export function kandidatPenggantiKlien(): GuruKandidatPengganti[] {
  const hasil: GuruKandidatPengganti[] = [];
  const terlihat = new Set<string>();
  const petaMapel = bacaMapelGuru();
  const dataset = gabungGuru(
    bacaGuruTambahan(),
    bacaGuruEdit(),
    bacaGuruTerhapus(),
  );
  for (const g of dataset) {
    const slug = slugGuru(g.nama);
    if (!slug || terlihat.has(slug)) continue;
    terlihat.add(slug);
    hasil.push({
      id: g.id,
      nama: g.nama,
      slug,
      aktif: g.aktif !== false,
      penugasan: penugasanDari(petaMapel, g),
    });
  }
  // Nama unik jadwal yang belum ada di dataset tetap bisa ditunjuk;
  // penugasannya diturunkan dari entri jadwalnya.
  for (const e of bacaJadwalGuru()) {
    if (!e.guruSlug || terlihat.has(e.guruSlug)) continue;
    terlihat.add(e.guruSlug);
    const penugasan = bacaJadwalGuru()
      .filter((x) => x.guruSlug === e.guruSlug)
      .map((x) => ({ jenjang: x.jenjang, mapel: x.mapel }));
    hasil.push({
      nama: e.guruNama,
      slug: e.guruSlug,
      aktif: true,
      penugasan,
    });
  }
  return hasil;
}

export function konteksPenggantiKlien(
  kecualiIzinId?: string,
): KonteksPengganti {
  return {
    jadwal: bacaJadwalGuru(),
    izin: bacaDaftarIzin(),
    klaim: bacaKlaim(),
    sesi: bacaSesi(),
    kecualiIzinId,
  };
}
