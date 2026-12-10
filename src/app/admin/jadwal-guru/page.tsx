"use client";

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
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import type { HasilBarisImpor } from "../../../lib/impor-jadwal";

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
  try {
    const mentah = window.localStorage.getItem("presensi-v2:akun-aktif");
    if (!mentah) return null;
    const sesi = JSON.parse(mentah) as { peran?: string };
    return typeof sesi.peran === "string" && sesi.peran.trim()
      ? sesi.peran
      : null;
  } catch {
    return null;
  }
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

/* ---------- Halaman ---------- */

export default function SettingJadwalGuruPage() {
  const router = useRouter();
  const formRef = useRef<HTMLElement>(null);
  const berkasImporRef = useRef<HTMLInputElement>(null);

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

  /* Keadaan Impor Jadwal dari Excel: hasil peninjauan disimpan di
     state dan TIDAK ada yang tersimpan ke lib jadwal-guru sebelum
     admin menekan tombol Simpan pada daftar tinjauan. */
  const [namaBerkasImpor, setNamaBerkasImpor] = useState("");
  const [memprosesImpor, setMemprosesImpor] = useState(false);
  const [galatImpor, setGalatImporMentah] = useState("");
  const [suksesImpor, setSuksesImporMentah] = useState("");
  /* Hasil proses impor Excel juga tampil sebagai popup hasil. */
  function setGalatImpor(teks: string) {
    setGalatImporMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: false, judul: "Impor Jadwal Gagal", pesan: teks });
    }
  }
  function setSuksesImpor(teks: string) {
    setSuksesImporMentah(teks);
    if (teks) {
      mintaPopupHasil({ sukses: true, judul: "Impor Jadwal Berhasil", pesan: teks });
    }
  }
  const [hasilImpor, setHasilImpor] = useState<HasilBarisImpor[] | null>(null);
  const [pilihanImpor, setPilihanImpor] = useState<Set<number>>(new Set());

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
    return hasil;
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

  /* ---------- Impor Jadwal dari Excel ---------- */

  const ringkasanImpor = useMemo(() => {
    if (!hasilImpor) return null;
    return {
      total: hasilImpor.length,
      valid: hasilImpor.filter((b) => b.status === "valid").length,
      peringatan: hasilImpor.filter((b) => b.status === "peringatan").length,
      galat: hasilImpor.filter((b) => b.status === "galat").length,
      terpilih: hasilImpor.filter(
        (b) => b.entri !== null && pilihanImpor.has(b.nomor),
      ).length,
    };
  }, [hasilImpor, pilihanImpor]);

  async function unduhTemplateImpor() {
    setGalatImpor("");
    setSuksesImpor("");
    try {
      const mod = await import("../../../lib/impor-jadwal");
      const wb = mod.bangunTemplateImporJadwal();
      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf as unknown as BlobPart], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = mod.NAMA_BERKAS_TEMPLATE;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setGalatImpor("Template Excel gagal dibuat. Silakan coba lagi.");
    }
  }

  async function prosesUnggahanImpor(berkas: File) {
    setGalatImpor("");
    setSuksesImpor("");
    setHasilImpor(null);
    setPilihanImpor(new Set());
    if (!/\.xlsx$/i.test(berkas.name)) {
      setNamaBerkasImpor("");
      setGalatImpor(
        "Format berkas harus Excel .xlsx — unduh dan isi Template-Jadwal-Guru.xlsx resmi.",
      );
      return;
    }
    if (berkas.size > 2 * 1024 * 1024) {
      setNamaBerkasImpor("");
      setGalatImpor(
        "Ukuran berkas melebihi batas 2 MB. Pecah jadwal menjadi beberapa berkas yang lebih kecil.",
      );
      return;
    }
    setNamaBerkasImpor(berkas.name);
    setMemprosesImpor(true);
    try {
      const mod = await import("../../../lib/impor-jadwal");
      const data = await berkas.arrayBuffer();
      const hasil = await mod.prosesBerkasImpor(data, {
        guru: dataset.map((g) => ({ slug: slugGuru(g.nama), nama: g.nama })),
        katalog,
        jadwalTersimpan: daftar,
        menitPerJp,
      });
      if (hasil.galatBerkas) {
        setGalatImpor(hasil.galatBerkas);
        return;
      }
      const baris = hasil.hasil ?? [];
      setHasilImpor(baris);
      // Bawaan: baris Valid & Peringatan tercentang; Galat tidak.
      setPilihanImpor(
        new Set(baris.filter((b) => b.status !== "galat").map((b) => b.nomor)),
      );
    } catch {
      setGalatImpor(
        "Berkas gagal diproses. Pastikan formatnya .xlsx dari template resmi dan berkas tidak rusak.",
      );
    } finally {
      setMemprosesImpor(false);
    }
  }

  function ubahCentangImpor(nomor: number, aktif: boolean) {
    setPilihanImpor((lama) => {
      const baru = new Set(lama);
      if (aktif) baru.add(nomor);
      else baru.delete(nomor);
      return baru;
    });
  }

  function buangHasilImpor() {
    setHasilImpor(null);
    setPilihanImpor(new Set());
    setNamaBerkasImpor("");
    setGalatImpor("");
    if (berkasImporRef.current) berkasImporRef.current.value = "";
  }

  function simpanImpor() {
    if (!hasilImpor) return;
    const entriTerpilih = hasilImpor
      .filter((b) => pilihanImpor.has(b.nomor))
      .map((b) => b.entri)
      .filter(
        (e): e is Omit<EntriJadwalGuru, "id"> => e !== null,
      );
    if (entriTerpilih.length === 0) return;
    for (const entri of entriTerpilih) tambahJadwalGuru(entri);
    setDaftar(bacaJadwalGuru());
    /* Siarkan ke semua guru lewat kotak masuk notifikasi (target
       peran guru — dibaca semua akun guru di perangkat ini). */
    kirimNotif(
      { tipe: "peran", peran: "guru" },
      "jadwal",
      "Jadwal Mengajar Diperbarui",
      `${entriTerpilih.length} jadwal mengajar baru diterbitkan Admin Sekolah lewat impor Excel. Cek menu Jadwal untuk melihat jadwal Anda.`,
    );
    buangHasilImpor();
    setSuksesImpor(
      `${entriTerpilih.length} jadwal berhasil disimpan dan notifikasi “Jadwal Mengajar Diperbarui” telah dikirim ke semua guru. Jadwal langsung tampil di daftar jadwal halaman ini, Jadwal Saya guru, auto-isi Presensi, dan pilihan Piket.`,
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
                {o.nama}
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
          <ol className="jg-impor-langkah">
            <li>
              <strong>Unduh Template</strong> — berkas Excel berisi kolom
              Hari, Nama Guru, Mata Pelajaran, Jenjang, Kelas, Ruang, Jam
              Mulai, dan Jam Selesai, lengkap dengan petunjuk &amp; contoh
              pengisian.
            </li>
            <li>
              <strong>Isi Template</strong> — satu baris untuk satu sesi
              mengajar. Jumlah JP dihitung otomatis dari jam.
            </li>
            <li>
              <strong>Unggah Berkas</strong> — berkas .xlsx hasil isian
              (maksimal 2 MB).
            </li>
            <li>
              <strong>Tinjau Hasil</strong> — periksa status setiap baris:
              Valid, Peringatan, atau Galat. Baris Galat tidak dapat
              disimpan.
            </li>
            <li>
              <strong>Simpan</strong> — jadwal terpilih tersimpan dan
              notifikasi dikirim ke semua guru.
            </li>
          </ol>

          <div className="jg-impor-aksi">
            <button
              type="button"
              className="a-btn a-btn-outline"
              onClick={unduhTemplateImpor}
            >
              <DownloadIcon />
              Unduh Template Excel
            </button>
            <button
              type="button"
              className="a-btn a-btn-hijau"
              disabled={memprosesImpor}
              onClick={() => berkasImporRef.current?.click()}
            >
              <UploadIcon />
              {memprosesImpor ? "Memproses Berkas…" : "Unggah Berkas Excel"}
            </button>
          </div>
          <input
            ref={berkasImporRef}
            type="file"
            className="jg-impor-file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            aria-label="Pilih berkas Excel jadwal untuk diimpor"
            onChange={(e) => {
              const berkas = e.target.files?.[0];
              if (berkas) void prosesUnggahanImpor(berkas);
            }}
          />
          {namaBerkasImpor && (
            <p className="jg-impor-nama-berkas">
              Berkas terpilih: <strong>{namaBerkasImpor}</strong>
            </p>
          )}
          {galatImpor && (
            <div className="a-error l-jarak-atas" role="alert">
              {galatImpor}
            </div>
          )}
          {suksesImpor && (
            <div className="a-sukses l-jarak-atas" role="status">
              {suksesImpor}
            </div>
          )}
        </section>

        {hasilImpor && ringkasanImpor && (
          <>
            <div className="a-judul-seksi">
              <span>Peninjauan Hasil Impor</span>
              <span className="a-kanan">{ringkasanImpor.total} baris</span>
            </div>
            <section className="a-card">
              <p className="jg-impor-ringkasan">
                Total terbaca: <strong>{ringkasanImpor.total}</strong>
                {" · "}
                <span className="jg-teks-valid">
                  Valid: {ringkasanImpor.valid}
                </span>
                {" · "}
                <span className="jg-teks-peringatan">
                  Peringatan: {ringkasanImpor.peringatan}
                </span>
                {" · "}
                <span className="jg-teks-galat">
                  Galat: {ringkasanImpor.galat}
                </span>
              </p>
              <p className="jg-impor-petunjuk-tinjau">
                Baris Galat tidak dapat disimpan. Perbaiki baris Galat di
                berkas Excel lalu unggah ulang, atau simpan baris yang
                Valid dan berperingatan saja.
              </p>
              <p className="jg-impor-petunjuk-geser" aria-hidden="true">
                Geser untuk melihat semua kolom
              </p>
              <div className="jg-impor-bungkus">
                <table className="jg-impor-tabel">
                  <thead>
                    <tr>
                      <th scope="col">Pilih</th>
                      <th scope="col">No</th>
                      <th scope="col">Hari</th>
                      <th scope="col">Guru</th>
                      <th scope="col">Mapel</th>
                      <th scope="col">Jenjang</th>
                      <th scope="col">Kelas</th>
                      <th scope="col">Ruang</th>
                      <th scope="col">Jam</th>
                      <th scope="col">JP</th>
                      <th scope="col">Status &amp; Pesan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hasilImpor.map((b) => (
                      <tr key={b.nomor} className={`jg-impor-tr-${b.status}`}>
                        <td>
                          <label className="jg-impor-centang">
                            <input
                              type="checkbox"
                              disabled={b.status === "galat"}
                              checked={pilihanImpor.has(b.nomor)}
                              onChange={(e) =>
                                ubahCentangImpor(b.nomor, e.target.checked)
                              }
                              aria-label={`Simpan baris ${b.nomor} (${b.guruTampil}, ${b.mapelTampil})`}
                            />
                          </label>
                        </td>
                        <td>{b.nomor}</td>
                        <td>{b.hariTampil}</td>
                        <td>{b.guruTampil}</td>
                        <td>{b.mapelTampil}</td>
                        <td>{b.jenjangTampil}</td>
                        <td>{b.kelasTampil}</td>
                        <td>{b.ruangTampil}</td>
                        <td style={{ whiteSpace: "nowrap" }}>{b.jamTampil}</td>
                        <td>{b.jpTampil ?? "—"}</td>
                        <td>
                          <span className={`jg-lencana jg-lencana-${b.status}`}>
                            {b.status === "valid"
                              ? "Valid"
                              : b.status === "peringatan"
                                ? "Peringatan"
                                : "Galat"}
                          </span>
                          {b.pesan.map((p, i) => (
                            <div key={i} className="jg-impor-pesan">
                              {p}
                            </div>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                className="a-btn a-btn-hijau a-btn-penuh l-jarak-atas"
                disabled={ringkasanImpor.terpilih === 0}
                onClick={simpanImpor}
              >
                Simpan {ringkasanImpor.terpilih} Jadwal Terpilih
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                style={{ marginTop: 12 }}
                onClick={buangHasilImpor}
              >
                Batal
              </button>
            </section>
          </>
        )}

        <div className="a-judul-seksi">
          <span>Jadwal {guruAktif ? guruAktif.nama : "Guru"}</span>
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

      <AdminNav aktif="pengaturan" />
    </>
  );
}
