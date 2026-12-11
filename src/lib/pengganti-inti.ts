/* Inti murni Guru Pengganti Presensi V2 — resolver ketersediaan
   SATU-SATUNYA, dipakai klien (daftar pilihan di form Izin) dan
   server (validasi ulang saat kirim/ACC/ubah). Tanpa akses
   peramban/server agar dapat diuji di Node.

   Aturan tersedia menggantikan sesi S pada tanggal D:
   - bukan guru yang izin itu sendiri, dan akunnya aktif;
   - tidak punya entri jadwal-guru tumpang tindih jam S hari itu;
   - tidak sedang izin Di-ACC yang tumpang tindih (mode hari =
     seharian; mode jp = sesi-sesinya);
   - belum ditunjuk menggantikan sesi lain yang tumpang tindih
     (izin Menunggu maupun Di-ACC);
   - belum punya sesi presensi (mengajar/piket) tumpang tindih
     pada tanggal itu.
   Urutan pilihan hanya BANTUAN: mapel+jenjang sama lebih dulu,
   lalu mapel sama, lalu jenjang sama, lalu nama — semua guru
   yang kosong tetap muncul. */

import { bandingNamaAbjad } from "./nama-gelar";

export interface PenunjukanPengganti {
  nama: string;
  slug: string;
  status: "ditunjuk" | "ditolak";
  ditolakPada?: string;
  /** Siapa yang menunjuk: nama guru yang absen / nama Admin Sekolah. */
  ditunjukOleh?: string;
}

/** Peta sesiId -> penunjukan, tersimpan di record pengajuan izin. */
export type PetaPengganti = Record<string, PenunjukanPengganti>;

export interface GuruKandidatPengganti {
  id?: string;
  nama: string;
  slug: string;
  aktif?: boolean;
  penugasan: { jenjang: string; mapel: string }[];
}

export interface EntriJadwalLike {
  id: string;
  guruSlug: string;
  guruNama?: string;
  hari: string;
  jamMulai: string;
  jamSelesai?: string;
  jp?: number;
  mapel: string;
  jenjang: string;
  kelas: string;
  ruang?: string;
}

export interface IzinLike {
  id: string;
  guru: string;
  mode?: string;
  mulai: string;
  selesai: string;
  sesiIds?: string[];
  status?: string;
  pengganti?: PetaPengganti;
}

export interface SesiPresensiLike {
  guruNama?: string;
  jenis?: string;
  tanggal?: string;
  jamMulai?: string;
  jamSelesai?: string;
  mapel?: string;
  kelas?: string;
  statusVerifikasi?: string;
}

export interface KonteksPengganti {
  jadwal: EntriJadwalLike[];
  izin: IzinLike[];
  /** Kunci klaim piket ("izin:<sesiId>:<mulai>"). */
  klaim?: string[];
  sesi?: SesiPresensiLike[];
  /** Izin yang sedang dinilai — penunjukannya sendiri tidak
      dihitung sebagai bentrok. */
  kecualiIzinId?: string;
}

export interface SesiTargetPengganti {
  sesiId: string;
  /** yyyy-mm-dd */
  tanggal: string;
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  mapel: string;
  kelas: string;
  ruang?: string;
  jenjang: string;
  guruIzinNama: string;
  guruIzinSlug: string;
}

const BULAN_ID: Record<string, number> = {
  Januari: 1, Februari: 2, Maret: 3, April: 4, Mei: 5, Juni: 6,
  Juli: 7, Agustus: 8, September: 9, Oktober: 10, November: 11,
  Desember: 12,
};
const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const pad2 = (n: number) => String(n).padStart(2, "0");

/** "Senin, 12 Mei 2025" -> "2025-05-12" ("" bila tak dikenal). */
export function ymdDariLabelTanggal(label: string): string {
  const m = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(String(label || ""));
  if (!m) return "";
  const bulan = BULAN_ID[m[2]];
  if (!bulan) return "";
  return `${m[3]}-${pad2(bulan)}-${pad2(Number(m[1]))}`;
}

