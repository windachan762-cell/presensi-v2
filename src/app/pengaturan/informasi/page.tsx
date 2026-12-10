"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SubHeader } from "../../../components/PengaturanBersama";
import { sesiPunyaHakAdmin } from "../../../lib/dummy";
import { mintaPopupHasil, pesanGalat } from "../../../lib/popup-hasil";
import {
  bacaKontakAkun,
  siarkanProfilBerubah,
  simpanFotoProfil,
  useProfilAkun,
} from "../../../lib/profil-akun";
import BarisIdentitasGuru from "../../../components/BarisIdentitasGuru";
import {
  bacaKatalogMapel,
  simpanMapelGuruSendiri,
  type KatalogMapel,
  type PenugasanMapel,
} from "../../../lib/admin-data";
import { EVENT_SINKRON_SERVER } from "../../../lib/sinkron-server";

/* ---------- Ikon ---------- */

function CameraIcon() {
  return (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h1.8l1.6-2.4a1 1 0 0 1 .83-.45h4.54a1 1 0 0 1 .83.45L16.7 7h1.8A1.5 1.5 0 0 1 20 8.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V8.5Z" />
      <circle cx="12" cy="13" r="3.4" />
    </svg>
  );
}

function IdBadgeIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.6" y="4.6" width="18.8" height="14.8" rx="2" />
      <circle cx="8.6" cy="10.4" r="2" />
      <path d="M5.2 16.8c.6-1.9 1.8-2.8 3.4-2.8s2.8.9 3.4 2.8" />
      <path d="M15.4 9.4h3.4M15.4 12.8h3.4" />
    </svg>
  );
}

function CapSmallIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
      <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c.8-3.4 3.4-5 7-5s6.2 1.6 7 5" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m4 7.5 8 6 8-6" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l1.5 4.5L8 10.5a12 12 0 0 0 5.5 5.5l2-2.5L20 15v4a2 2 0 0 1-2.2 2A18.5 18.5 0 0 1 3 6.2 2 2 0 0 1 5 4Z" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21.5s-6.8-5.6-6.8-10.4a6.8 6.8 0 0 1 13.6 0c0 4.8-6.8 10.4-6.8 10.4Z" />
      <circle cx="12" cy="10.8" r="2.4" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" />
      <path d="M4 18V5.5" />
      <path d="M20 18H6.5A2.5 2.5 0 0 0 4 20.5" />
      <path d="M8 7.5h8" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </svg>
  );
}

function LockTinyIcon() {
  return (
    <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="10.6" width="14" height="9.6" rx="2" />
      <path d="M8 10.6V7.8a4 4 0 0 1 8 0v2.8" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16.8 4.2a2.3 2.3 0 0 1 3.2 3.2L8.6 18.8 4 20l1.2-4.6L16.8 4.2Z" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 3.5 10.2 14.3" />
      <path d="M21 3.5 14.5 21l-4.3-6.7L3.5 10 21 3.5Z" />
    </svg>
  );
}

/* Perkecil foto pilihan guru lewat canvas: maks 256px, JPEG — ringan
   disimpan di perangkat dan tidak membebani aplikasi. */
function perkecilFoto(berkas: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(berkas);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const sisi = Math.min(img.width, img.height);
      const maks = 256;
      const skala = sisi > maks ? maks / sisi : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(sisi * skala);
      canvas.height = Math.round(sisi * skala);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("canvas tidak tersedia"));
        return;
      }
      const sx = (img.width - sisi) / 2;
      const sy = (img.height - sisi) / 2;
      ctx.drawImage(img, sx, sy, sisi, sisi, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("berkas bukan gambar"));
    };
    img.src = url;
  });
}


