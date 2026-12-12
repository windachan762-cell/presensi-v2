/* REKAP DH + EKSPOR EXCEL — SATU LOGIKA BERSAMA.
 *
 * Dipakai halaman Admin → Rekap DAN ubin "Ekspor Excel Rekap" di
 * Menu Akses Cepat Beranda Admin (permintaan user 2026-12-12) agar
 * perhitungan dan berkas hasilnya identik persis — jangan duplikat
 * logika ini di permukaan lain.
 *
 * Isi: pembangunan data DH (guru → mapel → JP per tanggal) dari sesi
 * Di-ACC + penyesuaian + tunjangan jabatan, kolom tanggal grid
 * (periode gajian / kalender bulanan), model lembar bersama untuk
 * PENINJAU berkas dan ekspor workbook Excel format DH lewat jalur
 * unduh-berkas (APK folder Download) — pratinjau dan berkas terunduh
 * dibangun dari model yang sama persis, tidak bisa beda isi.
 * Periode belum terisi tetap bisa ditinjau dan diunduh sebagai
 * berkas kerangka berpenanda jujur (permintaan user 2026-12-12).
 * Semua guru aktif + mapel penugasannya SELALU ditulis sebagai
 * baris walaupun belum ada sesi Di-ACC / belum diatur apa pun
 * (permintaan user 2026-12-12 siang): kolom tanggal/JP/honornya
 * kosong, total hanya menjumlah angka nyata. */

import {
  bacaJangkar,
  bacaModeGajian,
  labelPeriode,
  NAMA_BULAN,
  periodeBerjalan,
  periodePertama,
  type PeriodeGajian,
} from "./periode";
import type {
  GuruExcel,
  PengaturanDokumenExcel,
} from "../app/admin/rekap/excel";
import {
  bacaPengaturanHonor,
  bacaPenyesuaian,
  type PenyesuaianGuru,
} from "./pengaturan-honor";
import { jpEfektifSesi, type SesiPresensi } from "./sesi";
import { bacaSesiGabungan } from "./sesi-tampil";
import {
  bacaJabatan,
  bacaPenugasanJabatan,
  tunjanganJabatanGuru,
  type Jabatan,
  type PetaJabatanGuru,
} from "./jabatan";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  bacaMapelGuru,
  gabungGuru,
  penugasanDari,
  type GuruAdmin,
  type PetaMapelGuru,
} from "./admin-data";
import { bandingNamaAbjad } from "./nama-gelar";
import {
  hariDalamBulan,
  kalenderUntuk,
  kunciBulanKalender,
  PENGATURAN_DOKUMEN,
  slugInti,
  tanggalRentang,
  type KalenderRekap,
} from "../app/admin/rekap/lib";

/* ---------- Model DH ---------- */

export interface KolomTanggalRekap {
  nomor: number;
  ymd: string | null;
  merah: boolean;
}

export interface BarisMapelDH {
  mapel: string;
  jenjang: string;
  /** ymd -> JP dibayar + penanda JP Tidak Selesai. */
  perTanggal: Map<string, { jp: number; takSelesai: boolean }>;
  totalJp: number;
}

export interface GuruDH {
  nama: string;
  slug: string;
  baris: BarisMapelDH[];
  totalJp: number;
  honor: number;
  tunjangan: number;
  bonus: number;
  potongan: number;
  entri: PenyesuaianGuru[];
  total: number;
  adaTakSelesai: boolean;
  /** Punya sesi Di-ACC dalam rentang periode (false = baris guru+
   *  mapel tetap ditulis, angkanya kosong — penanda jujur UI). */
  adaSesiAcc: boolean;
}

export type TampilanRekap = "periode" | "bulanan";

export interface SumberRekap {
  semuaSesi: SesiPresensi[];
  semuaPenyesuaian: PenyesuaianGuru[];
  tarif: number;
  guruAdmin: GuruAdmin[];
  katalogJabatan: Jabatan[];
  penugasanJabatan: PetaJabatanGuru;
  /** Penugasan mapel per guru (id guru -> mapel per jenjang). */
  petaMapel: PetaMapelGuru;
}

