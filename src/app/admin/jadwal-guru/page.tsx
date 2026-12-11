"use client";
import { namaTampil, urutAbjadNama } from "../../../lib/nama-gelar";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import "./jadwal-guru.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  bacaKatalogMapel,
  gabungGuru,
  type GuruAdmin,
  type KatalogMapel,
} from "../../../lib/admin-data";
import {
  DAFTAR_HARI,
  bacaJadwalGuru,
  cariBentrokJadwal,
  grupPerHari,
  hapusJadwalGuru,
  hitungJpDariRentang,
  simpanImporJadwal,
  jamSelesaiDari,
  rentangValid,
  slugGuru,
  tambahJadwalGuru,
  tambahMenitKeJam,
  ubahJadwalGuru,
  type EntriJadwalGuru,
  type HariJadwal,
} from "../../../lib/jadwal-guru";
import {
  bacaPengaturanHonor,
  PENGATURAN_HONOR_BAWAAN,
} from "../../../lib/pengaturan-honor";
import { kirimNotif } from "../../../lib/notifikasi";
import { peranSesiServer } from "../../../lib/akun-server";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import type {
  BarisMentahImpor,
  HasilBarisImpor,
  ModeImpor,
  StatusBarisImpor,
} from "../../../lib/impor-jadwal";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.2 3.8a2.4 2.4 0 0 1 3.4 3.4L8.4 19.4 3.5 20.7l1.3-4.9L17.2 3.8Z" />
      <path d="m14.5 6.5 3.4 3.4" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6.5h16M9.5 6V4.2A1.2 1.2 0 0 1 10.7 3h2.6a1.2 1.2 0 0 1 1.2 1.2V6" />
      <path d="M6.2 6.5 7.1 19a1.6 1.6 0 0 0 1.6 1.5h6.6a1.6 1.6 0 0 0 1.6-1.5l.9-12.5" />
      <path d="M10 10.5v6M14 10.5v6" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11" />
      <path d="m7 11 5 5 5-5" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V4" />
      <path d="m7 8 5-5 5 5" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
      <circle cx="12" cy="15.2" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

/* ---------- Penjaga peran ----------
   Setting jadwal hanya untuk Admin Sekolah. Render awal halaman (SSR)
   tidak tahu peran sesi karena localStorage hanya ada di klien, jadi
   halaman mulai dari keadaan NETRAL ("Memuat…") dan peran baru dibaca
   di klien lewat effect; sebelum peran terbaca, formulir maupun kartu
   terblokir TIDAK dirender sama sekali — tidak ada kedip konten untuk
   sesi guru. Tanpa sesi tersimpan = dianggap pemilik (perilaku lama),
   peran "admin"/"pemilik" = akses penuh, peran "guru" = terblokir. */
function bacaPeranSesi(): string | null {
  if (typeof window === "undefined") return null;
  return peranSesiServer();
}

/* ---------- Pemilih jam titik 24 jam (pola TimeSelect form presensi) ----------
   Selalu format 24 jam "HH.MM"; pilihan dasar tiap 5 menit, nilai saat
   ini yang bukan kelipatan 5 disisipkan pada posisi urutnya. */
