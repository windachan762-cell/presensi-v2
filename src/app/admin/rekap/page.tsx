"use client";
import { bandingNamaAbjad, namaTampil } from "../../../lib/nama-gelar";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";

import { useEffect, useMemo, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import LogoSekolah from "../../../components/LogoSekolah";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import {
  bacaJangkar,
  bacaModeGajian,
  batasBulanNavigasi,
  daftarPeriode,
  hariIniWIB,
  labelPeriode,
  NAMA_BULAN,
  periodeBerjalan,
  periodeDariKunci,
  periodePertama,
  statusPeriode,
  type ModeGajian,
  type PeriodeGajian,
} from "../../../lib/periode";
import {
  bacaPengaturanHonor,
  bacaPenyesuaian,
  formatRp,
  labelPenyesuaian,
  type PenyesuaianGuru,
} from "../../../lib/pengaturan-honor";
import { jpEfektifSesi, type SesiPresensi } from "../../../lib/sesi";
import { bacaSesiGabungan } from "../../../lib/sesi-tampil";
import { bacaDaftarIzin } from "../../../lib/izin";
import {
  bacaJabatan,
  bacaPenugasanJabatan,
  tunjanganJabatanGuru,
  type Jabatan,
  type PetaJabatanGuru,
} from "../../../lib/jabatan";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
  type GuruAdmin,
} from "../../../lib/admin-data";
import {
  hariDalamBulan,
  kalenderBawaan,
  kalenderUntuk,
  kunciBulanKalender,
  PENGATURAN_DOKUMEN,
  simpanKalender,
  hapusKalender,
  slugInti,
  tanggalRentang,
  type KalenderRekap,
} from "./lib";
import "../admin.css";
import "../verifikasi.css";

/* ---------- Ikon ---------- */

function LogoIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5Z" />
      <path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5" />
      <path d="M21.5 9.5V15" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z" />
      <path d="M10 20a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20.5 20.5-4.6-4.6" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

function CalCheckIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="16" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
      <path d="m9 15.5 2.2 2.2 4-4.2" />
    </svg>
  );
}

function ClipboardIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4.5V3h6v1.5" />
      <path d="M9 13h6M9 17h4" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11m0 0 4.5-4.5M12 15 7.5 10.5" />
      <path d="M4 19.5h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/* ---------- Model DH ---------- */

interface KolomTanggal {
  nomor: number;
  ymd: string | null;
  merah: boolean;
}

interface BarisMapelDH {
  mapel: string;
  jenjang: string;
  /** ymd -> JP dibayar + penanda JP Tidak Selesai. */
  perTanggal: Map<string, { jp: number; takSelesai: boolean }>;
  totalJp: number;
}