/** Baca seluruh sumber data rekap segar dari cermin lokal. */
export function bacaSumberRekap(): SumberRekap {
  return {
    // Sesi benih contoh TIDAK dicampur — rekap & ekspor hanya sesi nyata.
    semuaSesi: bacaSesiGabungan(),
    semuaPenyesuaian: bacaPenyesuaian(),
    tarif: bacaPengaturanHonor().tarifJp,
    guruAdmin: gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus()),
    katalogJabatan: bacaJabatan(),
    penugasanJabatan: bacaPenugasanJabatan(),
    petaMapel: bacaMapelGuru(),
  };
}

function ymdKeMsUtc(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Kolom tanggal grid mengikuti tampilan & kalender rekap. */
export function bangunKolomRekap(
  periode: PeriodeGajian,
  tampilan: TampilanRekap,
  petaKalender?: Record<string, KalenderRekap>,
): KolomTanggalRekap[] {
  const [y, m] = periode.dari.split("-").map(Number);
  const bulanKalender = tampilan === "bulanan" || periode.mode === "bulan";
  if (bulanKalender) {
    const kal =
      petaKalender?.[kunciBulanKalender(y, m - 1)] ?? kalenderUntuk(y, m - 1);
    const dalamBulan = hariDalamBulan(y, m - 1);
    return Array.from({ length: kal.days }, (_, i) => {
      const d = i + 1;
      return {
        nomor: d,
        ymd:
          d <= dalamBulan
            ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
            : null,
        merah: kal.red.includes(d),
      };
    });
  }
  return tanggalRentang(periode.dari, periode.sampai).map((ymd) => {
    const dt = new Date(ymdKeMsUtc(ymd));
    return {
      nomor: Number(ymd.slice(8, 10)),
      ymd,
      merah: dt.getUTCDay() === 0,
    };
  });
}

export interface HasilRekapDH {
  guruDH: GuruDH[];
  totalJp: number;
  persenHadir: number;
  totalPiket: number;
  grandTotal: number;
  /** Jumlah sesi Di-ACC dalam rentang periode. */
  jumlahAcc: number;
}

/**
 * Bangun data DH periode: SEMUA guru aktif beserta mapel
 * penugasannya selalu ditulis (permintaan user 2026-12-12), sesi
 * Di-ACC dalam rentang mengisi angka JP/honornya. Guru nonaktif/
 * terhapus hanya tampil bila punya sesi Di-ACC atau penyesuaian
 * pada periode ini (riwayatnya nyata).
 */
export function bangunRekapDH(
  periode: PeriodeGajian,
  sumber: SumberRekap,
): HasilRekapDH {
  const {
    semuaSesi,
    semuaPenyesuaian,
    tarif,
    guruAdmin,
    katalogJabatan,
    penugasanJabatan,
    petaMapel,
  } = sumber;
  const namaDariSlug = (slug: string): string => {
    const ga = guruAdmin.find((x) => slugInti(x.nama) === slug);
    if (ga) return ga.nama;
    return slug
      .split("-")
      .map((k) => k.charAt(0).toUpperCase() + k.slice(1))
      .join(" ");
  };

  const { dari, sampai } = periode;
  const dalamRentang = (s: SesiPresensi) =>
    s.tanggal >= dari && s.tanggal < sampai;
  const sesiRentang = semuaSesi.filter(dalamRentang);
  const acc = sesiRentang.filter((s) => s.statusVerifikasi === "acc");

  const perGuru = new Map<string, { nama: string; sesi: SesiPresensi[] }>();
  /* Semai semua guru aktif dari Data Guru: namanya selalu tertulis
     di rekap/peninjau/Excel walaupun belum ada sesi apa pun. */
  for (const ga of guruAdmin) {
    if (ga.aktif === false) continue;
    const kunci = slugInti(ga.nama);
    if (!perGuru.has(kunci)) perGuru.set(kunci, { nama: ga.nama, sesi: [] });
  }
  for (const s of acc) {
    const kunci = slugInti(s.guruNama);
    const ada = perGuru.get(kunci);
    if (ada) ada.sesi.push(s);
    else perGuru.set(kunci, { nama: s.guruNama, sesi: [s] });
  }
  // Guru tanpa sesi Di-ACC tetapi punya penyesuaian periode ini
  // tetap tampil (barisnya kosong, totalnya dari penyesuaian).
  for (const p of semuaPenyesuaian) {
    if (p.tanggal < dari || p.tanggal >= sampai) continue;
    // guruId penyesuaian adalah slug inti pada dataset V2.
    if (!perGuru.has(p.guruId)) {
      perGuru.set(p.guruId, { nama: namaDariSlug(p.guruId), sesi: [] });
    }
  }

  const hasil: GuruDH[] = [];
  for (const [slug, g] of Array.from(perGuru.entries())) {
    const barisMap = new Map<string, BarisMapelDH>();
    let adaTakSelesai = false;
    for (const s of g.sesi) {
      const kunciMapel = `${s.mapel}||${s.jenjang ?? ""}`;
      let baris = barisMap.get(kunciMapel);
      if (!baris) {
        baris = {
          mapel: s.mapel,
          jenjang: s.jenjang ?? "",
          perTanggal: new Map(),
          totalJp: 0,
        };
        barisMap.set(kunciMapel, baris);
      }
      const jp = jpEfektifSesi(s);
      const takSelesai = Boolean(s.hasilBeku && s.hasilBeku.jpHangus > 0);
      if (takSelesai) adaTakSelesai = true;
      const sel = baris.perTanggal.get(s.tanggal) ?? { jp: 0, takSelesai: false };
      sel.jp += jp;
      sel.takSelesai = sel.takSelesai || takSelesai;
      baris.perTanggal.set(s.tanggal, sel);
      baris.totalJp += jp;
    }
    /* Mapel penugasan guru selalu ditulis sebagai baris, walau
       belum ada sesinya (angka kosong). Baris sesi mapel yang sama
       tidak didobel; jenjang kosong dari sesi dilengkapi penugasan. */
    const ga = guruAdmin.find((x) => slugInti(x.nama) === slug);
    if (ga) {
      for (const p of penugasanDari(petaMapel, ga)) {
        const mapel = (p.mapel ?? "").trim();
        if (!mapel) continue;
        const sama = Array.from(barisMap.values()).find(
          (b) =>
            b.mapel.trim().toLowerCase() === mapel.toLowerCase() &&
            (b.jenjang === p.jenjang || b.jenjang === ""),
        );
        if (sama) {
          if (!sama.jenjang) sama.jenjang = p.jenjang;
        } else {
          barisMap.set(`${mapel}||${p.jenjang}`, {
            mapel,
            jenjang: p.jenjang,
            perTanggal: new Map(),
            totalJp: 0,
          });
        }
      }
    }
    const baris = Array.from(barisMap.values()).sort(
      (a, b) =>
        a.mapel.localeCompare(b.mapel, "id-ID") ||
        a.jenjang.localeCompare(b.jenjang, "id-ID"),
    );
    const totalJpGuru = baris.reduce((s, b) => s + b.totalJp, 0);
    const honor = totalJpGuru * tarif;

    const idKandidat = new Set<string>([
      slug,
      ...g.sesi.map((s) => s.guruId).filter((x): x is string => Boolean(x)),
    ]);
    const entri = semuaPenyesuaian.filter(
      (p) => idKandidat.has(p.guruId) && p.tanggal >= dari && p.tanggal < sampai,
    );
    const bonus = entri
      .filter((p) => p.jenis === "bonus")
      .reduce((s, p) => s + p.nominal, 0);
    const potongan = entri
      .filter((p) => p.jenis === "potongan")
      .reduce((s, p) => s + p.nominal, 0);

    /* Aturan tunggal tunjangan (lib/jabatan) — dipakai semua permukaan. */
    const tunjangan = tunjanganJabatanGuru(
      ga ?? { nama: g.nama, tunjanganJabatan: 0 },
      katalogJabatan,
      penugasanJabatan,
    ).nominal;

    hasil.push({
      nama: g.nama,
      slug,
      baris,
      totalJp: totalJpGuru,
      honor,
      tunjangan,
      bonus,
      potongan,
      entri,
      total: honor + tunjangan + bonus - potongan,
      adaTakSelesai,
      adaSesiAcc: g.sesi.length > 0,
    });
  }
  hasil.sort((a, b) => bandingNamaAbjad(a.nama, b.nama));

  return {
    guruDH: hasil,
    totalJp: acc.reduce((s, x) => s + jpEfektifSesi(x), 0),
    persenHadir:
      sesiRentang.length > 0
        ? Math.round((acc.length / sesiRentang.length) * 100)
        : 0,
    totalPiket: acc.filter((s) => s.jenis === "piket").length,
    grandTotal: hasil.reduce((s, g) => s + g.total, 0),
    jumlahAcc: acc.length,
  };
}

/* ---------- Model lembar: satu sumber peninjau + berkas ---------- */

/**
 * Model lembar DH siap tampil/unduh. Peninjau (komponen
 * PeninjauRekapExcel) menggambar model ini; unduhan membangun
 * workbook dari model yang sama — isi keduanya identik by design.
 */
export interface ModelLembarRekap {
  periode: PeriodeGajian;
  tampilan: TampilanRekap;
  /** Kolom tanggal tampil (kepala kolom lembar). */
  kolom: KolomTanggalRekap[];
  /** Tampilan kalender: perDay diindeks nomor tanggal sebulan. */
  bulanKalender: boolean;
  teachers: GuruExcel[];
  settings: PengaturanDokumenExcel;
  periodeLabel: string;
  /** Penanda jujur di bawah baris guru (belum ada sesi Di-ACC /
   *  pencarian kosong); baris guru-mapel tetap tertulis. */
  catatanKosong: string | null;
  signDate: Date;
  jumlahGuru: number;
}

export const CATATAN_REKAP_KOSONG =
  "Belum ada sesi presensi Di-ACC pada periode ini — nama guru dan mata pelajaran tetap ditulis; JP dan honor terisi sesudah presensi diverifikasi.";

/** Penanda baris guru yang belum punya mapel penugasan. */
export const PENANDA_MAPEL_KOSONG = "— belum ada mapel —";

/**
 * Bangun model lembar dari daftar guru yang diberikan (halaman Rekap
 * meneruskan daftar tersaring pencariannya; Menu Cepat meneruskan
 * seluruh guru periode berjalan — semua guru aktif + mapelnya
 * selalu tertulis). catatanKosong diteruskan apa adanya: penanda
 * "belum ada sesi Di-ACC" tetap tampil di bawah baris guru-mapel
 * bila pemanggil menyatakannya; null = tanpa penanda.
 */
export function bangunModelLembarRekapDH(opts: {
  periode: PeriodeGajian;
  tampilan: TampilanRekap;
  kolom: KolomTanggalRekap[];
  guru: GuruDH[];
  tarif: number;
  catatanKosong?: string | null;
}): ModelLembarRekap {
  const { periode, tampilan, kolom, guru, tarif } = opts;
  const [py, pm] = periode.dari.split("-").map(Number);
  const bulanKalender = tampilan === "bulanan" || periode.mode === "bulan";

  // Data yang sama dengan grid DH, dibentuk per guru/mapel dengan
  // perDay mengikuti kolom tanggal grid (pola RekapTeacher repo).
  // Pada tampilan kalender, perDay diindeks nomor tanggal sebulan
  // penuh agar JP di luar kolom tampil tetap terhitung di total
  // (persis perilaku repo).
  const teachers: GuruExcel[] = guru.map((g) => {
    const sumberBaris =
      g.baris.length > 0
        ? g.baris
        : [
            {
              // Guru tanpa mapel penugasan tetap ditulis namanya,
              // baris mapelnya berpenanda jujur.
              mapel: PENANDA_MAPEL_KOSONG,
              jenjang: "",
              perTanggal: new Map<string, { jp: number; takSelesai: boolean }>(),
              totalJp: 0,
            },
          ];
    return {
      nama: g.nama,
      tunjangan: g.tunjangan,
      bonus: g.bonus,
      potongan: g.potongan,
      baris: sumberBaris.map((b) => {
        let perDay: number[];
        if (bulanKalender) {
          perDay = new Array(hariDalamBulan(py, pm - 1)).fill(0);
          b.perTanggal.forEach((v, ymd) => {
            perDay[Number(ymd.slice(8, 10)) - 1] += v.jp;
          });
        } else {
          perDay = kolom.map((k) =>
            k.ymd ? (b.perTanggal.get(k.ymd)?.jp ?? 0) : 0,
          );
        }
        return { mapel: b.mapel, jenjang: b.jenjang, perDay };
      }),
    };
  });

  return {
    periode,
    tampilan,
    kolom,
    bulanKalender,
    teachers,
    settings: {
      judulRekap: PENGATURAN_DOKUMEN.judulRekap,
      namaYayasan: PENGATURAN_DOKUMEN.namaYayasan,
      kotaTtd: PENGATURAN_DOKUMEN.kotaTtd,
      jabatanTtd: PENGATURAN_DOKUMEN.jabatanTtd,
      namaTtd: PENGATURAN_DOKUMEN.namaTtd,
      tarifJp: tarif,
    },
    periodeLabel: labelPeriode(periode),
    catatanKosong:
      opts.catatanKosong === undefined
        ? teachers.length === 0
          ? CATATAN_REKAP_KOSONG
          : null
        : opts.catatanKosong,
    signDate: new Date(),
    jumlahGuru: guru.length,
  };
}

/** Unduh workbook Excel dari model lembar (jalur unduh-berkas). */
export async function unduhModelLembarRekapDH(
  model: ModelLembarRekap,
): Promise<string> {
  const { bangunWorkbookDH, namaBerkasGajian } = await import(
    "../app/admin/rekap/excel"
  );
  const wb = await bangunWorkbookDH({
    teachers: model.teachers,
    settings: model.settings,
    signDate: model.signDate,
    daysCount: model.kolom.length,
    redDates: model.kolom.flatMap((k, i) => (k.merah ? [i + 1] : [])),
    dayNumbers: model.kolom.map((k) => k.nomor),
    periodeLabel: model.periodeLabel,
    catatanKosong: model.catatanKosong ?? undefined,
  });
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const namaBerkas = namaBerkasGajian(model.periode);
  const { unduhBerkas } = await import("./unduh-berkas");
  await unduhBerkas(blob, namaBerkas);
  return namaBerkas;
}

/** Ekspor langsung tanpa peninjau (tombol Ekspor Excel halaman Rekap). */
export async function eksporExcelRekapDH(opts: {
  periode: PeriodeGajian;
  tampilan: TampilanRekap;
  kolom: KolomTanggalRekap[];
  guru: GuruDH[];
  tarif: number;
  catatanKosong?: string | null;
}): Promise<string> {
  return unduhModelLembarRekapDH(bangunModelLembarRekapDH(opts));
}

/** Teks baris kota+tanggal blok tanda tangan (WIB, sama seperti berkas). */
export function teksKotaTanggalTtd(model: ModelLembarRekap): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(model.signDate);
  const ambil = (t: string) =>
    Number(parts.find((p) => p.type === t)?.value || 0);
  return `${model.settings.kotaTtd} ${ambil("day")} ${NAMA_BULAN[ambil("month") - 1]} ${ambil("year")}`;
}

/** Periode gajian yang sedang berjalan menurut mode + jangkar setelan. */
export function periodeRekapBerjalan(): PeriodeGajian {
  const mode = bacaModeGajian();
  const jangkar = bacaJangkar();
  return periodeBerjalan(mode, jangkar) ?? periodePertama(jangkar);
}

/**
 * Model lembar periode gajian berjalan (ubin Menu Akses Cepat membuka
 * peninjau ini). Semua guru aktif + mapelnya selalu tertulis;
 * periode belum ada sesi Di-ACC tetap berpenanda jujur.
 */
export function bangunModelRekapPeriodeBerjalan(): {
  model: ModelLembarRekap;
  jumlahAcc: number;
} {
  const periode = periodeRekapBerjalan();
  const sumber = bacaSumberRekap();
  const hasil = bangunRekapDH(periode, sumber);
  const kolom = bangunKolomRekap(periode, "periode");
  return {
    model: bangunModelLembarRekapDH({
      periode,
      tampilan: "periode",
      kolom,
      guru: hasil.guruDH,
      tarif: sumber.tarif,
      catatanKosong: hasil.jumlahAcc === 0 ? CATATAN_REKAP_KOSONG : null,
    }),
    jumlahAcc: hasil.jumlahAcc,
  };
}
