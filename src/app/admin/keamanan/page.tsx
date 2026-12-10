"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import "./keamanan.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import RiwayatLogin from "../../../components/RiwayatLogin";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import {
  bacaSemuaRiwayatLogin,
  type RiwayatPerAkun,
} from "../../../lib/riwayat-login";
import {
  akunEfektif,
  cariAkun,
  simpanKredensialUbah,
  type AkunDummy,
} from "../../../lib/dummy";
import {
  KUNCI_SANDI_ADMIN_DIUBAH,
  bangunAntrean,
  bacaRiwayatKeamanan,
  formatWaktuIso,
  type EntriRiwayat,
} from "../../../lib/keamanan";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7.5" cy="16.5" r="4" />
      <path d="M10.8 13.2 20.5 3.5" />
      <path d="m16 8 3 3" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

/* ---------- Halaman ---------- */

export default function KeamananAdminPage() {
  const router = useRouter();
  /** Jumlah antrean pengajuan sandi — untuk kartu tautan ke halaman
      khususnya (antrean itu sendiri kini diproses di sana). */
  const [jumlahAntrean, setJumlahAntrean] = useState(0);
  const [riwayat, setRiwayat] = useState<EntriRiwayat[]>([]);
  const [riwayatLogin, setRiwayatLogin] = useState<RiwayatPerAkun[]>([]);
  const [muat, setMuat] = useState(true);

  // Akun sesi yang sedang masuk (kredensial efektif, sesudah override).
  const [akunSaya, setAkunSaya] = useState<AkunDummy | null>(null);

  // Form ganti email saya
  const [emailBaru, setEmailBaru] = useState("");
  const [sandiUntukEmail, setSandiUntukEmail] = useState("");
  const [errorEmail, setErrorEmail] = useState("");
  const [suksesEmail, setSuksesEmail] = useState("");

  // Form kata sandi saya
  const [sandiLama, setSandiLama] = useState("");
  const [sandiBaru, setSandiBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [errorSandi, setErrorSandi] = useState("");
  const [suksesSandi, setSuksesSandi] = useState("");

  useEffect(() => {
    setJumlahAntrean(bangunAntrean().length);
    setRiwayat(bacaRiwayatKeamanan());
    setRiwayatLogin(bacaSemuaRiwayatLogin());
    setAkunSaya(akunDariSesi() ?? null);
    setMuat(false);
  }, []);

  /** Akun efektif milik sesi yang sedang masuk (bawaan: akun pemilik). */
  function akunDariSesi(): AkunDummy | undefined {
    try {
      const mentah = window.localStorage.getItem("presensi-v2:akun-aktif");
      if (mentah) {
        const sesi = JSON.parse(mentah) as { email?: string; peran?: string };
        if (sesi.email) {
          const viaEmail = cariAkun(sesi.email);
          if (viaEmail) return viaEmail;
        }
        if (sesi.peran) {
          const viaPeran = akunEfektif().find((a) => a.peran === sesi.peran);
          if (viaPeran) return viaPeran;
        }
      }
    } catch {
      /* abaikan */
    }
    return akunEfektif().find((a) => a.peran === "pemilik");
  }

  function ubahEmailSaya() {
    const akun = akunSaya ?? akunDariSesi();
    if (!akun) return;
    const baru = emailBaru.trim().toLowerCase();
    const gagalEmail = (pesan: string) => {
      setErrorEmail(pesan);
      setSuksesEmail("");
      mintaPopupHasil({ sukses: false, judul: "Email Gagal Diubah", pesan });
    };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(baru)) {
      gagalEmail("Masukkan alamat email baru yang valid.");
      return;
    }
    if (sandiUntukEmail !== akun.kataSandi) {
      gagalEmail("Kata sandi saat ini salah.");
      return;
    }
    if (baru === akun.email.toLowerCase()) {
      gagalEmail("Email baru sama dengan email yang sekarang dipakai.");
      return;
    }
    const terpakai = akunEfektif().find(
      (a) => a.emailAsli !== akun.emailAsli && a.email.toLowerCase() === baru,
    );
    if (terpakai) {
      gagalEmail("Email itu sudah dipakai akun lain.");
      return;
    }
    simpanKredensialUbah(akun.emailAsli, { emailBaru: baru });
    // Sesi yang sedang berjalan ikut memakai email baru.
    try {
      const mentah = window.localStorage.getItem("presensi-v2:akun-aktif");
      if (mentah) {
        const sesi = JSON.parse(mentah) as Record<string, unknown>;
        sesi.email = baru;
        window.localStorage.setItem(
          "presensi-v2:akun-aktif",
          JSON.stringify(sesi),
        );
      }
    } catch {
      /* abaikan */
    }
    setAkunSaya(cariAkun(baru) ?? { ...akun, email: baru });
    setErrorEmail("");
    setSuksesEmail("Email berubah. Gunakan email baru saat masuk berikutnya.");
    setEmailBaru("");
    setSandiUntukEmail("");
    mintaPopupHasil({
      sukses: true,
      judul: "Email Berhasil Diubah",
      pesan: "Email berubah. Gunakan email baru saat masuk berikutnya.",
    });
  }

  function ubahSandiSaya() {
    const akun = akunSaya ?? akunDariSesi();
    const gagalSandi = (pesan: string) => {
      setErrorSandi(pesan);
      setSuksesSandi("");
      mintaPopupHasil({ sukses: false, judul: "Kata Sandi Gagal Diubah", pesan });
    };
    if (!akun || sandiLama !== akun.kataSandi) {
      gagalSandi("Kata sandi lama salah.");
      return;
    }
    if (sandiBaru.length < 8) {
      gagalSandi("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (sandiBaru === sandiLama) {
      gagalSandi("Kata sandi baru harus berbeda dari kata sandi lama.");
      return;
    }
    if (konfirmasi !== sandiBaru) {
      gagalSandi("Konfirmasi kata sandi baru tidak sama.");
      return;
    }
    // Override sandi: langsung berlaku pada login berikutnya.
    simpanKredensialUbah(akun.emailAsli, { sandiBaru });
    try {
      window.localStorage.setItem(
        KUNCI_SANDI_ADMIN_DIUBAH,
        JSON.stringify({ pada: new Date().toISOString() }),
      );
    } catch {
      /* abaikan */
    }
    setAkunSaya({ ...akun, kataSandi: sandiBaru });
    setErrorSandi("");
    setSuksesSandi("Kata sandi Anda berhasil diubah.");
    setSandiLama("");
    setSandiBaru("");
    setKonfirmasi("");
    mintaPopupHasil({
      sukses: true,
      judul: "Kata Sandi Diubah",
      pesan: "Kata sandi Anda berhasil diubah dan berlaku pada masuk berikutnya.",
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
            onClick={() => router.push("/admin/pengaturan")}
          >
            <ArrowLeftIcon />
          </button>
          <div>
            <h1>Akun &amp; Keamanan</h1>
            <div className="l-sub">Riwayat keputusan, riwayat masuk &amp; keamanan akun admin</div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <div className="a-judul-seksi" style={{ marginTop: 6 }}>
          <span>Pengajuan Kata Sandi</span>
        </div>

        <Link href="/admin/pengajuan-sandi" className="a-card k-tautan-antrean">
          <span className="k-tautan-ikon">
            <KeyIcon />
          </span>
          <span className="k-tautan-teks">
            <span className="k-tautan-judul">Pengajuan Kata Sandi</span>
            <span className="k-tautan-sub">
              {muat
                ? "Memuat antrean…"
                : jumlahAntrean > 0
                  ? `${jumlahAntrean} menunggu — reset, lupa & ubah kata sandi guru`
                  : "Tidak ada yang menunggu — reset, lupa & ubah kata sandi guru"}
            </span>
          </span>
          <span className="k-tautan-aksi">Buka halaman antrean</span>
          <span className="k-tautan-panah">
            <ChevronIcon />
          </span>
        </Link>

        <div className="a-judul-seksi">
          <span>Riwayat Keputusan</span>
        </div>

        <section className="a-card">
          {riwayat.length === 0 ? (
            <p className="a-kosong" style={{ padding: "10px 0" }}>
              Belum ada keputusan pengajuan kata sandi.
            </p>
          ) : (
            riwayat.map((r, i) => (
              <div className="k-riwayat-baris" key={`${r.pada}-${i}`}>
                <div className="k-riwayat-teks">
                  <div className="k-riwayat-item">{r.item}</div>
                  <div className="k-riwayat-waktu">{formatWaktuIso(r.pada)}</div>
                </div>
                <span
                  className={
                    "a-pill " + (r.keputusan === "Di-ACC" ? "a-pill-mint" : "a-pill-pink")
                  }
                >
                  {r.keputusan}
                </span>
              </div>
            ))
          )}
        </section>

        <div className="a-judul-seksi">
          <span>Riwayat Login</span>
          <span className="a-kanan">maks. 5 per akun · 60 hari</span>
        </div>

        {riwayatLogin.length === 0 ? (
          <section className="a-card">
            <p className="a-kosong" style={{ padding: "10px 0" }}>
              Belum ada riwayat login tercatat pada perangkat ini.
            </p>
          </section>
        ) : (
          riwayatLogin.map((akun) => (
            <section className="a-card" key={akun.email} style={{ marginBottom: 14 }}>
              <div className="l-pengajuan-kepala" style={{ marginBottom: 4 }}>
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <div className="l-pengajuan-judul">{akun.nama}</div>
                  <div className="l-pengajuan-guru">{akun.email}</div>
                </div>
                <span className="a-pill a-pill-mint">
                  {akun.peran === "guru"
                    ? "Guru"
                    : akun.peran === "pemilik"
                      ? "Pemilik"
                      : "Admin"}
                </span>
              </div>
              <RiwayatLogin entri={akun.entri} />
            </section>
          ))
        )}

        <p className="l-catatan">
          Catatan tahap frontend: riwayat login tersimpan di peramban
          ini (per akun, 60 hari) dan alamat IP dibaca dari server saat
          masuk. Lokasi pada riwayat hanya tercatat bila izin lokasi
          sudah diberikan di perangkat yang dipakai masuk; tanpa izin,
          catatan tampil tanpa lokasi. Status Aktif/Tidak Aktif pada
          tiap catatan menilai sesi pada perangkat/peramban ini — hanya
          sesi yang sedang dipakai di sini yang berstatus Aktif. Batas
          satu perangkat saat ini ditegakkan antar tab/jendela pada
          peramban yang sama; penegakan & riwayat lintas perangkat
          fisik aktif penuh pada tahap backend.
        </p>

        <div className="a-judul-seksi">
          <span>Akun Saya</span>
        </div>

        <section className="a-card">
          <p className="l-catatan" style={{ marginTop: 0 }}>
            Email akun yang sedang masuk:{" "}
            <strong>{akunSaya?.email ?? "—"}</strong>
          </p>
          {akunSaya?.peran === "pemilik" && (
            <>
              <label className="a-label" htmlFor="k-email-baru">
                Email Baru
              </label>
              <input
                id="k-email-baru"
                type="email"
                className="a-input"
                autoComplete="email"
                placeholder="Contoh: nama@ypp.sch.id"
                value={emailBaru}
                onChange={(e) => {
                  setEmailBaru(e.target.value);
                  setErrorEmail("");
                }}
              />
              <label className="a-label" htmlFor="k-sandi-untuk-email">
                Kata Sandi Saat Ini
              </label>
              <input
                id="k-sandi-untuk-email"
                type="password"
                className="a-input"
                autoComplete="current-password"
                placeholder="Masukkan kata sandi saat ini"
                value={sandiUntukEmail}
                onChange={(e) => {
                  setSandiUntukEmail(e.target.value);
                  setErrorEmail("");
                }}
              />

              {errorEmail && (
                <div className="a-error l-jarak-atas" role="alert">
                  {errorEmail}
                </div>
              )}
              {suksesEmail && (
                <div className="a-sukses l-jarak-atas" role="status">
                  {suksesEmail}
                </div>
              )}

              <button
                type="button"
                className="a-btn a-btn-hijau a-btn-penuh l-jarak-atas"
                onClick={ubahEmailSaya}
              >
                Simpan Email Baru
              </button>
            </>
          )}
        </section>

        <div className="a-judul-seksi">
          <span>Kata Sandi Saya</span>
        </div>

        <section className="a-card">
          <p className="l-catatan" style={{ marginTop: 0 }}>
            Admin dapat mengubah kata sandinya sendiri secara langsung. Kata
            sandi baru berlaku setelah disimpan.
          </p>
          <label className="a-label" htmlFor="k-sandi-lama">
            Kata Sandi Lama
          </label>
          <input
            id="k-sandi-lama"
            type="password"
            className="a-input"
            autoComplete="current-password"
            placeholder="Masukkan kata sandi lama"
            value={sandiLama}
            onChange={(e) => {
              setSandiLama(e.target.value);
              setErrorSandi("");
            }}
          />
          <label className="a-label" htmlFor="k-sandi-baru">
            Kata Sandi Baru
          </label>
          <input
            id="k-sandi-baru"
            type="password"
            className="a-input"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            value={sandiBaru}
            onChange={(e) => {
              setSandiBaru(e.target.value);
              setErrorSandi("");
            }}
          />
          <label className="a-label" htmlFor="k-sandi-konfirmasi">
            Konfirmasi Kata Sandi Baru
          </label>
          <input
            id="k-sandi-konfirmasi"
            type="password"
            className="a-input"
            autoComplete="new-password"
            placeholder="Ulangi kata sandi baru"
            value={konfirmasi}
            onChange={(e) => {
              setKonfirmasi(e.target.value);
              setErrorSandi("");
            }}
          />

          {errorSandi && (
            <div className="a-error l-jarak-atas" role="alert">
              {errorSandi}
            </div>
          )}
          {suksesSandi && (
            <div className="a-sukses l-jarak-atas" role="status">
              {suksesSandi}
            </div>
          )}

          <button
            type="button"
            className="a-btn a-btn-hijau a-btn-penuh l-jarak-atas"
            onClick={ubahSandiSaya}
          >
            Simpan Kata Sandi Baru
          </button>
        </section>
      </div>

      <AdminNav aktif="pengaturan" />
    </>
  );
}
