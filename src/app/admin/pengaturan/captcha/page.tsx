"use client";

import { useEffect, useState } from "react";
import "../../admin.css";
import "../../lain.css";
import AdminNav from "../../../../components/AdminNav";
import { KepalaSubPengaturan } from "../bagian";
import { mintaPopupHasil } from "../../../../lib/popup-hasil";
import {
  ambilKonfigCaptchaAdmin,
  simpanKonfigCaptchaAdmin,
  type KonfigCaptchaAdmin,
  type ModeCaptcha,
} from "../../../../lib/captcha";

const GAYA_JUDUL: React.CSSProperties = {
  margin: 0,
  fontSize: "clamp(16px, 4.6vw, 19px)",
  color: "#14201c",
};

const GAYA_LANGKAH: React.CSSProperties = {
  margin: "8px 0 0",
  paddingLeft: 22,
  color: "#3c4a45",
  fontSize: "clamp(13px, 3.7vw, 14.5px)",
  lineHeight: 1.7,
};

const GAYA_SUBJUDUL_PANDUAN: React.CSSProperties = {
  margin: "18px 0 0",
  fontSize: "clamp(14px, 4vw, 15.5px)",
  color: "#14201c",
};

/** Tampilkan tanda "Tersimpan" sesaat (pola kartu pengaturan lain). */
function tandaiTersimpan(atur: (v: boolean) => void) {
  atur(true);
  window.setTimeout(() => atur(false), 2600);
}

/* Saklar dengan markup & kelas yang sama seperti Saklar di bagian.tsx
   (komponen itu tidak diekspor, tampilannya ditiru persis). */
