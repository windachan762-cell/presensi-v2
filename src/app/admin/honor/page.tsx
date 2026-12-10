"use client";

import { useEffect, useMemo, useState } from "react";
import NamaSekolah from "../../../components/NamaSekolah";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import "./honor.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import {
  bacaKatalogPenyesuaian,
  bacaPengaturanHonor,
  bacaPenyesuaianGuru,
  formatRp,
  hapusJenisPenyesuaian,
  hapusPenyesuaian,
  hitungPemakaiJenis,
  labelPenyesuaian,
  simpanPengaturanHonor,
  tambahJenisPenyesuaian,
  tambahPenyesuaian,
  type ArahPenyesuaian,
  type JenisPenyesuaian,
  type PenyesuaianGuru,
} from "../../../lib/pengaturan-honor";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
  type GuruAdmin,
} from "../../../lib/admin-data";
import { NAMA_BULAN_SINGKAT, hariIniWIB, ymdValid } from "../../../lib/periode";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import {
  ambilMetodePembayaranPublik,
  bacaMetodePembayaranCermin,
  labelMetodePembayaran,
  simpanMetodePembayaranKeServer,
  type MetodePembayaran,
} from "../../../lib/metode-pembayaran";

/* ---------- Pembantu ---------- */

/** guruId = slug nama guru (gelar depan & gelar belakang dibuang). */
function slugGuru(nama: string): string {
  const tanpaGelarDepan = nama.replace(/^(ustadzah|ustadz|ust\.?)\s+/i, "");
  const inti = tanpaGelarDepan.split(",")[0] ?? tanpaGelarDepan;
  return inti
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatTanggal(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  return `${d} ${NAMA_BULAN_SINGKAT[m - 1]} ${y}`;
}

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16" />
      <path d="M9.5 7V4.8A.8.8 0 0 1 10.3 4h3.4a.8.8 0 0 1 .8.8V7" />
      <path d="M6.5 7l.8 12.2A1.8 1.8 0 0 0 9.1 21h5.8a1.8 1.8 0 0 0 1.8-1.8L17.5 7" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/* ---------- Form batch penyesuaian ---------- */

interface BarisForm {
  arah: ArahPenyesuaian;
  /** Id jenis katalog terpilih, atau "lainnya". */
  jenisId: string;
  alasanLain: string;
  nominal: string;
  tanggal: string;
}

function barisKosong(): BarisForm {
  return {
    arah: "tambah",
    jenisId: "",
    alasanLain: "",
    nominal: "",
    tanggal: hariIniWIB(),
  };
}

/* ---------- Kartu Metode Pembayaran (setelan server) ----------
   Pilihan dua keadaan "Tunai" | "Transfer Bank" dengan pola draf +
   Simpan seperti kartu pengaturan server lain (Peta Lokasi). Nilai
   disimpan di tabel pengaturan Turso lewat gateway
   /api/db/metode-pembayaran, jadi berlaku untuk semua perangkat
   guru. Bawaan sebelum pernah diatur: "tunai". */

const PILIHAN_METODE: {
  nilai: MetodePembayaran;
  judul: string;
  keterangan: string;
}[] = [
  {
    nilai: "tunai",
    judul: "Tunai",
    keterangan:
      "Honor dibayarkan tunai. Kartu total Honor guru bertuliskan “Pembayaran Tunai” dengan subteks “Dibayarkan tunai”.",
  },
  {
    nilai: "transfer",
    judul: "Transfer Bank",
    keterangan:
      "Honor ditransfer ke rekening terdaftar guru. Kartu total Honor guru bertuliskan “Transfer Bank” dengan subteks “Ditransfer ke rekening terdaftar”.",
  },
];

function KartuMetodePembayaran() {
  const [tersimpan, setTersimpan] = useState<MetodePembayaran | null>(null);
  const [draf, setDraf] = useState<MetodePembayaran>("tunai");
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [tanda, setTanda] = useState(false);

  useEffect(() => {
    const awal = bacaMetodePembayaranCermin();
    setTersimpan(awal);
    setDraf(awal);
    /* Segarkan dari server: nilai server yang menang. */
    void ambilMetodePembayaranPublik()
      .then((metode) => {
        setTersimpan(metode);
        setDraf(metode);
      })
      .finally(() => setMemuat(false));
  }, []);

  const berubah = tersimpan !== null && draf !== tersimpan;

  async function simpan() {
    if (!berubah || menyimpan) return;
    setMenyimpan(true);
    setError("");
    try {
      const hasil = await simpanMetodePembayaranKeServer(draf);
      setTersimpan(hasil);
      setDraf(hasil);
      setTanda(true);
      window.setTimeout(() => setTanda(false), 2600);
      mintaPopupHasil({
        sukses: true,
        judul: "Metode Pembayaran Tersimpan",
        pesan: `Kartu total Honor guru kini menampilkan “${labelMetodePembayaran(hasil)}”.`,
      });
    } catch (e) {
      const pesan =
        e instanceof Error ? e.message : "Gagal menyimpan metode pembayaran.";
      setError(pesan);
      mintaPopupHasil({
        sukses: false,
        judul: "Metode Pembayaran Gagal Disimpan",
        pesan,
      });
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <section className="a-card" aria-label="Metode pembayaran">
      {memuat ? (
        <p className="h-catatan" role="status">
          Memuat pengaturan dari server…
        </p>
      ) : (
        <>
          <div
            role="radiogroup"
            aria-label="Metode pembayaran honor"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {PILIHAN_METODE.map((p) => {
              const dipilih = draf === p.nilai;
              return (
                <button
                  key={p.nilai}
                  type="button"
                  role="radio"
                  aria-checked={dipilih}
                  onClick={() => setDraf(p.nilai)}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    width: "100%",
                    minHeight: 48,
                    padding: "13px 14px",
                    borderRadius: 14,
                    border: dipilih
                      ? "1.5px solid #0d6e5c"
                      : "1.5px solid #d8e2dd",
                    background: dipilih ? "#eef7f3" : "#fff",
                    cursor: "pointer",
                    font: "inherit",
                    textAlign: "left",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "none",
                      width: 20,
                      height: 20,
                      marginTop: 1,
                      borderRadius: "50%",
                      border: dipilih
                        ? "2px solid #0d6e5c"
                        : "2px solid #9db3aa",
                      background: "#fff",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {dipilih && (
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: "#0d6e5c",
                        }}
                      />
                    )}
                  </span>
                  <span>
                    <span
                      style={{
                        display: "block",
                        fontWeight: 700,
                        color: "#14201c",
                        fontSize: "clamp(14px, 4vw, 15.5px)",
                      }}
                    >
                      {p.judul}
                    </span>
                    <span
                      style={{
                        display: "block",
                        marginTop: 3,
                        color: "#5b6b66",
                        fontSize: "clamp(13px, 3.7vw, 14px)",
                        lineHeight: 1.5,
                      }}
                    >
                      {p.keterangan}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <p className="h-catatan">
            Pilihan ini tersimpan di server dan berlaku untuk kartu
            total Honor di semua perangkat guru. Pilihan ini hanya
            mengubah tulisan metode pembayaran — angka dan perhitungan
            honor tidak berubah.
          </p>

          {error && (
            <div className="a-error" role="alert" style={{ marginBottom: 12 }}>
              {error}
            </div>
          )}
          {tanda && (
            <div className="a-sukses" role="status" style={{ marginBottom: 12 }}>
              Tersimpan.
            </div>
          )}
          <button
            type="button"
            className="a-btn a-btn-hijau a-btn-penuh"
            onClick={simpan}
            disabled={!berubah || menyimpan}
          >
            {menyimpan ? "Menyimpan…" : "Simpan Metode Pembayaran"}
          </button>
        </>
      )}
    </section>
  );
}

/* ---------- Halaman ---------- */

export default function HonorPenyesuaianPage() {
  const router = useRouter();

  /* Pengaturan honor */
  const [tarifJp, setTarifJp] = useState("100000");
  const [menitPerJp, setMenitPerJp] = useState("45");
  const [toleransi, setToleransi] = useState("10");
  const [pengaturanTersimpan, setPengaturanTersimpan] = useState({
    tarifJp: "100000",
    menitPerJp: "45",
    toleransi: "10",
  });
  const [tandaHonor, setTandaHonor] = useState(false);

  /* Katalog */
  const [katalog, setKatalog] = useState<JenisPenyesuaian[]>([]);
  const [namaJenisBaru, setNamaJenisBaru] = useState("");
  const [arahJenisBaru, setArahJenisBaru] = useState<ArahPenyesuaian>("tambah");
  const [pesanKatalog, setPesanKatalogMentah] = useState<{ jenis: "sukses" | "error"; teks: string } | null>(null);
  /* Pesan hasil proses katalog & penyesuaian juga tampil sebagai
     popup hasil beserta penyebabnya (permintaan user). */
  function setPesanKatalog(p: { jenis: "sukses" | "error"; teks: string } | null) {
    setPesanKatalogMentah(p);
    if (p) {
      mintaPopupHasil({
        sukses: p.jenis === "sukses",
        judul: p.jenis === "sukses" ? "Katalog Diperbarui" : "Katalog Gagal Diubah",
        pesan: p.teks,
      });
    }
  }

  /* Penyesuaian per guru */
  const [daftarGuru, setDaftarGuru] = useState<GuruAdmin[]>([]);
  /* Penanda selesai-muat daftar guru — pemilih membedakan "sedang
     memuat" dari "selesai memuat & memang belum ada guru" (pola
     tiga keadaan yang sama dengan Setting Jadwal Guru). */
  const [guruSiap, setGuruSiap] = useState(false);
  const [guruId, setGuruId] = useState("");
  const [entriGuru, setEntriGuru] = useState<PenyesuaianGuru[]>([]);
  const [baris, setBaris] = useState<BarisForm[]>([barisKosong()]);
  const [pesanPenyesuaian, setPesanPenyesuaianMentah] = useState<{ jenis: "sukses" | "error"; teks: string } | null>(null);
  function setPesanPenyesuaian(p: { jenis: "sukses" | "error"; teks: string } | null) {
    setPesanPenyesuaianMentah(p);
    if (p) {
      mintaPopupHasil({
        sukses: p.jenis === "sukses",
        judul: p.jenis === "sukses" ? "Penyesuaian Tersimpan" : "Penyesuaian Gagal Disimpan",
        pesan: p.teks,
      });
    }
  }

  function muatKatalog() {
    setKatalog(bacaKatalogPenyesuaian());
  }

  function muatEntriGuru(id: string) {
    setEntriGuru(id ? bacaPenyesuaianGuru(id) : []);
  }

  useEffect(() => {
    const p = bacaPengaturanHonor();
    setTarifJp(String(p.tarifJp));
    setMenitPerJp(String(p.menitPerJp));
    setToleransi(String(p.toleransiMenit));
    setPengaturanTersimpan({
      tarifJp: String(p.tarifJp),
      menitPerJp: String(p.menitPerJp),
      toleransi: String(p.toleransiMenit),
    });
    muatKatalog();
    const guru = gabungGuru(bacaGuruTambahan(), bacaGuruEdit(), bacaGuruTerhapus());
    setDaftarGuru(guru);
    if (guru.length > 0) {
      const idAwal = slugGuru(guru[0].nama);
      setGuruId(idAwal);
      muatEntriGuru(idAwal);
    }
    setGuruSiap(true);
  }, []);

  /* ----- Pengaturan ----- */

  const pengaturanBerubah =
    tarifJp !== pengaturanTersimpan.tarifJp ||
    menitPerJp !== pengaturanTersimpan.menitPerJp ||
    toleransi !== pengaturanTersimpan.toleransi;

  function simpanPengaturan() {
    const efektif = simpanPengaturanHonor({
      tarifJp: Number(tarifJp),
      menitPerJp: Number(menitPerJp),
      toleransiMenit: Number(toleransi),
    });
    setTarifJp(String(efektif.tarifJp));
    setMenitPerJp(String(efektif.menitPerJp));
    setToleransi(String(efektif.toleransiMenit));
    setPengaturanTersimpan({
      tarifJp: String(efektif.tarifJp),
      menitPerJp: String(efektif.menitPerJp),
      toleransi: String(efektif.toleransiMenit),
    });
    setTandaHonor(true);
    window.setTimeout(() => setTandaHonor(false), 2600);
    mintaPopupHasil({
      sukses: true,
      judul: "Pengaturan Honor Tersimpan",
      pesan: `Tarif ${formatRp(efektif.tarifJp)}/JP · ${efektif.menitPerJp} menit/JP · toleransi ${efektif.toleransiMenit} menit.`,
    });
  }

  /* ----- Katalog ----- */

  function tambahJenis() {
    const hasil = tambahJenisPenyesuaian(namaJenisBaru, arahJenisBaru);
    if (!hasil.ok) {
      setPesanKatalog({ jenis: "error", teks: hasil.pesan });
      return;
    }
    setNamaJenisBaru("");
    setPesanKatalog({ jenis: "sukses", teks: `Jenis ${hasil.jenis.nama} ditambahkan ke katalog.` });
    muatKatalog();
  }

  function hapusJenis(j: JenisPenyesuaian) {
    const hasil = hapusJenisPenyesuaian(j.id);
    if (!hasil.ok) {
      setPesanKatalog({ jenis: "error", teks: hasil.pesan });
      return;
    }
    setPesanKatalog({ jenis: "sukses", teks: `Jenis ${j.nama} dihapus dari katalog.` });
    muatKatalog();
  }

  /* ----- Penyesuaian per guru ----- */

  function gantiGuru(id: string) {
    setGuruId(id);
    setPesanPenyesuaian(null);
    muatEntriGuru(id);
  }

  function ubahBaris(idx: number, ubah: Partial<BarisForm>) {
    setBaris((prev) =>
      prev.map((b, i) => {
        if (i !== idx) return b;
        const baru = { ...b, ...ubah };
        if (ubah.arah && ubah.arah !== b.arah) baru.jenisId = "";
        return baru;
      })
    );
  }

  function simpanBatch() {
    if (!guruId) {
      setPesanPenyesuaian({ jenis: "error", teks: "Pilih guru terlebih dahulu." });
      return;
    }
    /* Validasi SEMUA baris dulu — simpan atomik sederhana:
       satu baris tidak sah = tidak ada yang disimpan. */
    const siap: Parameters<typeof tambahPenyesuaian>[0][] = [];
    for (let i = 0; i < baris.length; i++) {
      const b = baris[i];
      const no = i + 1;
      const nominal = Number(b.nominal);
      if (!Number.isFinite(nominal) || nominal <= 0) {
        setPesanPenyesuaian({ jenis: "error", teks: `Baris ${no}: nominal wajib diisi dan lebih dari 0.` });
        return;
      }
      if (!ymdValid(b.tanggal)) {
        setPesanPenyesuaian({ jenis: "error", teks: `Baris ${no}: tanggal efektif wajib diisi dengan tanggal kalender yang sah.` });
        return;
      }
      let alasan = "";
      let jenisId: string | undefined;
      if (b.jenisId === "lainnya") {
        alasan = b.alasanLain.trim();
        if (!alasan) {
          setPesanPenyesuaian({ jenis: "error", teks: `Baris ${no}: alasan wajib diisi untuk pilihan Lainnya.` });
          return;
        }
      } else {
        const jenis = katalog.find((j) => j.id === b.jenisId);
        if (!jenis) {
          setPesanPenyesuaian({ jenis: "error", teks: `Baris ${no}: pilih alasan dari katalog atau Lainnya.` });
          return;
        }
        alasan = jenis.nama;
        jenisId = jenis.id;
      }
      siap.push({
        guruId,
        jenisId,
        jenis: b.arah === "tambah" ? "bonus" : "potongan",
        alasan,
        nominal,
        tanggal: b.tanggal,
      });
    }
    for (const masukan of siap) tambahPenyesuaian(masukan);
    setBaris([barisKosong()]);
    setPesanPenyesuaian({
      jenis: "sukses",
      teks: `${siap.length} penyesuaian tersimpan untuk guru terpilih.`,
    });
    muatEntriGuru(guruId);
  }

  function hapusEntri(p: PenyesuaianGuru) {
    hapusPenyesuaian(p.id);
    muatEntriGuru(guruId);
    mintaPopupHasil({
      sukses: true,
      judul: "Penyesuaian Dihapus",
      pesan: `${p.alasan} sebesar ${formatRp(p.nominal)} telah dihapus.`,
    });
  }

  const totalEntriGuru = useMemo(
    () =>
      entriGuru.reduce(
        (s, p) => s + (p.jenis === "bonus" ? p.nominal : -p.nominal),
        0
      ),
    [entriGuru]
  );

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
            <h1>Honor &amp; Penyesuaian</h1>
            <div className="l-sub">Admin Sekolah · <NamaSekolah /></div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        {/* ===== Pengaturan Honor ===== */}
        <h2 className="a-judul-seksi" style={{ marginTop: 6 }}>
          Pengaturan Honor
        </h2>
        <section className="a-card" aria-label="Pengaturan honor">
          <label className="a-label" htmlFor="h-tarif" style={{ marginTop: 0 }}>
            Tarif per JP (Rp)
          </label>
          <input
            id="h-tarif"
            type="number"
            inputMode="numeric"
            min={1}
            className="a-input"
            value={tarifJp}
            onChange={(e) => setTarifJp(e.target.value)}
          />
          <label className="a-label" htmlFor="h-menit">
            Menit per JP
          </label>
          <input
            id="h-menit"
            type="number"
            inputMode="numeric"
            min={1}
            max={240}
            className="a-input"
            value={menitPerJp}
            onChange={(e) => setMenitPerJp(e.target.value)}
          />
          <label className="a-label" htmlFor="h-toleransi">
            Toleransi Selesai (menit)
          </label>
          <input
            id="h-toleransi"
            type="number"
            inputMode="numeric"
            min={0}
            max={240}
            className="a-input"
            value={toleransi}
            onChange={(e) => setToleransi(e.target.value)}
          />
          <p className="h-catatan">
            Sesi yang selesai lebih awal dalam batas toleransi tetap dihitung
            penuh; hanya JP yang belum tuntas yang hangus. Perubahan di atas
            baru berlaku setelah tombol Simpan Pengaturan diketuk.
          </p>
          {tandaHonor && (
            <div className="a-sukses" role="status" style={{ marginBottom: 12 }}>
              Tersimpan.
            </div>
          )}
          <button
            type="button"
            className="a-btn a-btn-hijau a-btn-penuh"
            onClick={simpanPengaturan}
            disabled={!pengaturanBerubah}
          >
            Simpan Pengaturan
          </button>
        </section>

        {/* ===== Metode Pembayaran (setelan server) ===== */}
        <h2 className="a-judul-seksi">Metode Pembayaran</h2>
        <KartuMetodePembayaran />

        {/* ===== Katalog Jenis Penyesuaian ===== */}
        <h2 className="a-judul-seksi">Katalog Jenis Penyesuaian</h2>
        <section className="a-card" aria-label="Katalog jenis penyesuaian">
          <div className="h-daftar">
            {katalog.map((j) => {
              const dipakai = hitungPemakaiJenis(j.id);
              return (
                <div key={j.id} className="h-baris-item">
                  <div className="h-item-teks">
                    <span className="h-item-nama">{j.nama}</span>
                    <span className="h-item-sub">
                      {dipakai > 0 ? `Dipakai ${dipakai} penyesuaian` : "Belum dipakai"}
                    </span>
                  </div>
                  {j.arah === "tambah" ? (
                    <span className="a-pill a-pill-mint">Bonus +</span>
                  ) : (
                    <span className="a-pill a-pill-pink">Pengurangan −</span>
                  )}
                  {j.bawaan && <span className="a-pill a-pill-abu">Bawaan</span>}
                  {!j.bawaan && (
                    <button
                      type="button"
                      className="h-btn-hapus"
                      aria-label={`Hapus jenis ${j.nama}`}
                      onClick={() => hapusJenis(j)}
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              );
            })}
            {katalog.length === 0 && (
              <p className="a-kosong">Katalog kosong.</p>
            )}
          </div>

          <label className="a-label" htmlFor="h-jenis-nama">
            Tambah Jenis Baru
          </label>
          <input
            id="h-jenis-nama"
            type="text"
            className="a-input"
            placeholder="Nama jenis, mis. Insentif Kehadiran"
            value={namaJenisBaru}
            onChange={(e) => setNamaJenisBaru(e.target.value)}
          />
          <label className="a-label" htmlFor="h-jenis-arah">
            Arah
          </label>
          <select
            id="h-jenis-arah"
            className="a-select"
            value={arahJenisBaru}
            onChange={(e) => setArahJenisBaru(e.target.value as ArahPenyesuaian)}
          >
            <option value="tambah">Bonus (+)</option>
            <option value="kurang">Pengurangan (−)</option>
          </select>

          {pesanKatalog && (
            <div
              className={pesanKatalog.jenis === "sukses" ? "a-sukses" : "a-error"}
              role={pesanKatalog.jenis === "sukses" ? "status" : "alert"}
              style={{ marginTop: 14 }}
            >
              {pesanKatalog.teks}
            </div>
          )}

          <button
            type="button"
            className="a-btn a-btn-outline a-btn-penuh"
            style={{ marginTop: 14 }}
            onClick={tambahJenis}
          >
            <PlusIcon />
            Tambah Jenis
          </button>
        </section>

        {/* ===== Penyesuaian per Guru ===== */}
        <h2 className="a-judul-seksi">Penyesuaian per Guru</h2>
        <section className="a-card" aria-label="Penyesuaian per guru">
          <label className="a-label" htmlFor="h-guru" style={{ marginTop: 0 }}>
            Pilih Guru
          </label>
          <select
            id="h-guru"
            className="a-select"
            value={guruId}
            disabled={guruSiap && daftarGuru.length === 0}
            onChange={(e) => gantiGuru(e.target.value)}
          >
            {!guruSiap ? (
              <option value="">Memuat daftar guru…</option>
            ) : daftarGuru.length === 0 ? (
              <option value="">Belum ada guru — tambahkan dulu di menu Data</option>
            ) : null}
            {daftarGuru.map((g) => (
              <option key={g.id} value={slugGuru(g.nama)}>
                {g.nama}
              </option>
            ))}
          </select>

          <h3 className="h-subjudul">Entri Tersimpan</h3>
          <div className="h-daftar">
            {entriGuru.map((p) => (
              <div key={p.id} className="h-baris-item">
                <div className="h-item-teks">
                  <span className="h-item-nama">{labelPenyesuaian(p)}</span>
                  <span className="h-item-sub">
                    Efektif {formatTanggal(p.tanggal)}
                  </span>
                </div>
                <span className={"h-nominal" + (p.jenis === "bonus" ? " tambah" : " kurang")}>
                  {p.jenis === "bonus" ? "+" : "−"}
                  {formatRp(p.nominal)}
                </span>
                <button
                  type="button"
                  className="h-btn-hapus"
                  aria-label={`Hapus penyesuaian ${labelPenyesuaian(p)}`}
                  onClick={() => hapusEntri(p)}
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
            {entriGuru.length === 0 && (
              <p className="a-kosong">
                {guruSiap && daftarGuru.length === 0
                  ? "Belum ada data guru. Tambahkan guru terlebih dahulu di menu Data."
                  : "Belum ada penyesuaian untuk guru ini."}
              </p>
            )}
          </div>
          {entriGuru.length > 0 && (
            <p className="h-catatan">
              Total semua entri guru ini:{" "}
              <strong>
                {totalEntriGuru >= 0 ? "+" : "−"}
                {formatRp(Math.abs(totalEntriGuru))}
              </strong>
            </p>
          )}

          <h3 className="h-subjudul">Tambah Penyesuaian</h3>
          <div className="h-tumpuk-baris">
            {baris.map((b, idx) => {
              const pilihanAlasan = katalog.filter((j) => j.arah === b.arah);
              return (
                <div key={idx} className="h-baris-form">
                  <div className="h-baris-form-kepala">
                    <span>Penyesuaian {idx + 1}</span>
                    {baris.length > 1 && (
                      <button
                        type="button"
                        className="h-btn-hapus"
                        aria-label={`Buang baris ${idx + 1}`}
                        onClick={() =>
                          setBaris((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <TrashIcon />
                      </button>
                    )}
                  </div>

                  <label className="a-label" htmlFor={`h-arah-${idx}`}>
                    Jenis
                  </label>
                  <select
                    id={`h-arah-${idx}`}
                    className="a-select"
                    value={b.arah}
                    onChange={(e) =>
                      ubahBaris(idx, { arah: e.target.value as ArahPenyesuaian })
                    }
                  >
                    <option value="tambah">Bonus (+)</option>
                    <option value="kurang">Pengurangan (−)</option>
                  </select>

                  <label className="a-label" htmlFor={`h-alasan-${idx}`}>
                    Alasan
                  </label>
                  <select
                    id={`h-alasan-${idx}`}
                    className="a-select"
                    value={b.jenisId}
                    onChange={(e) => ubahBaris(idx, { jenisId: e.target.value })}
                  >
                    <option value="">— Pilih alasan —</option>
                    {pilihanAlasan.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.nama}
                      </option>
                    ))}
                    <option value="lainnya">Lainnya…</option>
                  </select>

                  {b.jenisId === "lainnya" && (
                    <>
                      <label className="a-label" htmlFor={`h-alasan-lain-${idx}`}>
                        Alasan Lainnya (wajib)
                      </label>
                      <input
                        id={`h-alasan-lain-${idx}`}
                        type="text"
                        className="a-input"
                        placeholder="Tulis alasan penyesuaian"
                        value={b.alasanLain}
                        onChange={(e) => ubahBaris(idx, { alasanLain: e.target.value })}
                      />
                    </>
                  )}

                  <label className="a-label" htmlFor={`h-nominal-${idx}`}>
                    Nominal (Rp)
                  </label>
                  <input
                    id={`h-nominal-${idx}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    className="a-input"
                    placeholder="Contoh: 50000"
                    value={b.nominal}
                    onChange={(e) => ubahBaris(idx, { nominal: e.target.value })}
                  />

                  <label className="a-label" htmlFor={`h-tanggal-${idx}`}>
                    Tanggal Efektif
                  </label>
                  <input
                    id={`h-tanggal-${idx}`}
                    type="date"
                    className="a-input"
                    value={b.tanggal}
                    onChange={(e) => ubahBaris(idx, { tanggal: e.target.value })}
                  />
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="a-btn a-btn-outline a-btn-penuh"
            style={{ marginTop: 14 }}
            onClick={() => setBaris((prev) => [...prev, barisKosong()])}
          >
            <PlusIcon />
            Baris
          </button>

          {pesanPenyesuaian && (
            <div
              className={pesanPenyesuaian.jenis === "sukses" ? "a-sukses" : "a-error"}
              role={pesanPenyesuaian.jenis === "sukses" ? "status" : "alert"}
              style={{ marginTop: 14 }}
            >
              {pesanPenyesuaian.teks}
            </div>
          )}

          <button
            type="button"
            className="a-btn a-btn-hijau a-btn-penuh"
            style={{ marginTop: 14 }}
            onClick={simpanBatch}
          >
            Simpan Penyesuaian
          </button>
        </section>
      </div>

      <AdminNav aktif="gaji" />
    </>
  );
}
