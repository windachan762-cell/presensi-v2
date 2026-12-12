/* REKAP DH + EKSPOR EXCEL — SATU LOGIKA BERSAMA.
 *
 * Dipakai halaman Admin → Rekap DAN ubin "Ekspor Excel Rekap" di
 * Menu Akses Cepat Beranda Admin (permintaan user 2026-12-12) agar
 * perhitungan dan berkas hasilnya identik persis — jangan duplikat
 * logika ini di permukaan lain.
 *
 * Isi: pembangunan data DH (guru → mapel → JP per tanggal) dari sesi
 * Di-ACC + penyesuaian + tunjangan jabatan, kolom tanggal grid
 * (periode gajian / kalender bulanan), dan ekspor workbook Excel
 * format DH lewat jalur unduh-berkas (APK folder Download). */

import {
  bacaJangkar,
  bacaModeGajian,
  labelPeriode,
  periodeBerjalan,
  periodePertama,
  type PeriodeGajian,
} from "./periode";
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
  gabungGuru,
  type GuruAdmin,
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
}

export type TampilanRekap = "periode" | "bulanan";

export interface SumberRekap {
  semuaSesi: SesiPresensi[];
  semuaPenyesuaian: PenyesuaianGuru[];
  tarif: number;
  guruAdmin: GuruAdmin[];
  katalogJabatan: Jabatan[];
  penugasanJabatan: PetaJabatanGuru;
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

/** Bangun data DH dari sesi Di-ACC dalam rentang periode. */
export function bangunRekapDH(
  periode: PeriodeGajian,
  sumber: SumberRekap,
): HasilRekapDH {
  const { semuaSesi, semuaPenyesuaian, tarif, guruAdmin, katalogJabatan, penugasanJabatan } =
    sumber;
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
    const baris = Array.from(barisMap.values()).sort((a, b) =>
      a.mapel.localeCompare(b.mapel, "id-ID"),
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

    const ga = guruAdmin.find((x) => slugInti(x.nama) === slug);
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

/**
 * Ekspor Excel format DH untuk daftar guru yang diberikan (halaman
 * Rekap meneruskan daftar tersaring pencariannya; Menu Cepat
 * meneruskan seluruh guru periode berjalan). Mengunduh berkas lewat
 * jalur unduh-berkas dan mengembalikan nama berkasnya.
 */
export async function eksporExcelRekapDH(opts: {
  periode: PeriodeGajian;
  tampilan: TampilanRekap;
  kolom: KolomTanggalRekap[];
  guru: GuruDH[];
  tarif: number;
}): Promise<string> {
  const { periode, tampilan, kolom, guru, tarif } = opts;
  const { bangunWorkbookDH, namaBerkasGajian } = await import(
    "../app/admin/rekap/excel"
  );
  const label = labelPeriode(periode);
  const [py, pm] = periode.dari.split("-").map(Number);
  const bulanKalender = tampilan === "bulanan" || periode.mode === "bulan";

  // Data yang sama dengan grid DH, dibentuk per guru/mapel dengan
  // perDay mengikuti kolom tanggal grid (pola RekapTeacher repo).
  // Pada tampilan kalender, perDay diindeks nomor tanggal sebulan
  // penuh agar JP di luar kolom tampil tetap terhitung di total
  // (persis perilaku repo).
  const teachers = guru.map((g) => {
    const sumberBaris =
      g.baris.length > 0
        ? g.baris
        : [
            {
              mapel: "",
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

  const wb = await bangunWorkbookDH({
    teachers,
    settings: {
      judulRekap: PENGATURAN_DOKUMEN.judulRekap,
      namaYayasan: PENGATURAN_DOKUMEN.namaYayasan,
      kotaTtd: PENGATURAN_DOKUMEN.kotaTtd,
      jabatanTtd: PENGATURAN_DOKUMEN.jabatanTtd,
      namaTtd: PENGATURAN_DOKUMEN.namaTtd,
      tarifJp: tarif,
    },
    signDate: new Date(),
    daysCount: kolom.length,
    redDates: kolom.flatMap((k, i) => (k.merah ? [i + 1] : [])),
    dayNumbers: kolom.map((k) => k.nomor),
    periodeLabel: label,
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const namaBerkas = namaBerkasGajian(periode);
  const { unduhBerkas } = await import("./unduh-berkas");
  await unduhBerkas(blob, namaBerkas);
  return namaBerkas;
}

/** Periode gajian yang sedang berjalan menurut mode + jangkar setelan. */
export function periodeRekapBerjalan(): PeriodeGajian {
  const mode = bacaModeGajian();
  const jangkar = bacaJangkar();
  return periodeBerjalan(mode, jangkar) ?? periodePertama(jangkar);
}

export type HasilEksporCepat =
  | { status: "kosong"; periode: PeriodeGajian }
  | {
      status: "berhasil";
      periode: PeriodeGajian;
      namaBerkas: string;
      jumlahGuru: number;
    };

/**
 * Ekspor Excel rekap periode gajian berjalan (ubin Menu Akses Cepat).
 * Bila belum ada sesi Di-ACC pada periode berjalan, TIDAK mengunduh
 * berkas kosong — mengembalikan status "kosong" agar pemanggil
 * menampilkan popup jujur + jalan ke halaman Rekap.
 */
export async function eksporExcelRekapPeriodeBerjalan(): Promise<HasilEksporCepat> {
  const periode = periodeRekapBerjalan();
  const sumber = bacaSumberRekap();
  const hasil = bangunRekapDH(periode, sumber);
  if (hasil.jumlahAcc === 0) {
    return { status: "kosong", periode };
  }
  const kolom = bangunKolomRekap(periode, "periode");
  const namaBerkas = await eksporExcelRekapDH({
    periode,
    tampilan: "periode",
    kolom,
    guru: hasil.guruDH,
    tarif: sumber.tarif,
  });
  return {
    status: "berhasil",
    periode,
    namaBerkas,
    jumlahGuru: hasil.guruDH.length,
  };
}