interface GuruDH {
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

type Tampilan = "periode" | "bulanan";

function tanggalPanjang(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${d} ${NAMA_BULAN[m - 1]} ${y}`;
}

/* ---------- Halaman ---------- */

export default function RekapPage() {
  const [siap, setSiap] = useState(false);
  const [mode, setMode] = useState<ModeGajian>("2minggu");
  const [jangkar, setJangkar] = useState("2026-12-07");
  const [semuaSesi, setSemuaSesi] = useState<SesiPresensi[]>([]);
  const [semuaPenyesuaian, setSemuaPenyesuaian] = useState<PenyesuaianGuru[]>([]);
  const [tanggalIzin, setTanggalIzin] = useState<string[]>([]);
  const [tarif, setTarif] = useState(100000);
  const [guruAdmin, setGuruAdmin] = useState<GuruAdmin[]>([]);
  const [katalogJabatan, setKatalogJabatan] = useState<Jabatan[]>([]);
  const [penugasanJabatan, setPenugasanJabatan] = useState<PetaJabatanGuru>({});
  const [petaKalender, setPetaKalender] = useState<Record<string, KalenderRekap>>({});

  const [tampilan, setTampilan] = useState<Tampilan>("periode");
  const [kunciPeriode, setKunciPeriode] = useState("");
  const [kunciBulan, setKunciBulan] = useState("");
  const [cari, setCari] = useState("");
  const [modalGuru, setModalGuru] = useState<GuruDH | null>(null);
  const [mengekspor, setMengekspor] = useState(false);

  // Kalender rekap (seksi pengaturan di bawah)
  const [kalTahun, setKalTahun] = useState(2026);
  const [kalBulan, setKalBulan] = useState(11); // Desember
  const [kalDays, setKalDays] = useState(31);
  const [kalRed, setKalRed] = useState<number[]>([]);
  const [kalPesan, setKalPesan] = useState("");

  useEffect(() => {
    /* Muat ulang sesudah tarikan server/realtime: perangkat baru
       semula merekap cermin kosong. Pilihan periode pengguna yang
       sudah diubah manual tidak ditimpa sesudah siap pertama. */
    let pertama = true;
    const muat = () => {
    const m = bacaModeGajian();
    const j = bacaJangkar();
    setMode(m);
    setJangkar(j);
    // Audit S1: sesi benih contoh TIDAK lagi dicampur ke rekap —
    // grid & ekspor Excel produksi hanya memuat sesi nyata.
    setSemuaSesi(bacaSesiGabungan());
    setSemuaPenyesuaian(bacaPenyesuaian());
    setTanggalIzin(bacaDaftarIzin().map((x) => x.mulai));
    setTarif(bacaPengaturanHonor().tarifJp);
    setGuruAdmin(gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus()));
    setKatalogJabatan(bacaJabatan());
    setPenugasanJabatan(bacaPenugasanJabatan());
    if (pertama) {
      const berjalan = periodeBerjalan(m, j) ?? periodePertama(j);
      setKunciPeriode(berjalan.kunci);
      const [hy, hm] = hariIniWIB().split("-").map(Number);
      setKunciBulan(`${hy}-${String(hm).padStart(2, "0")}`);
      setKalTahun(hy);
      setKalBulan(hm - 1);
      pertama = false;
    }
    setSiap(true);
    };
    muat();
    window.addEventListener(EVENT_SINKRON_SERVER, muat);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, muat);
  }, []);

  // Muat ulang kalender bulan yang dipilih di seksi pengaturan.
  useEffect(() => {
    if (!siap) return;
    const kal = kalenderUntuk(kalTahun, kalBulan);
    setKalDays(kal.days);
    setKalRed(kal.red);
    setKalPesan("");
    setPetaKalender((prev) => ({
      ...prev,
      [kunciBulanKalender(kalTahun, kalBulan)]: kal,
    }));
  }, [siap, kalTahun, kalBulan]);

  useEffect(() => {
    if (!modalGuru) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalGuru(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalGuru]);

  /* Tanggal data nyata (semua guru) penentu batas bawah pemilih —
     sesudah pulihkan backup lama batas mengikuti isi data. */
  const tanggalData = useMemo(
    () => [
      ...semuaSesi.map((x) => x.tanggal),
      ...semuaPenyesuaian.map((x) => x.tanggal),
      ...tanggalIzin,
    ],
    [semuaSesi, semuaPenyesuaian, tanggalIzin],
  );
  const batas = useMemo(
    () => batasBulanNavigasi(tanggalData, jangkar),
    [tanggalData, jangkar],
  );
  const daftarPeriodeMode = useMemo(
    () => daftarPeriode(mode, jangkar, hariIniWIB(), tanggalData),
    [mode, jangkar, tanggalData]
  );
  const daftarBulan = useMemo(
    () => daftarPeriode("bulan", jangkar, hariIniWIB(), tanggalData),
    [jangkar, tanggalData]
  );

  /* Pilihan tidak pernah keluar daftar mentok walau data/setelan
     berubah di tengah jalan (realtime/pulihkan): jepit masuk. */
  useEffect(() => {
    if (!siap) return;
    if (
      daftarPeriodeMode.length > 0 &&
      !daftarPeriodeMode.some((x) => x.kunci === kunciPeriode)
    ) {
      const berjalan = periodeBerjalan(mode, jangkar);
      const tujuan =
        (berjalan &&
          daftarPeriodeMode.find((x) => x.kunci === berjalan.kunci)) ||
        daftarPeriodeMode[daftarPeriodeMode.length - 1];
      if (tujuan && tujuan.kunci !== kunciPeriode) {
        setKunciPeriode(tujuan.kunci);
      }
    }
    if (
      daftarBulan.length > 0 &&
      !daftarBulan.some((x) => x.kunci === kunciBulan)
    ) {
      const berjalan = periodeBerjalan("bulan", jangkar);
      const tujuan =
        (berjalan && daftarBulan.find((x) => x.kunci === berjalan.kunci)) ||
        daftarBulan[daftarBulan.length - 1];
      if (tujuan && tujuan.kunci !== kunciBulan) {
        setKunciBulan(tujuan.kunci);
      }
    }
  }, [siap, daftarPeriodeMode, daftarBulan, kunciPeriode, kunciBulan, mode, jangkar]);

  const periodeAktif: PeriodeGajian | null = useMemo(() => {
    if (tampilan === "bulanan") {
      return periodeDariKunci(kunciBulan, "bulan", jangkar);
    }
    return (
      periodeDariKunci(kunciPeriode, mode, jangkar) ??
      periodeBerjalan(mode, jangkar) ??
      periodePertama(jangkar)
    );
  }, [tampilan, kunciBulan, kunciPeriode, mode, jangkar]);

  /* Kolom tanggal grid mengikuti tampilan & kalender rekap. */
  const kolom: KolomTanggal[] = useMemo(() => {
    if (!periodeAktif) return [];
    const [y, m] = periodeAktif.dari.split("-").map(Number);
    const bulanKalender =
      tampilan === "bulanan" || periodeAktif.mode === "bulan";
    if (bulanKalender) {
      const kal =
        petaKalender[kunciBulanKalender(y, m - 1)] ??
        kalenderUntuk(y, m - 1);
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
    return tanggalRentang(periodeAktif.dari, periodeAktif.sampai).map((ymd) => {
      const dt = new Date(ymdKeMsUtc(ymd));
      return {
        nomor: Number(ymd.slice(8, 10)),
        ymd,
        merah: dt.getUTCDay() === 0,
      };
    });
  }, [periodeAktif, tampilan, petaKalender]);

  function ymdKeMsUtc(ymd: string): number {
    const [y, m, d] = ymd.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  }

  /* Bangun data DH dari sesi Di-ACC dalam rentang periode aktif. */
  const { guruDH, totalJp, persenHadir, totalPiket, grandTotal } = useMemo(() => {
    const kosong = {
      guruDH: [] as GuruDH[],
      totalJp: 0,
      persenHadir: 0,
      totalPiket: 0,
      grandTotal: 0,
    };
    if (!periodeAktif) return kosong;
    const { dari, sampai } = periodeAktif;
    const dalamRentang = (s: SesiPresensi) =>
      s.tanggal >= dari && s.tanggal < sampai;
    const sesiRentang = semuaSesi.filter(dalamRentang);
    const acc = sesiRentang.filter((s) => s.statusVerifikasi === "acc");

    const perGuru = new Map<
      string,
      { nama: string; sesi: SesiPresensi[] }
    >();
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
        a.mapel.localeCompare(b.mapel, "id-ID")
      );
      const totalJpGuru = baris.reduce((s, b) => s + b.totalJp, 0);
      const honor = totalJpGuru * tarif;

      const idKandidat = new Set<string>([
        slug,
        ...g.sesi.map((s) => s.guruId).filter((x): x is string => Boolean(x)),
      ]);
      const entri = semuaPenyesuaian.filter(
        (p) =>
          idKandidat.has(p.guruId) && p.tanggal >= dari && p.tanggal < sampai
      );
      const bonus = entri
        .filter((p) => p.jenis === "bonus")
        .reduce((s, p) => s + p.nominal, 0);
      const potongan = entri
        .filter((p) => p.jenis === "potongan")
        .reduce((s, p) => s + p.nominal, 0);

      const ga = guruAdmin.find((x) => slugInti(x.nama) === slug);
      /* Aturan tunggal tunjangan (lib/jabatan) — identik dengan
         aturan Rekap DH sebelumnya, kini dipakai semua permukaan. */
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
    };
  }, [
    periodeAktif,
    semuaSesi,
    semuaPenyesuaian,
    tarif,
    guruAdmin,
    katalogJabatan,
    penugasanJabatan,
  ]);

  function namaDariSlug(slug: string): string {
    const ga = guruAdmin.find((x) => slugInti(x.nama) === slug);
    if (ga) return ga.nama;
    return slug
      .split("-")
      .map((k) => k.charAt(0).toUpperCase() + k.slice(1))
      .join(" ");
  }

  const tampil = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    if (!kata) return guruDH;
    return guruDH.filter(
      (g) =>
        g.nama.toLowerCase().includes(kata) ||
        g.baris.some((b) => b.mapel.toLowerCase().includes(kata))
    );
  }, [guruDH, cari]);

  const grandTampil = tampil.reduce((s, g) => s + g.total, 0);

  /* ---------- Ekspor Excel (ExcelJS, format DH persis repo) ---------- */

  async function eksporExcel() {
    if (!periodeAktif || mengekspor) return;
    setMengekspor(true);
    try {
      const { bangunWorkbookDH, namaBerkasGajian } = await import("./excel");
      const label = labelPeriode(periodeAktif);
      const [py, pm] = periodeAktif.dari.split("-").map(Number);
      const bulanKalender =
        tampilan === "bulanan" || periodeAktif.mode === "bulan";

      // Data yang sama dengan grid DH halaman, dibentuk per guru/mapel
      // dengan perDay mengikuti kolom tanggal grid (pola RekapTeacher
      // repo). Pada tampilan kalender, perDay diindeks nomor tanggal
      // sebulan penuh agar JP di luar kolom tampil tetap terhitung di
      // total (persis perilaku repo).
      const teachers = tampil.map((g) => {
        const sumber =
          g.baris.length > 0
            ? g.baris
            : [
                {
                  mapel: "",
                  jenjang: "",
                  perTanggal: new Map<
                    string,
                    { jp: number; takSelesai: boolean }
                  >(),
                  totalJp: 0,
                },
              ];
        return {
          nama: g.nama,
          tunjangan: g.tunjangan,
          bonus: g.bonus,
          potongan: g.potongan,
          baris: sumber.map((b) => {
            let perDay: number[];
            if (bulanKalender) {
              perDay = new Array(hariDalamBulan(py, pm - 1)).fill(0);
              b.perTanggal.forEach((v, ymd) => {
                perDay[Number(ymd.slice(8, 10)) - 1] += v.jp;
              });
            } else {
              perDay = kolom.map((k) =>
                k.ymd ? (b.perTanggal.get(k.ymd)?.jp ?? 0) : 0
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
      const namaBerkas = namaBerkasGajian(periodeAktif);
      const { unduhBerkas } = await import("../../../lib/unduh-berkas");
      await unduhBerkas(blob, namaBerkas);
    } catch (e) {
      const { mintaPopupHasil } = await import("../../../lib/popup-hasil");
      mintaPopupHasil({
        sukses: false,
        judul: "Ekspor Excel Gagal",
        pesan:
          e instanceof Error && e.message
            ? e.message
            : "Terjadi kesalahan tak terduga saat membuat berkas Excel.",
      });
    } finally {
      setMengekspor(false);
    }
  }

  /* ---------- Kalender rekap ---------- */

  function simpanKalenderSekarang() {
    const dibaca = simpanKalender(kalTahun, kalBulan, {
      days: kalDays,
      red: kalRed.filter((n) => n <= kalDays),
    });
    if (dibaca) {
      setKalDays(dibaca.days);
      setKalRed(dibaca.red);
      setPetaKalender((prev) => ({
        ...prev,
        [kunciBulanKalender(kalTahun, kalBulan)]: dibaca,
      }));
      setKalPesan(
        `Tersimpan: ${dibaca.days} hari, ${dibaca.red.length} tanggal merah`
      );
    } else {
      setKalPesan("Gagal menyimpan kalender rekap.");
    }
  }

  function kembalikanKalender() {
    hapusKalender(kalTahun, kalBulan);
    const bawaan = kalenderBawaan(kalTahun, kalBulan);
    setKalDays(bawaan.days);
    setKalRed(bawaan.red);
    setPetaKalender((prev) => ({
      ...prev,
      [kunciBulanKalender(kalTahun, kalBulan)]: bawaan,
    }));
    setKalPesan(
      `Dikembalikan ke bawaan: ${bawaan.days} hari, ${bawaan.red.length} tanggal merah`
    );
  }

  const tahunPilihan = (() => {
    const awal = Number(batas.bawah.slice(0, 4));
    const akhir = Number(batas.atas.slice(0, 4)) + 1;
    return Array.from(
      { length: Math.max(1, akhir - awal + 1) },
      (_, i) => awal + i,
    );
  })();
  const opsiPeriode =
    tampilan === "bulanan" ? daftarBulan : daftarPeriodeMode;
  const kunciAktif = tampilan === "bulanan" ? kunciBulan : kunciPeriode;

  return (
    <div className="a-shell">
      <header className="a-header">
        <span className="a-logo">
          <LogoSekolah>
            <LogoIcon />
          </LogoSekolah>
        </span>
        <div>
          <h1>Rekap Kehadiran Guru</h1>
          <div className="a-sub"><NamaSekolah /></div>
        </div>
        <div className="ms-wadah">
          <ModeSwitch />
          <NotifBell />
        </div>
      </header>

      {/* Pil tampilan: Periode Gajian | Bulanan */}
      <div className="a-filter-row r-tampilan" role="group" aria-label="Tampilan rekap">
        <button
          type="button"
          className={"a-filter" + (tampilan === "periode" ? " aktif" : "")}
          onClick={() => setTampilan("periode")}
        >
          Periode Gajian
        </button>
        <button
          type="button"
          className={"a-filter" + (tampilan === "bulanan" ? " aktif" : "")}
          onClick={() => setTampilan("bulanan")}
        >
          Bulanan
        </button>
      </div>

      <div className="r-periode">
        <label className="a-label" htmlFor="pilih-periode" style={{ marginTop: 0 }}>
          {tampilan === "bulanan" ? "Bulan Rekap" : "Periode Gajian"}
        </label>
        <select
          id="pilih-periode"
          className="a-select"
          value={kunciAktif}
          onChange={(e) =>
            tampilan === "bulanan"
              ? setKunciBulan(e.target.value)
              : setKunciPeriode(e.target.value)
          }
        >
          {opsiPeriode.map((p) => (
            <option key={p.kunci} value={p.kunci}>
              {labelPeriode(p)} ({statusPeriode(p)})
            </option>
          ))}
        </select>
      </div>

      <div className="a-cari">
        <SearchIcon />
        <input
          type="search"
          placeholder="Cari nama guru atau mapel..."
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          aria-label="Cari nama guru atau mapel"
        />
      </div>

      <section className="r-stat-besar" aria-label="Total jam mengajar">
        <div>
          <div className="r-stat-label">Total Jam Mengajar</div>
          <div className="r-stat-nilai">{totalJp} JP</div>
        </div>
        <span className="r-stat-ikon">
          <ClockIcon />
        </span>
      </section>

      <div className="r-stat-grid">
        <div className="a-card r-stat-kecil">
          <div className="r-stat-label">
            Kehadiran
            <span className="r-ikon-hijau">
              <CalCheckIcon />
            </span>
          </div>
          <div className="r-stat-nilai hijau">{persenHadir}%</div>
        </div>
        <div className="a-card r-stat-kecil">
          <div className="r-stat-label">
            Total Piket
            <span className="r-ikon-cokelat">
              <ClipboardIcon />
            </span>
          </div>
          <div className="r-stat-nilai">{totalPiket} Sesi</div>
        </div>
      </div>

      <div className="r-kepala-daftar">
        <div>
          <div className="r-judul-daftar">Daftar Rekap Guru</div>
          <div className="r-sub-daftar">
            Menampilkan {tampil.length} guru
            {periodeAktif ? ` • ${labelPeriode(periodeAktif)}` : ""}
          </div>
        </div>
        <button
          type="button"
          className="a-btn a-btn-oranye"
          onClick={eksporExcel}
          disabled={tampil.length === 0 || mengekspor}
        >
          <DownloadIcon /> {mengekspor ? "Menyiapkan..." : "Ekspor Excel"}
        </button>
      </div>

      <main>
        {!siap ? (
          <div className="a-card">
            <p className="a-kosong">Memuat rekap...</p>
          </div>
        ) : tampil.length === 0 ? (
          <div className="a-card">
            <p className="a-kosong">
              Tidak ada sesi Di-ACC pada periode ini.
            </p>
          </div>
        ) : (
          tampil.map((g) => (
            <div className="a-card r-dh-kartu" key={g.slug}>
              <div className="r-dh-kepala">
                <div className="r-baris-identitas">
                  <span className="r-baris-nama">{namaTampil(g.nama)}</span>
                  <span className="r-baris-mapel">
                    {g.totalJp} JP • Honor {formatRp(g.honor)}
                  </span>
                </div>
                <span className="a-pill a-pill-mint">{formatRp(g.total)}</span>
              </div>

              <div className="r-dh-bungkus">
                <table className="r-dh">
                  <thead>
                    <tr>
                      <th className="r-dh-mapel">Bid. Study</th>
                      <th>Kelas</th>
                      {kolom.map((k, i) => (
                        <th
                          key={i}
                          className={k.merah ? "r-dh-merah" : undefined}
                        >
                          {k.nomor}
                        </th>
                      ))}
                      <th>Jumlah JP</th>
                      <th>Jumlah Honor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.baris.map((b) => (
                      <tr key={b.mapel + b.jenjang}>
                        <td className="r-dh-mapel">{b.mapel}</td>
                        <td>{b.jenjang}</td>
                        {kolom.map((k, i) => {
                          const sel = k.ymd
                            ? b.perTanggal.get(k.ymd)
                            : undefined;
                          return (
                            <td
                              key={i}
                              className={k.merah ? "r-dh-merah" : undefined}
                            >
                              {sel
                                ? `${sel.jp}${sel.takSelesai ? "*" : ""}`
                                : ""}
                            </td>
                          );
                        })}
                        <td className="r-dh-angka">{b.totalJp}</td>
                        <td className="r-dh-angka">
                          {formatRp(b.totalJp * tarif)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="r-dh-kaki">
                <span>Tunjangan Jabatan: {formatRp(g.tunjangan)}</span>
                <button
                  type="button"
                  className="r-dh-sesuai"
                  onClick={() => setModalGuru(g)}
                  disabled={g.entri.length === 0}
                >
                  Bonus: +{formatRp(g.bonus)} • Potongan: −
                  {formatRp(g.potongan)}
                  {g.entri.length > 0 ? " — ketuk untuk rincian" : ""}
                </button>
                <span className="r-dh-total">Total: {formatRp(g.total)}</span>
              </div>
              {g.adaTakSelesai ? (
                <p className="r-dh-catatan">
                  * JP Tidak Selesai — JP yang dibayar lebih kecil dari JP
                  rencana pada tanggal itu.
                </p>
              ) : null}
            </div>
          ))
        )}

        {siap && tampil.length > 0 ? (
          <div className="r-dh-grand">
            <span>JUMLAH TOTAL</span>
            <strong>{formatRp(grandTotal)}</strong>
          </div>
        ) : null}
      </main>

      {/* ---------- Pengaturan Kalender Rekap ---------- */}
      <section className="a-card r-kal" aria-label="Pengaturan kalender rekap">
        <h2 className="r-kal-judul">Pengaturan Kalender Rekap</h2>
        <p className="r-kal-sub">
          Atur jumlah hari dan tanggal merah untuk tampilan &amp; ekspor
          rekap bulanan. Bawaan: jumlah hari kalender asli, tanggal merah
          setiap hari Minggu.
        </p>
        <div className="r-kal-baris">
          <label className="a-label" htmlFor="kal-bulan" style={{ marginTop: 0 }}>
            Bulan
          </label>
          <select
            id="kal-bulan"
            className="a-select"
            value={kalBulan}
            onChange={(e) => setKalBulan(Number(e.target.value))}
          >
            {NAMA_BULAN.map((n, i) => (
              <option key={n} value={i}>
                {n}
              </option>
            ))}
          </select>
          <select
            className="a-select"
            value={kalTahun}
            onChange={(e) => setKalTahun(Number(e.target.value))}
            aria-label="Tahun kalender rekap"
          >
            {tahunPilihan.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="r-kal-baris">
          <label className="a-label" htmlFor="kal-days" style={{ marginTop: 0 }}>
            Jumlah Hari
          </label>
          <input
            id="kal-days"
            className="a-input"
            type="number"
            min={1}
            max={31}
            value={kalDays}
            onChange={(e) => {
              const n = Math.max(
                1,
                Math.min(31, Math.floor(Number(e.target.value) || 1))
              );
              setKalDays(n);
            }}
          />
          <span className="r-kal-info">
            Kalender asli: {hariDalamBulan(kalTahun, kalBulan)} hari
          </span>
        </div>
        <div className="r-kal-grid" role="group" aria-label="Tanggal merah">
          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
            const aktif = kalRed.includes(d);
            const mati = d > kalDays;
            return (
              <button
                key={d}
                type="button"
                className={
                  "r-kal-tgl" + (aktif ? " merah" : "") + (mati ? " mati" : "")
                }
                disabled={mati}
                aria-pressed={aktif}
                onClick={() =>
                  setKalRed((prev) =>
                    aktif ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)
                  )
                }
              >
                {d}
              </button>
            );
          })}
        </div>
        <p className="r-kal-info">
          Ketuk tanggal untuk mengubahnya menjadi tanggal merah atau
          biasa. Tanggal merah terpilih:{" "}
          {kalRed.filter((n) => n <= kalDays).join(", ") || "—"}
        </p>
        <div className="r-kal-aksi">
          <button
            type="button"
            className="a-btn a-btn-hijau"
            onClick={simpanKalenderSekarang}
          >
            Simpan
          </button>
          <button
            type="button"
            className="a-btn a-btn-outline"
            onClick={kembalikanKalender}
          >
            Kembalikan ke Bawaan
          </button>
        </div>
        {kalPesan ? <p className="r-kal-pesan">{kalPesan}</p> : null}
      </section>

      {/* ---------- Modal rincian penyesuaian ---------- */}
      {modalGuru ? (
        <div className="a-modal-latar" onClick={() => setModalGuru(null)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Rincian bonus dan potongan"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setModalGuru(null)}>
              <CloseIcon />
            </button>
            <h2>Rincian Penyesuaian</h2>
            <p className="a-modal-sub">
              {namaTampil(modalGuru.nama)} • {periodeAktif ? labelPeriode(periodeAktif) : ""}
            </p>
            <div className="a-kotak-info">
              {modalGuru.entri.map((p) => (
                <div className="r-sesuai-baris" key={p.id}>
                  <span>
                    {labelPenyesuaian(p)}
                    <span className="r-sesuai-tgl">
                      {" "}
                      • {tanggalPanjang(p.tanggal)}
                    </span>
                  </span>
                  <strong>
                    {p.jenis === "potongan" ? "−" : "+"}
                    {formatRp(p.nominal)}
                  </strong>
                </div>
              ))}
              <div className="r-sesuai-baris">
                <span>Total Bonus</span>
                <strong>+{formatRp(modalGuru.bonus)}</strong>
              </div>
              <div className="r-sesuai-baris">
                <span>Total Potongan</span>
                <strong>−{formatRp(modalGuru.potongan)}</strong>
              </div>
            </div>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-hijau a-btn-penuh"
                onClick={() => setModalGuru(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <AdminNav />
    </div>
  );
}