export function hariDariYmd(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return NAMA_HARI[d.getUTCDay()] ?? "";
}

export function slugPengganti(nama: string): string {
  const tanpaGelarDepan = String(nama || "").replace(
    /^(ustadzah|ustadz|ust\.?)\s+/i,
    "",
  );
  const inti = tanpaGelarDepan.split(",")[0] ?? tanpaGelarDepan;
  return inti
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "HH.MM"/"HH:MM" -> menit; NaN bila tak sah. */
export function menitJam(jam: string): number {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec(String(jam || "").trim());
  if (!m) return Number.NaN;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  return h > 23 || mi > 59 ? Number.NaN : h * 60 + mi;
}

export function jamTumpangTindih(
  aMulai: string,
  aSelesai: string,
  bMulai: string,
  bSelesai: string,
): boolean {
  const a1 = menitJam(aMulai);
  const a2 = menitJam(aSelesai);
  const b1 = menitJam(bMulai);
  const b2 = menitJam(bSelesai);
  if (![a1, a2, b1, b2].every(Number.isFinite)) return false;
  return a1 < b2 && b1 < a2;
}

function jamSelesaiEntri(e: EntriJadwalLike): string {
  if (e.jamSelesai && menitJam(e.jamSelesai) > menitJam(e.jamMulai)) {
    return e.jamSelesai;
  }
  const mulai = menitJam(e.jamMulai);
  if (!Number.isFinite(mulai)) return e.jamMulai;
  const selesai = mulai + Math.max(1, Math.floor(e.jp ?? 1)) * 45;
  return `${pad2(Math.floor(selesai / 60) % 24)}.${pad2(selesai % 60)}`;
}

/** Selesaikan sesi izin ("jadwal:<id entri>") menjadi target
    bertanggal+jam dari jadwal resmi. Null bila tidak dikenal. */
export function targetDariSesiIzin(
  izin: Pick<IzinLike, "guru" | "mulai">,
  sesiId: string,
  jadwal: EntriJadwalLike[],
): SesiTargetPengganti | null {
  if (!sesiId.startsWith("jadwal:")) return null;
  const entri = jadwal.find((e) => e.id === sesiId.slice("jadwal:".length));
  if (!entri) return null;
  const tanggal = ymdDariLabelTanggal(izin.mulai);
  if (!tanggal) return null;
  return {
    sesiId,
    tanggal,
    hari: hariDariYmd(tanggal),
    jamMulai: entri.jamMulai,
    jamSelesai: jamSelesaiEntri(entri),
    mapel: entri.mapel,
    kelas: entri.kelas,
    ruang: entri.ruang,
    jenjang: entri.jenjang,
    guruIzinNama: izin.guru,
    guruIzinSlug: slugPengganti(izin.guru),
  };
}

/** Alasan guru TIDAK tersedia menggantikan target; null = tersedia. */
export function alasanTidakTersedia(
  kandidat: GuruKandidatPengganti,
  target: SesiTargetPengganti,
  konteks: KonteksPengganti,
): string | null {
  if (kandidat.aktif === false) return "akun guru tidak aktif";
  if (!kandidat.slug || kandidat.slug === target.guruIzinSlug) {
    return "guru yang izin tidak dapat menggantikan dirinya sendiri";
  }
  for (const e of konteks.jadwal) {
    if (e.guruSlug !== kandidat.slug || e.hari !== target.hari) continue;
    if (
      jamTumpangTindih(target.jamMulai, target.jamSelesai, e.jamMulai, jamSelesaiEntri(e))
    ) {
      return `mengajar ${e.mapel} kelas ${e.kelas} pukul ${e.jamMulai}–${jamSelesaiEntri(e)}`;
    }
  }
  for (const iz of konteks.izin) {
    if (iz.id === konteks.kecualiIzinId) continue;
    const slugIzin = slugPengganti(iz.guru);
    // Izin Di-ACC milik kandidat yang tumpang tindih.
    if (slugIzin === kandidat.slug && iz.status === "Di-ACC") {
      const mulai = ymdDariLabelTanggal(iz.mulai);
      const selesai = ymdDariLabelTanggal(iz.selesai || iz.mulai);
      if (mulai && selesai && target.tanggal >= mulai && target.tanggal <= selesai) {
        if (iz.mode === "hari") return "sedang izin disetujui pada tanggal itu";
        for (const sesiId of iz.sesiIds ?? []) {
          const t = targetDariSesiIzin(iz, sesiId, konteks.jadwal);
          if (
            t &&
            t.tanggal === target.tanggal &&
            jamTumpangTindih(target.jamMulai, target.jamSelesai, t.jamMulai, t.jamSelesai)
          ) {
            return `sedang izin disetujui pukul ${t.jamMulai}–${t.jamSelesai}`;
          }
        }
      }
    }
    // Sudah ditunjuk menggantikan sesi lain yang tumpang tindih.
    if (iz.status === "Menunggu" || iz.status === "Di-ACC") {
      for (const [sesiId, p] of Object.entries(iz.pengganti ?? {})) {
        if (!p || p.status !== "ditunjuk" || p.slug !== kandidat.slug) continue;
        const t = targetDariSesiIzin(iz, sesiId, konteks.jadwal);
        if (
          t &&
          t.tanggal === target.tanggal &&
          jamTumpangTindih(target.jamMulai, target.jamSelesai, t.jamMulai, t.jamSelesai)
        ) {
          return `sudah ditunjuk menggantikan ${iz.guru} (${t.mapel} kelas ${t.kelas} pukul ${t.jamMulai}–${t.jamSelesai})`;
        }
      }
    }
  }
  for (const s of konteks.sesi ?? []) {
    if (s.tanggal !== target.tanggal) continue;
    if (s.statusVerifikasi === "tolak") continue;
    if (slugPengganti(s.guruNama ?? "") !== kandidat.slug) continue;
    if (
      jamTumpangTindih(
        target.jamMulai,
        target.jamSelesai,
        s.jamMulai ?? "",
        s.jamSelesai ?? "",
      )
    ) {
      return `sudah presensi ${s.jenis === "piket" ? "piket" : "mengajar"} ${s.mapel ?? ""} pukul ${s.jamMulai}–${s.jamSelesai}`;
    }
  }
  return null;
}

function skorUrutan(
  kandidat: GuruKandidatPengganti,
  target: SesiTargetPengganti,
): number {
  const mapelSama = kandidat.penugasan.some(
    (p) => p.mapel.trim().toLowerCase() === target.mapel.trim().toLowerCase(),
  );
  const jenjangSama = kandidat.penugasan.some((p) => p.jenjang === target.jenjang);
  const pasanganSama = kandidat.penugasan.some(
    (p) =>
      p.jenjang === target.jenjang &&
      p.mapel.trim().toLowerCase() === target.mapel.trim().toLowerCase(),
  );
  if (pasanganSama) return 0;
  if (mapelSama) return 1;
  if (jenjangSama) return 2;
  return 3;
}

/** Hanya guru yang kosong pada jam target, terurut bantuan. */
export function daftarPenggantiTersedia(
  kandidat: GuruKandidatPengganti[],
  target: SesiTargetPengganti,
  konteks: KonteksPengganti,
): GuruKandidatPengganti[] {
  const terlihat = new Set<string>();
  return kandidat
    .filter((k) => {
      if (!k.slug || terlihat.has(k.slug)) return false;
      terlihat.add(k.slug);
      return alasanTidakTersedia(k, target, konteks) === null;
    })
    /* Kelompok kecocokan mapel/jenjang tetap di atas (rekomendasi),
       di dalam kelompok yang sama urut abjad A→Z. */
    .sort(
      (a, b) =>
        skorUrutan(a, target) - skorUrutan(b, target) ||
        bandingNamaAbjad(a.nama, b.nama),
    );
}

/** Label bantuan urutan untuk UI ("Mapel sama" dsb.), "" bila biasa. */
export function labelKecocokanPengganti(
  kandidat: GuruKandidatPengganti,
  target: SesiTargetPengganti,
): string {
  const skor = skorUrutan(kandidat, target);
  if (skor === 0) return "Mapel & jenjang sama";
  if (skor === 1) return "Mapel sama";
  if (skor === 2) return "Jenjang sama";
  return "";
}

/**
 * Validasi seluruh penunjukan pada satu pengajuan izin terhadap
 * keadaan server/klien terkini. Mengembalikan pesan galat spesifik
 * atau null bila sah. Penunjukan berstatus "ditolak" tidak dinilai
 * ketersediaannya (reservasi sudah lepas).
 */
export function validasiPenunjukanIzin(
  izin: IzinLike,
  kandidat: GuruKandidatPengganti[],
  konteks: KonteksPengganti,
): string | null {
  const peta = izin.pengganti ?? {};
  for (const [sesiId, p] of Object.entries(peta)) {
    if (!p || typeof p !== "object") return "Data guru pengganti tidak sah.";
    if (p.status === "ditolak") continue;
    if (p.status !== "ditunjuk") return "Status guru pengganti tidak dikenal.";
    if (!(izin.sesiIds ?? []).includes(sesiId)) {
      return "Guru pengganti ditunjuk untuk sesi yang tidak termasuk pengajuan izin.";
    }
    const target = targetDariSesiIzin(izin, sesiId, konteks.jadwal);
    if (!target) {
      return "Sesi izin tidak ditemukan pada jadwal resmi, guru pengganti tidak dapat ditunjuk.";
    }
    const kunciKlaim = `izin:${sesiId}:${izin.mulai}`;
    if ((konteks.klaim ?? []).includes(kunciKlaim)) {
      return `Sesi ${target.mapel} kelas ${target.kelas} pukul ${target.jamMulai}–${target.jamSelesai} sudah diklaim guru piket.`;
    }
    const guru = kandidat.find((k) => k.slug === p.slug);
    if (!guru) {
      return `Guru pengganti ${p.nama || p.slug} tidak ditemukan pada data guru.`;
    }
    // Pengganti yang sama tidak boleh ditunjuk dua sesi tumpang
    // tindih dalam pengajuan yang sama.
    for (const [sesiLainId, lain] of Object.entries(peta)) {
      if (sesiLainId === sesiId || lain.status !== "ditunjuk") continue;
      if (lain.slug !== p.slug) continue;
      const tLain = targetDariSesiIzin(izin, sesiLainId, konteks.jadwal);
      if (
        tLain &&
        tLain.tanggal === target.tanggal &&
        jamTumpangTindih(target.jamMulai, target.jamSelesai, tLain.jamMulai, tLain.jamSelesai)
      ) {
        return `${guru.nama} ditunjuk untuk dua sesi yang tumpang tindih (${target.mapel} ${target.jamMulai}–${target.jamSelesai} dan ${tLain.mapel} ${tLain.jamMulai}–${tLain.jamSelesai}).`;
      }
    }
    const alasan = alasanTidakTersedia(guru, target, {
      ...konteks,
      kecualiIzinId: izin.id,
    });
    if (alasan) {
      return `${guru.nama} tidak dapat menggantikan sesi ${target.mapel} kelas ${target.kelas} pukul ${target.jamMulai}–${target.jamSelesai}: ${alasan}.`;
    }
  }
  return null;
}

export interface ReservasiPengganti extends SesiTargetPengganti {
  izinId: string;
  statusIzin: string;
  penggantiNama: string;
  penggantiSlug: string;
  ditunjukOleh?: string;
}

/** Semua penunjukan aktif (Menunggu/Di-ACC) yang terselesaikan. */
export function daftarPenunjukan(
  izin: IzinLike[],
  jadwal: EntriJadwalLike[],
): ReservasiPengganti[] {
  const hasil: ReservasiPengganti[] = [];
  for (const iz of izin) {
    if (iz.status !== "Menunggu" && iz.status !== "Di-ACC") continue;
    for (const [sesiId, p] of Object.entries(iz.pengganti ?? {})) {
      if (!p || p.status !== "ditunjuk") continue;
      const target = targetDariSesiIzin(iz, sesiId, jadwal);
      if (!target) continue;
      hasil.push({
        ...target,
        izinId: iz.id,
        statusIzin: iz.status,
        penggantiNama: p.nama,
        penggantiSlug: p.slug,
        ditunjukOleh: p.ditunjukOleh,
      });
    }
  }
  return hasil.sort(
    (a, b) =>
      a.tanggal.localeCompare(b.tanggal) || a.jamMulai.localeCompare(b.jamMulai),
  );
}

/** Reservasi MENGIKAT: izin Di-ACC + penunjukan aktif. */
export function daftarReservasi(
  izin: IzinLike[],
  jadwal: EntriJadwalLike[],
): ReservasiPengganti[] {
  return daftarPenunjukan(izin, jadwal).filter((r) => r.statusIzin === "Di-ACC");
}

/** Penunjukan untuk satu guru pengganti (terbaru ke depan). */
export function penunjukanUntukPengganti(
  slug: string,
  izin: IzinLike[],
  jadwal: EntriJadwalLike[],
): ReservasiPengganti[] {
  return daftarPenunjukan(izin, jadwal).filter((r) => r.penggantiSlug === slug);
}

/** Normalisasi peta pengganti dari simpanan mana pun. */
export function normalisasiPetaPengganti(mentah: unknown): PetaPengganti {
  if (!mentah || typeof mentah !== "object" || Array.isArray(mentah)) return {};
  const hasil: PetaPengganti = {};
  for (const [sesiId, v] of Object.entries(mentah as Record<string, unknown>)) {
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const o = v as Record<string, unknown>;
    const nama = typeof o.nama === "string" ? o.nama.trim() : "";
    const slug =
      typeof o.slug === "string" && o.slug ? o.slug : slugPengganti(nama);
    if (!nama || !slug) continue;
    hasil[sesiId] = {
      nama,
      slug,
      status: o.status === "ditolak" ? "ditolak" : "ditunjuk",
      ...(typeof o.ditolakPada === "string"
        ? { ditolakPada: o.ditolakPada }
        : {}),
      ...(typeof o.ditolakPada === "string" ? {} : {}),
      ...(typeof o.ditunjukOleh === "string" && o.ditunjukOleh.trim()
        ? { ditunjukOleh: o.ditunjukOleh.trim().slice(0, 200) }
        : {}),
    };
  }
  return hasil;
}

/** Izin mencakup tanggal ymd (rentang mulai–selesai inklusif). */
export function izinMencakupTanggal(
  izin: Pick<IzinLike, "mulai" | "selesai">,
  ymd: string,
): boolean {
  const mulai = ymdDariLabelTanggal(izin.mulai);
  const selesai = ymdDariLabelTanggal(izin.selesai || izin.mulai);
  if (!mulai || !selesai || !ymd) return false;
  return ymd >= mulai && ymd <= selesai;
}

/** Sesi izin berlaku pada tanggal ymd: tanggal sesi itu sendiri,
    atau hari yang sama dalam rentang izin beberapa hari. */
export function sesiIzinBerlakuPada(
  izin: IzinLike,
  target: SesiTargetPengganti,
  ymd: string,
): boolean {
  if (target.tanggal === ymd) return true;
  return (
    izin.mode === "hari" &&
    izinMencakupTanggal(izin, ymd) &&
    hariDariYmd(ymd) === target.hari
  );
}