function TimeSelect({
  id,
  value,
  onChange,
  ariaLabel,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  ariaLabel: string;
}) {
  const opsi: string[] = [];
  for (let m = 0; m < 24 * 60; m += 5) {
    const hh = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    opsi.push(`${hh}.${mm}`);
  }
  if (value && !opsi.includes(value)) {
    const idx = opsi.findIndex((o) => o > value);
    if (idx === -1) opsi.push(value);
    else opsi.splice(idx, 0, value);
  }
  return (
    <select
      id={id}
      className="a-select"
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
    >
      {opsi.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

/* ---------- Impor per jenjang: keadaan tiap tab ---------- */

type JenjangTab = "SMP" | "SMA";
type FilterImpor = "semua" | StatusBarisImpor;

interface KeadaanTabImpor {
  mode: ModeImpor;
  namaBerkas: string;
  /** Baris mentah hasil baca berkas — disimpan agar tab bisa
      divalidasi ulang tanpa unggah ulang (mis. lawan bentrok di tab
      sebelah dibatalkan/dilepas centangnya/disimpan). */
  mentah: BarisMentahImpor[] | null;
  hasil: HasilBarisImpor[] | null;
  /** Nomor baris yang dicentang admin (maksud pilihan; baris Galat/
      Dilewati tetap terkunci walau nomornya ada di sini). */
  pilihan: Set<number>;
  /** Urutan peninjauan dibuat — tab duluan menang bentrok lintas
      jenjang, tab belakangan yang Galat. 0 = belum ada peninjauan. */
  urutan: number;
  galatBerkas: string;
  sukses: string;
  tersimpan: { jumlah: number; mode: ModeImpor } | null;
  filter: FilterImpor;
}

function keadaanTabAwal(): KeadaanTabImpor {
  return {
    mode: "tambah",
    namaBerkas: "",
    mentah: null,
    hasil: null,
    pilihan: new Set(),
    urutan: 0,
    galatBerkas: "",
    sukses: "",
    tersimpan: null,
    filter: "semua",
  };
}

const JENJANG_LAIN: Record<JenjangTab, JenjangTab> = {
  SMP: "SMA",
  SMA: "SMP",
};

/* ---------- Halaman ---------- */

export default function SettingJadwalGuruPage() {
  const router = useRouter();
  const formRef = useRef<HTMLElement>(null);
  const berkasImporRef = useRef<Record<JenjangTab, HTMLInputElement | null>>({
    SMP: null,
    SMA: null,
  });
  /* Modul impor (ExcelJS) dimuat dinamis sekali lalu disimpan di ref
     agar validasi ulang dua tab tidak memuat ulang berkasnya. */
  const modulImporRef = useRef<typeof import("../../../lib/impor-jadwal") | null>(
    null,
  );
  const urutanImporRef = useRef(0);

  /* Peran sesi dibaca di klien lewat effect di bawah. Selama belum
     terbaca (peranTerbaca = false) halaman menampilkan keadaan netral
     "Memuat…" — formulir tidak pernah muncul sepintas untuk sesi guru. */
  const [peranSesi, setPeranSesi] = useState<string | null>(null);
  const [peranTerbaca, setPeranTerbaca] = useState(false);
  const terblokir = peranTerbaca && peranSesi === "guru";

  const [dataset, setDataset] = useState<GuruAdmin[]>([]);
  /* Penanda selesai-muat dataset: pemilih guru membedakan "sedang
     memuat" (datasetSiap = false) dari "selesai memuat & memang
     kosong" (datasetSiap = true, daftar kosong → "Belum ada guru").
     Tanpa penanda ini daftar kosong abadi tampil sebagai "Memuat
     daftar guru…" (bug laporan user pada basis data kosong). */
  const [datasetSiap, setDatasetSiap] = useState(false);
  const [katalog, setKatalog] = useState<KatalogMapel>({ smp: [], sma: [] });
  const [daftar, setDaftar] = useState<EntriJadwalGuru[]>([]);
  const [slugTerpilih, setSlugTerpilih] = useState("");

  // Keadaan formulir (tambah / ubah). JP tidak diisi manual: JP adalah
  // turunan otomatis dari rentang Jam Mulai s.d. Jam Berakhir.
  const [editId, setEditId] = useState<string | null>(null);
  const [hari, setHari] = useState<HariJadwal>("Senin");
  const [jamMulai, setJamMulai] = useState("07.00");
  const [jamSelesai, setJamSelesai] = useState("08.30");
  const [menitPerJp, setMenitPerJp] = useState(
    PENGATURAN_HONOR_BAWAAN.menitPerJp
  );
  const [jenjang, setJenjang] = useState<"SMP" | "SMA">("SMP");
  const [mapel, setMapel] = useState("");
  const [kelas, setKelas] = useState("");
  const [ruang, setRuang] = useState("");
  const [error, setErrorMentah] = useState("");
  const [sukses, setSuksesMentah] = useState("");
  /* Hasil proses jadwal (simpan/hapus/gagal validasi) juga tampil
     sebagai popup hasil beserta penyebabnya (permintaan user);
     membersihkan pesan tidak memunculkan popup. */
  function setError(teks: string) {
    setErrorMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Jadwal Gagal Disimpan", pesan: teks });
    }
  }
  function setSukses(teks: string) {
    setSuksesMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: true, judul: "Jadwal Tersimpan", pesan: teks });
    }
  }

  /* Keadaan Impor Jadwal dari Excel per jenjang: tab SMP dan SMA
     berdiri sendiri (mode, berkas, peninjauan, pilihan), pindah tab
     tidak menghilangkan peninjauan tab lain. Tidak ada yang tersimpan
     ke lib jadwal-guru sebelum admin menekan tombol Simpan. */
  const [tabImporAktif, setTabImporAktif] = useState<JenjangTab>("SMP");
  const [imporPerJenjang, setImporPerJenjang] = useState<
    Record<JenjangTab, KeadaanTabImpor>
  >({ SMP: keadaanTabAwal(), SMA: keadaanTabAwal() });
  const [memprosesJenjang, setMemprosesJenjang] = useState<JenjangTab | null>(
    null,
  );
  const [konfirmasiGanti, setKonfirmasiGanti] = useState<JenjangTab | null>(
    null,
  );

  useEffect(() => {
    /* Baca peran sesi dulu — sejak titik ini penjaga peran berlaku dan
       keadaan netral digantikan formulir atau kartu terblokir. */
    setPeranSesi(bacaPeranSesi());
    setPeranTerbaca(true);
    const ds = gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus());
    setDataset(ds);
    setKatalog(bacaKatalogMapel());
    setDaftar(bacaJadwalGuru());
    setMenitPerJp(bacaPengaturanHonor().menitPerJp);
    if (ds.length > 0) setSlugTerpilih(slugGuru(ds[0].nama));
    setDatasetSiap(true);
  }, []);

  /* Hitungan JP otomatis dari rentang jam formulir — langsung berubah
     setiap jam digeser. */
  const hasilRentang = hitungJpDariRentang(jamMulai, jamSelesai, menitPerJp);
  const rentangSah = rentangValid(jamMulai, jamSelesai);

  /* Pilihan guru: dataset Data Guru & Mapel, ditambah guru yang sudah
     punya jadwal (benih) tetapi belum ada di dataset. */
  const opsiGuru = useMemo(() => {
    const peta = new Map<string, string>();
    for (const g of dataset) peta.set(slugGuru(g.nama), g.nama);
    for (const e of daftar) {
      if (!peta.has(e.guruSlug)) peta.set(e.guruSlug, e.guruNama);
    }
    const hasil: { slug: string; nama: string }[] = [];
    peta.forEach((nama, slug) => hasil.push({ slug, nama }));
    /* Pemilih guru urut abjad A→Z (termasuk guru yang hanya
       ada di jadwal, bukan dataset). */
    return urutAbjadNama(hasil, (o) => o.nama);
  }, [dataset, daftar]);

  const guruAktif = opsiGuru.find((o) => o.slug === slugTerpilih);
  const entriGuru = daftar.filter((e) => e.guruSlug === slugTerpilih);
  const grup = grupPerHari(entriGuru);
  const mapelPilihan = jenjang === "SMP" ? katalog.smp : katalog.sma;

  function resetForm() {
    setEditId(null);
    setHari("Senin");
    setJamMulai("07.00");
    setJamSelesai(tambahMenitKeJam("07.00", 2 * menitPerJp));
    setJenjang("SMP");
    setMapel("");
    setKelas("");
    setRuang("");
  }

  function gantiGuru(slug: string) {
    setSlugTerpilih(slug);
    resetForm();
    setError("");
    setSukses("");
  }

  function gantiJenjang(j: "SMP" | "SMA") {
    setJenjang(j);
    const pilihan = j === "SMP" ? katalog.smp : katalog.sma;
    if (mapel && !pilihan.includes(mapel)) setMapel("");
  }

  function mulaiUbah(e: EntriJadwalGuru) {
    setEditId(e.id);
    setHari(e.hari);
    setJamMulai(e.jamMulai);
    setJamSelesai(jamSelesaiDari(e, menitPerJp));
    setJenjang(e.jenjang);
    setMapel(e.mapel);
    setKelas(e.kelas);
    setRuang(e.ruang);
    setError("");
    setSukses("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function hapus(e: EntriJadwalGuru) {
    setDaftar(hapusJadwalGuru(e.id));
    if (editId === e.id) resetForm();
    setError("");
    setSukses(`Jadwal ${e.mapel} hari ${e.hari} berhasil dihapus.`);
  }

  function simpan() {
    if (!guruAktif) {
      setError("Pilih guru terlebih dahulu.");
      return;
    }
    if (!jamMulai || !jamSelesai) {
      setError("Jam mulai dan jam berakhir wajib diisi.");
      return;
    }
    if (!rentangSah) {
      setError(
        "Jam berakhir harus setelah jam mulai — jadwal tidak boleh lintas tengah malam."
      );
      return;
    }
    if (hasilRentang.durasiMenit < menitPerJp) {
      setError(
        `Durasi jadwal minimal 1 JP (${menitPerJp} menit). Perpanjang jam berakhir.`
      );
      return;
    }
    if (!mapel) {
      setError("Mata pelajaran wajib dipilih.");
      return;
    }
    /* Anti-bentrok: guru yang sama pada hari yang sama tidak boleh
       punya dua jadwal yang rentang jamnya tumpang tindih. */
    const bentrok = cariBentrokJadwal(
      daftar,
      { guruSlug: guruAktif.slug, hari, jamMulai, jamSelesai },
      editId ?? undefined
    );
    if (bentrok) {
      setError(
        `Jadwal bentrok dengan ${bentrok.mapel} pukul ${bentrok.jamMulai}–${jamSelesaiDari(bentrok, menitPerJp)} pada hari ${hari} untuk guru ini. Ubah jamnya agar tidak tumpang tindih.`
      );
      return;
    }
    const isi = {
      hari,
      jamMulai,
      jamSelesai,
      jp: hasilRentang.jp,
      mapel,
      jenjang,
      kelas: kelas.trim(),
      ruang: ruang.trim(),
    };
    if (editId) {
      setDaftar(ubahJadwalGuru(editId, isi));
      setSukses("Jadwal berhasil diperbarui.");
    } else {
      tambahJadwalGuru({ ...isi, guruSlug: guruAktif.slug, guruNama: guruAktif.nama });
      setDaftar(bacaJadwalGuru());
      setSukses(`Jadwal ${mapel} hari ${hari} berhasil ditambahkan untuk ${guruAktif.nama}.`);
    }
    resetForm();
    setError("");
  }

  /* ---------- Impor Jadwal dari Excel (per jenjang) ---------- */

  async function modulImpor() {
    if (!modulImporRef.current) {
      modulImporRef.current = await import("../../../lib/impor-jadwal");
    }
    return modulImporRef.current;
  }

  function ringkasanTab(tab: KeadaanTabImpor) {
    if (!tab.hasil) return null;
    const hitung = (st: StatusBarisImpor) =>
      tab.hasil!.filter((b) => b.status === st).length;
    return {
      total: tab.hasil.length,
      valid: hitung("valid"),
      peringatan: hitung("peringatan"),
      galat: hitung("galat"),
      dilewati: hitung("dilewati"),
      terpilih: tab.hasil.filter(
        (b) => b.entri !== null && tab.pilihan.has(b.nomor),
      ).length,
    };
  }

  /**
   * Validasi ulang kedua tab dari baris mentah tersimpan. Urutan
   * peninjauan menentukan prioritas bentrok lintas jenjang: tab yang
   * ditinjau duluan divalidasi tanpa calon lawan, baris tercentangnya
   * yang lolos menjadi calonLain bagi tab belakangan. Dipanggil setiap
   * unggah/centang/mode/batal/simpan berubah, sehingga galat bentrok
   * bisa sembuh tanpa unggah ulang.
   */
  async function validasiUlangImpor(
    keadaan: Record<JenjangTab, KeadaanTabImpor>,
    jadwalTersimpan: EntriJadwalGuru[],
  ): Promise<Record<JenjangTab, KeadaanTabImpor>> {
    const mod = await modulImpor();
    const hasil: Record<JenjangTab, KeadaanTabImpor> = {
      SMP: { ...keadaan.SMP },
      SMA: { ...keadaan.SMA },
    };
    const urut = (["SMP", "SMA"] as JenjangTab[])
      .filter((j) => hasil[j].mentah !== null)
      .sort((a, b) => hasil[a].urutan - hasil[b].urutan);
    let calonLain: EntriJadwalGuru[] = [];
    for (const j of urut) {
      const tab = hasil[j];
      tab.hasil = mod.validasiBarisImpor(tab.mentah!, {
        guru: dataset.map((g) => ({
          slug: slugGuru(g.nama),
          nama: g.nama,
          jenjangPenugasan: g.jenjang,
        })),
        katalog,
        jadwalTersimpan,
        menitPerJp,
        jenjangTerkunci: j,
        mode: tab.mode,
        calonLain,
        pilihanNomor: tab.pilihan,
      });
      calonLain = [
        ...calonLain,
        ...tab.hasil
          .filter((b) => b.entri !== null && tab.pilihan.has(b.nomor))
          .map((b) => ({ ...b.entri!, id: `calon-lain-${j}-${b.nomor}` })),
      ];
    }
    return hasil;
  }

  async function terapkanKeadaanImpor(
    keadaan: Record<JenjangTab, KeadaanTabImpor>,
    jadwalTersimpan: EntriJadwalGuru[] = daftar,
  ) {
    setImporPerJenjang(await validasiUlangImpor(keadaan, jadwalTersimpan));
  }

  function galatTab(jenjang: JenjangTab, teks: string) {
    mintaPopupHasil({
      sukses: false,
      judul: `Impor Jadwal ${jenjang} Gagal`,
      pesan: teks,
    });
  }

  async function unduhTemplateImpor(jenjang: JenjangTab) {
    try {
      const mod = await modulImpor();
      const wb = mod.bangunTemplateImporJadwal(jenjang);
      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf as unknown as BlobPart], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = mod.namaBerkasTemplate(jenjang);
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      galatTab(jenjang, "Template Excel gagal dibuat. Silakan coba lagi.");
    }
  }

  async function prosesUnggahanImpor(jenjang: JenjangTab, berkas: File) {
    const gagal = (teks: string) => {
      galatTab(jenjang, teks);
      void terapkanKeadaanImpor({
        ...imporPerJenjang,
        [jenjang]: {
          ...imporPerJenjang[jenjang],
          namaBerkas: "",
          mentah: null,
          hasil: null,
          pilihan: new Set(),
          urutan: 0,
          galatBerkas: teks,
          sukses: "",
        },
      });
    };
    if (!/\.xlsx$/i.test(berkas.name)) {
      gagal(
        `Format berkas harus Excel .xlsx — unduh dan isi Template-Jadwal-${jenjang}.xlsx resmi.`,
      );
      return;
    }
    if (berkas.size > 2 * 1024 * 1024) {
      gagal(
        "Ukuran berkas melebihi batas 2 MB. Pecah jadwal menjadi beberapa berkas yang lebih kecil.",
      );
      return;
    }
    setMemprosesJenjang(jenjang);
    try {
      const mod = await modulImpor();
      const baca = await mod.bacaBerkasImpor(await berkas.arrayBuffer());
      if (baca.galatBerkas) {
        gagal(baca.galatBerkas);
        return;
      }
      if (baca.baris.length === 0) {
        gagal(
          "Tidak ada baris data yang terbaca. Isi jadwal mulai baris data di bawah judul kolom pada sheet Jadwal.",
        );
        return;
      }
      /* Peninjauan baru di tab ini (unggah ulang mengganti yang lama
         di tab ini saja) dan urutannya paling belakangan. Bawaan
         centang: semua baris, lalu disesuaikan ke baris yang lolos
         (Valid/Peringatan) setelah validasi pertama. */
      const dasar: Record<JenjangTab, KeadaanTabImpor> = {
        ...imporPerJenjang,
        [jenjang]: {
          ...imporPerJenjang[jenjang],
          namaBerkas: berkas.name,
          mentah: baca.baris,
          hasil: null,
          pilihan: new Set(baca.baris.map((b) => b.nomor)),
          urutan: ++urutanImporRef.current,
          galatBerkas: "",
          sukses: "",
          tersimpan: null,
          filter: "semua",
        },
      };
      const tervalidasi = await validasiUlangImpor(dasar, daftar);
      const lolos = (tervalidasi[jenjang].hasil ?? [])
        .filter((b) => b.status === "valid" || b.status === "peringatan")
        .map((b) => b.nomor);
      tervalidasi[jenjang] = {
        ...tervalidasi[jenjang],
        pilihan: new Set(lolos),
      };
      await terapkanKeadaanImpor(tervalidasi);
    } catch {
      gagal(
        "Berkas gagal diproses. Pastikan formatnya .xlsx dari template resmi dan berkas tidak rusak.",
      );
    } finally {
      setMemprosesJenjang(null);
      const input = berkasImporRef.current[jenjang];
      if (input) input.value = "";
    }
  }

  function ubahModeImpor(jenjang: JenjangTab, mode: ModeImpor) {
    if (imporPerJenjang[jenjang].mode === mode) return;
    void terapkanKeadaanImpor({
      ...imporPerJenjang,
      [jenjang]: { ...imporPerJenjang[jenjang], mode, sukses: "" },
    });
  }

  function ubahCentangImpor(
    jenjang: JenjangTab,
    nomor: number,
    aktif: boolean,
  ) {
    const pilihan = new Set(imporPerJenjang[jenjang].pilihan);
    if (aktif) pilihan.add(nomor);
    else pilihan.delete(nomor);
    void terapkanKeadaanImpor({
      ...imporPerJenjang,
      [jenjang]: { ...imporPerJenjang[jenjang], pilihan },
    });
  }

  function buangHasilImpor(jenjang: JenjangTab) {
    void terapkanKeadaanImpor({
      ...imporPerJenjang,
      [jenjang]: {
        ...keadaanTabAwal(),
        mode: imporPerJenjang[jenjang].mode,
      },
    });
  }

  /* Berkas salah tab (semua baris dilewati): pindahkan berkas +
     peninjauannya ke tab sebelah tanpa unggah ulang. */
  function pindahTabImpor(dari: JenjangTab) {
    const ke = JENJANG_LAIN[dari];
    const sumber = imporPerJenjang[dari];
    if (!sumber.mentah) return;
    const dasar: Record<JenjangTab, KeadaanTabImpor> = {
      ...imporPerJenjang,
      [dari]: { ...keadaanTabAwal(), mode: sumber.mode },
      [ke]: {
        ...imporPerJenjang[ke],
        mode: sumber.mode,
        namaBerkas: sumber.namaBerkas,
        mentah: sumber.mentah,
        hasil: null,
        pilihan: new Set(sumber.mentah.map((b) => b.nomor)),
        urutan: ++urutanImporRef.current,
        galatBerkas: "",
        sukses: "",
        tersimpan: null,
        filter: "semua",
      },
    };
    setTabImporAktif(ke);
    void (async () => {
      const tervalidasi = await validasiUlangImpor(dasar, daftar);
      const lolos = (tervalidasi[ke].hasil ?? [])
        .filter((b) => b.status === "valid" || b.status === "peringatan")
        .map((b) => b.nomor);
      tervalidasi[ke] = { ...tervalidasi[ke], pilihan: new Set(lolos) };
      await terapkanKeadaanImpor(tervalidasi);
    })();
  }

  function mintaSimpanImpor(jenjang: JenjangTab) {
    const ringkasan = ringkasanTab(imporPerJenjang[jenjang]);
    if (!ringkasan || ringkasan.terpilih === 0) return;
    if (imporPerJenjang[jenjang].mode === "ganti") {
      setKonfirmasiGanti(jenjang);
      return;
    }
    void eksekusiSimpanImpor(jenjang);
  }

  async function eksekusiSimpanImpor(jenjang: JenjangTab) {
    const tab = imporPerJenjang[jenjang];
    const entriTerpilih = (tab.hasil ?? [])
      .filter((b) => tab.pilihan.has(b.nomor))
      .map((b) => b.entri)
      .filter((e): e is Omit<EntriJadwalGuru, "id"> => e !== null);
    if (entriTerpilih.length === 0) return;
    const lama = daftar.filter((e) => e.jenjang === jenjang).length;
    /* Satu kali tulis atomik; mode Ganti membuang jadwal lama jenjang
       ini saja, jenjang sebelah tidak disentuh. */
    const daftarBaru = simpanImporJadwal(
      entriTerpilih,
      tab.mode === "ganti" ? jenjang : undefined,
    );
    setDaftar(daftarBaru);
    setKonfirmasiGanti(null);
    kirimNotif(
      { tipe: "peran", peran: "guru" },
      "jadwal",
      `Jadwal ${jenjang} Diperbarui`,
      tab.mode === "ganti"
        ? `Jadwal ${jenjang} diganti Admin Sekolah lewat impor Excel: ${lama} sesi lama diganti ${entriTerpilih.length} sesi baru. Cek menu Jadwal untuk melihat jadwal Anda.`
        : `${entriTerpilih.length} sesi jadwal ${jenjang} baru ditambahkan Admin Sekolah lewat impor Excel. Cek menu Jadwal untuk melihat jadwal Anda.`,
    );
    const teksSukses =
      tab.mode === "ganti"
        ? `Jadwal ${jenjang} berhasil diganti: ${lama} sesi lama diganti ${entriTerpilih.length} sesi baru. Notifikasi “Jadwal ${jenjang} Diperbarui” telah dikirim ke semua guru.`
        : `${entriTerpilih.length} jadwal ${jenjang} berhasil disimpan. Notifikasi “Jadwal ${jenjang} Diperbarui” telah dikirim ke semua guru.`;
    mintaPopupHasil({
      sukses: true,
      judul: `Jadwal ${jenjang} Diperbarui`,
      pesan: teksSukses,
    });
    /* Tab ini kembali siap unggah; tab sebelah yang masih meninjau
       divalidasi ulang melawan data tersimpan terbaru. */
    await terapkanKeadaanImpor(
      {
        ...imporPerJenjang,
        [jenjang]: {
          ...keadaanTabAwal(),
          mode: tab.mode,
          sukses: teksSukses,
          tersimpan: { jumlah: entriTerpilih.length, mode: tab.mode },
        },
      },
      daftarBaru,
    );
  }

  /* Keadaan netral: peran sesi belum terbaca di klien (render awal /
     SSR). Hanya kerangka memuat sederhana — tidak ada formulir maupun
     kartu terblokir, supaya tidak ada konten yang berkedip. */
  if (!peranTerbaca) {
    return (
      <div className="a-shell">
        <section className="a-card">
          <p className="a-kosong" role="status">
            Memuat…
          </p>
        </section>
      </div>
    );
  }

  /* Sesi guru: halaman tertutup penuh — formulir & daftar tidak
     dirender sama sekali, hanya keadaan terblokir ini. */
  if (terblokir) {
    return (
      <div className="a-shell">
        <section className="a-card jg-blokir">
          <span className="jg-blokir-ikon">
            <LockIcon />
          </span>
          <h1 className="jg-blokir-judul">Khusus Admin Sekolah</h1>
          <p className="jg-blokir-teks">
            Pengaturan jadwal mengajar hanya dapat diakses Admin Sekolah.
          </p>
          <Link
            href="/beranda"
            className="a-btn a-btn-hijau a-btn-penuh"
            style={{ textDecoration: "none" }}
          >
            Kembali ke Beranda
          </Link>
        </section>
      </div>
    );
  }

  /* Turunan tampilan panel impor tab aktif. */
  const tabAktif = imporPerJenjang[tabImporAktif];
  const ringkasanAktif = ringkasanTab(tabAktif);
  const sesiTersimpanAktif = daftar.filter(
    (e) => e.jenjang === tabImporAktif,
  ).length;
  const semuaDilewati =
    !!tabAktif.hasil &&
    tabAktif.hasil.length > 0 &&
    tabAktif.hasil.every((b) => b.status === "dilewati");
  const barisTampil = (tabAktif.hasil ?? []).filter(
    (b) => tabAktif.filter === "semua" || b.status === tabAktif.filter,
  );
  function statusTabImpor(j: JenjangTab): string {
    const tab = imporPerJenjang[j];
    if (tab.hasil) return `Ditinjau · ${tab.hasil.length} baris`;
    if (tab.tersimpan) return `Tersimpan · ${tab.tersimpan.jumlah} sesi`;
    const sesi = daftar.filter((e) => e.jenjang === j).length;
    return sesi > 0 ? `${sesi} sesi tersimpan` : "Belum diunggah";
  }

  return (
    <>
      <div className="a-shell">
        <header className="l-subheader">
          <button
            type="button"
            className="l-back-btn"
            aria-label="Kembali"
            onClick={() => router.back()}
          >
            <ArrowLeftIcon />
          </button>
          <div>
            <h1>Setting Jadwal Guru</h1>
            <div className="l-sub">Atur jadwal mengajar tiap guru</div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <section className="a-card" style={{ marginTop: 6 }}>
          <label className="a-label" htmlFor="pilih-guru" style={{ marginTop: 0 }}>
            Pilih Guru
          </label>
          <select
            id="pilih-guru"
            className="a-select"
            value={slugTerpilih}
            disabled={datasetSiap && opsiGuru.length === 0}
            onChange={(e) => gantiGuru(e.target.value)}
          >
            {!datasetSiap ? (
              <option value="">Memuat daftar guru…</option>
            ) : opsiGuru.length === 0 ? (
              <option value="">Belum ada guru — tambahkan dulu di menu Data</option>
            ) : null}
            {opsiGuru.map((o) => (
              <option key={o.slug} value={o.slug}>
                {namaTampil(o.nama)}
              </option>
            ))}
          </select>
          {datasetSiap && opsiGuru.length === 0 && (
            <p className="a-kosong" role="note" style={{ marginTop: 10 }}>
              Belum ada data guru. Tambahkan guru terlebih dahulu di menu
              Data agar jadwal mengajarnya dapat diatur di sini.
            </p>
          )}
          <p style={{ margin: "10px 0 0", color: "#5b6b66", fontSize: "clamp(13px, 3.7vw, 14.5px)", lineHeight: 1.55 }}>
            Jadwal di bawah adalah jadwal mengajar mingguan guru terpilih. Guru
            melihat jadwal yang sama di menu Jadwal pada aplikasinya.
          </p>
          <p style={{ margin: "8px 0 0", color: "#5b6b66", fontSize: "clamp(13px, 3.7vw, 14.5px)", lineHeight: 1.55 }}>
            Jadwal bersifat mingguan berulang. Hari libur diatur di menu Libur
            dan otomatis menandai jadwal hari itu Tidak Mengajar di sisi guru.
          </p>
        </section>

        <div className="a-judul-seksi">
          <span>Impor Jadwal dari Excel</span>
        </div>

        <section className="a-card">
          <p className="jg-impor-pengantar">
            Unggah jadwal per jenjang lewat tab-nya masing-masing:
            unduh template, isi, unggah, tinjau, lalu simpan. Urutan
            SMP/SMA bebas — bentrok guru lintas jenjang tetap diperiksa.
          </p>

          <div className="jg-impor-tab" role="tablist" aria-label="Jenjang jadwal">
            {(["SMP", "SMA"] as JenjangTab[]).map((j) => (
              <button
                key={j}
                type="button"
                role="tab"
                aria-selected={tabImporAktif === j}
                className={
                  "jg-impor-tab-btn" + (tabImporAktif === j ? " aktif" : "")
                }
                onClick={() => setTabImporAktif(j)}
              >
                {j}
                <small>{statusTabImpor(j)}</small>
              </button>
            ))}
          </div>

          <div className="jg-impor-panel" role="tabpanel">
            <div className="jg-impor-mode" role="radiogroup" aria-label={`Mode impor ${tabImporAktif}`}>
              <button
                type="button"
                role="radio"
                aria-checked={tabAktif.mode === "tambah"}
                className={
                  "jg-impor-mode-btn" + (tabAktif.mode === "tambah" ? " aktif" : "")
                }
                onClick={() => ubahModeImpor(tabImporAktif, "tambah")}
              >
                Tambah Jadwal
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={tabAktif.mode === "ganti"}
                className={
                  "jg-impor-mode-btn" + (tabAktif.mode === "ganti" ? " aktif" : "")
                }
                onClick={() => ubahModeImpor(tabImporAktif, "ganti")}
              >
                Ganti Semua
              </button>
            </div>
            {tabAktif.mode === "ganti" && (
              <p className="jg-impor-peringatan-ganti" role="note">
                Mode Ganti Semua: {sesiTersimpanAktif} jadwal {tabImporAktif}{" "}
                yang tersimpan akan dihapus dan diganti isi berkas ini.
                Jadwal {JENJANG_LAIN[tabImporAktif]} tidak disentuh.
              </p>
            )}

            <div
              className="jg-impor-dropzone"
              role="button"
              tabIndex={0}
              aria-label={`Pilih berkas Excel jadwal ${tabImporAktif}`}
              onClick={() => berkasImporRef.current[tabImporAktif]?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  berkasImporRef.current[tabImporAktif]?.click();
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const berkas = e.dataTransfer.files?.[0];
                if (berkas) void prosesUnggahanImpor(tabImporAktif, berkas);
              }}
            >
              <UploadIcon />
              <strong>
                {tabAktif.namaBerkas ||
                  `Ketuk untuk memilih berkas jadwal ${tabImporAktif}`}
              </strong>
              <span>
                {tabAktif.namaBerkas
                  ? "Ketuk untuk mengganti berkas · .xlsx maksimal 2 MB"
                  : "Berkas .xlsx maksimal 2 MB, atau seret ke sini"}
              </span>
            </div>

            <div className="jg-impor-aksi">
              <button
                type="button"
                className="a-btn a-btn-outline"
                onClick={() => void unduhTemplateImpor(tabImporAktif)}
              >
                <DownloadIcon />
                Unduh Template {tabImporAktif}
              </button>
              <button
                type="button"
                className="a-btn a-btn-hijau"
                disabled={memprosesJenjang === tabImporAktif}
                onClick={() => berkasImporRef.current[tabImporAktif]?.click()}
              >
                <UploadIcon />
                {memprosesJenjang === tabImporAktif
                  ? "Memproses Berkas…"
                  : `Unggah Berkas ${tabImporAktif}`}
              </button>
            </div>
            {(["SMP", "SMA"] as JenjangTab[]).map((j) => (
              <input
                key={j}
                ref={(el) => {
                  berkasImporRef.current[j] = el;
                }}
                type="file"
                className="jg-impor-file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                aria-label={`Pilih berkas Excel jadwal ${j} untuk diimpor`}
                onChange={(e) => {
                  const berkas = e.target.files?.[0];
                  if (berkas) void prosesUnggahanImpor(j, berkas);
                }}
              />
            ))}

            {tabAktif.galatBerkas && (
              <div className="a-error l-jarak-atas" role="alert">
                {tabAktif.galatBerkas}
              </div>
            )}
            {tabAktif.sukses && (
              <div className="a-sukses l-jarak-atas" role="status">
                {tabAktif.sukses}
              </div>
            )}

            {semuaDilewati && (
              <div className="jg-impor-salah-tab" role="alert">
                <p>
                  Berkas ini isinya jadwal {JENJANG_LAIN[tabImporAktif]}{" "}
                  semua, jadi tidak ada baris yang bisa disimpan di tab{" "}
                  {tabImporAktif}.
                </p>
                <button
                  type="button"
                  className="a-btn a-btn-hijau a-btn-penuh"
                  onClick={() => pindahTabImpor(tabImporAktif)}
                >
                  Pindah ke Tab {JENJANG_LAIN[tabImporAktif]}
                </button>
              </div>
            )}

            {tabAktif.hasil && ringkasanAktif && (
              <div className="jg-impor-tinjau">
                <h3>
                  Peninjauan Jadwal {tabImporAktif}
                  <span>{ringkasanAktif.total} baris</span>
                </h3>
                <div className="jg-impor-chip-row" role="group" aria-label="Saring status baris">
                  {(
                    [
                      ["semua", `Semua ${ringkasanAktif.total}`],
                      ["valid", `Valid ${ringkasanAktif.valid}`],
                      ["peringatan", `Peringatan ${ringkasanAktif.peringatan}`],
                      ["galat", `Galat ${ringkasanAktif.galat}`],
                      ["dilewati", `Dilewati ${ringkasanAktif.dilewati}`],
                    ] as [FilterImpor, string][]
                  ).map(([nilai, label]) => (
                    <button
                      key={nilai}
                      type="button"
                      aria-pressed={tabAktif.filter === nilai}
                      className={
                        "jg-impor-chip" +
                        (tabAktif.filter === nilai ? " aktif" : "") +
                        (nilai !== "semua" ? ` jg-impor-chip-${nilai}` : "")
                      }
                      onClick={() =>
                        setImporPerJenjang({
                          ...imporPerJenjang,
                          [tabImporAktif]: { ...tabAktif, filter: nilai },
                        })
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="jg-impor-petunjuk-tinjau">
                  Baris Galat dan Dilewati terkunci, tidak ikut tersimpan.
                  Perbaiki baris Galat di berkas Excel lalu unggah ulang,
                  atau simpan baris yang tercentang saja.
                </p>
                <div className="jg-impor-daftar">
                  {barisTampil.map((b) => (
                    <div
                      key={b.nomor}
                      className={`jg-impor-kartu jg-impor-kartu-${b.status}`}
                    >
                      <label className="jg-impor-centang">
                        <input
                          type="checkbox"
                          disabled={b.entri === null}
                          checked={b.entri !== null && tabAktif.pilihan.has(b.nomor)}
                          onChange={(e) =>
                            ubahCentangImpor(tabImporAktif, b.nomor, e.target.checked)
                          }
                          aria-label={`Simpan baris ${b.nomor} (${b.guruTampil}, ${b.mapelTampil})`}
                        />
                      </label>
                      <div className="jg-impor-kartu-isi">
                        <div className="jg-impor-kartu-atas">
                          <strong>{b.mapelTampil}</strong>
                          <span className={`jg-lencana jg-lencana-${b.status}`}>
                            {b.status === "valid"
                              ? "Valid"
                              : b.status === "peringatan"
                                ? "Peringatan"
                                : b.status === "galat"
                                  ? "Galat"
                                  : "Dilewati"}
                          </span>
                        </div>
                        <div className="jg-impor-kartu-meta">
                          {b.hariTampil} {b.jamTampil} · Kelas {b.kelasTampil}
                          {b.ruangTampil !== "—" ? ` · ${b.ruangTampil}` : ""}
                          {b.jpTampil !== null ? ` · ${b.jpTampil} JP` : ""} ·
                          Baris {b.nomor}
                        </div>
                        <div className="jg-impor-kartu-meta">{b.guruTampil}</div>
                        {b.pesan.map((p, i) => (
                          <div key={i} className="jg-impor-pesan">
                            {p}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {barisTampil.length === 0 && (
                    <p className="a-kosong">Tidak ada baris berstatus ini.</p>
                  )}
                </div>

                <button
                  type="button"
                  className="a-btn a-btn-hijau a-btn-penuh l-jarak-atas"
                  disabled={ringkasanAktif.terpilih === 0}
                  onClick={() => mintaSimpanImpor(tabImporAktif)}
                >
                  Simpan {ringkasanAktif.terpilih} Jadwal {tabImporAktif}
                </button>
                <button
                  type="button"
                  className="a-btn a-btn-abu a-btn-penuh"
                  style={{ marginTop: 12 }}
                  onClick={() => buangHasilImpor(tabImporAktif)}
                >
                  Batalkan Peninjauan {tabImporAktif}
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="a-judul-seksi">
          <span>Jadwal {guruAktif ? namaTampil(guruAktif.nama) : "Guru"}</span>
          <span className="a-kanan">{entriGuru.length} Sesi / Minggu</span>
        </div>

        {grup.length === 0 ? (
          <section className="a-card">
            <p className="a-kosong">
              {datasetSiap && opsiGuru.length === 0
                ? "Belum ada guru yang dapat diatur jadwalnya. Tambahkan guru terlebih dahulu di menu Data."
                : "Belum ada jadwal untuk guru ini. Tambahkan lewat formulir di bawah."}
            </p>
          </section>
        ) : (
          grup.map((g) => (
            <div key={g.hari}>
              <div className="jg-hari">
                <span>{g.hari}</span>
                <span className="jg-hari-kanan">{g.entri.length} sesi</span>
              </div>
              <section className="a-card" style={{ paddingTop: 8, paddingBottom: 8 }}>
                {g.entri.map((e) => (
                  <div className="jg-baris" key={e.id}>
                    <div className="jg-jam">
                      {e.jamMulai}
                      <span className="jg-jam-jp">
                        – {jamSelesaiDari(e, menitPerJp)}
                      </span>
                      <span className="jg-jam-jp">{e.jp} JP</span>
                    </div>
                    <div className="jg-teks">
                      <div className="jg-mapel">{e.mapel}</div>
                      <div className="jg-meta">
                        Kelas {e.kelas || "—"} • {e.jenjang}
                        {e.ruang ? ` • ${e.ruang}` : ""}
                      </div>
                    </div>
                    <div className="jg-aksi">
                      <button
                        type="button"
                        className="jg-icon-btn"
                        aria-label={`Ubah jadwal ${e.mapel} hari ${e.hari}`}
                        onClick={() => mulaiUbah(e)}
                      >
                        <PencilIcon />
                      </button>
                      <button
                        type="button"
                        className="jg-icon-btn jg-bahaya"
                        aria-label={`Hapus jadwal ${e.mapel} hari ${e.hari}`}
                        onClick={() => hapus(e)}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          ))
        )}

        <div className="a-judul-seksi">
          <span>{editId ? "Ubah Jadwal" : "Tambah Jadwal"}</span>
        </div>

        <section className="a-card" ref={formRef}>
          <label className="a-label" htmlFor="f-hari" style={{ marginTop: 0 }}>
            Hari
          </label>
          <select
            id="f-hari"
            className="a-select"
            value={hari}
            onChange={(e) => setHari(e.target.value as HariJadwal)}
          >
            {DAFTAR_HARI.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>

          <label className="a-label" htmlFor="f-jam">
            Jam Mulai
          </label>
          <TimeSelect id="f-jam" value={jamMulai} onChange={setJamMulai} ariaLabel="Jam mulai" />

          <label className="a-label" htmlFor="f-jam-selesai">
            Jam Berakhir
          </label>
          <TimeSelect
            id="f-jam-selesai"
            value={jamSelesai}
            onChange={setJamSelesai}
            ariaLabel="Jam berakhir"
          />

          <span className="a-label">Jumlah JP</span>
          <div className="jg-jp-auto" aria-live="polite">
            {rentangSah ? (
              <>
                <strong>JP otomatis: {hasilRentang.jp} JP</strong>
                <span>
                  (durasi {hasilRentang.durasiMenit} menit : {menitPerJp}{" "}
                  menit/JP)
                </span>
                {!hasilRentang.kelipatan && (
                  <span className="jg-jp-auto-note">
                    Durasi bukan kelipatan {menitPerJp} menit — JP dibulatkan.
                  </span>
                )}
                {hasilRentang.durasiMenit < menitPerJp && (
                  <span className="jg-jp-auto-note">
                    Durasi minimal 1 JP ({menitPerJp} menit) — perpanjang jam
                    berakhir.
                  </span>
                )}
              </>
            ) : (
              <span className="jg-jp-auto-note">
                Jam berakhir harus setelah jam mulai.
              </span>
            )}
          </div>

          <span className="a-label">Jenjang</span>
          <div className="l-jenjang-row" role="radiogroup" aria-label="Jenjang">
            {(["SMP", "SMA"] as const).map((j) => (
              <button
                key={j}
                type="button"
                role="radio"
                aria-checked={jenjang === j}
                className={"l-jenjang-pill" + (jenjang === j ? " aktif" : "")}
                onClick={() => gantiJenjang(j)}
              >
                {j}
              </button>
            ))}
          </div>

          <label className="a-label" htmlFor="f-mapel">
            Mata Pelajaran
          </label>
          <select
            id="f-mapel"
            className="a-select"
            value={mapel}
            onChange={(e) => setMapel(e.target.value)}
          >
            <option value="">Pilih mata pelajaran</option>
            {mapelPilihan.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
            {mapel && !mapelPilihan.includes(mapel) && (
              <option value={mapel}>{mapel}</option>
            )}
          </select>

          <label className="a-label" htmlFor="f-kelas">
            Kelas
          </label>
          <input
            id="f-kelas"
            type="text"
            className="a-input"
            placeholder="Contoh: 8A"
            value={kelas}
            onChange={(e) => setKelas(e.target.value)}
          />

          <label className="a-label" htmlFor="f-ruang">
            Ruang
          </label>
          <input
            id="f-ruang"
            type="text"
            className="a-input"
            placeholder="Contoh: Ruang 8A"
            value={ruang}
            onChange={(e) => setRuang(e.target.value)}
          />

          {error && (
            <div className="a-error l-jarak-atas" role="alert">
              {error}
            </div>
          )}
          {sukses && (
            <div className="a-sukses l-jarak-atas" role="status">
              {sukses}
            </div>
          )}

          <button type="button" className="a-btn a-btn-hijau a-btn-penuh l-jarak-atas" onClick={simpan}>
            <PlusIcon />
            {editId ? "Simpan Perubahan" : "Tambah Jadwal"}
          </button>
          {editId && (
            <button
              type="button"
              className="a-btn a-btn-abu a-btn-penuh"
              style={{ marginTop: 12 }}
              onClick={() => {
                resetForm();
                setError("");
                setSukses("");
              }}
            >
              Batal Ubah
            </button>
          )}
        </section>
      </div>

      {konfirmasiGanti && (
        <div
          className="a-modal-latar"
          onClick={() => setKonfirmasiGanti(null)}
        >
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Konfirmasi ganti semua jadwal ${konfirmasiGanti}`}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Ganti Semua Jadwal {konfirmasiGanti}?</h2>
            <p className="a-modal-sub">
              {daftar.filter((e) => e.jenjang === konfirmasiGanti).length}{" "}
              jadwal {konfirmasiGanti} yang tersimpan akan dihapus dan
              diganti{" "}
              {ringkasanTab(imporPerJenjang[konfirmasiGanti])?.terpilih ?? 0}{" "}
              jadwal baru dari berkas ini. Jadwal{" "}
              {JENJANG_LAIN[konfirmasiGanti]} tidak disentuh. Baris Galat
              dan Dilewati tidak ikut tersimpan.
            </p>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-merah a-btn-penuh"
                onClick={() => void eksekusiSimpanImpor(konfirmasiGanti)}
              >
                Ya, Ganti Semua Jadwal {konfirmasiGanti}
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setKonfirmasiGanti(null)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminNav aktif="pengaturan" />
    </>
  );
}
