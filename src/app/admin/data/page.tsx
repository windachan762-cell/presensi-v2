"use client";
import { namaTampil } from "../../../lib/nama-gelar";

import { FormEvent, useEffect, useMemo, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import LogoSekolah from "../../../components/LogoSekolah";
import "../admin.css";
import "./data.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import AvatarGuru from "../../../components/AvatarGuru";
import ModeSwitch from "../../../components/ModeSwitch";
import { formatRp } from "../../../lib/admin";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import { slugGuru } from "../../../lib/jadwal-guru";
import {
  GuruAdmin,
  Jenjang,
  KatalogMapel,
  PenugasanMapel,
  PetaMapelGuru,
  PeranAkun,
  RESET_AWAL,
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  bacaKatalogMapel,
  bacaMapelGuru,
  bacaMapelGuruMentah,
  bacaResetTersisa,
  gabungGuru,
  hitungPemakaiMapel,
  inisialDariNama,
  penugasanDari,
  simpanGuruEdit,
  simpanGuruEditTunggu,
  simpanGuruTambahan,
  simpanGuruTambahanTunggu,
  simpanGuruTerhapus,
  simpanKatalogMapel,
  simpanMapelGuru,
  simpanMapelGuruTunggu,
  simpanResetTersisa,
  warnaDariNama,
} from "../../../lib/admin-data";
import {
  JABATAN_AWAL,
  Jabatan,
  type PetaJabatanGuru,
  bacaJabatan,
  bacaPenugasanJabatan,
  bacaPenugasanJabatanMentah,
  hapusJabatan,
  hitungPemakaiJabatan,
  jabatanDariSlug,
  simpanJabatan,
  simpanJabatanTunggu,
  simpanPenugasanJabatan,
  simpanPenugasanJabatanTunggu,
  slugDariNama,
  tambahJabatan,
  tetapkanJabatanGuru,
  tunjanganJabatanGuru,
} from "../../../lib/jabatan";
import { peranSesiServer } from "../../../lib/akun-server";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";
import { aturSandiServer } from "../../../lib/auth-klien";

/* ---------- Ikon SVG ---------- */

const IkonTopi = (
  <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 9 12 4l9.5 5L12 14 2.5 9Z" />
    <path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5" />
    <path d="M21.5 9v5" />
  </svg>
);

const IkonLonceng = (
  <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9" />
    <path d="M10 20a2.2 2.2 0 0 0 4 0" />
  </svg>
);

const IkonCari = (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20.5 20.5-4.6-4.6" />
  </svg>
);

const IkonTambah = (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const IkonPutar = (
  <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 12a8 8 0 1 1-2.34-5.66" />
    <path d="M20 3v4h-4" />
  </svg>
);

const IkonCentang = (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m4.5 12.5 5 5 10-11" />
  </svg>
);

const IkonSurat = (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3.5 7 8.5 6 8.5-6" />
  </svg>
);

const IkonId = (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="5" width="19" height="14" rx="2" />
    <circle cx="8.5" cy="11" r="2" />
    <path d="M5.8 16.5c.5-1.4 1.5-2 2.7-2s2.2.6 2.7 2M14.5 9.5H18M14.5 13H18" />
  </svg>
);

const IkonBuku = (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13Z" />
    <path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
  </svg>
);

const IkonPensil = (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3Z" />
  </svg>
);

const IkonTutup = (
  <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const IkonMedali = (
  <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="9" r="5.5" />
    <path d="m8.8 13.5-1.6 7L12 17.8l4.8 2.7-1.6-7" />
  </svg>
);

type FilterJenjang = "Semua" | Jenjang;
type FilterStatus = "Aktif" | "Nonaktif" | "Semua";
const FILTERS: FilterJenjang[] = ["Semua", "SMP", "SMA", "SMP/SMA"];
const FILTER_STATUS: FilterStatus[] = ["Aktif", "Nonaktif", "Semua"];
const PER_HALAMAN = 10;

function cocokFilter(guru: GuruAdmin, filter: FilterJenjang): boolean {
  if (filter === "Semua") return true;
  if (filter === "SMP/SMA") return guru.jenjang === "SMP/SMA";
  return guru.jenjang === filter || guru.jenjang === "SMP/SMA";
}

/** Cek riwayat guru dari data sesi & penyesuaian tersimpan (guard hapus). */
function punyaRiwayat(guru: GuruAdmin): boolean {
  if (typeof window === "undefined") return false;
  const slug = slugDariNama(guru.nama);
  // Penulis penyesuaian (Honor & Penyesuaian) menormalisasi nama guru
  // dengan slugGuru() dari lib/jadwal-guru (gelar dibuang) dan menyimpannya
  // di field guruId — samakan normalisasi itu di sini, dan periksa juga
  // field guruNama yang dipakai record SesiPresensi (lib/sesi.ts).
  const slugTulis = slugGuru(guru.nama);
  const cek = (kunci: string): boolean => {
    try {
      const data = JSON.parse(window.localStorage.getItem(kunci) || "[]");
      if (!Array.isArray(data)) return false;
      return data.some((item: Record<string, unknown>) => {
        if (!item || typeof item !== "object") return false;
        const namaItem =
          typeof item.guruNama === "string"
            ? item.guruNama
            : typeof item.namaGuru === "string"
              ? item.namaGuru
              : typeof item.guru === "string"
                ? item.guru
                : null;
        return (
          item.guruId === guru.id ||
          item.guruId === slugTulis ||
          item.guruSlug === slug ||
          item.guruSlug === slugTulis ||
          item.slug === slug ||
          item.slug === slugTulis ||
          (namaItem !== null &&
            (namaItem === guru.nama || slugGuru(namaItem) === slugTulis))
        );
      });
    } catch {
      return false;
    }
  };
  return cek("presensi-v2:sesi") || cek("presensi-v2:penyesuaian");
}

/**
 * Keadaan form Tambah/Ubah Guru (rancangan ulang 2026-12-10):
 * satu form berkelompok untuk tambah & ubah. Jenjang adalah
 * pilihan ganda (SMP dan/atau SMA); penugasan mapel & jabatan
 * disusun di dalam form dan disimpan satu jalur bersama record
 * guru — tidak ada lagi seksi simpan-sendiri di bawah form.
 */
interface FormGuru {
  nama: string;
  email: string;
  nip: string;
  sandiAwal: string;
  peranAkun: "guru" | "admin";
  jenjangPilih: { SMP: boolean; SMA: boolean };
  penugasan: PenugasanMapel[];
  /** Id jabatan terpilih; "" = tanpa jabatan. */
  jabatanId: string;
  /** Jumlah tunjangan eksplisit (Rp); "" = mengikuti katalog jabatan. */
  tunjangan: string;
  aktif: boolean;
}

const FORM_KOSONG: FormGuru = {
  nama: "",
  email: "",
  nip: "",
  sandiAwal: "",
  peranAkun: "guru",
  jenjangPilih: { SMP: true, SMA: false },
  penugasan: [],
  jabatanId: "",
  tunjangan: "",
  aktif: true,
};

/** Sandi awal acak yang mudah dibacakan: 10 karakter tanpa huruf ambigu. */
function buatSandiAcak(): string {
  const abjad = "abcdefghjkmnpqrstuvwxyz23456789";
  const acak = new Uint32Array(10);
  window.crypto.getRandomValues(acak);
  return Array.from(acak, (n) => abjad[n % abjad.length]).join("");
}

export default function DataGuruPage() {
  const [tambahan, setTambahan] = useState<GuruAdmin[]>([]);
  const [editMap, setEditMap] = useState<Record<string, GuruAdmin>>({});
  const [terhapus, setTerhapus] = useState<string[]>([]);
  const [resetIds, setResetIds] = useState<string[]>(RESET_AWAL.map((r) => r.id));
  const [katalog, setKatalog] = useState<KatalogMapel>({ smp: [], sma: [] });
  const [mapelGuru, setMapelGuru] = useState<PetaMapelGuru>({});
  const [jabatanList, setJabatanList] = useState<Jabatan[]>([]);
  const [penugasanJabatan, setPenugasanJabatan] = useState<Record<string, string>>({});
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState<FilterJenjang>("Semua");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("Aktif");
  const [halaman, setHalaman] = useState(1);
  const [pesanSukses, setPesanSuksesMentah] = useState<string | null>(null);
  /* Hasil proses halaman Data juga tampil sebagai popup hasil
     beserta penyebabnya (permintaan user): pesan sukses lewat
     setPesanSukses; pesan form/mapel-guru/mapel/jabatan yang terisi
     selalu berupa penyebab gagal. */
  function setPesanSukses(teks: string | null) {
    setPesanSuksesMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: true, judul: "Berhasil", pesan: teks });
    }
  }
  const [modalTambah, setModalTambah] = useState(false);
  const [guruEdit, setGuruEdit] = useState<GuruAdmin | null>(null);
  const [guruHapus, setGuruHapus] = useState<GuruAdmin | null>(null);
  const [form, setForm] = useState<FormGuru>(FORM_KOSONG);
  const [pesanForm, setPesanFormMentah] = useState<string | null>(null);
  function setPesanForm(teks: string | null) {
    setPesanFormMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Data Guru Gagal Disimpan", pesan: teks });
    }
  }
  const [pesanZona, setPesanZona] = useState<string | null>(null);
  const [inputMapel, setInputMapel] = useState<{ smp: string; sma: string }>({ smp: "", sma: "" });
  const [pesanMapel, setPesanMapelMentah] = useState<string | null>(null);
  function setPesanMapel(teks: string | null) {
    setPesanMapelMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Katalog Mapel Gagal Diubah", pesan: teks });
    }
  }
  /* Pilihan dropdown mapel per jenjang di dalam form guru. */
  const [pilihMapelJenjang, setPilihMapelJenjang] = useState<
    Record<"SMP" | "SMA", string>
  >({ SMP: "", SMA: "" });
  /* Galat spesifik per field form guru (kunci = nama field). */
  const [galatForm, setGalatForm] = useState<Record<string, string>>({});
  /* Keadaan menyimpan form guru: bilah aksi menempel menampilkan
     penanda proses dan mencegah ketuk ganda. */
  const [menyimpanForm, setMenyimpanForm] = useState(false);
  /* Peran sesi server penampil halaman — opsi Peran Admin hanya
     aktif bagi Pemilik (selaras gerbang eskalasi gateway). */
  const [sayaPemilik, setSayaPemilik] = useState(false);
  const [pesanMapelGuru, setPesanMapelGuruMentah] = useState<string | null>(null);
  function setPesanMapelGuru(teks: string | null) {
    setPesanMapelGuruMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Penugasan Mapel Gagal", pesan: teks });
    }
  }
  const [inputJabatan, setInputJabatan] = useState({ nama: "", tunjangan: "" });
  const [pesanJabatan, setPesanJabatanMentah] = useState<string | null>(null);
  function setPesanJabatan(teks: string | null) {
    setPesanJabatanMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Jabatan Gagal Diubah", pesan: teks });
    }
  }

  /* Muat ulang seluruh state dataset dari cermin lokal. Dipanggil
     saat halaman dibuka DAN setiap tarikan server selesai
     (EVENT_SINKRON_SERVER) — tanpa ini, halaman yang dibuka
     sebelum tarikan selesai menampilkan data basi (mis. jabatan
     guru tidak tampil di form ubah sesudah login ulang). */
  function muatDataset() {
    setTambahan(bacaGuruTambahan());
    setEditMap(bacaGuruEdit());
    setTerhapus(bacaGuruTerhapus());
    setResetIds(bacaResetTersisa());
    setKatalog(bacaKatalogMapel());
    setMapelGuru(bacaMapelGuru());
    setJabatanList(bacaJabatan());
    setPenugasanJabatan(bacaPenugasanJabatan());
  }

  useEffect(() => {
    setSayaPemilik(peranSesiServer() === "pemilik");
    muatDataset();
    const segarkan = () => muatDataset();
    window.addEventListener(EVENT_SINKRON_SERVER, segarkan);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, segarkan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!modalTambah && !guruEdit && !guruHapus) return;
    const dengar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalTambah(false);
        setGuruEdit(null);
        setGuruHapus(null);
      }
    };
    window.addEventListener("keydown", dengar);
    return () => window.removeEventListener("keydown", dengar);
  }, [modalTambah, guruEdit, guruHapus]);

  useEffect(() => {
    setHalaman(1);
  }, [cari, filter, filterStatus]);

  const semuaGuru = useMemo(
    () => gabungGuru(tambahan, editMap, terhapus),
    [tambahan, editMap, terhapus],
  );

  const guruTampil = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    return semuaGuru.filter((g) => {
      const cocokCari =
        !kata ||
        g.nama.toLowerCase().includes(kata) ||
        g.email.toLowerCase().includes(kata) ||
        g.nip.toLowerCase().includes(kata);
      const cocokStatus =
        filterStatus === "Semua" || (filterStatus === "Aktif" ? g.aktif : !g.aktif);
      return cocokCari && cocokFilter(g, filter) && cocokStatus;
    });
  }, [semuaGuru, cari, filter, filterStatus]);

  const totalHalaman = Math.max(1, Math.ceil(guruTampil.length / PER_HALAMAN));
  const halamanAman = Math.min(halaman, totalHalaman);
  const guruHalaman = guruTampil.slice(
    (halamanAman - 1) * PER_HALAMAN,
    halamanAman * PER_HALAMAN,
  );

  const permintaanTampil = RESET_AWAL.filter((r) => resetIds.includes(r.id));

  /** Terapkan satu record guru sebagai hasil edit (menimpa bawaan/tambahan). */
  function terapkanEdit(guru: GuruAdmin) {
    const petaBaru = { ...editMap, [guru.id]: guru };
    setEditMap(petaBaru);
    simpanGuruEdit(petaBaru);
    if (guruEdit && guruEdit.id === guru.id) setGuruEdit(guru);
  }

  function accReset(id: string, nama: string) {
    const sisa = resetIds.filter((x) => x !== id);
    setResetIds(sisa);
    simpanResetTersisa(sisa);
    setPesanSukses(
      `Kata sandi ${nama} telah direset. Guru dapat masuk dengan kata sandi sementara dari Admin Sekolah.`,
    );
  }

  function bukaTambah() {
    setForm(FORM_KOSONG);
    setGalatForm({});
    setPesanForm(null);
    setPesanMapelGuru(null);
    setPilihMapelJenjang({ SMP: "", SMA: "" });
    setModalTambah(true);
  }

  function bukaEdit(guru: GuruAdmin) {
    /* Baca segar dari cermin (tarikan server mungkin baru selesai)
       agar nilai tersimpan tampil apa adanya. */
    const penugasan = penugasanDari(bacaMapelGuru(), guru);
    const jabatan = jabatanDariSlug(
      bacaJabatan(),
      bacaPenugasanJabatan(),
      slugDariNama(guru.nama),
    );
    setForm({
      nama: guru.nama,
      email: guru.email,
      nip: guru.nip,
      sandiAwal: "",
      peranAkun: guru.peranAkun === "admin" ? "admin" : "guru",
      jenjangPilih: {
        SMP:
          guru.jenjang === "SMP" ||
          guru.jenjang === "SMP/SMA" ||
          penugasan.some((x) => x.jenjang === "SMP"),
        SMA:
          guru.jenjang === "SMA" ||
          guru.jenjang === "SMP/SMA" ||
          penugasan.some((x) => x.jenjang === "SMA"),
      },
      penugasan,
      jabatanId: jabatan?.id ?? "",
      /* Jumlah eksplisit tampil apa adanya; 0 ditampilkan kosong
         karena artinya "mengikuti katalog jabatan" (aturan
         tunggal tunjanganJabatanGuru) — penjelasannya di form. */
      tunjangan: guru.tunjanganJabatan > 0 ? String(guru.tunjanganJabatan) : "",
      aktif: guru.aktif,
    });
    setGalatForm({});
    setPesanForm(null);
    setPesanZona(null);
    setPesanMapelGuru(null);
    setPilihMapelJenjang({ SMP: "", SMA: "" });
    setGuruEdit(guru);
  }

  function tutupModalGuru() {
    if (menyimpanForm) return;
    setModalTambah(false);
    setGuruEdit(null);
  }

  /* ----- Penyusun penugasan di dalam form (tambah & ubah sama) ----- */

  function ubahJenjangPilih(jenjang: "SMP" | "SMA") {
    const nyala = !form.jenjangPilih[jenjang];
    setForm({
      ...form,
      jenjangPilih: { ...form.jenjangPilih, [jenjang]: nyala },
      /* Jenjang dimatikan → penugasan mapel jenjang itu ikut lepas
         agar tidak ada penugasan yatim yang membingungkan. */
      penugasan: nyala
        ? form.penugasan
        : form.penugasan.filter((x) => x.jenjang !== jenjang),
    });
    setGalatForm((g) => ({ ...g, jenjang: "" }));
  }

  function tambahPenugasanForm(jenjang: "SMP" | "SMA") {
    const katalogJenjang = katalog[jenjang === "SMP" ? "smp" : "sma"];
    const mapel = pilihMapelJenjang[jenjang] || katalogJenjang[0] || "";
    if (!mapel) {
      setPesanMapelGuru(`Katalog mapel ${jenjang} masih kosong.`);
      return;
    }
    if (form.penugasan.some((x) => x.jenjang === jenjang && x.mapel === mapel)) {
      setPesanMapelGuru(`${mapel} ${jenjang} sudah ditambahkan.`);
      return;
    }
    setForm({ ...form, penugasan: [...form.penugasan, { jenjang, mapel }] });
    setPesanMapelGuru(null);
  }

  function hapusPenugasanForm(jenjang: "SMP" | "SMA", mapel: string) {
    setForm({
      ...form,
      penugasan: form.penugasan.filter(
        (x) => !(x.jenjang === jenjang && x.mapel === mapel),
      ),
    });
    setPesanMapelGuru(null);
  }

  function ubahJabatanForm(jabatanId: string) {
    const jabatan = jabatanList.find((j) => j.id === jabatanId);
    setForm({
      ...form,
      jabatanId,
      /* Jumlah tunjangan mengikuti jabatan terpilih dan TERLIHAT
         sebelum simpan; admin boleh mengubahnya sesudah itu
         sebagai jumlah khusus guru ini. */
      tunjangan: jabatan ? String(jabatan.tunjangan) : "",
    });
  }

  /**
   * Simpan form guru SATU JALUR: record dataset + penugasan
   * mapel-guru + penugasan jabatan-guru disimpan berurutan dengan
   * konfirmasi server tiap domain. Bila satu domain gagal, domain
   * yang sudah tersimpan dipulihkan ke keadaan semula (tulis
   * ulang isi lama, ditunggu) dan popup menyebut domain yang
   * gagal — keadaan tidak setengah jadi secara diam-diam.
   */
  async function simpanForm(e: FormEvent) {
    e.preventDefault();
    if (menyimpanForm) return;
    const nama = form.nama.trim();
    const email = form.email.trim();
    const nip = form.nip.trim();
    const galat: Record<string, string> = {};

    if (!nama) galat.nama = "Nama lengkap wajib diisi.";
    if (!email) {
      galat.email = "Email wajib diisi — email ini menjadi identitas login guru.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      galat.email = "Format email belum benar. Contoh: nama@iqomatur.sch.id.";
    } else {
      const pemilikEmail = semuaGuru.find(
        (g) =>
          g.id !== guruEdit?.id &&
          g.email.trim().toLowerCase() === email.toLowerCase(),
      );
      if (pemilikEmail) {
        galat.email = `Email tersebut sudah dipakai oleh ${pemilikEmail.nama}. Satu email hanya untuk satu akun.`;
      }
    }
    if (nip) {
      const pemilikNip = semuaGuru.find(
        (g) => g.id !== guruEdit?.id && (g.nip ?? "").trim() === nip,
      );
      if (pemilikNip) {
        galat.nip = `NIP tersebut sudah dipakai oleh ${pemilikNip.nama}. Periksa kembali atau kosongkan NIP.`;
      }
    }
    if (form.sandiAwal && form.sandiAwal.length < 8) {
      galat.sandi = "Kata sandi minimal 8 karakter bila diisi.";
    }
    if (!form.jenjangPilih.SMP && !form.jenjangPilih.SMA) {
      galat.jenjang = "Pilih minimal satu jenjang mengajar (SMP dan/atau SMA).";
    }
    const tunjanganTeks = form.tunjangan.trim();
    if (tunjanganTeks && !(Number(tunjanganTeks) >= 0)) {
      galat.tunjangan = "Tunjangan harus berupa angka rupiah (0 atau lebih).";
    }
    const peranBerubahJadiAdmin =
      form.peranAkun === "admin" && guruEdit?.peranAkun !== "admin" &&
      guruEdit?.peranAkun !== "pemilik";
    if (peranBerubahJadiAdmin && !sayaPemilik) {
      galat.peran =
        "Hanya Pemilik yang dapat memberikan Peran Akun Admin Sekolah.";
    }

    if (Object.keys(galat).length > 0) {
      setGalatForm(galat);
      const urutan = ["nama", "email", "sandi", "nip", "jenjang", "peran", "tunjangan"];
      const pertama = urutan.find((k) => galat[k]) ?? Object.keys(galat)[0];
      mintaPopupHasil({
        sukses: false,
        judul: "Data Guru Belum Dapat Disimpan",
        pesan: galat[pertama],
      });
      /* Gulir otomatis ke field galat pertama (bilah aksi menempel
         tidak menutupinya — scroll-padding pada modal). */
      requestAnimationFrame(() => {
        const el = document.getElementById(`d-field-${pertama}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
          el.focus({ preventScroll: true });
        }
      });
      return;
    }
    setGalatForm({});

    /* Sandi awal: guru dataset TANPA sandiAwal tidak dapat masuk
       sama sekali (penyediaan akun server melewatkannya), jadi
       form tambah yang sandinya dikosongkan dibuatkan sandi acak
       oleh sistem dan ditampilkan sekali sesudah simpan. */
    const sandiDibuatkan = !guruEdit && !form.sandiAwal;
    const sandiAwal = form.sandiAwal || (sandiDibuatkan ? buatSandiAcak() : "");
    const tunjangan = tunjanganTeks
      ? Math.max(0, Math.round(Number(tunjanganTeks) || 0))
      : 0;
    const jenjangRecord: Jenjang =
      form.jenjangPilih.SMP && form.jenjangPilih.SMA
        ? "SMP/SMA"
        : form.jenjangPilih.SMA
          ? "SMA"
          : "SMP";
    const jabatanTerpilih =
      jabatanList.find((j) => j.id === form.jabatanId) ?? null;

    const record: GuruAdmin = guruEdit
      ? {
          ...guruEdit,
          nama,
          email,
          nip,
          jenjang: jenjangRecord,
          mapel: form.penugasan[0]?.mapel ?? guruEdit.mapel,
          /* Peran pemilik pada dataset tidak pernah diturunkan
             form ini; selain itu mengikuti pilihan form. */
          peranAkun:
            guruEdit.peranAkun === "pemilik"
              ? "pemilik"
              : (form.peranAkun as PeranAkun),
          tunjanganJabatan: tunjangan,
          aktif: form.aktif,
          sandiAwal: sandiAwal || guruEdit.sandiAwal,
          inisial: inisialDariNama(nama),
        }
      : {
          id: `guru-${Date.now()}`,
          nama,
          email,
          nip,
          mapel: form.penugasan[0]?.mapel ?? "",
          jenjang: jenjangRecord,
          inisial: inisialDariNama(nama),
          avatar: warnaDariNama(nama),
          aktif: form.aktif,
          peranAkun: form.peranAkun as PeranAkun,
          duaFa: false,
          tunjanganJabatan: tunjangan,
          sandiAwal: sandiAwal || undefined,
        };

    /* Keadaan lama (untuk pemulihan) & keadaan baru tiap domain. */
    /* Basis tulisan dari cermin MENTAH (tanpa cadangan benih)
       agar penugasan contoh tidak ikut terunggah sebagai data
       nyata; keadaan lama yang sama dipakai pemulihan. */
    const tambahanLama = bacaGuruTambahan();
    const editLama = bacaGuruEdit();
    const mapelLama = bacaMapelGuruMentah();
    const jabatanLama = bacaPenugasanJabatanMentah();
    const tambahanBaru = guruEdit ? tambahanLama : [...tambahanLama, record];
    const editBaru = guruEdit ? { ...editLama, [record.id]: record } : editLama;
    const mapelBaru: PetaMapelGuru = { ...mapelLama, [record.id]: form.penugasan };
    /* Kunci penugasan jabatan = slug nama: ganti nama memindahkan
       kuncinya agar jabatan tidak yatim. */
    let jabatanBaru: PetaJabatanGuru = { ...jabatanLama };
    if (guruEdit) {
      const slugLama = slugDariNama(guruEdit.nama);
      if (slugLama !== slugDariNama(nama)) delete jabatanBaru[slugLama];
    }
    jabatanBaru = tetapkanJabatanGuru(
      jabatanBaru,
      slugDariNama(nama),
      jabatanTerpilih ? jabatanTerpilih.id : null,
    );

    type Langkah = {
      namaDomain: string;
      jalan: () => Promise<{ ok: boolean; pesan?: string }>;
      pulihkan: () => Promise<{ ok: boolean; pesan?: string }>;
    };
    const langkah: Langkah[] = [
      guruEdit
        ? {
            namaDomain: "data guru",
            jalan: () => simpanGuruEditTunggu(editBaru),
            pulihkan: () => simpanGuruEditTunggu(editLama),
          }
        : {
            namaDomain: "data guru",
            jalan: () => simpanGuruTambahanTunggu(tambahanBaru),
            pulihkan: () => simpanGuruTambahanTunggu(tambahanLama),
          },
      {
        namaDomain: "penugasan mapel",
        jalan: () => simpanMapelGuruTunggu(mapelBaru),
        pulihkan: () => simpanMapelGuruTunggu(mapelLama),
      },
      {
        namaDomain: "penugasan jabatan",
        jalan: () => simpanPenugasanJabatanTunggu(jabatanBaru),
        pulihkan: () => simpanPenugasanJabatanTunggu(jabatanLama),
      },
    ];
    /* Katalog jabatan dipastikan sampai ke server bersama
       penugasannya — tanpa ini perangkat guru menarik katalog
       kosong dan nama jabatan tidak teresolusi di profilnya. */
    if (jabatanTerpilih) {
      langkah.splice(2, 0, {
        namaDomain: "katalog jabatan",
        jalan: () => simpanJabatanTunggu(jabatanList),
        pulihkan: () => simpanJabatanTunggu(jabatanList),
      });
    }

    setMenyimpanForm(true);
    const selesai: Langkah[] = [];
    let gagal: { langkah: Langkah; pesan?: string } | null = null;
    for (const l of langkah) {
      const hasil = await l.jalan();
      if (!hasil.ok) {
        gagal = { langkah: l, pesan: hasil.pesan };
        break;
      }
      selesai.push(l);
    }
    if (gagal) {
      let pulihSemua = true;
      for (const l of [...selesai].reverse()) {
        const hasilPulih = await l.pulihkan();
        if (!hasilPulih.ok) pulihSemua = false;
      }
      setMenyimpanForm(false);
      mintaPopupHasil({
        sukses: false,
        judul: "Data Guru Gagal Disimpan",
        pesan:
          `Penyimpanan ${gagal.langkah.namaDomain} ditolak server` +
          (gagal.pesan ? `: ${gagal.pesan}` : ".") +
          (selesai.length === 0
            ? " Tidak ada perubahan yang tersimpan."
            : pulihSemua
              ? " Perubahan sebelumnya telah dipulihkan — tidak ada data yang setengah jadi. Silakan coba simpan lagi."
              : " Pemulihan sebagian gagal — periksa data guru ini sebelum mencoba lagi."),
      });
      return;
    }

    /* Kata sandi akun yang SUDAH ada di server: atur lewat endpoint
       admin agar sandi baru benar-benar berlaku (mengubah kolom
       sandiAwal dataset saja tidak mengganti hash server). Akun
       yang belum pernah masuk belum ada di server — sandiAwal
       dataset menjadi sandi login pertamanya. */
    let catatanSandi = "";
    if (guruEdit && form.sandiAwal) {
      const hasilSandi = await aturSandiServer(email, form.sandiAwal);
      catatanSandi = hasilSandi.ok
        ? "Kata sandi login guru telah diganti dan langsung berlaku."
        : hasilSandi.pesan?.includes("tidak ditemukan")
          ? "Akun belum pernah masuk; sandi ini menjadi sandi login pertamanya."
          : `Data tersimpan, tetapi kata sandi server gagal diatur: ${hasilSandi.pesan ?? "penyebab tidak diketahui"}. Sandi lama masih berlaku.`;
    }

    setTambahan(tambahanBaru);
    setEditMap(editBaru);
    setMapelGuru(mapelBaru);
    setPenugasanJabatan(jabatanBaru);
    setMenyimpanForm(false);
    setModalTambah(false);
    setGuruEdit(null);

    const hasilTunjangan = tunjanganJabatanGuru(
      record,
      jabatanList,
      jabatanBaru,
    );
    const ringkasan = [
      `${namaTampil(nama)} (${email})`,
      `Peran: ${
        record.peranAkun === "pemilik"
          ? "Pemilik"
          : record.peranAkun === "admin"
            ? "Admin Sekolah"
            : "Guru"
      } · Jenjang: ${jenjangRecord}`,
      form.penugasan.length > 0
        ? `Mapel: ${form.penugasan.map((x) => `${x.mapel} ${x.jenjang}`).join(", ")}`
        : "Mapel: belum ada penugasan",
      jabatanTerpilih
        ? `Jabatan: ${jabatanTerpilih.nama} · Tunjangan: ${formatRp(hasilTunjangan.nominal)} per periode`
        : hasilTunjangan.nominal > 0
          ? `Tanpa jabatan · Tunjangan khusus: ${formatRp(hasilTunjangan.nominal)} per periode`
          : "Tanpa jabatan · tanpa tunjangan",
      sandiDibuatkan
        ? `Sandi awal dibuatkan sistem: ${sandiAwal}\nBerikan sandi ini kepada guru untuk masuk pertama kali (email + sandi ini), lalu guru menggantinya di Pengaturan. Sandi ini hanya ditampilkan sekali di sini.`
        : !guruEdit
          ? "Guru masuk pertama kali dengan email + sandi awal yang Anda isi."
          : catatanSandi,
    ]
      .filter(Boolean)
      .join("\n");
    mintaPopupHasil({
      sukses: true,
      judul: guruEdit ? "Data Guru Diperbarui" : "Guru Ditambahkan",
      pesan: ringkasan,
    });
  }

  /* ----- Zona Berbahaya ----- */

  function ubahAktif(guru: GuruAdmin, aktif: boolean) {
    terapkanEdit({ ...guru, aktif });
    const teks = aktif
      ? `${guru.nama} telah diaktifkan kembali.`
      : `${guru.nama} telah dinonaktifkan.`;
    setPesanZona(teks);
    mintaPopupHasil({
      sukses: true,
      judul: aktif ? "Guru Diaktifkan" : "Guru Dinonaktifkan",
      pesan: teks,
    });
  }

  function mintaHapus(guru: GuruAdmin) {
    if (punyaRiwayat(guru)) {
      const teks = "Guru memiliki riwayat presensi dan hanya dapat dinonaktifkan.";
      setPesanZona(teks);
      mintaPopupHasil({ sukses: false, judul: "Guru Tidak Dapat Dihapus", pesan: teks });
      return;
    }
    setPesanZona(null);
    setGuruHapus(guru);
  }

  function konfirmasiHapus() {
    if (!guruHapus) return;
    const guru = guruHapus;
    if (tambahan.some((g) => g.id === guru.id)) {
      const daftarBaru = tambahan.filter((g) => g.id !== guru.id);
      setTambahan(daftarBaru);
      simpanGuruTambahan(daftarBaru);
    } else {
      const idsBaru = [...terhapus, guru.id];
      setTerhapus(idsBaru);
      simpanGuruTerhapus(idsBaru);
    }
    const petaEdit = { ...editMap };
    delete petaEdit[guru.id];
    setEditMap(petaEdit);
    simpanGuruEdit(petaEdit);
    const petaMapel = { ...bacaMapelGuruMentah() };
    delete petaMapel[guru.id];
    setMapelGuru(petaMapel);
    simpanMapelGuru(petaMapel);
    const petaJabatan = tetapkanJabatanGuru(
      bacaPenugasanJabatanMentah(),
      slugDariNama(guru.nama),
      null,
    );
    setPenugasanJabatan(petaJabatan);
    simpanPenugasanJabatan(petaJabatan);
    setGuruHapus(null);
    setGuruEdit(null);
    setPesanSukses(`Data ${guru.nama} telah dihapus permanen.`);
  }

  /* ----- Katalog mapel ----- */

  function tambahMapel(jenjang: "smp" | "sma") {
    const nama = inputMapel[jenjang].trim();
    if (!nama) return;
    const label = jenjang === "smp" ? "SMP" : "SMA";
    if (katalog[jenjang].some((m) => m.toLowerCase() === nama.toLowerCase())) {
      setPesanMapel(`Mapel ${nama} sudah ada di katalog ${label}.`);
      return;
    }
    const katalogBaru = { ...katalog, [jenjang]: [...katalog[jenjang], nama] };
    setKatalog(katalogBaru);
    simpanKatalogMapel(katalogBaru);
    setInputMapel({ ...inputMapel, [jenjang]: "" });
    setPesanMapel(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Mapel Ditambahkan",
      pesan: `Mapel ${nama} ditambahkan ke katalog ${label}.`,
    });
  }

  function hapusMapel(jenjang: "smp" | "sma", mapel: string) {
    const pemakai = hitungPemakaiMapel(semuaGuru, mapel, jenjang, mapelGuru);
    if (pemakai >= 1) {
      setPesanMapel(`Mapel masih dipakai ${pemakai} guru dan tidak dapat dihapus.`);
      return;
    }
    const katalogBaru = {
      ...katalog,
      [jenjang]: katalog[jenjang].filter((m) => m !== mapel),
    };
    setKatalog(katalogBaru);
    simpanKatalogMapel(katalogBaru);
    setPesanMapel(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Mapel Dihapus",
      pesan: `Mapel ${mapel} dihapus dari katalog ${jenjang === "smp" ? "SMP" : "SMA"}.`,
    });
  }

  /* ----- Setting Jabatan ----- */

  function tambahJabatanBaru() {
    const hasil = tambahJabatan(
      jabatanList,
      inputJabatan.nama,
      Number(inputJabatan.tunjangan) || 0,
    );
    if (!hasil.ok || !hasil.jabatan) {
      setPesanJabatan(hasil.pesan ?? "Jabatan tidak dapat ditambahkan.");
      return;
    }
    const daftarBaru = [...jabatanList, hasil.jabatan];
    setJabatanList(daftarBaru);
    simpanJabatan(daftarBaru);
    setInputJabatan({ nama: "", tunjangan: "" });
    setPesanJabatan(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Jabatan Ditambahkan",
      pesan: `Jabatan ${hasil.jabatan.nama} ditambahkan ke katalog.`,
    });
  }

  function hapusJabatanDariKatalog(id: string) {
    const hasil = hapusJabatan(jabatanList, penugasanJabatan, id);
    if (!hasil.ok) {
      setPesanJabatan(hasil.pesan ?? "Jabatan tidak dapat dihapus.");
      return;
    }
    const target = jabatanList.find((j) => j.id === id);
    const daftarBaru = jabatanList.filter((j) => j.id !== id);
    setJabatanList(daftarBaru);
    simpanJabatan(daftarBaru);
    setPesanJabatan(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Jabatan Dihapus",
      pesan: `Jabatan ${target?.nama ?? ""} dihapus dari katalog.`,
    });
  }

  const modalTerbuka = modalTambah || guruEdit !== null;
  return (
    <div className="a-shell">
      <header className="a-header">
        <span className="a-logo">
          <LogoSekolah>{IkonTopi}</LogoSekolah>
        </span>
        <div>
          <p className="d-sub-atas"><NamaSekolah /></p>
          <h1>Data Guru &amp; Mapel</h1>
        </div>
        <div className="ms-wadah">
          <ModeSwitch />
          <NotifBell />
        </div>
      </header>

      {/* Cari + tambah guru */}
      <div className="d-baris-cari">
        <label className="a-cari">
          {IkonCari}
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama, email, atau NIP..."
            aria-label="Cari guru"
          />
        </label>
        <button type="button" className="a-btn a-btn-oranye" onClick={bukaTambah}>
          {IkonTambah}
          Tambah Guru
        </button>
      </div>

      {/* Filter jenjang */}
      <p className="a-filter-label">Jenjang</p>
      <div className="a-filter-row" role="tablist" aria-label="Filter jenjang">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            className={"a-filter" + (filter === f ? " aktif" : "")}
            onClick={() => setFilter(f)}
          >
            {f === "Semua" ? `Semua (${semuaGuru.length})` : f}
          </button>
        ))}
      </div>

      {/* Filter status aktif */}
      <p className="a-filter-label">Status Akun</p>
      <div className="a-filter-row" role="tablist" aria-label="Filter status aktif">
        {FILTER_STATUS.map((s) => {
          const jumlah =
            s === "Semua"
              ? semuaGuru.length
              : semuaGuru.filter((g) => (s === "Aktif" ? g.aktif : !g.aktif)).length;
          return (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={filterStatus === s}
              className={"a-filter" + (filterStatus === s ? " aktif" : "")}
              onClick={() => setFilterStatus(s)}
            >
              {s === "Semua" ? "Semua Status" : s} ({jumlah})
            </button>
          );
        })}
      </div>

      {/* Permintaan reset kata sandi */}
      <div className="d-judul-reset">
        <h2>
          {IkonPutar}
          Permintaan Reset Kata Sandi ({permintaanTampil.length})
        </h2>
        {permintaanTampil.length > 0 && (
          <span className="a-pill a-pill-peach">Perlu Tindakan</span>
        )}
      </div>
      {pesanSukses && (
        <p className="a-sukses d-sukses-reset" role="status">
          {pesanSukses}
        </p>
      )}
      {permintaanTampil.length === 0 ? (
        <p className="a-kosong a-card">Tidak ada permintaan reset kata sandi.</p>
      ) : (
        permintaanTampil.map((r) => (
          <div className="d-reset-kartu" key={r.id}>
            <div className="d-reset-teks">
              <p className="d-reset-nama">{namaTampil(r.nama)}</p>
              <p className="d-reset-email">{r.email}</p>
              <p className="d-reset-waktu">{r.waktu}</p>
            </div>
            <button
              type="button"
              className="a-btn a-btn-hijau"
              onClick={() => accReset(r.id, r.nama)}
            >
              {IkonCentang}
              ACC
            </button>
          </div>
        ))
      )}

      {/* Daftar guru */}
      <h2 className="a-judul-seksi">
        Daftar Guru
        <span className="a-kanan">Menampilkan {guruTampil.length} guru</span>
      </h2>
      {guruTampil.length === 0 ? (
        <p className="a-kosong a-card">
          Data guru tidak ditemukan. Coba ubah kata kunci atau filter status/jenjang.
        </p>
      ) : (
        guruHalaman.map((g) => {
          const jabatanGuru = jabatanDariSlug(
            jabatanList,
            penugasanJabatan,
            slugDariNama(g.nama),
          );
          const penugasan = penugasanDari(mapelGuru, g);
          return (
            <article className="a-card d-guru-kartu" key={g.id}>
              <AvatarGuru
                email={g.email}
                inisial={g.inisial}
                nama={g.nama}
                kelas={
                  "a-avatar" +
                  (!g.aktif
                    ? " a-avatar-abu"
                    : g.avatar === "peach"
                      ? " a-avatar-peach"
                      : g.avatar === "pink"
                        ? " a-avatar-pink"
                        : "")
                }
              />
              <div className="d-guru-isi">
                <div className="d-guru-nama-baris">
                  <h3 className="d-guru-nama">{namaTampil(g.nama)}</h3>
                  {g.aktif ? (
                    <span className="a-pill a-pill-mint">Aktif</span>
                  ) : (
                    <span className="a-pill a-pill-abu">Nonaktif</span>
                  )}
                  {g.peranAkun === "pemilik" && (
                    <span className="a-pill d-pil-pemilik">Pemilik</span>
                  )}
                  {g.peranAkun === "admin" && (
                    <span className="a-pill d-pil-admin">Admin</span>
                  )}
                  {g.duaFa && <span className="a-pill a-pill-abu">2FA</span>}
                  {jabatanGuru && (
                    <span className="a-pill d-pil-jabatan">
                      {IkonMedali}
                      {jabatanGuru.nama}
                    </span>
                  )}
                </div>
                <div className="d-guru-detail">
                  <p>
                    {IkonSurat}
                    <span className="d-teks-potong">{g.email}</span>
                  </p>
                  <p>
                    {IkonId}
                    <span>NIP: {(g.nip ?? "").trim() ? g.nip : "—"}</span>
                  </p>
                </div>
                <div className="d-guru-mapel">
                  {penugasan.length === 0 ? (
                    <span className="a-pill a-pill-abu">{IkonBuku}Belum ada mapel</span>
                  ) : (
                    penugasan.map((p) => (
                      <span className="a-pill a-pill-abu" key={`${p.jenjang}-${p.mapel}`}>
                        {IkonBuku}
                        {p.mapel} · {p.jenjang}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <button
                type="button"
                className="d-btn-edit"
                aria-label={`Edit ${g.nama}`}
                onClick={() => bukaEdit(g)}
              >
                {IkonPensil}
              </button>
            </article>
          );
        })
      )}

      {/* Pagination kotak angka */}
      {guruTampil.length > PER_HALAMAN && (
        <nav className="d-paginasi" aria-label="Halaman daftar guru">
          <button
            type="button"
            className="d-paginasi-tombol"
            disabled={halamanAman <= 1}
            onClick={() => setHalaman(halamanAman - 1)}
            aria-label="Halaman sebelumnya"
          >
            ‹
          </button>
          {Array.from({ length: totalHalaman }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={"d-paginasi-tombol" + (n === halamanAman ? " aktif" : "")}
              aria-current={n === halamanAman ? "page" : undefined}
              onClick={() => setHalaman(n)}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className="d-paginasi-tombol"
            disabled={halamanAman >= totalHalaman}
            onClick={() => setHalaman(halamanAman + 1)}
            aria-label="Halaman berikutnya"
          >
            ›
          </button>
        </nav>
      )}

      {/* Kelola Mapel (katalog) */}
      <h2 className="a-judul-seksi">Kelola Mapel</h2>
      <section className="a-card" aria-label="Kelola mata pelajaran">
        {(["smp", "sma"] as const).map((jenjang) => (
          <div className="d-mapel-grup" key={jenjang}>
            <h3>Mapel {jenjang === "smp" ? "SMP" : "SMA"}</h3>
            <div className="d-chip-baris">
              {katalog[jenjang].map((mapel) => {
                const pemakai = hitungPemakaiMapel(semuaGuru, mapel, jenjang, mapelGuru);
                return (
                  <span className="d-chip" key={mapel}>
                    <span className="d-chip-teks">
                      <span className="d-chip-nama">{mapel}</span>
                      <span className="d-chip-pakai">{`dipakai ${pemakai} guru`}</span>
                    </span>
                    <button
                      type="button"
                      className="d-chip-x"
                      aria-label={`Hapus mapel ${mapel} ${jenjang === "smp" ? "SMP" : "SMA"}`}
                      onClick={() => hapusMapel(jenjang, mapel)}
                    >
                      {IkonTutup}
                    </button>
                  </span>
                );
              })}
            </div>
            <div className="d-mapel-tambah">
              <input
                className="a-input"
                type="text"
                value={inputMapel[jenjang]}
                onChange={(e) => setInputMapel({ ...inputMapel, [jenjang]: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    tambahMapel(jenjang);
                  }
                }}
                placeholder={`Tambah mapel ${jenjang === "smp" ? "SMP" : "SMA"}...`}
                aria-label={`Nama mapel ${jenjang === "smp" ? "SMP" : "SMA"} baru`}
              />
              <button
                type="button"
                className="a-btn a-btn-hijau"
                onClick={() => tambahMapel(jenjang)}
              >
                {IkonTambah}
                Tambah
              </button>
            </div>
          </div>
        ))}
        {pesanMapel && (
          <p className="a-error d-pesan-mapel" role="alert">
            {pesanMapel}
          </p>
        )}
      </section>

      {/* Setting Jabatan */}
      <h2 className="a-judul-seksi">Setting Jabatan</h2>
      <section className="a-card" aria-label="Setting jabatan">
        <div className="d-chip-baris">
          {jabatanList.map((j) => {
            const pemakai = hitungPemakaiJabatan(penugasanJabatan, j.id);
            return (
              <span className="d-chip" key={j.id}>
                <span className="d-chip-teks">
                  <span className="d-chip-nama">{j.nama}</span>
                  <span className="d-chip-pakai">
                    {`${formatRp(j.tunjangan)} · dipakai ${pemakai} guru`}
                  </span>
                </span>
                <button
                  type="button"
                  className="d-chip-x"
                  aria-label={`Hapus jabatan ${j.nama}`}
                  onClick={() => hapusJabatanDariKatalog(j.id)}
                >
                  {IkonTutup}
                </button>
              </span>
            );
          })}
        </div>
        <div className="d-jabatan-tambah">
          <input
            className="a-input"
            type="text"
            value={inputJabatan.nama}
            onChange={(e) => setInputJabatan({ ...inputJabatan, nama: e.target.value })}
            placeholder="Nama jabatan baru..."
            aria-label="Nama jabatan baru"
          />
          <input
            className="a-input d-input-rp"
            type="number"
            min={0}
            inputMode="numeric"
            value={inputJabatan.tunjangan}
            onChange={(e) => setInputJabatan({ ...inputJabatan, tunjangan: e.target.value })}
            placeholder="Tunjangan (Rp)"
            aria-label="Tunjangan bawaan jabatan (Rp)"
          />
          <button type="button" className="a-btn a-btn-hijau" onClick={tambahJabatanBaru}>
            {IkonTambah}
            Tambah
          </button>
        </div>
        {pesanJabatan && (
          <p className="a-error d-pesan-mapel" role="alert">
            {pesanJabatan}
          </p>
        )}
      </section>

      {/* Modal tambah / edit guru — satu form berkelompok,
          bilah aksi Batal + Simpan MENEMPEL di dasar modal. */}
      {modalTerbuka && (
        <div
          className="a-modal-latar"
          onClick={(e) => {
            if (e.target === e.currentTarget) tutupModalGuru();
          }}
        >
          <div
            className="a-modal d-modal-guru"
            role="dialog"
            aria-modal="true"
            aria-labelledby="d-judul-modal"
          >
            <div className="d-modal-kepala">
              <h2 id="d-judul-modal">
                {guruEdit ? "Ubah Data Guru" : "Tambah Guru Baru"}
              </h2>
              <button
                type="button"
                className="d-btn-tutup"
                aria-label="Tutup"
                onClick={tutupModalGuru}
              >
                {IkonTutup}
              </button>
            </div>
            <form onSubmit={simpanForm} noValidate>
              {/* ---- Kelompok 1: Identitas ---- */}
              <section className="d-grup" aria-label="Identitas guru">
                <h3 className="d-grup-judul">Identitas</h3>
                <p className="d-grup-sub">Nama tampil di seluruh aplikasi dan slip gaji.</p>
                <label className="a-label" htmlFor="d-field-nama">
                  Nama Lengkap <span className="d-wajib" aria-hidden="true">*</span>
                </label>
                <input
                  id="d-field-nama"
                  className={"a-input" + (galatForm.nama ? " d-input-galat" : "")}
                  type="text"
                  value={form.nama}
                  onChange={(e) => {
                    setForm({ ...form, nama: e.target.value });
                    setGalatForm((g) => ({ ...g, nama: "" }));
                  }}
                  placeholder="Contoh: Ahmad Fauzi, S.Pd"
                  aria-invalid={Boolean(galatForm.nama)}
                />
                {galatForm.nama && (
                  <p className="d-galat-field" role="alert">{galatForm.nama}</p>
                )}
                <label className="a-label" htmlFor="d-field-nip">
                  NIP <span className="d-opsional">(boleh kosong)</span>
                </label>
                <input
                  id="d-field-nip"
                  className={"a-input" + (galatForm.nip ? " d-input-galat" : "")}
                  type="text"
                  inputMode="numeric"
                  value={form.nip}
                  onChange={(e) => {
                    setForm({ ...form, nip: e.target.value });
                    setGalatForm((g) => ({ ...g, nip: "" }));
                  }}
                  placeholder="Kosongkan bila belum ada NIP"
                  aria-invalid={Boolean(galatForm.nip)}
                />
                <p className="d-bantu">
                  NIP dapat dipakai guru sebagai pengganti email saat masuk.
                </p>
                {galatForm.nip && (
                  <p className="d-galat-field" role="alert">{galatForm.nip}</p>
                )}
              </section>

              {/* ---- Kelompok 2: Akun Login ---- */}
              <section className="d-grup" aria-label="Akun login guru">
                <h3 className="d-grup-judul">Akun Login</h3>
                <p className="d-grup-sub">
                  Guru masuk dengan email (atau NIP) + kata sandi ini.
                </p>
                <label className="a-label" htmlFor="d-field-email">
                  Email <span className="d-wajib" aria-hidden="true">*</span>
                </label>
                <input
                  id="d-field-email"
                  className={"a-input" + (galatForm.email ? " d-input-galat" : "")}
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    setGalatForm((g) => ({ ...g, email: "" }));
                  }}
                  placeholder="nama@iqomatur.sch.id"
                  aria-invalid={Boolean(galatForm.email)}
                />
                {galatForm.email && (
                  <p className="d-galat-field" role="alert">{galatForm.email}</p>
                )}
                <label className="a-label" htmlFor="d-field-sandi">
                  {guruEdit
                    ? "Atur Ulang Kata Sandi"
                    : "Sandi Awal"}{" "}
                  <span className="d-opsional">
                    {guruEdit ? "(kosongkan bila tidak diganti)" : "(boleh dikosongkan)"}
                  </span>
                </label>
                <div className="d-sandi-baris">
                  <input
                    id="d-field-sandi"
                    className={"a-input" + (galatForm.sandi ? " d-input-galat" : "")}
                    type="text"
                    autoComplete="off"
                    value={form.sandiAwal}
                    onChange={(e) => {
                      setForm({ ...form, sandiAwal: e.target.value });
                      setGalatForm((g) => ({ ...g, sandi: "" }));
                    }}
                    placeholder="Minimal 8 karakter bila diisi"
                    aria-invalid={Boolean(galatForm.sandi)}
                  />
                  <button
                    type="button"
                    className="a-btn a-btn-outline d-btn-acak"
                    onClick={() => {
                      setForm({ ...form, sandiAwal: buatSandiAcak() });
                      setGalatForm((g) => ({ ...g, sandi: "" }));
                    }}
                  >
                    Buatkan Sandi Acak
                  </button>
                </div>
                <p className="d-bantu">
                  {guruEdit
                    ? "Bila diisi, kata sandi login guru langsung diganti dan berlaku saat itu juga. Berikan sandi barunya kepada guru."
                    : "Guru masuk pertama kali dengan email + sandi ini. Bila dikosongkan, sistem membuatkan sandi acak dan menampilkannya sekali sesudah disimpan untuk Anda berikan kepada guru."}
                </p>
                {galatForm.sandi && (
                  <p className="d-galat-field" role="alert">{galatForm.sandi}</p>
                )}
                <div className="d-saklar-baris">
                  <div>
                    <p className="d-saklar-judul">Akun Aktif</p>
                    <p className="d-saklar-sub">
                      Guru nonaktif tidak dapat masuk dan tidak tampil di pilihan piket.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.aktif}
                    aria-label="Akun aktif"
                    className={"d-saklar" + (form.aktif ? " nyala" : "")}
                    onClick={() => setForm({ ...form, aktif: !form.aktif })}
                  >
                    <span className="d-saklar-knob" />
                  </button>
                </div>
              </section>

              {/* ---- Kelompok 3: Penugasan ---- */}
              <section className="d-grup" aria-label="Penugasan guru">
                <h3 className="d-grup-judul">Penugasan</h3>
                <p className="d-grup-sub">
                  Jenjang, mapel, dan jabatan diatur sekali di sini — langsung
                  tampil di profil guru.
                </p>
                <p className="a-label" id="d-field-jenjang">
                  Jenjang Mengajar <span className="d-wajib" aria-hidden="true">*</span>
                </p>
                <div className="d-jenjang-baris" role="group" aria-labelledby="d-field-jenjang">
                  {(["SMP", "SMA"] as const).map((jenjang) => (
                    <button
                      key={jenjang}
                      type="button"
                      aria-pressed={form.jenjangPilih[jenjang]}
                      className={
                        "d-jenjang-pilih" + (form.jenjangPilih[jenjang] ? " nyala" : "")
                      }
                      onClick={() => ubahJenjangPilih(jenjang)}
                    >
                      {form.jenjangPilih[jenjang] ? IkonCentang : null}
                      {jenjang}
                    </button>
                  ))}
                </div>
                <p className="d-bantu">
                  Guru dapat mengajar di kedua jenjang — nyalakan keduanya bila perlu.
                </p>
                {galatForm.jenjang && (
                  <p className="d-galat-field" role="alert">{galatForm.jenjang}</p>
                )}

                {(["SMP", "SMA"] as const)
                  .filter((jenjang) => form.jenjangPilih[jenjang])
                  .map((jenjang) => {
                    const katalogJenjang = katalog[jenjang === "SMP" ? "smp" : "sma"];
                    const tugasJenjang = form.penugasan.filter(
                      (x) => x.jenjang === jenjang,
                    );
                    return (
                      <div className="d-mapel-jenjang" key={jenjang}>
                        <p className="a-label">Mapel yang Diampu — {jenjang}</p>
                        <div className="d-chip-baris">
                          {tugasJenjang.length === 0 ? (
                            <p className="d-teks-kosong">
                              Belum ada mapel {jenjang} yang ditugaskan.
                            </p>
                          ) : (
                            tugasJenjang.map((x) => (
                              <span className="d-chip" key={`${x.jenjang}-${x.mapel}`}>
                                <span className="d-chip-teks">
                                  <span className="d-chip-nama">{x.mapel}</span>
                                  <span className="d-chip-pakai">{x.jenjang}</span>
                                </span>
                                <button
                                  type="button"
                                  className="d-chip-x"
                                  aria-label={`Hapus mapel ${x.mapel} ${x.jenjang}`}
                                  onClick={() => hapusPenugasanForm(x.jenjang, x.mapel)}
                                >
                                  {IkonTutup}
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                        {katalogJenjang.length === 0 ? (
                          <p className="d-bantu">
                            Katalog mapel {jenjang} masih kosong — tambahkan dulu di
                            bagian Kelola Mapel di bawah daftar guru.
                          </p>
                        ) : (
                          <div className="d-mapel-pilih-baris">
                            <select
                              className="a-select"
                              aria-label={`Mapel dari katalog ${jenjang}`}
                              value={pilihMapelJenjang[jenjang] || katalogJenjang[0]}
                              onChange={(e) =>
                                setPilihMapelJenjang({
                                  ...pilihMapelJenjang,
                                  [jenjang]: e.target.value,
                                })
                              }
                            >
                              {katalogJenjang.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="a-btn a-btn-hijau d-btn-tambah-mapel"
                              onClick={() => tambahPenugasanForm(jenjang)}
                            >
                              {IkonTambah}
                              Tambah
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                {pesanMapelGuru && (
                  <p className="a-error d-pesan-form" role="alert">
                    {pesanMapelGuru}
                  </p>
                )}

                <label className="a-label" htmlFor="d-field-jabatan">
                  Jabatan
                </label>
                <select
                  id="d-field-jabatan"
                  className="a-select"
                  value={form.jabatanId}
                  onChange={(e) => ubahJabatanForm(e.target.value)}
                >
                  <option value="">Tanpa Jabatan</option>
                  {jabatanList.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nama} — tunjangan {formatRp(j.tunjangan)}
                    </option>
                  ))}
                </select>
                <p className="d-bantu">
                  {jabatanList.length === 0
                    ? "Katalog jabatan masih kosong — tambahkan dulu di bagian Setting Jabatan di bawah daftar guru."
                    : "Jabatan tampil di profil guru; pemegang jabatan Kepala Sekolah menjadi penanda tangan \"Mengetahui\" pada slip gaji."}
                </p>
              </section>

              {/* ---- Kelompok 4: Peran & Tunjangan ---- */}
              <section className="d-grup" aria-label="Peran dan tunjangan guru">
                <h3 className="d-grup-judul">Peran &amp; Tunjangan</h3>
                <p className="d-grup-sub">
                  Peran menentukan menu yang dapat dibuka akun ini.
                </p>
                <p className="a-label" id="d-field-peran">
                  Peran Akun
                </p>
                {guruEdit?.peranAkun === "pemilik" ? (
                  <div className="d-peran-pilihan nyala d-peran-mati" aria-disabled="true">
                    <span className="d-peran-nama">Pemilik</span>
                    <span className="d-peran-sub">
                      Akses penuh termasuk mengelola admin. Peran pemilik tidak
                      diubah dari form ini.
                    </span>
                  </div>
                ) : (
                  <div className="d-peran-baris" role="radiogroup" aria-labelledby="d-field-peran">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={form.peranAkun === "guru"}
                      className={
                        "d-peran-pilihan" + (form.peranAkun === "guru" ? " nyala" : "")
                      }
                      onClick={() => {
                        setForm({ ...form, peranAkun: "guru" });
                        setGalatForm((g) => ({ ...g, peran: "" }));
                      }}
                    >
                      <span className="d-peran-nama">Guru</span>
                      <span className="d-peran-sub">
                        Menu guru saja: presensi, riwayat, honor, pengaturan.
                      </span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={form.peranAkun === "admin"}
                      disabled={!sayaPemilik && guruEdit?.peranAkun !== "admin"}
                      className={
                        "d-peran-pilihan" +
                        (form.peranAkun === "admin" ? " nyala" : "") +
                        (!sayaPemilik && guruEdit?.peranAkun !== "admin"
                          ? " d-peran-mati"
                          : "")
                      }
                      onClick={() => {
                        setForm({ ...form, peranAkun: "admin" });
                        setGalatForm((g) => ({ ...g, peran: "" }));
                      }}
                    >
                      <span className="d-peran-nama">Admin Sekolah</span>
                      <span className="d-peran-sub">
                        Akses penuh admin + dapat beralih mode Guru/Admin.
                        {!sayaPemilik && guruEdit?.peranAkun !== "admin"
                          ? " Hanya Pemilik yang dapat memberikan peran ini."
                          : !sayaPemilik
                            ? " Sudah Admin Sekolah — hanya Pemilik yang dapat mencabutnya."
                            : ""}
                      </span>
                    </button>
                  </div>
                )}
                {galatForm.peran && (
                  <p className="d-galat-field" role="alert">{galatForm.peran}</p>
                )}

                <label className="a-label" htmlFor="d-field-tunjangan">
                  Tunjangan Jabatan (Rp per periode)
                </label>
                <input
                  id="d-field-tunjangan"
                  className={"a-input" + (galatForm.tunjangan ? " d-input-galat" : "")}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={form.tunjangan}
                  onChange={(e) => {
                    setForm({ ...form, tunjangan: e.target.value });
                    setGalatForm((g) => ({ ...g, tunjangan: "" }));
                  }}
                  placeholder="0"
                  aria-invalid={Boolean(galatForm.tunjangan)}
                />
                {(() => {
                  const jabatan = jabatanList.find((j) => j.id === form.jabatanId);
                  const isi = form.tunjangan.trim();
                  const nominal = isi ? Math.max(0, Math.round(Number(isi) || 0)) : 0;
                  let teks: string;
                  if (jabatan && !isi) {
                    teks = `Mengikuti jabatan ${jabatan.nama}: ${formatRp(jabatan.tunjangan)} per periode (dari katalog jabatan). Isi angka untuk jumlah khusus guru ini.`;
                  } else if (jabatan && nominal === jabatan.tunjangan) {
                    teks = `Sama dengan tunjangan katalog ${jabatan.nama}. Ubah angkanya bila guru ini menerima jumlah khusus.`;
                  } else if (jabatan) {
                    teks = `Jumlah khusus guru ini — menggantikan tunjangan katalog ${jabatan.nama} sebesar ${formatRp(jabatan.tunjangan)}.`;
                  } else if (nominal > 0) {
                    teks = "Tunjangan tanpa jabatan — jumlah ini tetap dibayarkan setiap periode.";
                  } else {
                    teks = "Tidak ada tunjangan jabatan. Pilih jabatan di atas atau isi jumlah khusus.";
                  }
                  return <p className="d-bantu">{teks}</p>;
                })()}
                {galatForm.tunjangan && (
                  <p className="d-galat-field" role="alert">{galatForm.tunjangan}</p>
                )}
              </section>

              {pesanForm && (
                <p className="a-error d-pesan-form" role="alert">
                  {pesanForm}
                </p>
              )}

              {/* Bilah aksi MENEMPEL: Batal + Simpan selalu terlihat
                  selama menggulir form panjang ini. */}
              <div className="d-bilah-aksi">
                <button
                  type="button"
                  className="a-btn a-btn-outline"
                  onClick={tutupModalGuru}
                  disabled={menyimpanForm}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="a-btn a-btn-hijau"
                  disabled={menyimpanForm}
                  aria-busy={menyimpanForm}
                >
                  {menyimpanForm ? (
                    <>
                      <span className="d-putar" aria-hidden="true" />
                      Menyimpan…
                    </>
                  ) : guruEdit ? (
                    "Simpan Perubahan"
                  ) : (
                    "Simpan Guru"
                  )}
                </button>
              </div>
            </form>

            {guruEdit && (
              <div className="d-zona">
                <h3>Zona Berbahaya</h3>
                <div className="d-aksi-sebaris">
                  {guruEdit.aktif ? (
                    <button
                      type="button"
                      className="a-btn a-btn-outline-merah"
                      onClick={() => ubahAktif(guruEdit, false)}
                    >
                      Nonaktifkan
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="a-btn a-btn-outline"
                      onClick={() => ubahAktif(guruEdit, true)}
                    >
                      Aktifkan
                    </button>
                  )}
                  <button
                    type="button"
                    className="a-btn a-btn-merah"
                    onClick={() => mintaHapus(guruEdit)}
                  >
                    Hapus Permanen
                  </button>
                </div>
                {pesanZona && (
                  <p className="a-error d-pesan-form" role="alert">
                    {pesanZona}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal konfirmasi hapus */}
      {guruHapus && (
        <div
          className="a-modal-latar"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGuruHapus(null);
          }}
        >
          <div className="a-modal" role="alertdialog" aria-modal="true" aria-labelledby="d-judul-hapus">
            <button
              type="button"
              className="a-modal-x"
              aria-label="Tutup"
              onClick={() => setGuruHapus(null)}
            >
              {IkonTutup}
            </button>
            <h2 id="d-judul-hapus">Hapus Data Guru?</h2>
            <p className="a-modal-sub">
              Data <strong>{namaTampil(guruHapus.nama)}</strong> akan dihapus permanen beserta penugasan
              mapel dan jabatannya. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="a-modal-aksi d-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-outline"
                onClick={() => setGuruHapus(null)}
              >
                Batal
              </button>
              <button type="button" className="a-btn a-btn-merah" onClick={konfirmasiHapus}>
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminNav aktif="data" />
    </div>
  );
}
