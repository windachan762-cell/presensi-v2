"use client";
import { namaTampil } from "../../../lib/nama-gelar";

import { useEffect, useMemo, useRef, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import LogoSekolah from "../../../components/LogoSekolah";
import Link from "next/link";
import AdminNav from "../../../components/AdminNav";
import PdfViewer from "../../../components/PdfViewer";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import AvatarGuru from "../../../components/AvatarGuru";
import type { MasukanSlipAdmin } from "../../../lib/slip-pdf";
import { formatRp } from "../../../lib/admin";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import {
  bacaPengaturanHonor,
  bacaPenyesuaian,
  bacaPenyesuaianPeriode,
  type PenyesuaianGuru,
} from "../../../lib/pengaturan-honor";
import {
  NAMA_BULAN,
  bacaJangkar,
  bacaModeGajian,
  daftarPeriode,
  hariIniWIB,
  labelPeriode,
  labelRentang,
  periodeBerjalan,
  periodePertama,
  statusPeriode,
  type PeriodeGajian,
} from "../../../lib/periode";
import { bacaSesiGabungan } from "../../../lib/sesi-tampil";
import { tarikTtdSekali } from "../../../lib/ttd";
import { jpEfektifSesi } from "../../../lib/sesi";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  bacaMapelGuru,
  gabungGuru,
  penugasanDari,
} from "../../../lib/admin-data";
import {
  bacaJabatan,
  bacaPenugasanJabatan,
  tunjanganJabatanGuru,
} from "../../../lib/jabatan";
import {
  ID_CAIR_AWAL,
  bacaCatatanCair,
  bacaIdCair,
  bacaLabelModeGajian,
  bacaNominalCair,
  pangkasBenderaCairBasi,
  simpanIdCair,
  statusCairGuru,
  type GuruGaji,
} from "../../../lib/admin-gaji";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";
import { bacaDaftarIzin } from "../../../lib/izin";
import { kirimNotif } from "../../../lib/notifikasi";
import { bacaMetodePembayaranCermin, labelMetodePembayaran } from "../../../lib/metode-pembayaran";
import "../admin.css";
import "./gaji.css";

/* ---------- Ikon ---------- */

function CapIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
      <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
      <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
      <path d="M13.7 20a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  );
}

function MoneyIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 9.5h.01M18 14.5h.01" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg width={14} height={14} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

