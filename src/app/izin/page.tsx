"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  guruIzinNama,
  KATEGORI_IZIN,
  bacaIzin,
  buatIdIzin,
  hapusIzin,
  hitungHariKerja,
  kunciKlaimIzin,
  labelHariIniIzin,
  labelJenisIzin,
  opsiTanggalIzin,
  sesiById,
  sesiIzinUntukGuru,
  simpanIzinTunggu,
  type ModeIzin,
  type PengajuanIzin,
  type SesiIzin,
} from "../../lib/izin";
import { bacaKlaim, simpanKlaim } from "../../lib/piket";
import { bacaModePiket, EVENT_MODE_PIKET, type ModePiket } from "../../lib/mode-piket";
import {
  kandidatPenggantiKlien,
  konteksPenggantiKlien,
} from "../../lib/pengganti-klien";
import {
  daftarPenggantiTersedia,
  labelKecocokanPengganti,
  targetDariSesiIzin,
  type PetaPengganti,
} from "../../lib/pengganti-inti";
import { namaTampil } from "../../lib/nama-gelar";
import { EVENT_SINKRON_SERVER } from "../../lib/sinkron-server";
import "./izin-pengganti.css";
import { kirimNotif, tandaiSelesaiEntitas } from "../../lib/notifikasi";
import { mintaPopupHasil } from "../../lib/popup-hasil";
import NotifBell from "../../components/NotifBell";
import AvatarGuru from "../../components/AvatarGuru";
import { inisialDariNama } from "../../lib/admin-data";
import BuktiLampiran from "../../components/BuktiLampiran";
import { kunciLampiranIzin, unggahFotoLampiran } from "../../lib/foto-klien";
import { prosesFotoBukti } from "../../lib/sesi";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 9.5a6 6 0 1 0-12 0c0 5-2.2 6.2-2.2 6.2h16.4S18 14.5 18 9.5" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
      <path d="M3.6 9.8h16.8" />
      <path d="M8 2.8V6M16 2.8V6" />
      <path d="M7.2 13h.01M12 13h.01M16.8 13h.01M7.2 16.6h.01M12 16.6h.01" strokeWidth="2.4" />
    </svg>
  );
}

function CalendarCheckIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
      <path d="M3.6 9.8h16.8" />
      <path d="M8 2.8V6M16 2.8V6" />
      <path d="m8.8 15.4 2.2 2.2 4-4.4" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.6 4.4 4.4L19 7.4" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width={29} height={29} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8.5L14 3.5Z" />
      <path d="M14 3.5v5h4.5" />
      <path d="M12 17.5v-6" />
      <path d="m9.4 13.8 2.6-2.6 2.6 2.6" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width={23} height={23} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 3 10.2 13.8" />
      <path d="M21 3 14.4 21l-4.2-7.2L3 9.6 21 3Z" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.6 12a8.4 8.4 0 1 1 2.5 6" />
      <path d="M3.4 12.2 3.2 7.6M3.4 12.2l4.4.4" />
      <path d="M12 8v4.2l3 1.8" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4 11 8-7 8 7" />
      <path d="M6.5 9.5V20h11V9.5" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 3.2h13V21l-2.2-1.5L14.1 21l-2.1-1.5L9.9 21l-2.2-1.5L5.5 21V3.2Z" />
      <path d="M8.8 8h6.4M8.8 11.6h6.4" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg width={24} height={24} className="b-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.23.6.86 1 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09c-.65 0-1.28.4-1.51 1Z" />
    </svg>
  );
}

/* ---------- Nav bawah khusus halaman Absen (persis gambar) ---------- */

