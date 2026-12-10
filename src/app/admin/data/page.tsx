"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import LogoSekolah from "../../../components/LogoSekolah";
import "../admin.css";
import "./data.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import { formatRp } from "../../../lib/admin";
import { dataSudahDikosongkan } from "../../../lib/data-dikosongkan";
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
  bacaResetTersisa,
  gabungGuru,
  hitungPemakaiMapel,
  inisialDariNama,
  penugasanDari,
  simpanGuruEdit,
  simpanGuruTambahan,
  simpanGuruTerhapus,
  simpanKatalogMapel,
  simpanMapelGuru,
  simpanResetTersisa,
  warnaDariNama,
} from "../../../lib/admin-data";
import {
  JABATAN_AWAL,
  Jabatan,
  KUNCI_JABATAN_GURU,
  bacaJabatan,
  bacaPenugasanJabatan,
  hapusJabatan,
  hitungPemakaiJabatan,
  jabatanDariSlug,
  simpanJabatan,
  simpanPenugasanJabatan,
  slugDariNama,
  tambahJabatan,
  tetapkanJabatanGuru,
} from "../../../lib/jabatan";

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

interface FormGuru {
  nama: string;
  email: string;
  nip: string;
  jenjang: Jenjang;
  sandiAwal: string;
  peranAkun: "guru" | "admin";
  tunjangan: string;
  tautan: string;
  aktif: boolean;
}