export default function InformasiPage() {
  const router = useRouter();
  const berkasRef = useRef<HTMLInputElement>(null);
  const profil = useProfilAkun();
  /* Kartu mapel selalu dari penugasan NYATA akun ini (domain
     mapel-guru yang sama dengan admin) — tidak ada kartu contoh. */
  const kartuMapel = profil.penugasan.map((p) => ({
    judul: `${p.mapel} – ${p.jenjang}`,
    jp: "",
    unit: `Jenjang ${p.jenjang}`,
    kelas: [] as string[],
  }));
  /* Formulir Mapel yang Diampu: draf lokal; null = belum disentuh
     (mengikuti penugasan tersimpan, termasuk yang baru tiba dari
     server). Simpan menulis ke domain mapel-guru yang sama. */
  const [drafMapel, setDrafMapel] = useState<PenugasanMapel[] | null>(null);
  const drafTampil = drafMapel ?? profil.penugasan;
  const [katalog, setKatalog] = useState<KatalogMapel>({ smp: [], sma: [] });
  const [pilihJenjang, setPilihJenjang] = useState<"SMP" | "SMA">("SMP");
  const [pilihMapel, setPilihMapel] = useState("");
  const [pesanFormMapel, setPesanFormMapel] = useState<string | null>(null);
  const [menyimpanMapel, setMenyimpanMapel] = useState(false);
  const katalogPilih = pilihJenjang === "SMP" ? katalog.smp : katalog.sma;

  useEffect(() => {
    const segarkan = () => setKatalog(bacaKatalogMapel());
    segarkan();
    window.addEventListener(EVENT_SINKRON_SERVER, segarkan);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, segarkan);
  }, []);

  function tambahDrafMapel() {
    const mapel = pilihMapel || katalogPilih[0] || "";
    if (!mapel) {
      setPesanFormMapel(`Katalog mapel ${pilihJenjang} masih kosong — hubungi Admin Sekolah.`);
      return;
    }
    if (drafTampil.some((x) => x.jenjang === pilihJenjang && x.mapel === mapel)) {
      setPesanFormMapel(`${mapel} ${pilihJenjang} sudah ada di daftar Anda.`);
      return;
    }
    setDrafMapel([...drafTampil, { jenjang: pilihJenjang, mapel }]);
    setPesanFormMapel(null);
  }

  function hapusDrafMapel(jenjang: "SMP" | "SMA", mapel: string) {
    setDrafMapel(
      drafTampil.filter((x) => !(x.jenjang === jenjang && x.mapel === mapel)),
    );
    setPesanFormMapel(null);
  }

  async function simpanDrafMapel() {
    if (menyimpanMapel || drafMapel === null) return;
    setMenyimpanMapel(true);
    setPesanFormMapel(null);
    try {
      const idItem = profil.idGuru ?? profil.email.trim().toLowerCase();
      const hasil = await simpanMapelGuruSendiri(
        idItem,
        drafMapel,
        sebagaiAdmin,
      );
      if (hasil.ok) {
        setDrafMapel(null);
        siarkanProfilBerubah();
        mintaPopupHasil({
          sukses: true,
          judul: "Mapel yang Diampu Tersimpan",
          pesan:
            drafMapel.length > 0
              ? "Mata pelajaran Anda telah tersimpan dan tampil di profil."
              : "Daftar mata pelajaran Anda kini kosong.",
        });
      } else {
        mintaPopupHasil({
          sukses: false,
          judul: "Mapel Gagal Disimpan",
          pesan: hasil.pesan ?? "Server menolak penyimpanan mapel.",
        });
      }
    } catch (err) {
      mintaPopupHasil({
        sukses: false,
        judul: "Mapel Gagal Disimpan",
        pesan: pesanGalat(err, "Terjadi kesalahan saat menyimpan mapel."),
      });
    } finally {
      setMenyimpanMapel(false);
    }
  }
  const [foto, setFoto] = useState<string | null>(null);
  const [fotoBaru, setFotoBaru] = useState(false);
  const [kontak, setKontak] = useState({ wa: "", alamat: "" });
  const [pengajuanTerkirim, setPengajuanTerkirim] = useState(false);
  /* Sesi admin/pemilik di mode guru tidak mengajukan perubahan data
     ke dirinya sendiri — ia mengubah data langsung di mode Admin
     (perbaikan Bagian C2). */
  const [sebagaiAdmin, setSebagaiAdmin] = useState(false);

  useEffect(() => {
    setSebagaiAdmin(sesiPunyaHakAdmin());
  }, []);

  useEffect(() => {
    setFoto(profil.foto);
  }, [profil.foto]);

  useEffect(() => {
    setKontak(bacaKontakAkun());
  }, []);

  const pilihFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0];
    e.target.value = "";
    if (!berkas) return;
    try {
      const hasil = await perkecilFoto(berkas);
      // Satu-satunya jalur tulis foto: lib profil-akun menyimpan ke kunci
      // yang sama + menyiarkan perubahan ke semua permukaan akun.
      simpanFotoProfil(hasil);
      setFoto(hasil);
      setFotoBaru(true);
      mintaPopupHasil({
        sukses: true,
        judul: "Foto Profil Diperbarui",
        pesan: "Foto profil baru telah tersimpan dan tampil di semua halaman akun.",
      });
    } catch (err) {
      setFotoBaru(false);
      mintaPopupHasil({
        sukses: false,
        judul: "Foto Profil Gagal Diperbarui",
        pesan: pesanGalat(err, "Berkas yang dipilih bukan gambar yang dapat diproses."),
      });
    }
  };

  return (
    <main className="s-page s-page-sub">
      <SubHeader
        judul="Informasi Pribadi & Mapel"
        onKembali={() => router.back()}
      />

      <div className="s-content">
        <section className="s-profile-card s-profile-card-info">
          <div className="s-foto-bungkus">
            <button
              type="button"
              className="s-foto-btn"
              aria-label="Ganti foto profil"
              onClick={() => berkasRef.current?.click()}
            >
              {foto ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img className="s-foto" src={foto} alt={`Foto profil ${profil.nama}`} />
              ) : (
                <span className="s-foto s-foto-inisial" aria-hidden="true">
                  {profil.inisial}
                </span>
              )}
              <span className="s-foto-lencana">
                <CameraIcon />
              </span>
            </button>
            <input
              ref={berkasRef}
              type="file"
              accept="image/*"
              hidden
              onChange={pilihFoto}
            />
          </div>
          <div className="s-profile-text">
            <h1 className="s-profile-name">{profil.nama}</h1>
            <p className="s-profile-email">
              <IdBadgeIcon />
              <span>
                Email / ID Guru:
                <br />
                {profil.email}
              </span>
            </p>
            <BarisIdentitasGuru profil={profil} />
            {fotoBaru ? (
              <p className="s-sukses">Foto profil diperbarui.</p>
            ) : null}
          </div>
        </section>

        <div className="s-section-head">
          <h2 className="s-section-title">Data Pribadi</h2>
          <span className="s-section-note">Terverifikasi Admin</span>
        </div>

        <section className="s-menu-card">
          <div className="s-data-row">
            <span className="s-menu-box">
              <PersonIcon />
            </span>
            <div className="s-data-text">
              <p className="s-data-label">Nama Lengkap</p>
              <p className="s-data-value">{profil.nama}</p>
            </div>
          </div>

          {profil.jabatan && (
            <div className="s-data-row">
              <span className="s-menu-box">
                <CapSmallIcon />
              </span>
              <div className="s-data-text">
                <p className="s-data-label">
                  Jabatan
                  <span className="s-lock-pill">
                    <LockTinyIcon />
                    Diatur Admin
                  </span>
                </p>
                <p className="s-data-value">{profil.jabatan}</p>
                <p className="s-data-note">
                  Jabatan ditetapkan oleh Admin Sekolah.
                </p>
              </div>
            </div>
          )}

          <div className="s-data-row">
            <span className="s-menu-box">
              <MailIcon />
            </span>
            <div className="s-data-text">
              <p className="s-data-label">
                Email
                <span className="s-lock-pill">
                  <LockTinyIcon />
                  Diatur Admin
                </span>
              </p>
              <p className="s-data-value">{profil.email}</p>
              <p className="s-data-note">
                Email diatur dan dikelola oleh Admin Sekolah.
              </p>
            </div>
          </div>

          <div className="s-data-row">
            <span className="s-menu-box">
              <PhoneIcon />
            </span>
            <div className="s-data-text">
              <p className="s-data-label">Nomor WhatsApp / HP</p>
              <p className="s-data-value">{kontak.wa}</p>
            </div>
            <Link href="/pengaturan/kontak" className="s-ubah-link">
              <PencilIcon />
              Ubah
            </Link>
          </div>

          <div className="s-data-row">
            <span className="s-menu-box">
              <PinIcon />
            </span>
            <div className="s-data-text">
              <p className="s-data-label">Alamat</p>
              <p className="s-data-value">{kontak.alamat}</p>
            </div>
            <Link href="/pengaturan/kontak" className="s-ubah-link">
              <PencilIcon />
              Ubah
            </Link>
          </div>
        </section>

        <div className="s-section-head">
          <h2 className="s-section-title">Mata Pelajaran &amp; Unit Mengajar</h2>
        </div>

        {kartuMapel.length === 0 && (
          <p className="s-foot-note">
            Belum ada mata pelajaran yang diampu — tambahkan lewat
            formulir Mapel yang Diampu di bawah ini.
          </p>
        )}

        {kartuMapel.map((m) => (
          <section className="s-mapel-card" key={m.judul}>
            <div className="s-mapel-head">
              <span className="s-menu-box">
                <BookIcon />
              </span>
              <h3 className="s-mapel-title">{m.judul}</h3>
              {m.jp && (
                <span className="s-jp-pill">
                  <ClockIcon />
                  {m.jp}
                </span>
              )}
            </div>
            <p className="s-mapel-unit">{m.unit}</p>
            {m.kelas.length > 0 && (
              <div className="s-mapel-kelas">
                <span className="s-mapel-kelas-label">Kelas:</span>
                {m.kelas.map((k) => (
                  <span className="s-kelas-chip" key={k}>
                    {k}
                  </span>
                ))}
              </div>
            )}
          </section>
        ))}

        <div className="s-section-head">
          <h2 className="s-section-title">Mapel yang Diampu</h2>
        </div>

        <section className="s-mapel-form" aria-label="Formulir Mapel yang Diampu">
          <p className="s-mapel-form-note">
            Pilih mata pelajaran yang Anda ampu dari katalog sekolah.
            Perubahan tersimpan ke data yang sama dengan Admin Sekolah
            dan langsung tampil di profil Anda.
          </p>
          <div className="s-mapel-chip-baris">
            {drafTampil.length === 0 ? (
              <p className="s-mapel-form-note">
                Belum ada mapel yang dipilih.
              </p>
            ) : (
              drafTampil.map((x) => (
                <span className="s-mapel-chip" key={`${x.jenjang}-${x.mapel}`}>
                  <span>
                    {x.mapel}{" "}
                    <span className="s-mapel-chip-jenjang">{x.jenjang}</span>
                  </span>
                  <button
                    type="button"
                    className="s-mapel-chip-x"
                    aria-label={`Hapus mapel ${x.mapel} ${x.jenjang}`}
                    onClick={() => hapusDrafMapel(x.jenjang, x.mapel)}
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
          <div className="s-mapel-form-grid">
            <div className="s-mapel-form-field">
              <label className="s-mapel-form-label" htmlFor="s-pilih-jenjang-mapel">
                Jenjang
              </label>
              <select
                id="s-pilih-jenjang-mapel"
                className="s-mapel-select"
                value={pilihJenjang}
                onChange={(e) => {
                  setPilihJenjang(e.target.value as "SMP" | "SMA");
                  setPilihMapel("");
                }}
              >
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
              </select>
            </div>
            <div className="s-mapel-form-field">
              <label className="s-mapel-form-label" htmlFor="s-pilih-mapel">
                Mapel dari Katalog {pilihJenjang}
              </label>
              <select
                id="s-pilih-mapel"
                className="s-mapel-select"
                value={pilihMapel || katalogPilih[0] || ""}
                onChange={(e) => setPilihMapel(e.target.value)}
              >
                {katalogPilih.length === 0 ? (
                  <option value="">Katalog {pilihJenjang} masih kosong</option>
                ) : (
                  katalogPilih.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
          <button
            type="button"
            className="s-mapel-btn-tambah"
            onClick={tambahDrafMapel}
            disabled={katalogPilih.length === 0}
          >
            + Tambah Mapel
          </button>
          {pesanFormMapel && (
            <p className="s-mapel-form-pesan" role="alert">
              {pesanFormMapel}
            </p>
          )}
          <button
            type="button"
            className="s-mapel-btn-simpan"
            onClick={simpanDrafMapel}
            disabled={menyimpanMapel || drafMapel === null}
          >
            {menyimpanMapel ? "Menyimpan…" : "Simpan Mapel"}
          </button>
        </section>

        {sebagaiAdmin ? (
          <p className="s-foot-note">
            Anda masuk sebagai Admin Sekolah — perubahan data guru dapat
            langsung dilakukan lewat menu Data Guru di mode Admin, tanpa
            pengajuan.
          </p>
        ) : (
          <>
            <button
              type="button"
              className="s-btn-brown"
              onClick={() => {
                setPengajuanTerkirim(true);
                mintaPopupHasil({
                  sukses: true,
                  judul: "Pengajuan Terkirim",
                  pesan: "Pengajuan perubahan data terkirim — menunggu tinjauan Admin Sekolah.",
                });
              }}
            >
              <SendIcon />
              Ajukan Perubahan Data
            </button>
            {pengajuanTerkirim ? (
              <p className="s-sukses s-sukses-tengah" role="status">
                Pengajuan perubahan data terkirim — menunggu tinjauan Admin Sekolah.
              </p>
            ) : null}
            <p className="s-foot-note">
              Perubahan data akan ditinjau oleh Admin Sekolah YPP Iqomatur
              Risalah.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
