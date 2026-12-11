"use client";
import { namaTampil, urutAbjadNama } from "../../../lib/nama-gelar";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import "./kelola.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import AvatarGuru from "../../../components/AvatarGuru";
import { dataSudahDikosongkan } from "../../../lib/data-dikosongkan";
import { bacaSnapshotAkunServer } from "../../../lib/akun-server";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import {
  EVENT_SINKRON_SERVER,
  dorongKeServer,
  tarikDariServerSekali,
} from "../../../lib/sinkron-server";
import {
  AKUN_ADMIN,
  AKUN_ADMIN_BIASA,
  AKUN_DUMMY,
  akunDariDatasetGuru,
} from "../../../lib/dummy";
import {
  buatPenggunaServer,
  cabutPenggunaServer,
} from "../../../lib/auth-klien";

/** Sandi sementara akun admin baru (10 karakter tak ambigu). */
function buatSandiSementaraAdmin(): string {
  const abjad = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let hasil = "";
  try {
    const buf = new Uint32Array(10);
    window.crypto.getRandomValues(buf);
    for (let i = 0; i < 10; i++) hasil += abjad[buf[i] % abjad.length];
  } catch {
    for (let i = 0; i < 10; i++) {
      hasil += abjad[Math.floor(Math.random() * abjad.length)];
    }
  }
  return hasil;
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

function PlusIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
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

/* ---------- Data ---------- */

interface AkunAdmin {
  nama: string;
  email: string;
  peran: "pemilik" | "admin";
}

interface SesiAkun {
  email: string;
  peran: string;
  nama: string;
}

const KUNCI_DAFTAR = "presensi-v2:admin-daftar";
const KUNCI_SESI = "presensi-v2:akun-aktif";

const DAFTAR_BENIH: AkunAdmin[] = [
  { nama: "Admin Utama", email: "admin@ypp.sch.id", peran: "pemilik" },
  { nama: "Staf Admin", email: "staf@ypp.sch.id", peran: "admin" },
];

/* Migrasi Tahap A: daftar admin server-first (domain "admin",
   tabel admin_akun). Item domain membawa id = email huruf kecil;
   cermin lokal tetap daftar AkunAdmin tanpa id seperti sebelumnya.
   bacaLokal untuk migrasi perdana memakai isi MENTAH tersimpan —
   daftar benih contoh tidak pernah diunggah. */
function mentahDaftar(): AkunAdmin[] {
  try {
    const mentah = window.localStorage.getItem(KUNCI_DAFTAR);
    if (mentah === null) return [];
    const data = JSON.parse(mentah) as unknown;
    return Array.isArray(data) ? (data as AkunAdmin[]) : [];
  } catch {
    return [];
  }
}

const daftarKeItems = (daftar: AkunAdmin[]): unknown[] =>
  daftar.map((a) => ({ ...a, id: a.email.trim().toLowerCase() }));

function tulisCerminDaftar(items: unknown[]) {
  const daftar = (items as (AkunAdmin & { id?: string })[]).map((it) => ({
    nama: it.nama,
    email: it.email,
    peran: it.peran,
  }));
  try {
    window.localStorage.setItem(KUNCI_DAFTAR, JSON.stringify(daftar));
  } catch {
    /* abaikan */
  }
}

function pastikanSinkronDaftarAdmin() {
  tarikDariServerSekali("admin", {
    bacaLokal: () => daftarKeItems(mentahDaftar()),
    tulisCermin: (items) => tulisCerminDaftar(items),
  });
}

function bacaDaftar(): AkunAdmin[] {
  pastikanSinkronDaftarAdmin();
  // Penanda dikosongkan (Reset Total): daftar contoh tidak bangkit
  // lagi bila kunci belum pernah ditulis di perangkat ini. (Reset
  // Total sendiri mempertahankan kunci daftar admin yang tersimpan.)
  const kosongAtauBenih = (): AkunAdmin[] =>
    dataSudahDikosongkan() ? [] : DAFTAR_BENIH;
  try {
    const mentah = window.localStorage.getItem(KUNCI_DAFTAR);
    if (mentah === null) return kosongAtauBenih();
    const data = JSON.parse(mentah) as unknown;
    return Array.isArray(data) ? (data as AkunAdmin[]) : kosongAtauBenih();
  } catch {
    return kosongAtauBenih();
  }
}

function simpanDaftar(daftar: AkunAdmin[]) {
  try {
    window.localStorage.setItem(KUNCI_DAFTAR, JSON.stringify(daftar));
  } catch {
    /* abaikan */
  }
  dorongKeServer("admin", daftarKeItems(daftar));
}

function bacaSesi(): SesiAkun | null {
  /* Identitas+peran dari snapshot sesi SERVER; kunci lama hanya
     cadangan. Admin baru dari server tidak bergantung daftar lokal. */
  const snap = bacaSnapshotAkunServer();
  if (snap) return { email: snap.email, peran: snap.peran, nama: snap.nama };
  try {
    const mentah = window.localStorage.getItem(KUNCI_SESI);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<SesiAkun>;
    if (typeof data.email === "string" && typeof data.peran === "string") {
      return { email: data.email, peran: data.peran, nama: data.nama ?? "" };
    }
    return null;
  } catch {
    return null;
  }
}

function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "?";
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return (kata[0][0] + kata[1][0]).toUpperCase();
}