/** guruId penyesuaian = slug nama guru (gelar dibuang), mis. "ahmad-fauzi". */
function slugGuru(nama: string): string {
  const tanpaGelarDepan = nama.replace(/^(ustadzah|ustadz|ust\.?)\s+/i, "");
  const inti = tanpaGelarDepan.split(",")[0] ?? tanpaGelarDepan;
  return inti
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ---------- Halaman ---------- */

type Filter = "semua" | "belum" | "cair";

type Modal =
  | { tipe: "satu"; guru: GuruGaji }
  | { tipe: "semua" }
  | { tipe: "slip"; guru: GuruGaji }
  | null;

export default function AdminGajiPage() {
  /* Daftar gaji DIBANGUN dari dataset guru penuh (F2) — dulu memakai
     daftar contoh hardcoded GAJI_GURU sehingga guru dataset baru
     tidak pernah muncul di halaman ini. */
  const [daftarGaji, setDaftarGaji] = useState<GuruGaji[]>([]);
  const [idCair, setIdCair] = useState<string[]>([...ID_CAIR_AWAL]);
  /** Nominal tercatat saat pencairan sah, per id guru. */
  const [nominalCair, setNominalCair] = useState<Record<string, number>>({});
  const [labelMode, setLabelMode] = useState("Periode Penggajian 2 Minggu");
  /** Seluruh periode gajian sah (pertama s.d. berjalan) + terpilih. */
  const [daftarPeriodeGaji, setDaftarPeriodeGaji] = useState<PeriodeGajian[]>([]);
  const [periodeTerpilih, setPeriodeTerpilih] = useState<PeriodeGajian | null>(null);
  const [sheetPeriode, setSheetPeriode] = useState(false);
  const kunciPeriodeRef = useRef("");
  const labelPeriodeAktif = periodeTerpilih ? labelPeriode(periodeTerpilih) : "";
  /** Tarif per JP yang berlaku dari Pengaturan Honor. */
  const [tarifJp, setTarifJp] = useState(100000);
  /** Tunjangan jabatan per id guru gaji (dari dataset Data Guru). */
  const [tunjangan, setTunjangan] = useState<Record<string, number>>({});
  const [namaJabatan, setNamaJabatan] = useState<Record<string, string>>({});
  /** Nominal honor per guru dari tarif BEKU sesi (sama dengan slip). */
  const [nominalSesi, setNominalSesi] = useState<
    Record<string, { mengajar: number; piket: number }>
  >({});
  const [filter, setFilter] = useState<Filter>("semua");
  const [modal, setModal] = useState<Modal>(null);
  /** Total penyesuaian (bonus − pengurangan) periode berjalan per id guru. */
  const [penyesuaian, setPenyesuaian] = useState<Record<string, number>>({});
  /** Entri penyesuaian periode berjalan per id guru (untuk slip PDF). */
  const [entriPenyesuaian, setEntriPenyesuaian] = useState<
    Record<string, PenyesuaianGuru[]>
  >({});
  const [mengunduhPdf, setMengunduhPdf] = useState(false);
  const [menyiapkanPratinjau, setMenyiapkanPratinjau] = useState(false);
  const [pratinjauSlip, setPratinjauSlip] = useState<{
    blob: Blob;
    nama: string;
  } | null>(null);

  /* Muat (ulang) seluruh data gaji dari cermin lokal. Dipanggil
     saat halaman dibuka DAN setiap tarikan server selesai —
     tanpa ini halaman yang dibuka sebelum tarikan selesai
     menampilkan nominal basi (kelas bug yang sama dengan
     halaman Data). */
  function muatGaji(kunciTarget: string = kunciPeriodeRef.current) {
    setLabelMode(bacaLabelModeGajian());
    /* Seluruh periode sah: dari periode pertama (jangkar/data paling
       awal hasil pulihkan) sampai periode sedang berjalan — mentok
       di kedua ujung, tanpa periode masa depan. */
    const mode = bacaModeGajian();
    const jangkar = bacaJangkar();
    const tanggalData = [
      ...bacaSesiGabungan().map((x) => x.tanggal),
      ...bacaPenyesuaian().map((x) => x.tanggal),
      ...bacaDaftarIzin().map((x) => x.mulai),
    ];
    const semua = daftarPeriode(mode, jangkar, hariIniWIB(), tanggalData);
    const sah = semua.filter((x) => statusPeriode(x) !== "Akan Datang");
    const daftar = sah.length > 0 ? sah : semua.slice(0, 1);
    setDaftarPeriodeGaji(daftar);
    const berjalan = periodeBerjalan(mode, jangkar);
    const periode =
      daftar.find((x) => x.kunci === kunciTarget) ??
      (berjalan && daftar.find((x) => x.kunci === berjalan.kunci)) ??
      daftar[daftar.length - 1] ??
      periodePertama(jangkar);
    kunciPeriodeRef.current = periode.kunci;
    setPeriodeTerpilih(periode);
    setIdCair(bacaIdCair(periode.kunci));
    setNominalCair(bacaNominalCair(periode.kunci));
    setTarifJp(bacaPengaturanHonor().tarifJp);
    /* F2: susun daftar dari DATASET GURU PENUH (gabungGuru, pola yang
       sama dengan halaman Data). JP mengajar & piket dihitung dari
       sesi Di-ACC guru itu pada periode berjalan (sumber gabungan
       yang sama dengan halaman Honor guru & slip). Guru tanpa sesi
       tetap tampil dengan 0 JP — tidak ada nama contoh yang tersisa. */
    const dataset = gabungGuru(
      bacaGuruTambahan(),
      bacaGuruEdit(),
      bacaGuruTerhapus(),
    );
    const petaMapel = bacaMapelGuru();
    const semuaSesi = bacaSesiGabungan();
    const tarifBerjalan = bacaPengaturanHonor().tarifJp;
    const petaNominalSesi: Record<string, { mengajar: number; piket: number }> = {};
    const dibangun: GuruGaji[] = dataset.map((g) => {
      const slug = slugGuru(g.nama);
      let jp = 0;
      let piket = 0;
      let nominalMengajar = 0;
      let nominalPiket = 0;
      for (const s of semuaSesi) {
        if (
          slugGuru(s.guruNama) === slug &&
          s.statusVerifikasi === "acc" &&
          s.tanggal >= periode.dari &&
          s.tanggal < periode.sampai
        ) {
          const tarifSesi =
            typeof s.hasilBeku?.tarifJp === "number" && s.hasilBeku.tarifJp > 0
              ? s.hasilBeku.tarifJp
              : tarifBerjalan;
          if (s.jenis === "piket") {
            piket += jpEfektifSesi(s);
            nominalPiket += jpEfektifSesi(s) * tarifSesi;
          } else {
            jp += jpEfektifSesi(s);
            nominalMengajar += jpEfektifSesi(s) * tarifSesi;
          }
        }
      }
      petaNominalSesi[g.id] = { mengajar: nominalMengajar, piket: nominalPiket };
      const mapelTugas = Array.from(
        new Set(penugasanDari(petaMapel, g).map((p) => p.mapel)),
      );
      return {
        id: g.id,
        nama: g.nama,
        inisial: g.inisial,
        email: g.email,
        mapel: mapelTugas.length > 0 ? mapelTugas.join(", ") : g.mapel,
        jenjang: g.jenjang,
        jp,
        piket,
        potongan: 0,
        bersih: 0,
      };
    });
    setDaftarGaji(dibangun);
    setNominalSesi(petaNominalSesi);
    /* Aturan tunggal tunjangan (lib/jabatan) — sama dengan
       Honor guru & Rekap DH. */
    const katalogJabatan = bacaJabatan();
    const penugasanJabatan = bacaPenugasanJabatan();
    const petaTunjangan: Record<string, number> = {};
    const petaNamaJabatan: Record<string, string> = {};
    for (const g of dataset) {
      const hasil = tunjanganJabatanGuru(g, katalogJabatan, penugasanJabatan);
      petaTunjangan[g.id] = hasil.nominal;
      if (hasil.jabatan) petaNamaJabatan[g.id] = hasil.jabatan.nama;
    }
    setTunjangan(petaTunjangan);
    setNamaJabatan(petaNamaJabatan);
    const peta: Record<string, number> = {};
    const petaEntri: Record<string, PenyesuaianGuru[]> = {};
    for (const g of dataset) {
      const entri = bacaPenyesuaianPeriode(slugGuru(g.nama), periode.dari, periode.sampai);
      if (entri.length > 0) {
        petaEntri[g.id] = entri;
        peta[g.id] = entri.reduce(
          (s, p) => s + (p.jenis === "bonus" ? p.nominal : -p.nominal),
          0
        );
      }
    }
    setPenyesuaian(peta);
    setEntriPenyesuaian(petaEntri);
  }

  useEffect(() => {
    /* Tarik setelan TTD sejak halaman dimuat agar cermin siap
       sebelum slip dibangun (balapan unduh pertama). */
    tarikTtdSekali();
    /* Bendera cair basi (Rp0 terlanjur cair, bug lama) hanya
       dipangkas bila cermin dataset+bendera sudah ada
       SEBELUM halaman dibuka (perangkat yang datanya menetap)
       dan sesudah jeda agar tarikan server sempat menyegarkan
       nominal — perangkat segar dengan cermin kosong tidak
       boleh memangkas bendera sah yang belum tertarik. */
    const cerminMenetap = [
      "presensi-v2:admin-guru-tambahan",
      "presensi-v2:admin-gaji-cair",
    ].every((k) => window.localStorage.getItem(k) !== null);
    muatGaji();
    const segarkan = () => muatGaji();
    window.addEventListener(EVENT_SINKRON_SERVER, segarkan);
    let pewaktu: number | undefined;
    if (cerminMenetap) {
      pewaktu = window.setTimeout(() => {
        const dipangkas = pangkasBenderaCairBasi(
          nominalTerbaruRef.current,
          kunciPeriodeRef.current || undefined,
        );
        if (dipangkas.length > 0) {
          setIdCair(bacaIdCair(kunciPeriodeRef.current));
          setNominalCair(bacaNominalCair(kunciPeriodeRef.current));
        }
      }, 2500);
    }
    return () => {
      window.removeEventListener(EVENT_SINKRON_SERVER, segarkan);
      if (pewaktu !== undefined) window.clearTimeout(pewaktu);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Susun masukan slip guru ini (dipakai bersama Unduh & Pratinjau). */
  function bangunMasukanSlip(g: GuruGaji): MasukanSlipAdmin {
    const periode = periodeTerpilih ?? periodeBerjalan() ?? periodePertama();
    const slug = slugGuru(g.nama);
    const sesi = bacaSesiGabungan().filter(
      (s) =>
        slugGuru(s.guruNama) === slug &&
        s.tanggal >= periode.dari &&
        s.tanggal < periode.sampai
    );
    const recordGuru = gabungGuru(
      bacaGuruTambahan(),
      bacaGuruEdit(),
      bacaGuruTerhapus()
    ).find((x) => slugGuru(x.nama) === slug);
    const nip = recordGuru?.nip ?? "";
    const catatan = bacaCatatanCair(periode.kunci)[g.id];
    return {
      namaGuru: g.nama,
      nip,
      labelPeriode: labelPeriode(periode),
      sesi,
      penyesuaian: entriPenyesuaian[g.id] ?? [],
      mode: "periode",
      periode,
      kodeGuru: g.id,
      emailGuru: recordGuru?.email,
      jabatan:
        namaJabatan[g.id] ??
        (g.mapel ? `Guru ${g.mapel.split(",")[0].trim()}` : undefined),
      jenjangPenugasan: g.jenjang.replace("/", " & "),
      tunjanganJabatan: {
        nominal: tunjangan[g.id] ?? 0,
        namaJabatan: namaJabatan[g.id] ?? null,
      },
      statusPembayaran: {
        status: statusCair(g),
        tanggalCairLabel: catatan?.waktu
          ? new Intl.DateTimeFormat("id-ID", {
              timeZone: "Asia/Jakarta",
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            }).format(new Date(catatan.waktu)) + " WIB"
          : undefined,
        metode: bacaMetodePembayaranCermin(),
      },
    };
  }

  /** Unduh slip PDF resmi guru ini (generator bersama lib/slip-pdf). */
  async function unduhPdfSlip(g: GuruGaji) {
    if (mengunduhPdf) return;
    setMengunduhPdf(true);
    try {
      const { unduhSlipPdf } = await import("../../../lib/slip-pdf");
      await unduhSlipPdf(bangunMasukanSlip(g));
    } catch (e) {
      mintaPopupHasil({
        sukses: false,
        judul: "Slip Gaji Gagal Dibuat",
        pesan: e instanceof Error && e.message ? e.message : "Terjadi kesalahan tak terduga.",
      });
    } finally {
      setMengunduhPdf(false);
    }
  }

  /** Pratinjau slip guru ini di penampil PDF (PdfViewer). */
  async function pratinjauPdfSlip(g: GuruGaji) {
    if (menyiapkanPratinjau) return;
    setMenyiapkanPratinjau(true);
    try {
      const masukan = bangunMasukanSlip(g);
      const { buatBlobSlipPdf } = await import("../../../lib/slip-pdf");
      const blob = await buatBlobSlipPdf(masukan);
      setPratinjauSlip({
        blob,
        nama: `Slip Gaji ${g.nama} ${masukan.labelPeriode}.pdf`.replace(
          /[/\\?%*:|"<>]/g,
          "-"
        ),
      });
    } catch (e) {
      mintaPopupHasil({
        sukses: false,
        judul: "Pratinjau Slip Gagal Dibuat",
        pesan: e instanceof Error && e.message ? e.message : "Terjadi kesalahan tak terduga.",
      });
    } finally {
      setMenyiapkanPratinjau(false);
    }
  }

  /**
   * Nominal bersih DIHITUNG dari komponen (tidak pernah dari angka
   * statis): (JP mengajar + JP piket) × tarif berlaku + tunjangan
   * jabatan − potongan. JP piket ikut dibayar, sama seperti halaman
   * Honor guru & slip PDF.
   */
  const bersihDasar = (g: GuruGaji) =>
    (nominalSesi[g.id]
      ? nominalSesi[g.id].mengajar + nominalSesi[g.id].piket
      : (g.jp + g.piket) * tarifJp) +
    (tunjangan[g.id] ?? 0) -
    g.potongan;

  /** Nominal bersih akhir = bersih komponen + penyesuaian periode berjalan. */
  const bersihAkhir = (g: GuruGaji) => bersihDasar(g) + (penyesuaian[g.id] ?? 0);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModal(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  /* Status cair SATU aturan terpusat (lib/admin-gaji): nominal
     ≤ Rp0 = tanpa-honor, tidak pernah dihitung sudah cair
     walau bendera lama tersimpan. */
  const statusCair = (g: GuruGaji) =>
    statusCairGuru(bersihAkhir(g), idCair.includes(g.id), nominalCair[g.id]);
  const daftarBelum = daftarGaji.filter((g) => statusCair(g) === "belum-cair");
  const daftarCair = daftarGaji.filter((g) => statusCair(g) === "sudah-cair");
  const daftarTanpaHonor = daftarGaji.filter(
    (g) => statusCair(g) === "tanpa-honor",
  );
  const totalBersih = daftarGaji.reduce((s, g) => s + bersihAkhir(g), 0);
  const totalBelum = daftarBelum.reduce((s, g) => s + bersihAkhir(g), 0);
  /* Nominal bersih terbaru per id, untuk pemangkasan bendera
     basi tertunda di efek mount. */
  const nominalTerbaruRef = useRef<Record<string, number>>({});
  nominalTerbaruRef.current = Object.fromEntries(
    daftarGaji.map((g) => [g.id, bersihAkhir(g)]),
  );
  const tampil =
    filter === "semua" ? daftarGaji : filter === "belum" ? daftarBelum : daftarCair;

  function cairkan(ids: string[]) {
    /* Gerbang logika: hanya nominal > Rp0 yang belum cair yang
       diproses; sisanya dilewati dan dilaporkan, tidak pernah
       ditandai cair diam-diam. */
    const diproses = daftarGaji.filter(
      (g) => ids.includes(g.id) && statusCair(g) === "belum-cair",
    );
    const dilewati = ids.length - diproses.length;
    setModal(null);
    if (diproses.length === 0) {
      mintaPopupHasil({
        sukses: false,
        judul: "Tidak Ada yang Dicairkan",
        pesan:
          "Nominal bersih guru yang dipilih Rp0 atau minus, sehingga tidak ada honor yang dapat dicairkan pada periode ini.",
      });
      return;
    }
    const totalCair = diproses.reduce((s, g) => s + bersihAkhir(g), 0);
    const waktuCair = new Date().toISOString();
    const catatanBaru = Object.fromEntries(
      diproses.map((g) => [
        g.id,
        { nominal: bersihAkhir(g), waktu: waktuCair },
      ]),
    );
    setIdCair((prev) => {
      const baru = Array.from(
        new Set([...prev, ...diproses.map((g) => g.id)]),
      );
      simpanIdCair(baru, kunciPeriodeRef.current || undefined, catatanBaru);
      return baru;
    });
    setNominalCair((prev) => ({
      ...prev,
      ...Object.fromEntries(
        diproses.map((g) => [g.id, bersihAkhir(g)]),
      ),
    }));
    /* Efek sisi guru: tiap guru yang benar-benar dicairkan
       menerima notifikasi loncengnya sendiri; yang dilewati
       (Rp0/minus) tidak menerima apa-apa. Status di halaman
       Honor guru membaca record gaji-cair yang sama. */
    for (const g of diproses) {
      kirimNotif(
        { tipe: "nama", nama: g.nama },
        "gaji",
        "Honor Sudah Dicairkan",
        `Honor periode ${labelPeriodeAktif} sudah dicairkan: ${formatRp(bersihAkhir(g))}.`,
        { tautan: "/honor", peristiwa: "gaji-cair" }
      );
    }
    mintaPopupHasil({
      sukses: true,
      judul: "Gaji Dicairkan",
      pesan:
        (diproses.length === 1
          ? `Gaji ${diproses[0].nama} sebesar ${formatRp(totalCair)} telah ditandai sudah cair untuk periode ini.`
          : `${diproses.length} guru telah ditandai sudah cair dengan total ${formatRp(totalCair)} untuk periode ini.`) +
        (dilewati > 0
          ? `\n${dilewati} guru dilewati karena nominal bersihnya Rp0 atau minus.`
          : ""),
    });
  }

  const totalJpPeriode = daftarGaji.reduce((n, g) => n + g.jp + g.piket, 0);
  const totalSudahCair = daftarCair.reduce((n, g) => n + bersihAkhir(g), 0);
  const indeksPeriode = periodeTerpilih
    ? daftarPeriodeGaji.findIndex((x) => x.kunci === periodeTerpilih.kunci)
    : -1;
  const periodeSebelum =
    indeksPeriode > 0 ? daftarPeriodeGaji[indeksPeriode - 1] : null;
  const periodeSesudah =
    indeksPeriode >= 0 && indeksPeriode < daftarPeriodeGaji.length - 1
      ? daftarPeriodeGaji[indeksPeriode + 1]
      : null;
  const statusTerpilih = periodeTerpilih
    ? statusPeriode(periodeTerpilih)
    : null;
  /* Grup pemilih: Tahun → Bulan mulai (pola sheet Honor guru). */
  const grupPeriode = useMemo(() => {
    const perTahun = new Map<number, Map<number, PeriodeGajian[]>>();
    for (const x of daftarPeriodeGaji) {
      const y = Number(x.dari.slice(0, 4));
      const m = Number(x.dari.slice(5, 7));
      if (!perTahun.has(y)) perTahun.set(y, new Map());
      const perBulan = perTahun.get(y)!;
      if (!perBulan.has(m)) perBulan.set(m, []);
      perBulan.get(m)!.push(x);
    }
    return Array.from(perTahun.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([tahun, perBulan]) => ({
        tahun,
        bulan: Array.from(perBulan.entries())
          .sort((a, b) => b[0] - a[0])
          .map(([bln, items]) => ({
            nama: NAMA_BULAN[bln - 1],
            items: [...items].reverse(),
          })),
      }));
  }, [daftarPeriodeGaji]);
  function pilihPeriode(x: PeriodeGajian) {
    setSheetPeriode(false);
    if (x.kunci !== kunciPeriodeRef.current) muatGaji(x.kunci);
  }

  return (
    <>
      <div className="a-shell">
        <header className="a-header">
          <span className="a-logo">
            <LogoSekolah>
              <CapIcon />
            </LogoSekolah>
          </span>
          <div>
            <h1>Kelola Gaji &amp; Honor</h1>
            <p className="a-sub"><NamaSekolah /> (SMP &amp; SMA)</p>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <Link href="/admin/honor" className="g-tautan-honor">
          Honor &amp; Penyesuaian
          <span aria-hidden="true">-&gt;</span>
        </Link>

        {/* Kartu periode & ringkasan */}
        <section className="a-card" aria-label="Ringkasan periode penggajian">
          <div className="g-periode-atas">
            <div>
              <span className="g-label-periode">
                <CalendarIcon />
                {labelMode}
              </span>
              <h2 className="g-judul-periode">Periode: {labelPeriodeAktif || "…"}</h2>
            </div>
            <span
              className={
                "a-pill " +
                (statusTerpilih === "Sedang Berjalan"
                  ? "a-pill-mint"
                  : "a-pill-abu")
              }
            >
              <span className="g-dot" />
              {statusTerpilih ?? "…"}
            </span>
          </div>

          {/* Pemilih seluruh periode gajian: panah mentok di periode
              pertama & periode berjalan; sheet Tahun → Bulan. */}
          <div className="g-pemilih-periode">
            <button
              type="button"
              className="g-panah-periode"
              aria-label="Periode sebelumnya"
              disabled={!periodeSebelum}
              onClick={() => periodeSebelum && pilihPeriode(periodeSebelum)}
            >
              ‹
            </button>
            <button
              type="button"
              className="g-tombol-periode"
              onClick={() => setSheetPeriode(true)}
              aria-haspopup="dialog"
            >
              <CalendarIcon />
              <span>
                {periodeTerpilih
                  ? labelRentang(
                      periodeTerpilih.dari,
                      periodeTerpilih.akhirInklusif,
                    )
                  : "…"}
              </span>
              <span aria-hidden="true">›</span>
            </button>
            <button
              type="button"
              className="g-panah-periode"
              aria-label="Periode berikutnya"
              disabled={!periodeSesudah}
              onClick={() => periodeSesudah && pilihPeriode(periodeSesudah)}
            >
              ›
            </button>
          </div>
          <p className="g-catatan-periode">
            {daftarBelum.length > 0
              ? statusTerpilih === "Arsip"
                ? "Periode arsip — tunggakan yang belum cair tetap bisa dicairkan."
                : "Siap dicairkan."
              : daftarCair.length > 0
                ? "Semua sudah cair pada periode ini."
                : "Belum ada honor pada periode ini."}
          </p>

          <div className="g-kotak-total">
            <p className="g-total-label">Total Anggaran Gaji Seluruh Guru</p>
            <div className="g-total-baris">
              <span className="g-total-angka">{formatRp(totalBersih)}</span>
              <span className="g-total-guru">{daftarGaji.length} Guru (SMP &amp; SMA)</span>
            </div>
            <div className="g-rincian-cair">
              <div>
                <p className="g-rincian-label">Total JP (Mengajar + Piket)</p>
                <p className="g-rincian-nilai">{totalJpPeriode} JP</p>
              </div>
              <div>
                <p className="g-rincian-label">Sudah Cair</p>
                <p className="g-rincian-nilai g-nilai-hijau">
                  {daftarCair.length} Guru · {formatRp(totalSudahCair)}
                </p>
              </div>
              <div>
                <p className="g-rincian-label">Belum Cair</p>
                <p className="g-rincian-nilai g-nilai-merah">
                  {daftarBelum.length} Guru · {formatRp(totalBelum)}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="a-btn a-btn-oranye a-btn-penuh g-btn-proses"
            disabled={daftarBelum.length === 0}
            onClick={() => setModal({ tipe: "semua" })}
          >
            <MoneyIcon />
            Proses &amp; Cairkan Semua
          </button>
        </section>

        {/* Filter status */}
        <div className="a-filter-row g-filter-row" role="tablist" aria-label="Filter status pencairan">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "semua"}
            className={"a-filter" + (filter === "semua" ? " aktif" : "")}
            onClick={() => setFilter("semua")}
          >
            Semua ({daftarGaji.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "belum"}
            className={"a-filter" + (filter === "belum" ? " aktif" : "")}
            onClick={() => setFilter("belum")}
          >
            Belum Cair ({daftarBelum.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "cair"}
            className={"a-filter" + (filter === "cair" ? " aktif" : "")}
            onClick={() => setFilter("cair")}
          >
            Sudah Cair ({daftarCair.length})
          </button>
        </div>

        {/* Daftar guru */}
        <h2 className="a-judul-seksi g-judul">
          Daftar Gaji &amp; Honor Guru
          <span className="a-kanan">Periode {labelPeriodeAktif || "…"}</span>
        </h2>
        <div className="g-daftar">
          {tampil.map((g) => {
            const status = statusCair(g);
            const cair = status === "sudah-cair";
            const adj = penyesuaian[g.id] ?? 0;
            const idx = daftarGaji.indexOf(g);
            return (
              <article
                key={g.id}
                className="a-card g-kartu"
                onClick={() => setModal({ tipe: "slip", guru: g })}
              >
                <div className="g-kartu-atas">
                  <div className="g-identitas">
                    <AvatarGuru
                      email={g.email}
                      inisial={g.inisial}
                      nama={g.nama}
                      kelas={
                        "a-avatar" +
                        (cair ? " a-avatar-abu" : idx % 2 === 1 ? " a-avatar-peach" : "")
                      }
                    />
                    <div>
                      <h3>{namaTampil(g.nama)}</h3>
                      <p>
                        {g.mapel} • {g.jenjang}
                      </p>
                    </div>
                  </div>
                  {status === "sudah-cair" ? (
                    <span className="a-pill a-pill-mint">
                      <CheckIcon className="g-cek" />
                      Sudah Cair
                    </span>
                  ) : status === "tanpa-honor" ? (
                    <span className="a-pill a-pill-abu">Belum Ada Honor</span>
                  ) : (
                    <span className="a-pill a-pill-peach">Menunggu</span>
                  )}
                </div>

                <div className="g-bilah">
                  <span>
                    {g.jp} JP + {g.piket} Piket
                  </span>
                  {g.potongan > 0 ? (
                    <span className="g-potongan">
                      Potongan: -{formatRp(g.potongan)}
                    </span>
                  ) : (
                    <span className="g-potongan-nol">Potongan: {formatRp(0)}</span>
                  )}
                </div>

                <div className="g-kartu-bawah">
                  <div>
                    <p className="g-label-bersih">Nominal Bersih</p>
                    <p className="g-bersih">{formatRp(bersihAkhir(g))}</p>
                    {adj !== 0 && (
                      <p className="g-penyesuaian">
                        {adj > 0 ? "+" : "-"} Penyesuaian: {formatRp(Math.abs(adj))}
                      </p>
                    )}
                  </div>
                  {status !== "belum-cair" ? null : (
                    <button
                      type="button"
                      className="a-btn a-btn-oranye"
                      onClick={(e) => {
                        e.stopPropagation();
                        setModal({ tipe: "satu", guru: g });
                      }}
                    >
                      <SendIcon />
                      Cairkan
                    </button>
                  )}
                </div>
              </article>
            );
          })}
          {tampil.length === 0 && (
            <p className="a-kosong">Tidak ada guru pada filter ini.</p>
          )}
        </div>
      </div>

      <AdminNav aktif="gaji" />

      {/* Modal konfirmasi cairkan satu guru */}
      {modal?.tipe === "satu" && (
        <div className="a-modal-latar" onClick={() => setModal(null)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi pencairan gaji"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setModal(null)}>
              <CloseIcon />
            </button>
            <h2>Cairkan Gaji &amp; Honor</h2>
            <p className="a-modal-sub">{namaTampil(modal.guru.nama)}</p>
            <div className="a-kotak-info">
              <div className="g-slip-baris">
                <span className="g-slip-label">Periode</span>
                <span className="g-slip-nilai">{labelPeriodeAktif || "…"}</span>
              </div>
              <div className="g-slip-baris">
                <span className="g-slip-label">Nominal Bersih</span>
                <span className="g-slip-nilai">{formatRp(bersihAkhir(modal.guru))}</span>
              </div>
            </div>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-oranye a-btn-penuh"
                onClick={() => cairkan([modal.guru.id])}
              >
                <SendIcon />
                Cairkan Sekarang
              </button>
              <button
                type="button"
                className="a-btn a-btn-outline a-btn-penuh"
                onClick={() => setModal(null)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal konfirmasi cairkan semua */}
      {modal?.tipe === "semua" && (
        <div className="a-modal-latar" onClick={() => setModal(null)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi pencairan semua gaji"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setModal(null)}>
              <CloseIcon />
            </button>
            <h2>Proses &amp; Cairkan Semua</h2>
            <p className="a-modal-sub">
              {daftarBelum.length} guru masih menunggu pencairan pada periode ini.
              {daftarTanpaHonor.length > 0 &&
                ` ${daftarTanpaHonor.length} guru dilewati karena nominal bersihnya Rp0 atau minus.`}
            </p>
            <div className="a-kotak-info">
              <div className="g-slip-baris">
                <span className="g-slip-label">Jumlah Guru</span>
                <span className="g-slip-nilai">{daftarBelum.length} Guru</span>
              </div>
              <div className="g-slip-baris">
                <span className="g-slip-label">Total Nominal</span>
                <span className="g-slip-nilai">{formatRp(totalBelum)}</span>
              </div>
            </div>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-oranye a-btn-penuh"
                onClick={() =>
                  cairkan(
                    [...daftarBelum, ...daftarTanpaHonor].map((g) => g.id),
                  )
                }
              >
                <MoneyIcon />
                Cairkan Sekarang
              </button>
              <button
                type="button"
                className="a-btn a-btn-outline a-btn-penuh"
                onClick={() => setModal(null)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal slip ringkas */}
      {modal?.tipe === "slip" && (
        <div className="a-modal-latar" onClick={() => setModal(null)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Slip gaji dan honor guru"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setModal(null)}>
              <CloseIcon />
            </button>
            <h2>Slip Gaji &amp; Honor — {modal.guru.nama}</h2>
            <p className="a-modal-sub">
              {modal.guru.mapel} • {modal.guru.jenjang}
            </p>
            <div className="a-kotak-info">
              <div className="g-slip-baris">
                <span className="g-slip-label">Periode</span>
                <span className="g-slip-nilai">{labelPeriodeAktif || "…"}</span>
              </div>
              <div className="g-slip-baris">
                <span className="g-slip-label">Mengajar</span>
                <span className="g-slip-nilai">{modal.guru.jp} JP</span>
              </div>
              <div className="g-slip-baris">
                <span className="g-slip-label">Honor Mengajar</span>
                <span className="g-slip-nilai">
                  {modal.guru.jp} JP = {formatRp(nominalSesi[modal.guru.id]?.mengajar ?? modal.guru.jp * tarifJp)}
                </span>
              </div>
              <div className="g-slip-baris">
                <span className="g-slip-label">Tunjangan Jabatan</span>
                <span className="g-slip-nilai">{formatRp(tunjangan[modal.guru.id] ?? 0)}</span>
              </div>
              <div className="g-slip-baris">
                <span className="g-slip-label">Piket</span>
                <span className="g-slip-nilai">{modal.guru.piket} Sesi</span>
              </div>
              <div className="g-slip-baris">
                <span className="g-slip-label">Potongan</span>
                {modal.guru.potongan > 0 ? (
                  <span className="g-slip-nilai merah">
                    -{formatRp(modal.guru.potongan)}
                  </span>
                ) : (
                  <span className="g-slip-nilai">{formatRp(0)}</span>
                )}
              </div>
              {(penyesuaian[modal.guru.id] ?? 0) !== 0 && (
                <div className="g-slip-baris">
                  <span className="g-slip-label">Penyesuaian</span>
                  <span className="g-slip-nilai">
                    {(penyesuaian[modal.guru.id] ?? 0) > 0 ? "+" : "-"}
                    {formatRp(Math.abs(penyesuaian[modal.guru.id] ?? 0))}
                  </span>
                </div>
              )}
              <div className="g-slip-baris">
                <span className="g-slip-label">Status</span>
                {statusCair(modal.guru) === "sudah-cair" ? (
                  <span className="a-pill a-pill-mint">
                    <CheckIcon className="g-cek" />
                    Sudah Cair
                  </span>
                ) : statusCair(modal.guru) === "tanpa-honor" ? (
                  <span className="a-pill a-pill-abu">Belum Ada Honor</span>
                ) : (
                  <span className="a-pill a-pill-peach">Menunggu</span>
                )}
              </div>
              <div className="g-slip-baris">
                <span className="g-slip-label">Metode Pembayaran</span>
                <span className="g-slip-nilai">
                  {labelMetodePembayaran(bacaMetodePembayaranCermin())}
                </span>
              </div>
            </div>
            <div className="g-slip-bersih">
              <p className="g-label-bersih">Nominal Bersih</p>
              <p className="g-modal-nominal">{formatRp(bersihAkhir(modal.guru))}</p>
            </div>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-oranye a-btn-penuh"
                disabled={mengunduhPdf}
                onClick={() => unduhPdfSlip(modal.guru)}
              >
                <DownloadIcon />
                {mengunduhPdf ? "Menyiapkan PDF..." : "Unduh PDF"}
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                disabled={menyiapkanPratinjau}
                onClick={() => pratinjauPdfSlip(modal.guru)}
              >
                {menyiapkanPratinjau ? "Menyiapkan Pratinjau..." : "Pratinjau"}
              </button>
              <button
                type="button"
                className="a-btn a-btn-hijau a-btn-penuh"
                onClick={() => setModal(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sheet pemilih seluruh periode gajian: Tahun → Bulan mulai */}
      {sheetPeriode && (
        <div
          className="a-modal-latar"
          onClick={() => setSheetPeriode(false)}
        >
          <div
            className="a-modal g-sheet-periode"
            role="dialog"
            aria-modal="true"
            aria-label="Pilih periode gajian"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="a-modal-x"
              aria-label="Tutup"
              onClick={() => setSheetPeriode(false)}
            >
              <CloseIcon />
            </button>
            <h2>Pilih Periode Gajian</h2>
            <p className="a-modal-sub">
              Seluruh periode dari yang pertama sampai yang sedang
              berjalan.
            </p>
            <div className="g-sheet-isi">
              {grupPeriode.map((g) => (
                <div key={g.tahun}>
                  <p className="g-sheet-tahun">{g.tahun}</p>
                  {g.bulan.map((b) => (
                    <div key={b.nama}>
                      <p className="g-sheet-bulan">{b.nama}</p>
                      {b.items.map((x) => {
                        const st = statusPeriode(x);
                        const aktif = x.kunci === periodeTerpilih?.kunci;
                        return (
                          <button
                            key={x.kunci}
                            type="button"
                            className={
                              "g-baris-periode" + (aktif ? " aktif" : "")
                            }
                            aria-current={aktif || undefined}
                            onClick={() => pilihPeriode(x)}
                          >
                            <span className="g-baris-periode-label">
                              {x.label}
                              <small>
                                {labelRentang(x.dari, x.akhirInklusif)}
                              </small>
                            </span>
                            <span
                              className={
                                "a-pill " +
                                (st === "Sedang Berjalan"
                                  ? "a-pill-mint"
                                  : "a-pill-abu")
                              }
                            >
                              {st}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ))}
              {daftarPeriodeGaji.length === 0 && (
                <p className="a-kosong">Belum ada periode gajian.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {pratinjauSlip && (
        <PdfViewer
          judul="Pratinjau Slip Gaji & Honor"
          namaUnduh={pratinjauSlip.nama}
          sumber={pratinjauSlip.blob}
          onClose={() => setPratinjauSlip(null)}
        />
      )}
    </>
  );
}