const FORM_KOSONG: FormGuru = {
  nama: "",
  email: "",
  nip: "",
  jenjang: "SMP",
  sandiAwal: "",
  peranAkun: "guru",
  tunjangan: "0",
  tautan: "",
  aktif: true,
};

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
  const [pilihJenjangMapel, setPilihJenjangMapel] = useState<"SMP" | "SMA">("SMP");
  const [pilihMapel, setPilihMapel] = useState("");
  /* Penugasan mapel yang sedang disusun pada form TAMBAH guru (F12);
     disimpan ke peta mapel guru bersamaan dengan guru barunya. */
  const [penugasanTambah, setPenugasanTambah] = useState<PenugasanMapel[]>([]);
  const [pesanMapelGuru, setPesanMapelGuruMentah] = useState<string | null>(null);
  function setPesanMapelGuru(teks: string | null) {
    setPesanMapelGuruMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Penugasan Mapel Gagal", pesan: teks });
    }
  }
  const [pilihJabatan, setPilihJabatan] = useState("");
  const [inputJabatan, setInputJabatan] = useState({ nama: "", tunjangan: "" });
  const [pesanJabatan, setPesanJabatanMentah] = useState<string | null>(null);
  function setPesanJabatan(teks: string | null) {
    setPesanJabatanMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Jabatan Gagal Diubah", pesan: teks });
    }
  }

  useEffect(() => {
    setTambahan(bacaGuruTambahan());
    setEditMap(bacaGuruEdit());
    setTerhapus(bacaGuruTerhapus());
    setResetIds(bacaResetTersisa());
    setKatalog(bacaKatalogMapel());
    setMapelGuru(bacaMapelGuru());
    setJabatanList(bacaJabatan());
    // Benih penugasan jabatan contoh (sekali, bila kunci belum pernah ada).
    // Sesudah Reset Total (penanda dikosongkan aktif) benih ini TIDAK
    // ditanam lagi — penugasan memang kosong.
    if (
      window.localStorage.getItem(KUNCI_JABATAN_GURU) === null &&
      !dataSudahDikosongkan()
    ) {
      const benih: Record<string, string> = {};
      const pasang = (nama: string, namaJabatan: string) => {
        const j = JABATAN_AWAL.find((x) => x.nama === namaJabatan);
        if (j) benih[slugDariNama(nama)] = j.id;
      };
      pasang("Ustadz Ahmad Fauzi, S.Pd", "Kepala Sekolah");
      pasang("Nurul Hidayah, M.Si", "Wakil Kepala Sekolah");
      pasang("Hendra Wijaya, S.Pd", "TU");
      simpanPenugasanJabatan(benih);
      setPenugasanJabatan(benih);
    } else {
      setPenugasanJabatan(bacaPenugasanJabatan());
    }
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
    setPesanForm(null);
    /* F12: penugasan mapel form TAMBAH mulai kosong, diisi lewat
       bagian Kelola Mapel di modal yang sama (dulu harus Edit dulu). */
    setPenugasanTambah([]);
    setPesanMapelGuru(null);
    setPilihJenjangMapel("SMP");
    setPilihMapel("");
    setModalTambah(true);
  }

  function bukaEdit(guru: GuruAdmin) {
    setForm({
      nama: guru.nama,
      email: guru.email,
      nip: guru.nip,
      jenjang: guru.jenjang,
      sandiAwal: "",
      peranAkun: guru.peranAkun === "admin" ? "admin" : "guru",
      tunjangan: String(guru.tunjanganJabatan || 0),
      tautan: guru.tautanGuru ?? "",
      aktif: guru.aktif,
    });
    setPesanForm(null);
    setPesanZona(null);
    setPesanMapelGuru(null);
    setPilihJenjangMapel("SMP");
    setPilihMapel("");
    setPilihJabatan("");
    setGuruEdit(guru);
  }

  function tutupModalGuru() {
    setModalTambah(false);
    setGuruEdit(null);
  }

  function simpanForm(e: FormEvent) {
    e.preventDefault();
    const nama = form.nama.trim();
    const email = form.email.trim();
    const nip = form.nip.trim();
    // NIP BOLEH KOSONG (permintaan user 2026-12-10): hanya nama dan
    // email yang wajib. Keunikan NIP hanya dinilai bila diisi — dua
    // guru yang sama-sama belum ber-NIP bukan bentrok.
    if (!nama || !email) {
      setPesanForm("Nama dan email wajib diisi. NIP boleh dikosongkan.");
      return;
    }
    if (nip) {
      const pemilikNip = semuaGuru.find(
        (g) => g.id !== guruEdit?.id && (g.nip ?? "").trim() === nip,
      );
      if (pemilikNip) {
        setPesanForm(
          `NIP tersebut sudah dipakai oleh ${pemilikNip.nama}. Periksa kembali atau kosongkan NIP.`,
        );
        return;
      }
    }
    if (form.sandiAwal && form.sandiAwal.length < 8) {
      setPesanForm("Sandi awal minimal 8 karakter bila diisi.");
      return;
    }
    const tunjangan = Math.max(0, Math.round(Number(form.tunjangan) || 0));

    if (guruEdit) {
      terapkanEdit({
        ...guruEdit,
        nama,
        email,
        nip,
        jenjang: form.jenjang,
        peranAkun: form.peranAkun as PeranAkun,
        tunjanganJabatan: tunjangan,
        tautanGuru: form.tautan.trim(),
        aktif: form.aktif,
        sandiAwal: form.sandiAwal || guruEdit.sandiAwal,
        inisial: inisialDariNama(nama),
      });
      setGuruEdit(null);
      mintaPopupHasil({
        sukses: true,
        judul: "Data Guru Diperbarui",
        pesan: `Data ${nama} telah disimpan.`,
      });
    } else {
      /* F12: penugasan mapel dari form tambah ikut menentukan mapel
         utama & jenjang record baru (kedua jenjang → "SMP/SMA"), dan
         disimpan ke peta penugasan bersamaan dengan guru barunya. */
      const jenjangDariTugas: Jenjang =
        penugasanTambah.length === 0
          ? form.jenjang
          : penugasanTambah.some((p) => p.jenjang === "SMP") &&
              penugasanTambah.some((p) => p.jenjang === "SMA")
            ? "SMP/SMA"
            : penugasanTambah[0].jenjang;
      const baru: GuruAdmin = {
        id: `guru-${Date.now()}`,
        nama,
        email,
        nip,
        mapel: penugasanTambah[0]?.mapel ?? "",
        jenjang: jenjangDariTugas,
        inisial: inisialDariNama(nama),
        avatar: warnaDariNama(nama),
        aktif: form.aktif,
        peranAkun: form.peranAkun as PeranAkun,
        duaFa: false,
        tunjanganJabatan: tunjangan,
        tautanGuru: form.tautan.trim(),
        sandiAwal: form.sandiAwal || undefined,
      };
      const daftarBaru = [...tambahan, baru];
      setTambahan(daftarBaru);
      simpanGuruTambahan(daftarBaru);
      if (penugasanTambah.length > 0) {
        const petaBaru = { ...mapelGuru, [baru.id]: penugasanTambah };
        setMapelGuru(petaBaru);
        simpanMapelGuru(petaBaru);
      }
      setModalTambah(false);
      mintaPopupHasil({
        sukses: true,
        judul: "Guru Ditambahkan",
        pesan:
          penugasanTambah.length > 0
            ? `${nama} telah ditambahkan dengan ${penugasanTambah.length} penugasan mapel.`
            : `${nama} telah ditambahkan ke daftar guru.`,
      });
    }
  }

  /* ----- Kelola Mapel per guru (di modal edit) ----- */

  function tambahPenugasanMapel() {
    if (!guruEdit) return;
    const daftar = penugasanDari(mapelGuru, guruEdit);
    const mapel = pilihMapel || katalog[pilihJenjangMapel === "SMP" ? "smp" : "sma"][0] || "";
    if (!mapel) {
      setPesanMapelGuru(`Katalog mapel ${pilihJenjangMapel} masih kosong.`);
      return;
    }
    if (daftar.some((p) => p.jenjang === pilihJenjangMapel && p.mapel === mapel)) {
      setPesanMapelGuru(`${mapel} ${pilihJenjangMapel} sudah ditugaskan ke guru ini.`);
      return;
    }
    const petaBaru = {
      ...mapelGuru,
      [guruEdit.id]: [...daftar, { jenjang: pilihJenjangMapel, mapel }],
    };
    setMapelGuru(petaBaru);
    simpanMapelGuru(petaBaru);
    setPesanMapelGuru(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Mapel Ditugaskan",
      pesan: `${mapel} ${pilihJenjangMapel} ditugaskan ke ${guruEdit.nama}.`,
    });
  }

  function hapusPenugasanMapel(jenjang: "SMP" | "SMA", mapel: string) {
    if (!guruEdit) return;
    const daftar = penugasanDari(mapelGuru, guruEdit).filter(
      (p) => !(p.jenjang === jenjang && p.mapel === mapel),
    );
    const petaBaru = { ...mapelGuru, [guruEdit.id]: daftar };
    setMapelGuru(petaBaru);
    simpanMapelGuru(petaBaru);
    setPesanMapelGuru(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Penugasan Mapel Dihapus",
      pesan: `${mapel} ${jenjang} tidak lagi ditugaskan ke ${guruEdit.nama}.`,
    });
  }

  /* ----- Kelola Mapel pada form TAMBAH guru (F12) -----
     Logika yang sama dengan Kelola Mapel di modal edit (katalog yang
     sama, cegah ganda yang sama), hanya sasarannya daftar lokal yang
     disimpan bersama guru baru saat form dikirim. */

  function tambahPenugasanMapelBaru() {
    const mapel = pilihMapel || katalog[pilihJenjangMapel === "SMP" ? "smp" : "sma"][0] || "";
    if (!mapel) {
      setPesanMapelGuru(`Katalog mapel ${pilihJenjangMapel} masih kosong.`);
      return;
    }
    if (
      penugasanTambah.some(
        (p) => p.jenjang === pilihJenjangMapel && p.mapel === mapel,
      )
    ) {
      setPesanMapelGuru(`${mapel} ${pilihJenjangMapel} sudah ditambahkan.`);
      return;
    }
    setPenugasanTambah([
      ...penugasanTambah,
      { jenjang: pilihJenjangMapel, mapel },
    ]);
    setPesanMapelGuru(null);
  }

  function hapusPenugasanMapelBaru(jenjang: "SMP" | "SMA", mapel: string) {
    setPenugasanTambah(
      penugasanTambah.filter(
        (p) => !(p.jenjang === jenjang && p.mapel === mapel),
      ),
    );
    setPesanMapelGuru(null);
  }

  /* ----- Kelola Jabatan per guru (di modal edit) ----- */

  function tetapkanJabatanUntukGuru() {
    if (!guruEdit || !pilihJabatan) return;
    const jabatan = jabatanList.find((j) => j.id === pilihJabatan);
    if (!jabatan) return;
    const petaBaru = tetapkanJabatanGuru(
      penugasanJabatan,
      slugDariNama(guruEdit.nama),
      jabatan.id,
    );
    setPenugasanJabatan(petaBaru);
    simpanPenugasanJabatan(petaBaru);
    // Tunjangan per guru mengikuti tunjangan bawaan jabatan bila masih 0.
    if (!guruEdit.tunjanganJabatan && jabatan.tunjangan > 0) {
      terapkanEdit({ ...guruEdit, tunjanganJabatan: jabatan.tunjangan });
    }
    mintaPopupHasil({
      sukses: true,
      judul: "Jabatan Ditetapkan",
      pesan: `${guruEdit.nama} kini memegang jabatan ${jabatan.nama}.`,
    });
  }

  function lepaskanJabatanGuru() {
    if (!guruEdit) return;
    const petaBaru = tetapkanJabatanGuru(
      penugasanJabatan,
      slugDariNama(guruEdit.nama),
      null,
    );
    setPenugasanJabatan(petaBaru);
    simpanPenugasanJabatan(petaBaru);
    mintaPopupHasil({
      sukses: true,
      judul: "Jabatan Dilepas",
      pesan: `Jabatan ${guruEdit.nama} telah dilepas.`,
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
    const petaMapel = { ...mapelGuru };
    delete petaMapel[guru.id];
    setMapelGuru(petaMapel);
    simpanMapelGuru(petaMapel);
    const petaJabatan = tetapkanJabatanGuru(
      penugasanJabatan,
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
  const jabatanGuruEdit = guruEdit
    ? jabatanDariSlug(jabatanList, penugasanJabatan, slugDariNama(guruEdit.nama))
    : null;
  const penugasanEdit = guruEdit ? penugasanDari(mapelGuru, guruEdit) : [];
  const katalogPilih = katalog[pilihJenjangMapel === "SMP" ? "smp" : "sma"];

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
              <p className="d-reset-nama">{r.nama}</p>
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
              <span
                className={
                  "a-avatar" +
                  (!g.aktif
                    ? " a-avatar-abu"
                    : g.avatar === "peach"
                      ? " a-avatar-peach"
                      : g.avatar === "pink"
                        ? " a-avatar-pink"
                        : "")
                }
                aria-hidden="true"
              >
                {g.inisial}
              </span>
              <div className="d-guru-isi">
                <div className="d-guru-nama-baris">
                  <h3 className="d-guru-nama">{g.nama}</h3>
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

      {/* Modal tambah / edit guru */}
      {modalTerbuka && (
        <div
          className="a-modal-latar"
          onClick={(e) => {
            if (e.target === e.currentTarget) tutupModalGuru();
          }}
        >
          <div className="a-modal" role="dialog" aria-modal="true" aria-labelledby="d-judul-modal">
            <div className="d-modal-kepala">
              <h2 id="d-judul-modal">{guruEdit ? "Edit Data Guru" : "Tambah Guru Baru"}</h2>
              <button
                type="button"
                className="d-btn-tutup"
                aria-label="Tutup"
                onClick={tutupModalGuru}
              >
                {IkonTutup}
              </button>
            </div>
            <form onSubmit={simpanForm}>
              <label className="a-label d-label-pertama" htmlFor="d-input-nama">
                Nama Lengkap
              </label>
              <input
                id="d-input-nama"
                className="a-input"
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                placeholder="Contoh: Ahmad Fauzi, S.Pd"
              />
              <label className="a-label" htmlFor="d-input-email">
                Email
              </label>
              <input
                id="d-input-email"
                className="a-input"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@iqomatur.sch.id"
              />
              <label className="a-label" htmlFor="d-input-sandi">
                Sandi Awal {guruEdit ? "(opsional — kosongkan bila tidak diganti)" : "(opsional)"}
              </label>
              <input
                id="d-input-sandi"
                className="a-input"
                type="password"
                autoComplete="new-password"
                value={form.sandiAwal}
                onChange={(e) => setForm({ ...form, sandiAwal: e.target.value })}
                placeholder="Minimal 8 karakter bila diisi"
              />
              <label className="a-label" htmlFor="d-input-nip">
                NIP (boleh kosong)
              </label>
              <input
                id="d-input-nip"
                className="a-input"
                type="text"
                inputMode="numeric"
                value={form.nip}
                onChange={(e) => setForm({ ...form, nip: e.target.value })}
                placeholder="Boleh dikosongkan bila belum ada NIP"
              />
              <label className="a-label" htmlFor="d-input-jenjang">
                Jenjang
              </label>
              <select
                id="d-input-jenjang"
                className="a-select"
                value={form.jenjang}
                onChange={(e) => setForm({ ...form, jenjang: e.target.value as Jenjang })}
              >
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="SMP/SMA">SMP/SMA</option>
              </select>
              <label className="a-label" htmlFor="d-input-peran">
                Peran Akun
              </label>
              <select
                id="d-input-peran"
                className="a-select"
                value={form.peranAkun}
                onChange={(e) =>
                  setForm({ ...form, peranAkun: e.target.value as "guru" | "admin" })
                }
              >
                <option value="guru">Guru</option>
                <option value="admin">Admin</option>
              </select>
              <label className="a-label" htmlFor="d-input-tunjangan">
                Tunjangan Jabatan (Rp)
              </label>
              <input
                id="d-input-tunjangan"
                className="a-input"
                type="number"
                min={0}
                inputMode="numeric"
                value={form.tunjangan}
                onChange={(e) => setForm({ ...form, tunjangan: e.target.value })}
                placeholder="0"
              />
              <label className="a-label" htmlFor="d-input-tautan">
                Tautan Data Guru (boleh kosong)
              </label>
              <input
                id="d-input-tautan"
                className="a-input"
                type="text"
                value={form.tautan}
                onChange={(e) => setForm({ ...form, tautan: e.target.value })}
                placeholder="Nama data guru yang tertaut ke akun ini"
              />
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
            {!guruEdit && (
              /* Kelola Mapel untuk guru BARU (F12) — komponen & logika
                 yang sama dengan seksi edit di bawah. */
              <div className="d-seksi-modal">
                <h3>Kelola Mapel — Guru Baru</h3>
                <div className="d-chip-baris">
                  {penugasanTambah.length === 0 ? (
                    <p className="d-teks-kosong">Belum ada mapel yang ditugaskan.</p>
                  ) : (
                    penugasanTambah.map((p) => (
                      <span className="d-chip" key={`${p.jenjang}-${p.mapel}`}>
                        <span className="d-chip-teks">
                          <span className="d-chip-nama">{p.mapel}</span>
                          <span className="d-chip-pakai">{p.jenjang}</span>
                        </span>
                        <button
                          type="button"
                          className="d-chip-x"
                          aria-label={`Hapus mapel ${p.mapel} ${p.jenjang}`}
                          onClick={() => hapusPenugasanMapelBaru(p.jenjang, p.mapel)}
                        >
                          {IkonTutup}
                        </button>
                      </span>
                    ))
                  )}
                </div>
                <label className="a-label" htmlFor="d-pilih-jenjang-mapel-baru">
                  Jenjang
                </label>
                <select
                  id="d-pilih-jenjang-mapel-baru"
                  className="a-select"
                  value={pilihJenjangMapel}
                  onChange={(e) => {
                    setPilihJenjangMapel(e.target.value as "SMP" | "SMA");
                    setPilihMapel("");
                  }}
                >
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                </select>
                <label className="a-label" htmlFor="d-pilih-mapel-baru">
                  Mapel dari Katalog {pilihJenjangMapel}
                </label>
                <select
                  id="d-pilih-mapel-baru"
                  className="a-select"
                  value={pilihMapel || katalogPilih[0] || ""}
                  onChange={(e) => setPilihMapel(e.target.value)}
                >
                  {katalogPilih.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="a-btn a-btn-hijau d-btn-seksi"
                  onClick={tambahPenugasanMapelBaru}
                >
                  {IkonTambah}
                  Tambah Mapel
                </button>
                {pesanMapelGuru && (
                  <p className="a-error d-pesan-form" role="alert">
                    {pesanMapelGuru}
                  </p>
                )}
              </div>
            )}
              {pesanForm && (
                <p className="a-error d-pesan-form" role="alert">
                  {pesanForm}
                </p>
              )}
              <div className="a-modal-aksi d-modal-aksi">
                <button type="button" className="a-btn a-btn-outline" onClick={tutupModalGuru}>
                  Batal
                </button>
                <button type="submit" className="a-btn a-btn-hijau">
                  {guruEdit ? "Simpan" : "Simpan Guru"}
                </button>
              </div>
            </form>

            {guruEdit && (
              <>
                {/* Kelola Mapel per guru */}
                <div className="d-seksi-modal">
                  <h3>Kelola Mapel — {guruEdit.nama}</h3>
                  <div className="d-chip-baris">
                    {penugasanEdit.length === 0 ? (
                      <p className="d-teks-kosong">Belum ada mapel yang ditugaskan.</p>
                    ) : (
                      penugasanEdit.map((p) => (
                        <span className="d-chip" key={`${p.jenjang}-${p.mapel}`}>
                          <span className="d-chip-teks">
                            <span className="d-chip-nama">{p.mapel}</span>
                            <span className="d-chip-pakai">{p.jenjang}</span>
                          </span>
                          <button
                            type="button"
                            className="d-chip-x"
                            aria-label={`Hapus mapel ${p.mapel} ${p.jenjang}`}
                            onClick={() => hapusPenugasanMapel(p.jenjang, p.mapel)}
                          >
                            {IkonTutup}
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                  <label className="a-label" htmlFor="d-pilih-jenjang-mapel">
                    Jenjang
                  </label>
                  <select
                    id="d-pilih-jenjang-mapel"
                    className="a-select"
                    value={pilihJenjangMapel}
                    onChange={(e) => {
                      setPilihJenjangMapel(e.target.value as "SMP" | "SMA");
                      setPilihMapel("");
                    }}
                  >
                    <option value="SMP">SMP</option>
                    <option value="SMA">SMA</option>
                  </select>
                  <label className="a-label" htmlFor="d-pilih-mapel">
                    Mapel dari Katalog {pilihJenjangMapel}
                  </label>
                  <select
                    id="d-pilih-mapel"
                    className="a-select"
                    value={pilihMapel || katalogPilih[0] || ""}
                    onChange={(e) => setPilihMapel(e.target.value)}
                  >
                    {katalogPilih.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="a-btn a-btn-hijau d-btn-seksi"
                    onClick={tambahPenugasanMapel}
                  >
                    {IkonTambah}
                    Tambah Mapel
                  </button>
                  {pesanMapelGuru && (
                    <p className="a-error d-pesan-form" role="alert">
                      {pesanMapelGuru}
                    </p>
                  )}
                </div>

                {/* Kelola Jabatan per guru */}
                <div className="d-seksi-modal">
                  <h3>Kelola Jabatan</h3>
                  <p className="d-jabatan-saat-ini">
                    Jabatan saat ini:{" "}
                    <strong>{jabatanGuruEdit ? jabatanGuruEdit.nama : "Belum ada jabatan"}</strong>
                  </p>
                  <label className="a-label" htmlFor="d-pilih-jabatan">
                    Jabatan dari Katalog
                  </label>
                  <select
                    id="d-pilih-jabatan"
                    className="a-select"
                    value={pilihJabatan}
                    onChange={(e) => setPilihJabatan(e.target.value)}
                  >
                    <option value="">— Pilih jabatan —</option>
                    {jabatanList.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.nama} ({formatRp(j.tunjangan)})
                      </option>
                    ))}
                  </select>
                  <div className="d-aksi-sebaris">
                    <button
                      type="button"
                      className="a-btn a-btn-hijau"
                      disabled={!pilihJabatan}
                      onClick={tetapkanJabatanUntukGuru}
                    >
                      Tetapkan
                    </button>
                    {jabatanGuruEdit && (
                      <button
                        type="button"
                        className="a-btn a-btn-outline-merah"
                        onClick={lepaskanJabatanGuru}
                      >
                        Hapus Jabatan
                      </button>
                    )}
                  </div>
                </div>

                {/* Zona Berbahaya */}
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
              </>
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
              Data <strong>{guruHapus.nama}</strong> akan dihapus permanen beserta penugasan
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
