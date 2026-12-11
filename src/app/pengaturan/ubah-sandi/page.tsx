"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  EyeIcon,
  SubHeader,
} from "../../../components/PengaturanBersama";
import {
  akunUntukAksiKeamanan,
  sesiPunyaHakAdmin,
} from "../../../lib/dummy";
import {
  ubahSandiServer,
  verifikasiSandiServer,
} from "../../../lib/auth-klien";
import { KUNCI_PENGAJUAN_SANDI } from "../../../lib/pengaturan";
import {
  dorongPengajuanSandi,
  pastikanSinkronPengajuanSandi,
} from "../../../lib/admin-lain";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import { kirimNotif } from "../../../lib/notifikasi";

function ShieldCheckIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2 5 5.8v5.4c0 4.5 3 7.6 7 9.3 4-1.7 7-4.8 7-9.3V5.8L12 3.2Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 3.5h11.5L20.5 7.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19.5v-14A1.5 1.5 0 0 1 5 3.5Z" />
      <path d="M7.5 3.5V9h8.5V3.5" />
      <rect x="7.5" y="13.5" width="9" height="7.5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function FieldSandi({
  id,
  label,
  nilai,
  onUbah,
  placeholder,
}: {
  id: string;
  label: string;
  nilai: string;
  onUbah: (v: string) => void;
  placeholder: string;
}) {
  const [tampil, setTampil] = useState(false);
  return (
    <>
      <label className="s-field-label" htmlFor={id}>
        {label}
      </label>
      <div className="s-field">
        <input
          id={id}
          type={tampil ? "text" : "password"}
          value={nilai}
          onChange={(e) => onUbah(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
        />
        <button
          type="button"
          className="s-eye-btn"
          aria-label={tampil ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          onClick={() => setTampil((v) => !v)}
        >
          <EyeIcon terbuka={tampil} />
        </button>
      </div>
    </>
  );
}

const LABEL_KEKUATAN = ["Belum diisi", "Lemah", "Sedang", "Kuat", "Sangat Kuat"];

export default function UbahSandiPage() {
  const router = useRouter();
  const [sandiLama, setSandiLama] = useState("");
  const [sandiBaru, setSandiBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [error, setError] = useState("");
  const [terkirim, setTerkirim] = useState(false);
  /* Sesi admin/pemilik yang sedang singgah di mode guru (punya hak
     switch mode): ubah sandi berlaku LANGSUNG seperti di sisi admin
     — tanpa antrean ACC (perbaikan Bagian C2). Guru murni tetap
     lewat alur pengajuan. */
  const [sebagaiAdmin, setSebagaiAdmin] = useState(false);
  const [tersimpanLangsung, setTersimpanLangsung] = useState(false);

  useEffect(() => {
    const admin = sesiPunyaHakAdmin();
    setSebagaiAdmin(admin);
    if (admin) return;
    // Migrasi Tahap A: pengajuan sandi server-first — picu tarikan
    // agar status "terkirim" mengikuti keadaan server juga.
    pastikanSinkronPengajuanSandi();
    try {
      if (window.localStorage.getItem(KUNCI_PENGAJUAN_SANDI)) {
        setTerkirim(true);
      }
    } catch {
      /* abaikan */
    }
  }, []);

  const syaratPanjang = sandiBaru.length >= 8;
  const syaratKombinasi = /[A-Za-z]/.test(sandiBaru) && /\d/.test(sandiBaru);

  const skor = useMemo(() => {
    if (!sandiBaru) return 0;
    let s = 0;
    if (sandiBaru.length >= 8) s += 1;
    if (/[A-Za-z]/.test(sandiBaru) && /\d/.test(sandiBaru)) s += 1;
    if (/[a-z]/.test(sandiBaru) && /[A-Z]/.test(sandiBaru)) s += 1;
    if (/[^A-Za-z0-9]/.test(sandiBaru)) s += 1;
    return Math.max(1, s);
  }, [sandiBaru]);

  const ajukan = async () => {
    const gagal = (pesan: string) => {
      setError(pesan);
      mintaPopupHasil({
        sukses: false,
        judul: sebagaiAdmin
          ? "Kata Sandi Gagal Diubah"
          : "Pengajuan Ubah Sandi Gagal",
        pesan,
      });
    };
    if (!syaratPanjang || !syaratKombinasi) {
      gagal("Kata sandi baru belum memenuhi syarat (minimal 8 karakter, kombinasi huruf dan angka).");
      return;
    }
    if (konfirmasi !== sandiBaru) {
      gagal("Konfirmasi kata sandi baru tidak sama.");
      return;
    }
    /* Verifikasi sandi lama kini di SERVER (Tahap B): hash akun di
       Turso yang menilai, termasuk pengakuan pasangan dua-wajah. */
    if (sebagaiAdmin) {
      /* Berlaku langsung lewat endpoint ubah sandi server — sesi
         perangkat lain akun ini ikut dicabut server. */
      const hasil = await ubahSandiServer(sandiLama, sandiBaru);
      if (!hasil.ok) {
        gagal(hasil.pesan ?? "Kata sandi saat ini salah.");
        return;
      }
      setError("");
      const akun = akunUntukAksiKeamanan();
      setTersimpanLangsung(true);
      mintaPopupHasil({
        sukses: true,
        judul: "Kata Sandi Diubah",
        pesan: `Kata sandi akun ${akun.email} berhasil diubah dan langsung berlaku pada masuk berikutnya.`,
      });
      return;
    }
    const verif = await verifikasiSandiServer(sandiLama);
    if (!verif.ok) {
      gagal(verif.pesan ?? "Kata sandi saat ini salah.");
      return;
    }
    setError("");
    try {
      /* Record pengajuan membawa identitas pengaju + sandi usulan:
         antrean admin menampilkan guru yang benar (termasuk guru
         dataset, bukan selalu akun dummy) dan ACC admin menerapkan
         sandi usulan ini sebagai sandi efektif akun pengaju. */
      const akun = akunUntukAksiKeamanan();
      window.localStorage.setItem(
        KUNCI_PENGAJUAN_SANDI,
        JSON.stringify({
          diajukanPada: new Date().toISOString(),
          email: akun.email,
          nama: akun.nama,
          sandiBaru,
        })
      );
      // Migrasi Tahap A: dorong pengajuan ke server agar antrean
      // Admin Sekolah di perangkat lain melihatnya.
      dorongPengajuanSandi();
      kirimNotif(
        { tipe: "peran", peran: "admin" },
        "sandi",
        `Pengajuan ubah kata sandi — ${akun.nama}`,
        `${akun.email} mengajukan kata sandi baru dan menunggu persetujuan Admin Sekolah.`,
        { tautan: "/admin/pengajuan-sandi", kunciEntitas: `pengajuan-sandi:${akun.email.trim().toLowerCase()}`, peristiwa: "pengajuan-sandi" }
      );
    } catch {
      /* abaikan */
    }
    setTerkirim(true);
    mintaPopupHasil({
      sukses: true,
      judul: "Pengajuan Terkirim",
      pesan: "Pengajuan ubah kata sandi terkirim — menunggu persetujuan Admin Sekolah.",
    });
  };

  return (
    <main className="s-page s-page-sub">
      <SubHeader
        judul="Ubah Kata Sandi"
        onKembali={() => router.back()}
        kanan={
          <span className="s-header-shield">
            <ShieldCheckIcon />
          </span>
        }
      />

      <div className="s-content">
        <section className="s-card s-info-card">
          <span className="s-menu-box s-menu-box-besar" aria-hidden="true">
            <ShieldCheckIcon />
          </span>
          <div className="s-data-text">
            <h2 className="s-info-title">Keamanan Akun Guru</h2>
            <p className="s-info-text">
              Perbarui kata sandi Anda secara berkala untuk melindungi data
              presensi dan slip gaji YPP Iqomatur Risalah.
            </p>
            <p className="s-info-note">
              {sebagaiAdmin
                ? "Catatan: Anda masuk sebagai Admin Sekolah — kata sandi baru langsung aktif tanpa persetujuan, sama seperti ubah sandi di mode Admin."
                : "Catatan: Pengajuan kata sandi baru harus di-ACC oleh Admin Sekolah sebelum aktif."}
            </p>
          </div>
        </section>

        {tersimpanLangsung ? (
          <section className="s-card s-status-card" role="status">
            <span className="s-status-pill-besar">
              Kata Sandi Berhasil Diubah
            </span>
            <p className="s-info-text">
              Kata sandi baru Anda sudah aktif dan langsung berlaku —
              gunakan kata sandi baru saat masuk berikutnya.
            </p>
          </section>
        ) : terkirim ? (
          <section className="s-card s-status-card" role="status">
            <span className="s-status-pill-besar">
              Pengajuan Terkirim · Menunggu ACC Admin
            </span>
            <p className="s-info-text">
              Pengajuan kata sandi baru Anda sudah terkirim. Kata sandi baru
              akan aktif setelah di-ACC oleh Admin Sekolah; sampai saat itu
              gunakan kata sandi lama Anda untuk masuk.
            </p>
          </section>
        ) : (
          <>
            <section className="s-form-card">
              <FieldSandi
                id="s-sandi-lama"
                label="Kata Sandi Saat Ini"
                nilai={sandiLama}
                onUbah={(v) => {
                  setSandiLama(v);
                  setError("");
                }}
                placeholder="Masukkan kata sandi saat ini"
              />

              <div className="s-field-group">
                <FieldSandi
                  id="s-sandi-baru"
                  label="Kata Sandi Baru"
                  nilai={sandiBaru}
                  onUbah={(v) => {
                    setSandiBaru(v);
                    setError("");
                  }}
                  placeholder="Masukkan kata sandi baru"
                />
              </div>

              <div className="s-kekuatan-head">
                <span>Kekuatan Kata Sandi</span>
                <span className="s-kekuatan-label">
                  {LABEL_KEKUATAN[skor]}
                </span>
              </div>
              <div className="s-kekuatan-bar" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`s-kekuatan-seg${i < skor ? " s-kekuatan-isi" : ""}`}
                  />
                ))}
              </div>

              <div className="s-syarat-box">
                <p className={`s-syarat${syaratPanjang ? " s-syarat-ok" : ""}`}>
                  <span className="s-syarat-ikon">
                    {syaratPanjang ? <CheckIcon /> : null}
                  </span>
                  Minimal 8 karakter
                </p>
                <p className={`s-syarat${syaratKombinasi ? " s-syarat-ok" : ""}`}>
                  <span className="s-syarat-ikon">
                    {syaratKombinasi ? <CheckIcon /> : null}
                  </span>
                  Kombinasi huruf &amp; angka
                </p>
              </div>

              <div className="s-field-group">
                <FieldSandi
                  id="s-sandi-konfirmasi"
                  label="Konfirmasi Kata Sandi Baru"
                  nilai={konfirmasi}
                  onUbah={(v) => {
                    setKonfirmasi(v);
                    setError("");
                  }}
                  placeholder="Ulangi kata sandi baru"
                />
              </div>

              {error ? (
                <p className="form-error" role="alert">
                  {error}
                </p>
              ) : null}
            </section>

            <div className="s-aksi-bawah">
              <button type="button" className="s-btn-green" onClick={() => void ajukan()}>
                <SaveIcon />
                {sebagaiAdmin
                  ? "Simpan Kata Sandi Baru"
                  : "Ajukan Perubahan Kata Sandi"}
              </button>
              <button
                type="button"
                className="s-btn-outline"
                onClick={() => router.back()}
              >
                Batal
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