function SaklarCaptcha({
  label,
  sub,
  aktif,
  onUbah,
}: {
  label: string;
  sub?: string;
  aktif: boolean;
  onUbah: (v: boolean) => void;
}) {
  return (
    <div className="l-saklar-baris">
      <div className="l-saklar-teks">
        <span className="l-saklar-label">{label}</span>
        {sub && <span className="l-saklar-sub">{sub}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={aktif}
        aria-label={label}
        className={"l-saklar" + (aktif ? " nyala" : "")}
        onClick={() => onUbah(!aktif)}
      >
        <span className="l-saklar-tombol" />
      </button>
    </div>
  );
}

function KartuCaptcha() {
  const [tersimpan, setTersimpan] = useState<KonfigCaptchaAdmin | null>(null);
  const [aktif, setAktif] = useState(false);
  const [mode, setMode] = useState<ModeCaptcha>("adaptif");
  const [siteKey, setSiteKey] = useState("");
  const [secretInput, setSecretInput] = useState("");
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [tanda, setTanda] = useState(false);

  async function muat() {
    setMemuat(true);
    setError("");
    try {
      const k = await ambilKonfigCaptchaAdmin();
      setTersimpan(k);
      setAktif(k.aktif);
      setMode(k.mode);
      setSiteKey(k.siteKey);
      setSecretInput("");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal membaca pengaturan CAPTCHA."
      );
    } finally {
      setMemuat(false);
    }
  }

  useEffect(() => {
    void muat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const berubah =
    tersimpan !== null &&
    (aktif !== tersimpan.aktif ||
      mode !== tersimpan.mode ||
      siteKey.trim() !== tersimpan.siteKey ||
      secretInput.trim() !== "");

  const lengkapDraf =
    siteKey.trim() !== "" &&
    ((tersimpan?.secretTerdaftar ?? false) || secretInput.trim() !== "");
  const terhubung =
    (tersimpan?.siteKey ?? "") !== "" && (tersimpan?.secretTerdaftar ?? false);

  async function simpan() {
    if (!berubah || menyimpan) return;
    setMenyimpan(true);
    setError("");
    try {
      const k = await simpanKonfigCaptchaAdmin({
        aktif,
        mode,
        siteKey: siteKey.trim(),
        secretKey: secretInput.trim() === "" ? undefined : secretInput.trim(),
      });
      setTersimpan(k);
      setAktif(k.aktif);
      setMode(k.mode);
      setSiteKey(k.siteKey);
      setSecretInput("");
      tandaiTersimpan(setTanda);
      mintaPopupHasil({
        sukses: true,
        judul: "Pengaturan CAPTCHA Tersimpan",
        pesan: k.aktif
          ? "CAPTCHA Turnstile aktif dengan konfigurasi baru."
          : "Konfigurasi CAPTCHA tersimpan (saklar aktif dalam keadaan mati).",
      });
    } catch (e) {
      const pesan =
        e instanceof Error ? e.message : "Gagal menyimpan pengaturan CAPTCHA.";
      setError(pesan);
      mintaPopupHasil({
        sukses: false,
        judul: "Pengaturan CAPTCHA Gagal Disimpan",
        pesan,
      });
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>CAPTCHA Cloudflare Turnstile</h2>

      <div
        className="l-jarak-atas"
        style={{ display: "flex", alignItems: "center", gap: 10 }}
      >
        <span className={"a-pill " + (terhubung ? "a-pill-mint" : "a-pill-peach")}>
          {terhubung ? "Terhubung" : "Belum diatur"}
        </span>
        {tanda && (
          <span className="a-pill a-pill-mint" role="status">
            Tersimpan
          </span>
        )}
      </div>

      {memuat ? (
        <p className="l-catatan" role="status">
          Memuat pengaturan dari server…
        </p>
      ) : (
        <>
          <div className="l-saklar-grup">
            <SaklarCaptcha
              label="Aktifkan CAPTCHA di halaman login"
              sub="Verifikasi manusia Cloudflare Turnstile sebelum masuk akun"
              aktif={aktif}
              onUbah={setAktif}
            />
          </div>

          <label className="a-label">Mode verifikasi</label>
          <div className="l-seg" role="radiogroup" aria-label="Mode CAPTCHA">
            <button
              type="button"
              role="radio"
              aria-checked={mode === "adaptif"}
              className={"l-seg-btn" + (mode === "adaptif" ? " aktif" : "")}
              onClick={() => setMode("adaptif")}
            >
              Adaptif
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === "selalu"}
              className={"l-seg-btn" + (mode === "selalu" ? " aktif" : "")}
              onClick={() => setMode("selalu")}
            >
              Selalu Tampil
            </button>
          </div>
          <p className="l-catatan">
            {mode === "adaptif"
              ? "Adaptif: CAPTCHA hanya muncul untuk akun yang salah memasukkan kata sandi 3 kali dalam 15 menit. Disarankan untuk pemakaian normal."
              : "Selalu Tampil: CAPTCHA muncul pada setiap percobaan masuk, untuk semua akun."}
          </p>

          <label className="a-label" htmlFor="captcha-site-key">
            Site Key
          </label>
          <input
            id="captcha-site-key"
            type="text"
            className="a-input"
            placeholder="Contoh: 0x4AAAAAAA…"
            autoComplete="off"
            spellCheck={false}
            value={siteKey}
            onChange={(e) => setSiteKey(e.target.value)}
          />

          <label className="a-label" htmlFor="captcha-secret-key">
            Secret Key
          </label>
          <input
            id="captcha-secret-key"
            type="password"
            className="a-input"
            placeholder={
              tersimpan?.secretTerdaftar
                ? "Sudah diatur — kosongkan bila tidak diubah"
                : "Tempel Secret Key dari Cloudflare"
            }
            autoComplete="new-password"
            spellCheck={false}
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
          />
          <p className="l-catatan">
            Secret Key tersimpan aman di server dan tidak pernah ditampilkan
            lagi sesudah disimpan. Mengosongkan kolom ini berarti secret yang
            lama dipertahankan.
          </p>

          {aktif && !lengkapDraf && (
            <div className="a-error l-jarak-atas" role="alert">
              Perhatian: saklar menyala tetapi kunci belum lengkap. CAPTCHA
              akan tetap nonaktif di halaman login sampai Site Key dan Secret
              Key terisi — ini pengaman agar tidak ada yang terkunci.
            </div>
          )}

          {error && (
            <div className="a-error l-jarak-atas" role="alert">
              {error}
            </div>
          )}

          <div className="l-aksi-row">
            <button
              type="button"
              className="a-btn a-btn-hijau"
              onClick={simpan}
              disabled={!berubah || menyimpan}
            >
              {menyimpan ? "Menyimpan…" : "Simpan"}
            </button>
            {error && (
              <button type="button" className="a-btn a-btn-abu" onClick={muat}>
                Muat Ulang
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function KartuPanduan() {
  const [terbuka, setTerbuka] = useState(true);
  return (
    <section className="a-card" style={{ marginTop: 16 }}>
      <button
        type="button"
        aria-expanded={terbuka}
        onClick={() => setTerbuka((v) => !v)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          width: "100%",
          minHeight: 48,
          padding: 0,
          border: "none",
          background: "none",
          cursor: "pointer",
          font: "inherit",
          textAlign: "left",
        }}
      >
        <span style={GAYA_JUDUL}>Panduan Lengkap</span>
        <span
          aria-hidden="true"
          style={{
            flex: "none",
            color: "#5b6b66",
            fontSize: 20,
            lineHeight: 1,
            transform: terbuka ? "rotate(180deg)" : "none",
            transition: "transform 0.18s ease-out",
          }}
        >
          ▾
        </span>
      </button>

      {terbuka && (
        <div>
          <h3 style={GAYA_SUBJUDUL_PANDUAN}>1. Membuat kunci di Cloudflare</h3>
          <ol style={GAYA_LANGKAH}>
            <li>
              Buka <strong>dash.cloudflare.com</strong> di peramban, lalu masuk
              dengan akun Cloudflare Anda. Bila belum punya akun, daftar dulu —
              gratis dan tidak perlu kartu kredit.
            </li>
            <li>
              Pada menu di sebelah kiri, pilih <strong>Turnstile</strong>.
            </li>
            <li>
              Klik tombol <strong>“Add site”</strong> (Tambah situs).
            </li>
            <li>
              Isi <strong>Site name</strong> dengan nama bebas, misalnya:{" "}
              <em>Presensi V2</em>.
            </li>
            <li>
              Pada kolom domain, isi persis:{" "}
              <strong>presensi.andxinstore.eu.org</strong> (domain resmi
              aplikasi). Bila diminta domain tambahan, tambahkan juga{" "}
              <strong>presensi-v2-normabs-projects.vercel.app</strong> dan{" "}
              <strong>presensi-v2.vercel.app</strong>.
            </li>
            <li>
              Pada <strong>Widget Mode</strong>, pilih <strong>Managed</strong>{" "}
              (mode yang disarankan Cloudflare — biasanya verifikasi selesai
              otomatis tanpa teka-teki gambar).
            </li>
            <li>
              Klik <strong>“Create”</strong> (Buat).
            </li>
            <li>
              Cloudflare menampilkan dua kunci: <strong>Site Key</strong> dan{" "}
              <strong>Secret Key</strong>. Biarkan halaman itu terbuka — kedua
              kunci inilah yang disalin ke formulir di halaman ini (langkah 2).
            </li>
          </ol>

          <h3 style={GAYA_SUBJUDUL_PANDUAN}>
            2. Mengisi formulir di halaman ini
          </h3>
          <ol style={GAYA_LANGKAH}>
            <li>
              Salin <strong>Site Key</strong> dari Cloudflare, lalu tempel ke
              kolom <strong>Site Key</strong> di atas.
            </li>
            <li>
              Salin <strong>Secret Key</strong>, lalu tempel ke kolom{" "}
              <strong>Secret Key</strong>. Sesudah tersimpan, kolom ini selalu
              tampak kosong dan hanya berpenanda “Sudah diatur” — itu normal,
              nilai aslinya tidak pernah ditampilkan lagi.
            </li>
            <li>
              Pilih <strong>mode verifikasi</strong>:
              <ul style={{ margin: "6px 0 0", paddingLeft: 20, lineHeight: 1.7 }}>
                <li>
                  <strong>Adaptif</strong> — CAPTCHA tidak tampil pada
                  pemakaian biasa. CAPTCHA baru muncul untuk akun yang salah
                  memasukkan kata sandi <strong>3 kali dalam 15 menit</strong>,
                  cukup untuk menghentikan tebakan sandi otomatis tanpa
                  mengganggu guru yang masuk dengan benar.
                </li>
                <li>
                  <strong>Selalu Tampil</strong> — CAPTCHA tampil pada setiap
                  percobaan masuk untuk semua akun. Perlindungan paling
                  ketat, tetapi setiap guru harus menyelesaikan verifikasi
                  setiap kali masuk (kecuali sesinya masih tersimpan lewat
                  “Ingat saya”).
                </li>
              </ul>
              <strong>Saran:</strong> gunakan mode <strong>Adaptif</strong>{" "}
              untuk pemakaian normal sehari-hari.
            </li>
            <li>
              Nyalakan saklar{" "}
              <strong>“Aktifkan CAPTCHA di halaman login”</strong>.
            </li>
            <li>
              Klik <strong>Simpan</strong>. Status di bagian atas formulir
              berubah menjadi <strong>“Terhubung”</strong>.
            </li>
          </ol>

          <h3 style={GAYA_SUBJUDUL_PANDUAN}>3. Menguji sesudah menyimpan</h3>
          <ol style={GAYA_LANGKAH}>
            <li>
              Keluar dari akun admin (menu Pengaturan → Keluar Akun) sampai
              kembali ke halaman masuk.
            </li>
            <li>
              <strong>Mode Adaptif:</strong> sengaja masukkan kata sandi yang
              salah sebanyak <strong>3 kali</strong> untuk satu akun. Pada
              percobaan berikutnya, kotak verifikasi CAPTCHA harus muncul di
              bawah kolom kata sandi. Selesaikan verifikasi, lalu masukkan
              kata sandi yang benar — Anda harus bisa masuk seperti biasa.
            </li>
            <li>
              <strong>Mode Selalu Tampil:</strong> kotak verifikasi langsung
              terlihat sejak halaman masuk dibuka.
            </li>
            <li>
              Catatan: bila sesi Anda masih tersimpan (pernah mencentang
              “Ingat saya”), halaman masuk terlewati otomatis dan CAPTCHA
              memang tidak tampil — itu perilaku yang benar, bukan kerusakan.
            </li>
          </ol>

          <h3 style={GAYA_SUBJUDUL_PANDUAN}>4. Pemecahan masalah</h3>
          <ol style={GAYA_LANGKAH}>
            <li>
              <strong>CAPTCHA tidak muncul:</strong> periksa saklar sudah
              menyala dan status menunjukkan “Terhubung” (kedua kunci terisi),
              lalu tunggu ±1 menit dan muat ulang halaman masuk. Pada mode
              Adaptif, ingat bahwa CAPTCHA memang hanya muncul sesudah 3 kali
              salah kata sandi.
            </li>
            <li>
              <strong>Ada yang terlarang masuk terus:</strong> matikan saklar
              di halaman ini lalu klik Simpan — CAPTCHA langsung berhenti
              diwajibkan. Selain itu, bila kunci kosong atau belum lengkap,
              sistem otomatis menganggap CAPTCHA nonaktif, jadi tidak ada
              akun yang bisa terkunci hanya karena pengaturan belum selesai.
            </li>
            <li>
              <strong>Mengganti kunci:</strong> cukup tempel kunci yang baru di
              kolom Site Key / Secret Key lalu Simpan — nilai lama tertimpa.
              Kolom Secret Key yang dikosongkan berarti secret lama
              dipertahankan.
            </li>
            <li>
              <strong>Jaga Secret Key seperti kata sandi:</strong> jangan
              dibagikan ke siapa pun, jangan dikirim lewat chat, dan jangan
              ditempel di tempat lain. Site Key boleh terlihat publik (memang
              tampil di halaman masuk), tetapi Secret Key tidak pernah
              ditampilkan aplikasi sesudah disimpan.
            </li>
          </ol>
        </div>
      )}
    </section>
  );
}

export default function CaptchaPage() {
  return (
    <>
      <div className="a-shell">
        <KepalaSubPengaturan
          judul="Keamanan Login — CAPTCHA"
          sub="Verifikasi Cloudflare Turnstile di halaman masuk"
        />
        <div style={{ marginTop: 6 }}>
          <KartuCaptcha />
          <KartuPanduan />
        </div>
      </div>
      <AdminNav aktif="pengaturan" />
    </>
  );
}