function NavAbsen() {
  return (
    <nav className="b-nav" aria-label="Navigasi utama">
      <div className="b-nav-inner">
        <span className="b-nav-item z-nav-active" aria-current="page">
          <span className="z-nav-circle">
            <CalendarCheckIcon />
          </span>
        </span>
        <Link href="/riwayat" className="b-nav-item">
          <HistoryIcon />
          <span>Riwayat</span>
        </Link>
        <Link href="/beranda" className="b-nav-item">
          <HomeIcon />
          <span>Beranda</span>
        </Link>
        <Link href="/honor" className="b-nav-item">
          <ReceiptIcon />
          <span>Honor</span>
        </Link>
        <Link href="/pengaturan" className="b-nav-item">
          <GearIcon />
          <span>Pengaturan</span>
        </Link>
      </div>
    </nav>
  );
}

/* ---------- Halaman ---------- */

const BATAS_BUKTI = 5 * 1024 * 1024;

export default function IzinPage() {
  const router = useRouter();
  const berkasRef = useRef<HTMLInputElement>(null);

  const [tersimpan, setTersimpan] = useState<PengajuanIzin | null>(null);
  const [tampilFormBaru, setTampilFormBaru] = useState(false);
  const [mode, setMode] = useState<ModeIzin>("hari");
  /* F3: nilai awal form TIDAK lagi contoh desain — tanggal mulai &
     selesai = HARI INI (WIB) yang sebenarnya, opsi tanggal dibangun
     dari hari ini, sesi dari jadwal resmi guru, alasan kosong. */
  const [opsiTanggal, setOpsiTanggal] = useState<string[]>([]);
  const [namaGuru, setNamaGuru] = useState("");
  const [mulai, setMulai] = useState("");
  const [selesai, setSelesai] = useState("");
  const [sesiIds, setSesiIds] = useState<string[]>([]);
  const [kategori, setKategori] = useState(KATEGORI_IZIN[0]);
  const [alasan, setAlasan] = useState("");
  const [bukti, setBukti] = useState<{
    nama: string;
    ukuran: number;
    /** Isi berkas siap unggah (gambar terkompresi / PDF) — dulu hanya
        nama yang disimpan sehingga bukti tidak pernah bisa tampil. */
    dataUrl: string;
  } | null>(null);
  const [error, setErrorMentah] = useState("");
  const [modePiket, setModePiket] = useState<ModePiket>("bebas");
  const [pilihanPengganti, setPilihanPengganti] = useState<
    Record<string, string>
  >({});
  const [mengirim, setMengirim] = useState(false);
  const [, setSegarkan] = useState(0);
  useEffect(() => {
    const muatMode = () => setModePiket(bacaModePiket());
    muatMode();
    const dengar = () => {
      muatMode();
      setSegarkan((n) => n + 1);
    };
    window.addEventListener(EVENT_MODE_PIKET, dengar);
    window.addEventListener(EVENT_SINKRON_SERVER, dengar);
    return () => {
      window.removeEventListener(EVENT_MODE_PIKET, dengar);
      window.removeEventListener(EVENT_SINKRON_SERVER, dengar);
    };
  }, []);
  /* Galat proses izin juga tampil sebagai popup hasil beserta
     penyebabnya (permintaan user); membersihkan galat tidak popup. */
  function setError(teks: string) {
    setErrorMentah(teks);
    if (teks) {
      mintaPopupHasil({
        sukses: false,
        judul: "Pengajuan Izin Gagal",
        pesan: teks,
      });
    }
  }

  /* Pengajuan tersimpan dibaca setelah halaman tampil: bila ada,
     halaman langsung menunjukkan kartu statusnya. */
  useEffect(() => {
    setTersimpan(bacaIzin());
  }, []);

  /* Nilai awal nyata (F3): opsi & pilihan tanggal dari HARI INI (WIB),
     nama guru dari sesi yang masuk — dasar pilihan sesi jadwal. */
  useEffect(() => {
    const hariIni = labelHariIniIzin();
    setOpsiTanggal(opsiTanggalIzin());
    setMulai((lama) => lama || hariIni);
    setSelesai((lama) => lama || hariIni);
    setNamaGuru(guruIzinNama());
  }, []);

  /* Sesi yang dapat dipilih: jadwal RESMI guru berjalan pada tanggal
     mulai terpilih. Ganti tanggal/guru → pilihan sesi di-nol-kan. */
  const sesiPilihan: SesiIzin[] = useMemo(
    () => (namaGuru && mulai ? sesiIzinUntukGuru(namaGuru, mulai) : []),
    [namaGuru, mulai],
  );
  useEffect(() => {
    setSesiIds([]);
    setPilihanPengganti({});
  }, [mulai, namaGuru]);

  const hariKerja = useMemo(
    () => (mode === "jp" ? 1 : Math.max(0, hitungHariKerja(mulai, selesai))),
    [mode, mulai, selesai]
  );

  function toggleSesi(id: string) {
    setSesiIds((lama) =>
      lama.includes(id) ? lama.filter((x) => x !== id) : [...lama, id]
    );
    if (error) setError("");
  }

  async function pilihBerkas(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > BATAS_BUKTI) {
      setError("Ukuran file melebihi 5 MB.");
      return;
    }
    try {
      if (f.type.startsWith("image/")) {
        const hasil = await prosesFotoBukti(f, guruIzinNama());
        if (!hasil.dataUrl) throw new Error("gambar tidak terbaca");
        setBukti({ nama: f.name, ukuran: f.size, dataUrl: hasil.dataUrl });
      } else if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
        if (f.size > 1536 * 1024) {
          setError("PDF bukti maksimal 1,5 MB agar dapat dilihat Admin Sekolah. Perkecil berkasnya atau unggah sebagai foto.");
          return;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const fr = new FileReader();
          fr.onload = () => resolve(typeof fr.result === "string" ? fr.result : "");
          fr.onerror = () => reject(new Error("pdf tidak terbaca"));
          fr.readAsDataURL(f);
        });
        if (!dataUrl) throw new Error("pdf tidak terbaca");
        setBukti({ nama: f.name, ukuran: f.size, dataUrl });
      } else {
        setError("Bukti pendukung harus berupa foto/gambar atau PDF.");
        return;
      }
    } catch {
      setError("Berkas bukti tidak dapat dibaca. Coba berkas lain.");
      return;
    }
    if (error) setError("");
  }

  async function kirim() {
    if (!mulai || !selesai) {
      setError("Tanggal izin belum termuat. Tunggu sebentar lalu coba lagi.");
      return;
    }
    if (mode === "hari" && hitungHariKerja(mulai, selesai) < 0) {
      setError("Tanggal Selesai tidak boleh sebelum Tanggal Mulai.");
      return;
    }
    /* Mode JP: sesi wajib dipilih dari jadwal resmi hari itu. Mode
       rentang hari: sesi opsional (seluruh hari tercakup izin). */
    if (mode === "jp" && sesiIds.length === 0) {
      setError(
        sesiPilihan.length === 0
          ? "Tidak ada jadwal mengajar pada tanggal ini, jadi tidak ada sesi yang bisa diizinkan."
          : "Pilih minimal satu mata pelajaran & JP.",
      );
      return;
    }
    /* Mode Ditunjuk: guru pengganti dihitung per jam sesi, jadi
       sesi wajib dipilih dulu bila ada jadwal pada tanggal mulai —
       tanpa sesi, tidak ada yang bisa ditunjuk menggantikan. */
    if (
      modePiket === "ditunjuk" &&
      sesiPilihan.length > 0 &&
      sesiIds.length === 0
    ) {
      setError(
        "Mode Ditunjuk aktif: pilih sesi/jadwal dulu pada kartu Pilih Mata Pelajaran & JP, lalu pilih guru pengganti yang kosong di jam sesi tersebut.",
      );
      return;
    }
    if (!alasan.trim()) {
      setError("Alasan izin wajib diisi.");
      return;
    }
    const sesiTerpilih = sesiPilihan.filter((s) => sesiIds.includes(s.id));
    const pengganti: PetaPengganti = {};
    if (modePiket === "ditunjuk") {
      const kandidat = kandidatPenggantiKlien();
      const konteks = konteksPenggantiKlien();
      for (const sesi of sesiTerpilih) {
        const target = targetDariSesiIzin(
          { guru: guruIzinNama(), mulai },
          sesi.id,
          konteks.jadwal,
        );
        if (!target) continue;
        const tersedia = daftarPenggantiTersedia(kandidat, target, konteks);
        const slugPilihan = pilihanPengganti[sesi.id] ?? "";
        const terpilih = tersedia.find((k) => k.slug === slugPilihan);
        if (!terpilih) {
          if (tersedia.length > 0) {
            setError(
              `Mode Ditunjuk aktif: pilih guru pengganti untuk sesi ${sesi.mapel} · ${sesi.kelas} (${sesi.jam}). Ada ${tersedia.length} guru kosong di jam itu.`,
            );
            return;
          }
          continue;
        }
        pengganti[sesi.id] = {
          nama: terpilih.nama,
          slug: terpilih.slug,
          status: "ditunjuk",
          ditunjukOleh: guruIzinNama(),
        };
      }
    }
    const data: PengajuanIzin = {
      id: buatIdIzin(),
      mode,
      mulai,
      selesai: mode === "hari" ? selesai : mulai,
      sesiIds: sesiTerpilih.map((s) => s.id),
      kategori,
      alasan: alasan.trim(),
      buktiNama: bukti?.nama ?? null,
      guru: guruIzinNama(),
      status: "Menunggu",
      diajukanPada: new Date().toISOString(),
      ...(Object.keys(pengganti).length > 0 ? { pengganti } : {}),
    };
    setMengirim(true);
    const hasilSimpan = await simpanIzinTunggu(data);
    /* Isi berkas bukti diunggah ke server sebagai lampiran pengajuan
       ini agar tampil di sisi guru & Admin Sekolah. */
    let buktiTerunggah = true;
    if (hasilSimpan.ok && bukti?.dataUrl) {
      buktiTerunggah = await unggahFotoLampiran(
        kunciLampiranIzin(data.id),
        bukti.dataUrl,
      );
    }
    setMengirim(false);
    if (!hasilSimpan.ok) {
      setError(hasilSimpan.pesan ?? "Pengajuan ditolak server.");
      return;
    }
    kirimNotif(
      { tipe: "peran", peran: "admin" },
      "izin",
      `Pengajuan izin baru — ${guruIzinNama()}`,
      `${kategori} · ${data.mulai}${data.mode === "hari" ? ` – ${data.selesai}` : ""} · ${data.alasan}`,
      { tautan: "/admin/pengajuan", kunciEntitas: `izin:${data.id}`, peristiwa: "pengajuan-izin" }
    );
    setTersimpan(data);
    setError("");
    mintaPopupHasil({
      sukses: true,
      judul: "Pengajuan Izin Terkirim",
      pesan: `${kategori} · ${data.mulai}${data.mode === "hari" ? ` – ${data.selesai}` : ""}. Status: Menunggu Verifikasi Admin Sekolah.${bukti && !buktiTerunggah ? " Catatan: berkas bukti gagal terunggah — Admin Sekolah hanya melihat nama berkasnya." : ""}`,
    });
  }

  function batalkan() {
    if (tersimpan) {
      /* Lepas juga klaim piket yang berasal dari pengajuan ini. */
      const sisa = bacaKlaim().filter(
        (k) =>
          !(
            k.startsWith("izin:") && k.endsWith(`:${tersimpan.mulai}`)
          )
      );
      simpanKlaim(sisa);
    }
    if (tersimpan) {
      tandaiSelesaiEntitas(`izin:${tersimpan.id}`);
      kirimNotif(
        { tipe: "peran", peran: "admin" },
        "izin",
        `Pengajuan izin dibatalkan — ${guruIzinNama()}`,
        `${tersimpan.kategori} · ${tersimpan.mulai} · pengajuan dibatalkan oleh guru.`,
        { tautan: "/admin/pengajuan", kunciEntitas: `izin-batal:${tersimpan.id}`, peristiwa: "izin-dibatalkan" }
      );
    }
    hapusIzin();
    setTersimpan(null);
    setMode("hari");
    /* Reset ke keadaan awal yang JUJUR: hari ini, tanpa sesi
       tercentang, tanpa alasan contoh. */
    const hariIni = labelHariIniIzin();
    setMulai(hariIni);
    setSelesai(hariIni);
    setSesiIds([]);
    setKategori(KATEGORI_IZIN[0]);
    setAlasan("");
    setBukti(null);
    setError("");
    mintaPopupHasil({
      sukses: true,
      judul: "Pengajuan Izin Dibatalkan",
      pesan: "Pengajuan izin telah dibatalkan dan dihapus.",
    });
  }

  const sesiTerpilihTersimpan = tersimpan
    ? tersimpan.sesiIds
        .map((id) => sesiById(id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
    : [];

  /* Status keputusan Admin Sekolah atas pengajuan ini (ditulis dari
     /admin/pengajuan ke entri daftar yang sama); bawaan "Menunggu". */
  const statusTersimpan = tersimpan?.status ?? "Menunggu";

  return (
    <main className="b-page">
      <header className="z-header">
        <div className="z-header-inner">
          <button
            type="button"
            className="k-icon-btn"
            aria-label="Kembali"
            onClick={() => router.back()}
          >
            <ArrowLeftIcon />
          </button>
          <h1 className="z-title">Pengajuan Izin</h1>
          <NotifBell />
        </div>
      </header>

      <div className="z-content">
        {tersimpan && !tampilFormBaru ? (
          <section className="p-card z-status-card">
            {statusTersimpan === "Di-ACC" ? (
              <span
                className="z-status-pill"
                style={{ background: "#d9f5e9", color: "#0b6e4f" }}
              >
                Pengajuan Di-ACC Admin Sekolah
              </span>
            ) : statusTersimpan === "Ditolak" ? (
              <span
                className="z-status-pill"
                style={{ background: "#ffd9d2", color: "#9c2b1b" }}
              >
                Pengajuan Ditolak Admin Sekolah
              </span>
            ) : (
              <span className="z-status-pill">
                Pengajuan Terkirim · Menunggu Verifikasi Admin Sekolah
              </span>
            )}
            <dl className="z-summary">
              <div className="z-summary-row">
                <dt>Jenis Izin</dt>
                <dd>{labelJenisIzin(tersimpan)}</dd>
              </div>
              <div className="z-summary-row">
                <dt>{tersimpan.mode === "hari" ? "Rentang Tanggal" : "Tanggal Izin"}</dt>
                <dd>
                  {tersimpan.mode === "hari"
                    ? `${tersimpan.mulai} – ${tersimpan.selesai}`
                    : tersimpan.mulai}
                </dd>
              </div>
              <div className="z-summary-row">
                <dt>Sesi Izin</dt>
                <dd>
                  {sesiTerpilihTersimpan.length} Sesi
                  <ul className="z-summary-list">
                    {sesiTerpilihTersimpan.map((s) => (
                      <li key={s.id}>
                        {s.mapel} · {s.kelas} — {s.jp} • {s.jam}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div className="z-summary-row">
                <dt>Kategori</dt>
                <dd>{tersimpan.kategori}</dd>
              </div>
              <div className="z-summary-row">
                <dt>Alasan</dt>
                <dd>{tersimpan.alasan}</dd>
              </div>
              {tersimpan.pengganti &&
                Object.keys(tersimpan.pengganti).length > 0 && (
                  <div className="z-summary-row">
                    <dt>Guru Pengganti</dt>
                    <dd>
                      <ul className="z-summary-list">
                        {sesiTerpilihTersimpan.map((s) => {
                          const p = tersimpan.pengganti?.[s.id];
                          return (
                            <li key={s.id}>
                              {s.mapel} · {s.kelas}:{" "}
                              {p
                                ? p.status === "ditolak"
                                  ? `${namaTampil(p.nama)} (menolak — menunggu penunjukan Admin Sekolah)`
                                  : namaTampil(p.nama)
                                : "belum ditunjuk"}
                            </li>
                          );
                        })}
                      </ul>
                    </dd>
                  </div>
                )}
              {tersimpan.buktiNama && (
                <div className="z-summary-row">
                  <dt>Bukti Pendukung</dt>
                  <dd>
                    {tersimpan.buktiNama}
                    <BuktiLampiran
                      kunci={kunciLampiranIzin(tersimpan.id)}
                      nama={tersimpan.buktiNama}
                      alt="Bukti pendukung izin"
                    />
                  </dd>
                </div>
              )}
            </dl>
            <Link href="/beranda" className="p-submit z-status-btn">
              Kembali ke Beranda
            </Link>
            {statusTersimpan === "Menunggu" && (
              <button
                type="button"
                className="z-btn-outline"
                onClick={batalkan}
              >
                Batalkan Pengajuan
              </button>
            )}
            {statusTersimpan !== "Menunggu" && (
              <button
                type="button"
                className="p-submit z-status-btn"
                onClick={() => setTampilFormBaru(true)}
              >
                Ajukan Izin Baru
              </button>
            )}
          </section>
        ) : (
          <>
            <div className="z-mode-toggle" role="tablist" aria-label="Jenis izin">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "hari"}
                className={`z-mode-btn${mode === "hari" ? " active" : ""}`}
                onClick={() => {
                  setMode("hari");
                  if (error) setError("");
                }}
              >
                <CalendarIcon />
                Beberapa Hari
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "jp"}
                className={`z-mode-btn${mode === "jp" ? " active" : ""}`}
                onClick={() => {
                  setMode("jp");
                  if (error) setError("");
                }}
              >
                <ClockIcon />
                <span>
                  Mapel / JP
                  <br />
                  Tertentu
                </span>
              </button>
            </div>

            <section className="p-card">
              <div className="z-card-head">
                <h2 className="z-card-title">Rentang Tanggal Izin</h2>
                <span className="z-pill-mint">
                  {/* Label mengikuti rentang sebenarnya (F3). */}
                  {labelJenisIzin({ mode, mulai, selesai })}
                </span>
              </div>

              <span className="z-field-label" id="z-mulai-label">
                Tanggal Mulai
              </span>
              <div className="k-date-wrap">
                <span className="k-date-icon">
                  <CalendarIcon />
                </span>
                <select
                  className="k-date-select"
                  aria-labelledby="z-mulai-label"
                  value={mulai}
                  onChange={(e) => {
                    setMulai(e.target.value);
                    if (error) setError("");
                  }}
                >
                  {opsiTanggal.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <span className="k-chevron">
                  <ChevronDownIcon />
                </span>
              </div>

              {mode === "hari" && (
                <>
                  <span className="z-field-label" id="z-selesai-label">
                    Tanggal Selesai
                  </span>
                  <div className="k-date-wrap">
                    <span className="k-date-icon">
                      <CalendarIcon />
                    </span>
                    <select
                      className="k-date-select"
                      aria-labelledby="z-selesai-label"
                      value={selesai}
                      onChange={(e) => {
                        setSelesai(e.target.value);
                        if (error) setError("");
                      }}
                    >
                      {opsiTanggal.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <span className="k-chevron">
                      <ChevronDownIcon />
                    </span>
                  </div>
                </>
              )}

              <div className="z-durasi">
                <span className="z-durasi-left">
                  <CalendarIcon />
                  Ringkasan Durasi
                </span>
                <strong>Total: {hariKerja} Hari Kerja</strong>
              </div>
            </section>

            <section className="p-card">
              <div className="z-card-head">
                <h2 className="z-card-title">Pilih Mata Pelajaran &amp; JP</h2>
                <span className="z-pill-peach">Opsi JP</span>
              </div>
              <p className="z-card-sub">Tanggal Izin: {mulai}</p>
              <div className="z-sesi-list">
                {sesiPilihan.length === 0 && (
                  <p className="z-teks-kosong" role="note">
                    Tidak ada jadwal mengajar pada tanggal ini menurut
                    Setting Jadwal Guru. Izin rentang hari tetap dapat
                    diajukan tanpa memilih sesi.
                  </p>
                )}
                {sesiPilihan.map((sesi) => {
                  const aktif = sesiIds.includes(sesi.id);
                  return (
                    <button
                      key={sesi.id}
                      type="button"
                      role="checkbox"
                      aria-checked={aktif}
                      className={`z-sesi-row${aktif ? " active" : ""}`}
                      onClick={() => toggleSesi(sesi.id)}
                    >
                      <span
                        className={`z-checkbox${aktif ? " checked" : ""}`}
                        aria-hidden="true"
                      >
                        {aktif && <CheckIcon />}
                      </span>
                      <span className="z-sesi-text">
                        <strong>
                          {sesi.mapel} · {sesi.kelas}
                        </strong>
                        <span>
                          {sesi.jp} • {sesi.jam}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {modePiket === "ditunjuk" && (
              <section className="p-card">
                <div className="z-card-head">
                  <h2 className="z-card-title">Guru Pengganti</h2>
                  <span className="z-pill-peach">Mode Ditunjuk</span>
                </div>
                <p className="z-card-sub">
                  Hanya guru yang kosong/tidak mengajar di jam sesi itu
                  yang muncul. Pilihan wajib; guru terpilih menerima
                  notifikasi penunjukan.
                </p>
                {sesiPilihan.length === 0 ? (
                  <p className="zg-petunjuk" role="note">
                    Tidak ada jadwal mengajar pada tanggal ini, jadi
                    tidak ada sesi yang perlu digantikan. Izin tetap
                    dapat diajukan; bila ada sesi pada hari lain dalam
                    rentang ini, Admin Sekolah dapat menunjuk
                    pengganti manual dari halaman Pengajuan.
                  </p>
                ) : sesiIds.length === 0 ? (
                  <p className="zg-petunjuk" role="note">
                    Pilih sesi/jadwal dulu pada kartu{" "}
                    <strong>Pilih Mata Pelajaran &amp; JP</strong> di
                    atas, lalu pilih guru pengganti yang kosong di jam
                    sesi tersebut di sini.
                  </p>
                ) : null}
                {sesiPilihan
                  .filter((sesi) => sesiIds.includes(sesi.id))
                  .map((sesi) => {
                    const konteks = konteksPenggantiKlien();
                    const target = targetDariSesiIzin(
                      { guru: guruIzinNama(), mulai },
                      sesi.id,
                      konteks.jadwal,
                    );
                    const tersedia = target
                      ? daftarPenggantiTersedia(
                          kandidatPenggantiKlien(),
                          target,
                          konteks,
                        )
                      : [];
                    return (
                      <div className="zg-blok" key={sesi.id}>
                        <span
                          className="z-field-label"
                          id={`zg-label-${sesi.id}`}
                        >
                          Pengganti {sesi.mapel} · {sesi.kelas} ({sesi.jam})
                        </span>
                        {tersedia.length === 0 ? (
                          <p className="zg-peringatan" role="note">
                            Tidak ada guru kosong di jam ini. Pengajuan
                            tetap dapat terkirim; Admin Sekolah akan
                            dinotifikasi untuk menunjuk pengganti manual.
                          </p>
                        ) : (
                          <>
                          <select
                            className="zg-select"
                            aria-labelledby={`zg-label-${sesi.id}`}
                            value={pilihanPengganti[sesi.id] ?? ""}
                            onChange={(e) =>
                              setPilihanPengganti((lama) => ({
                                ...lama,
                                [sesi.id]: e.target.value,
                              }))
                            }
                          >
                            <option value="">
                              — Pilih guru pengganti (wajib) —
                            </option>
                            {tersedia.map((k) => (
                              <option key={k.slug} value={k.slug}>
                                {namaTampil(k.nama)}
                                {target &&
                                labelKecocokanPengganti(k, target)
                                  ? ` — ${labelKecocokanPengganti(k, target)}`
                                  : ""}
                              </option>
                            ))}
                          </select>
                          {(() => {
                            const terpilih = tersedia.find(
                              (k) => k.slug === pilihanPengganti[sesi.id],
                            );
                            return terpilih ? (
                              <div className="zg-terpilih">
                                <AvatarGuru
                                  slug={terpilih.slug}
                                  inisial={inisialDariNama(terpilih.nama)}
                                  nama={terpilih.nama}
                                  kelas="zg-avatar"
                                />
                                <span>
                                  Pengganti terpilih: {namaTampil(terpilih.nama)}
                                </span>
                              </div>
                            ) : null;
                          })()}
                          </>
                        )}
                      </div>
                    );
                  })}
              </section>
            )}

            <section className="p-card">
              <h2 className="z-card-title">Kategori Izin</h2>
              <div className="z-kategori" role="radiogroup" aria-label="Kategori izin">
                {KATEGORI_IZIN.map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={kategori === k}
                    className={`z-kat-pill${kategori === k ? " active" : ""}`}
                    onClick={() => setKategori(k)}
                  >
                    {k}
                  </button>
                ))}
              </div>

              <label className="z-field-label z-label-atas" htmlFor="z-alasan">
                Alasan Izin
              </label>
              <textarea
                id="z-alasan"
                className="p-textarea z-textarea"
                value={alasan}
                onChange={(e) => {
                  setAlasan(e.target.value);
                  if (error) setError("");
                }}
              />

              <span className="z-field-label z-label-atas">
                Unggah Bukti Pendukung (Opsional)
              </span>
              <input
                ref={berkasRef}
                type="file"
                accept=".pdf,image/*"
                className="z-file-input"
                onChange={pilihBerkas}
                aria-label="Unggah bukti pendukung"
              />
              {bukti ? (
                <div className="z-upload-isi">
                  <span className="z-upload-icon">
                    <UploadIcon />
                  </span>
                  <span className="z-upload-teks">
                    <strong>{bukti.nama}</strong>
                    <span>
                      {(bukti.ukuran / 1024).toFixed(0)} KB · siap dikirim
                    </span>
                  </span>
                  <span className="z-upload-aksi">
                    <button
                      type="button"
                      className="z-mini-btn"
                      onClick={() => berkasRef.current?.click()}
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      className="z-mini-btn z-mini-btn-hapus"
                      onClick={() => setBukti(null)}
                    >
                      Hapus
                    </button>
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  className="z-upload"
                  onClick={() => berkasRef.current?.click()}
                >
                  <span className="z-upload-icon">
                    <UploadIcon />
                  </span>
                  <span className="z-upload-title">
                    Unggah Surat Dokter / Dokumen Pendukung (PDF/JPG)
                  </span>
                  <span className="z-upload-sub">
                    Maksimal ukuran file 5 MB
                  </span>
                </button>
              )}
            </section>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="button"
              className="p-submit"
              disabled={mengirim}
              onClick={() => void kirim()}
            >
              <SendIcon />
              {mengirim ? "Mengirim…" : "Kirim Pengajuan Izin"}
            </button>
            <p className="z-footnote">
              Pengajuan izin akan diteruskan ke Admin Sekolah untuk
              diverifikasi.
            </p>
          </>
        )}
      </div>

      <NavAbsen />
    </main>
  );
}