/* ---------- Halaman ---------- */

export default function KelolaAdminPage() {
  const router = useRouter();
  const [daftar, setDaftar] = useState<AkunAdmin[]>(DAFTAR_BENIH);
  const [sesi, setSesi] = useState<SesiAkun | null>(null);
  const [siap, setSiap] = useState(false);

  const [modalTambah, setModalTambah] = useState(false);
  const [namaBaru, setNamaBaru] = useState("");
  const [emailBaru, setEmailBaru] = useState("");
  const [errorTambah, setErrorTambah] = useState("");

  const [targetCabut, setTargetCabut] = useState<AkunAdmin | null>(null);

  useEffect(() => {
    setDaftar(bacaDaftar());
    setSesi(bacaSesi());
    setSiap(true);
    // Hasil tarikan server mengganti cermin — baca ulang daftar.
    const padaSinkron = (e: Event) => {
      const detail = (e as CustomEvent<{ domain?: string }>).detail;
      if (detail?.domain === "admin") setDaftar(bacaDaftar());
    };
    window.addEventListener(EVENT_SINKRON_SERVER, padaSinkron);
    return () => window.removeEventListener(EVENT_SINKRON_SERVER, padaSinkron);
  }, []);

  /* Modal tambah/cabut admin: tutup dengan tombol Escape. */
  useEffect(() => {
    if (!modalTambah && !targetCabut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setModalTambah(false);
      setTargetCabut(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalTambah, targetCabut]);

  /* Hanya pemilik yang mengelola admin (ditegakkan juga server).
     Tanpa snapshot sesi, tidak ada hak kelola — halaman terproteksi
     selalu punya snapshot dari GerbangRute. */
  const hakKelola = sesi?.peran === "pemilik";
  const emailSesi = sesi?.email.toLowerCase() ?? null;

  async function tambahAdmin() {
    const nama = namaBaru.trim();
    const email = emailBaru.trim().toLowerCase();
    const gagal = (pesan: string) => {
      setErrorTambah(pesan);
      mintaPopupHasil({ sukses: false, judul: "Admin Gagal Ditambahkan", pesan });
    };
    if (!nama || !email) {
      gagal("Nama dan email wajib diisi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      gagal("Format email tidak valid.");
      return;
    }
    if (daftar.some((a) => a.email.toLowerCase() === email)) {
      gagal("Email ini sudah terdaftar sebagai admin.");
      return;
    }
    /* TAHAP B: peran admin ditegakkan SERVER dari tabel pengguna.
       Akun yang sudah dikenal server (akun bawaan / guru dataset)
       cukup diperbarui perannya. Akun yang benar-benar baru dibuat
       di server dengan sandi sementara yang ditampilkan SEKALI di
       popup hasil — tanpa ini akun baru tidak akan pernah bisa
       masuk (dulu daftar ini hanya catatan tampilan). */
    const dikenal =
      email === AKUN_ADMIN.email ||
      email === AKUN_ADMIN_BIASA.email ||
      email === AKUN_DUMMY.email ||
      akunDariDatasetGuru().some((a) => a.emailAsli.toLowerCase() === email);
    const sandiSementara = dikenal ? undefined : buatSandiSementaraAdmin();
    const hasilServer = await buatPenggunaServer({
      email,
      nama,
      peran: "admin",
      sandi: sandiSementara,
    });
    if (!hasilServer.ok) {
      gagal(hasilServer.pesan ?? "Penyimpanan ke server gagal.");
      return;
    }
    const daftarBaru: AkunAdmin[] = [...daftar, { nama, email, peran: "admin" }];
    simpanDaftar(daftarBaru);
    setDaftar(daftarBaru);
    setModalTambah(false);
    setNamaBaru("");
    setEmailBaru("");
    setErrorTambah("");
    mintaPopupHasil({
      sukses: true,
      judul: "Admin Ditambahkan",
      pesan: sandiSementara
        ? `${nama} (${email}) kini terdaftar sebagai admin. Kata sandi sementara akun baru ini: ${sandiSementara} — sampaikan ke yang bersangkutan dan minta segera diganti setelah masuk. Sandi ini hanya tampil sekali.`
        : `${nama} (${email}) kini terdaftar sebagai admin.`,
    });
  }

  async function cabutAdmin() {
    if (!targetCabut) return;
    const namaCabut = targetCabut.nama;
    const emailCabut = targetCabut.email;
    /* Server dulu: peran diturunkan / akun admin-murni dinonaktifkan
       + sesinya dicabut; daftar tampilan mengikuti sesudahnya. */
    const hasilServer = await cabutPenggunaServer(emailCabut);
    if (!hasilServer.ok) {
      mintaPopupHasil({
        sukses: false,
        judul: "Pencabutan Gagal",
        pesan: hasilServer.pesan ?? "Server menolak pencabutan ini.",
      });
      return;
    }
    const daftarBaru = daftar.filter(
      (a) => a.email.toLowerCase() !== targetCabut.email.toLowerCase()
    );
    simpanDaftar(daftarBaru);
    setDaftar(daftarBaru);
    setTargetCabut(null);
    mintaPopupHasil({
      sukses: true,
      judul: "Akses Admin Dicabut",
      pesan: `Akses admin ${namaCabut} (${emailCabut}) telah dicabut.`,
    });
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
            <h1>Kelola Admin</h1>
            <div className="l-sub">Daftar akun admin panel ini</div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        {hakKelola && (
          <button
            type="button"
            className="a-btn a-btn-hijau a-btn-penuh ka-tambah"
            onClick={() => {
              setErrorTambah("");
              setModalTambah(true);
            }}
          >
            <PlusIcon />
            Tambah Admin
          </button>
        )}

        <div className="ka-daftar">
          {urutAbjadNama(daftar, (a) => a.nama).map((a) => {
            const akunSendiri =
              emailSesi !== null && a.email.toLowerCase() === emailSesi;
            const bisaCabut =
              hakKelola && a.peran !== "pemilik" && !akunSendiri;
            return (
              <section key={a.email} className="a-card ka-baris">
                <AvatarGuru
                  email={a.email}
                  inisial={inisial(a.nama)}
                  nama={a.nama}
                  kelas={"a-avatar" + (a.peran === "pemilik" ? " a-avatar-peach" : "")}
                />
                <span className="ka-teks">
                  <span className="ka-nama" style={{ display: "block" }}>
                    {namaTampil(a.nama)}
                  </span>
                  <span className="ka-email" style={{ display: "block" }}>
                    {a.email}
                  </span>
                </span>
                <span className="ka-kanan">
                  {a.peran === "pemilik" ? (
                    <span className="a-pill ka-pill-emas">Pemilik</span>
                  ) : (
                    <span className="a-pill a-pill-mint">Admin</span>
                  )}
                  {bisaCabut && (
                    <button
                      type="button"
                      className="a-btn a-btn-outline-merah ka-cabut"
                      onClick={() => setTargetCabut(a)}
                    >
                      Cabut Admin
                    </button>
                  )}
                </span>
              </section>
            );
          })}
        </div>

        {siap && daftar.length === 0 && (
          <p className="a-kosong">Belum ada akun admin terdaftar.</p>
        )}
      </div>

      <AdminNav aktif="pengaturan" />

      {modalTambah && (
        <div className="a-modal-latar" onClick={() => setModalTambah(false)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Tambah admin"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setModalTambah(false)}>
              <CloseIcon />
            </button>
            <h2>Tambah Admin</h2>
            <p className="a-modal-sub">
              Akun baru akan dapat masuk ke panel Admin Sekolah sebagai admin.
            </p>
            <label className="a-label" htmlFor="ka-nama">
              Nama
            </label>
            <input
              id="ka-nama"
              type="text"
              className="a-input"
              placeholder="Nama admin baru"
              value={namaBaru}
              onChange={(e) => setNamaBaru(e.target.value)}
            />
            <label className="a-label" htmlFor="ka-email">
              Email
            </label>
            <input
              id="ka-email"
              type="email"
              className="a-input"
              placeholder="nama@ypp.sch.id"
              value={emailBaru}
              onChange={(e) => setEmailBaru(e.target.value)}
            />
            {errorTambah && (
              <div className="a-error" style={{ marginTop: 14 }} role="alert">
                {errorTambah}
              </div>
            )}
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-hijau a-btn-penuh"
                onClick={() => void tambahAdmin()}
              >
                Simpan Admin
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setModalTambah(false)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {targetCabut && (
        <div className="a-modal-latar" onClick={() => setTargetCabut(null)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi cabut admin"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="a-modal-x" aria-label="Tutup" onClick={() => setTargetCabut(null)}>
              <CloseIcon />
            </button>
            <h2>Cabut Admin?</h2>
            <p className="a-modal-sub">
              {namaTampil(targetCabut.nama)} ({targetCabut.email}) tidak lagi dapat masuk
              sebagai admin setelah aksesnya dicabut.
            </p>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-merah a-btn-penuh"
                onClick={() => void cabutAdmin()}
              >
                Ya, Cabut Admin
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setTargetCabut(null)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
