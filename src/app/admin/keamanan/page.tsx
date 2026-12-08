"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import "./keamanan.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import { kirimNotif } from "../../../lib/notifikasi";
import RiwayatLogin from "../../../components/RiwayatLogin";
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
  putuskanPengajuan,
  type EntriRiwayat,
  type ItemAntrean,
  type KeputusanSandi,
} from "../../../lib/keamanan";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/* ---------- Halaman ---------- */

export default function KeamananAdminPage() {
  const router = useRouter();
  const [antrean, setAntrean] = useState<ItemAntrean[]>([]);
  /** Pesan hasil keputusan — memuat sandi sementara SEKALI tampil. */
  const [pesanKeputusan, setPesanKeputusan] = useState("");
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
    setAntrean(bangunAntrean());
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

  function putuskan(item: ItemAntrean, keputusan: KeputusanSandi) {
    const hasil = putuskanPengajuan(item, keputusan);
    if (hasil.sandiSementara) {
      // Sandi sementara diterbitkan (ACC lupa/reset): sampaikan ke guru
      // lewat notifikasi dan tampilkan SEKALI di pesan hasil admin.
      kirimNotif(
        { tipe: "nama", nama: item.nama !== "—" ? item.nama : item.email },
        "sandi",
        "Kata sandi sementara diterbitkan",
        `Pengajuan ${item.jenis === "Lupa" ? "lupa kata sandi" : "reset kata sandi"} Anda telah di-ACC Admin Sekolah. Kata sandi sementara Anda: ${hasil.sandiSementara} — segera ganti setelah masuk.`
      );
      setPesanKeputusan(
        `Pengajuan ${item.jenis.toLowerCase()} untuk ${item.nama} (${item.email}) Di-ACC. Kata sandi sementara: ${hasil.sandiSementara} — ditampilkan sekali di sini; sampaikan ke guru yang bersangkutan agar segera diganti setelah masuk.`
      );
    } else {
      setPesanKeputusan(
        `Pengajuan ${item.jenis.toLowerCase()} untuk ${item.nama} (${item.email}) ${keputusan}.`
      );
    }
    setAntrean((lama) => lama.filter((i) => i.kunci !== item.kunci));
    setRiwayat(bacaRiwayatKeamanan());
  }

  function ubahEmailSaya() {
    const akun = akunSaya ?? akunDariSesi();
    if (!akun) return;
    const baru = emailBaru.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(baru)) {
      setErrorEmail("Masukkan alamat email baru yang valid.");
      setSuksesEmail("");
      return;
    }
    if (sandiUntukEmail !== akun.kataSandi) {
      setErrorEmail("Kata sandi saat ini salah.");
      setSuksesEmail("");
      return;
    }
    if (baru === akun.email.toLowerCase()) {
      setErrorEmail("Email baru sama dengan email yang sekarang dipakai.");
      setSuksesEmail("");
      return;
    }
    const terpakai = akunEfektif().find(
      (a) => a.emailAsli !== akun.emailAsli && a.email.toLowerCase() === baru,
    );
    if (terpakai) {
      setErrorEmail("Email itu sudah dipakai akun lain.");
      setSuksesEmail("");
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
  }

  function ubahSandiSaya() {
    const akun = akunSaya ?? akunDariSesi();
    if (!akun || sandiLama !== akun.kataSandi) {
      setErrorSandi("Kata sandi lama salah.");
      setSuksesSandi("");
      return;
    }
    if (sandiBaru.length < 8) {
      setErrorSandi("Kata sandi baru minimal 8 karakter.");
      setSuksesSandi("");
      return;
    }
    if (sandiBaru === sandiLama) {
      setErrorSandi("Kata sandi baru harus berbeda dari kata sandi lama.");
      setSuksesSandi("");
      return;
    }
    if (konfirmasi !== sandiBaru) {
      setErrorSandi("Konfirmasi kata sandi baru tidak sama.");
      setSuksesSandi("");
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
            <div className="l-sub">Pengajuan kata sandi guru &amp; keamanan akun admin</div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <div className="a-judul-seksi" style={{ marginTop: 6 }}>
          <span>Antrean Pengajuan Kata Sandi</span>
          <span className="a-kanan">{antrean.length} menunggu</span>
        </div>

        {pesanKeputusan && (
          <div className="a-sukses" role="status" style={{ marginBottom: 12 }}>
            {pesanKeputusan}
          </div>
        )}

        <div className="l-tumpuk">
          {!muat && antrean.length === 0 && (
            <p className="a-kosong">Tidak ada pengajuan kata sandi yang menunggu.</p>
          )}
          {antrean.map((item) => (
            <section className="a-card" key={item.kunci}>
              <div className="l-pengajuan-kepala">
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <div className="l-pengajuan-judul">{item.nama}</div>
                  <div className="l-pengajuan-guru">{item.email}</div>
                  <div className="l-pengajuan-meta">{item.waktu}</div>
                </div>
                <span
                  className={
                    "a-pill k-jenis-pill " +
                    (item.jenis === "Reset"
                      ? "a-pill-peach"
                      : item.jenis === "Ubah"
                        ? "a-pill-mint"
                        : "a-pill-pink")
                  }
                >
                  {item.jenis === "Reset"
                    ? "Reset Kata Sandi"
                    : item.jenis === "Ubah"
                      ? "Ubah Kata Sandi"
                      : "Lupa Kata Sandi"}
                </span>
              </div>
              <div className="l-aksi-row">
                <button
                  type="button"
                  className="a-btn a-btn-hijau"
                  onClick={() => putuskan(item, "Di-ACC")}
                >
                  <CheckIcon />
                  ACC
                </button>
                <button
                  type="button"
                  className="a-btn a-btn-outline-merah"
                  onClick={() => putuskan(item, "Ditolak")}
                >
                  <CrossIcon />
                  Tolak
                </button>
              </div>
            </section>
          ))}
        </div>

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
          Catatan tahap frontend: batas satu perangkat saat ini ditegakkan
          antar tab/jendela pada peramban yang sama. Penegakan lintas
          perangkat fisik (mis. HP dan komputer berbeda) aktif penuh pada
          tahap backend, begitu pula catatan alamat IP yang belum tersedia
          di tahap ini.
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
