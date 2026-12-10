"use client";

import { useEffect, useRef, useState } from "react";
import NamaSekolah from "../components/NamaSekolah";
import { useRouter } from "next/navigation";
import {
  kirimLupaSandiPublik,
  loginKeServer,
  verifikasiKeServer,
  type AkunServer,
} from "../lib/auth-klien";
import { simpanSnapshotAkunServer } from "../lib/akun-server";
import { jalankanMigrasiKredensialLokal } from "../lib/migrasi-kredensial";
import { mintaPopupHasil } from "../lib/popup-hasil";
import { kirimNotif } from "../lib/notifikasi";
import {
  akhiriSesiLogin,
  ambilCatatanLogin,
  bersihkanSesiLogin,
  mulaiSesiLogin,
  periksaSesiTersimpan,
} from "../lib/sesi-login";
import { infoLoginSiap, siapkanInfoLogin } from "../lib/riwayat-login";
import LoadingScreen from "../components/LoadingScreen";
import { MAKS_PERCOBAAN_VERIFIKASI } from "../lib/kode-pemulihan";
import {
  ambilKonfigCaptchaPublik,
  bacaPetaGagal,
  captchaWajib as hitungCaptchaWajib,
  catatGagal,
  jumlahGagalBerlaku,
  kosongkanGagal,
  kunciAkunGagal,
  type KonfigCaptchaPublik,
} from "../lib/captcha";
import TurnstileWidget, {
  type PeganganTurnstile,
} from "../components/TurnstileWidget";

function GraduationCapIcon() {
  return (
    <svg
      width="46"
      height="46"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#ffffff"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3.5 22 8.5 12 13.5 2 8.5 12 3.5Z" />
      <path d="M6.2 10.8v4.4c0 1.4 2.6 2.8 5.8 2.8s5.8-1.4 5.8-2.8v-4.4" />
      <path d="M22 8.5v5" />
    </svg>
  );
}

function IdBadgeIcon() {
  return (
    <svg
      width="27"
      height="27"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <circle cx="8.2" cy="10.6" r="1.9" />
      <path d="M5.4 16.6c.5-1.5 1.5-2.2 2.8-2.2s2.3.7 2.8 2.2" />
      <path d="M14.5 9.5h4" />
      <path d="M14.5 13h4" />
      <path d="M10 5V3.6A1.6 1.6 0 0 1 11.6 2h.8A1.6 1.6 0 0 1 14 3.6V5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4.5" y="10.5" width="15" height="9.5" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
      <circle cx="12" cy="15.2" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg
      width="27"
      height="27"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 12S6 5.2 12 5.2 21.5 12 21.5 12 18 18.8 12 18.8 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

function LoginArrowIcon() {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 4h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-8" />
      <path d="M3.5 12h11" />
      <path d="M11 6.5 16.5 12 11 17.5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3 5 5.6v5.2c0 4.5 3 7.7 7 9.2 4-1.5 7-4.7 7-9.2V5.6L12 3Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#ffffff"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [step, setStep] = useState<"login" | "otp">("login");
  const [memeriksa, setMemeriksa] = useState(true);
  const [catatan, setCatatan] = useState("");
  const [ingatSaya, setIngatSaya] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [identitas, setIdentitas] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [loginError, setLoginError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [modalLupa, setModalLupa] = useState(false);

  /* Modal Lupa Kata Sandi: tutup dengan tombol Escape (audit R9). */
  useEffect(() => {
    if (!modalLupa) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalLupa(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalLupa]);
  const [emailLupa, setEmailLupa] = useState("");
  const [errorLupa, setErrorLupa] = useState("");
  const [lupaTerkirim, setLupaTerkirim] = useState(false);
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  /* Batas tebakan kode verifikasi per putaran login: setelah habis,
     langkah verifikasi dibatalkan dan user wajib memasukkan kata
     sandi lagi (kode tidak bisa ditebak terus tanpa batas). Batas
     ini dipakai bersama oleh kode autentikator dan kode pemulihan. */
  const [sisaPercobaanOtp, setSisaPercobaanOtp] =
    useState(MAKS_PERCOBAAN_VERIFIKASI);
  /* (Alur "kirim ulang kode" simulasi DIHAPUS pada F10 — tidak ada
     kode yang dikirim ke mana pun untuk akun belum penyiapan.) */
  /* CAPTCHA Turnstile: config publik dari server (null = belum
     terbaca / tak terjangkau → halaman berperilaku seperti biasa),
     token sekali pakai dari widget, dan jumlah gagal sandi akun yang
     sedang diketik untuk mode adaptif. */
  const [konfigCaptcha, setKonfigCaptcha] =
    useState<KonfigCaptchaPublik | null>(null);
  const [tokenCaptcha, setTokenCaptcha] = useState("");
  const [jumlahGagal, setJumlahGagal] = useState(0);
  const [sedangVerifikasi, setSedangVerifikasi] = useState(false);
  const turnstileRef = useRef<PeganganTurnstile>(null);

  // Config CAPTCHA publik dibaca sekali saat halaman dimuat. Sesi
  // yang masih sah tetap langsung masuk (efek sesi di bawah) —
  // config ini hanya memengaruhi formulir yang memang tampil.
  useEffect(() => {
    let hidup = true;
    ambilKonfigCaptchaPublik().then((k) => {
      if (hidup) setKonfigCaptcha(k);
    });
    // Siapkan IP pemanggil (gateway yang sama) + model Client Hints
    // agar catatan riwayat login berhasil nanti lengkap (semantik
    // V1) — kegagalan dibiarkan senyap, IP tampil '—'.
    siapkanInfoLogin();
    // Migrasi kredensial lokal → server (Tahap B): sisa override
    // sandi/TOTP/kode pemulihan di peramban ini diunggah dengan
    // bukti sandi; gagal-lembut dan idempoten.
    void jalankanMigrasiKredensialLokal();
    return () => {
      hidup = false;
    };
  }, []);

  // Jumlah gagal mengikuti identitas yang sedang diketik (per akun).
  useEffect(() => {
    const kunci = kunciAkunGagal(identitas);
    if (!kunci) {
      setJumlahGagal(0);
      return;
    }
    const peta = bacaPetaGagal(window.localStorage);
    setJumlahGagal(jumlahGagalBerlaku(peta, kunci, Date.now()));
  }, [identitas]);

  /* Server adalah penilai CAPTCHA yang sesungguhnya (hitungan
     gagal per akun di server); penanda ini menyalakan widget
     sesudah server sekali meminta CAPTCHA pada putaran ini. */
  const [perluCaptchaServer, setPerluCaptchaServer] = useState(false);
  const wajibCaptcha = konfigCaptcha
    ? perluCaptchaServer || hitungCaptchaWajib(konfigCaptcha, jumlahGagal)
    : false;

  // Akun yang sedang masuk (guru/admin) — menentukan email di layar
  // 2FA dan tujuan setelah verifikasi berhasil. Keadaan ini HANYA
  // terisi untuk akun berstatus 2FA aktif sungguhan di SERVER
  // (secret TOTP terkonfirmasi): aturan final user — akun lain
  // tidak pernah sampai ke langkah kode sama sekali.
  const [akunAktif, setAkunAktif] = useState<{
    email: string;
    tujuan: string;
    peran: string;
    nama: string;
  }>({
    email: "",
    tujuan: "/beranda",
    peran: "guru",
    nama: "",
  });
  /* Token tantangan login server (langkah kode) — bukan token sesi. */
  const [tokenPending, setTokenPending] = useState("");
  // Mode langkah verifikasi: kode autentikator (6 kotak OTP) atau
  // kode pemulihan (satu isian — kode cadangan dari Pengaturan).
  const [modeVerifikasi, setModeVerifikasi] = useState<
    "autentikator" | "pemulihan"
  >("autentikator");
  const [kodePemulihan, setKodePemulihan] = useState("");
  const [statusPemulihan, setStatusPemulihan] = useState<
    "ada" | "belum-ada" | "habis"
  >("ada");

  // Saat halaman dibuka: sesi yang masih sah langsung masuk tanpa
  // mengisi kata sandi lagi; sesi berakhir dibersihkan + diberi catatan.
  useEffect(() => {
    const catatanPenjaga = ambilCatatanLogin();
    if (catatanPenjaga) setCatatan(catatanPenjaga);
    const hasil = periksaSesiTersimpan();
    if (hasil.status === "sah") {
      router.replace(hasil.akun.peran === "guru" ? "/beranda" : "/admin");
      return;
    }
    if (hasil.status === "berakhir") {
      bersihkanSesiLogin();
      setCatatan((lama) => lama || "Sesi berakhir. Silakan masuk kembali.");
    } else if (hasil.status === "perangkat-lain") {
      // Teruskan potret sesi yang dinilai agar pembersihan tidak
      // menyentuh kunci milik sesi yang lebih baru.
      akhiriSesiLogin("keluar-perangkat-lain", hasil.sesi);
      setCatatan(
        "Akun Anda masuk di perangkat lain, sesi ini diakhiri.",
      );
    }
    setMemeriksa(false);
  }, [router]);

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    setOtpError("");
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...otp];
      if (next[index]) {
        next[index] = "";
        setOtp(next);
      } else if (index > 0) {
        next[index - 1] = "";
        setOtp(next);
        otpRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < Math.min(6, text.length); i++) {
      next[i] = text[i];
    }
    setOtp(next);
    otpRefs.current[Math.min(5, text.length)]?.focus();
  };

  // Buat sesi resmi dari jawaban server: token + id sesi server
  // ditulis ke catatan sesi (semantik Ingat Saya tetap sama),
  // riwayat login sudah dicatat server pada titik login.
  function berhasilMasuk(akun: AkunServer, token: string, idSesi: string, kedaluwarsa: string | null) {
    mulaiSesiLogin(
      { email: akun.email, peran: akun.peran, nama: akun.nama },
      ingatSaya,
      token,
      idSesi,
      kedaluwarsa,
    );
    // Snapshot akun server: identitas sesi untuk seluruh halaman
    // (dummy.ts membacanya; tanpa rahasia).
    simpanSnapshotAkunServer({
      email: akun.email,
      nama: akun.nama,
      peran: akun.peran,
      nip: akun.nip ?? "",
    });
    router.push(akun.peran === "guru" ? "/beranda" : "/admin");
  }

  /* Putaran verifikasi dibatalkan server (percobaan habis / tantangan
     gugur): kembali ke langkah sandi dengan pesan jujur. */
  function batalkanPutaranVerifikasi() {
    setTokenPending("");
    setSisaPercobaanOtp(MAKS_PERCOBAAN_VERIFIKASI);
    setOtp(["", "", "", "", "", ""]);
    setKodePemulihan("");
    setModeVerifikasi("autentikator");
    setOtpError("");
    setKataSandi("");
    setLoginError(
      "Terlalu banyak kode verifikasi yang salah. Masukkan kata sandi lagi untuk meminta kode baru."
    );
    setStep("login");
  }

  function masukModePemulihan() {
    // Status kode pemulihan datang dari jawaban login server
    // (sisaKodePemulihan): null = belum-ada, 0 = habis, >0 = ada —
    // sudah tersimpan di statusPemulihan sejak langkah kode dibuka.
    setOtpError("");
    setModeVerifikasi("pemulihan");
  }

  function kembaliModeAutentikator() {
    setOtpError("");
    setKodePemulihan("");
    setModeVerifikasi("autentikator");
  }

  if (memeriksa) {
    return (
      <main>
        <LoadingScreen />
      </main>
    );
  }

  if (step === "otp") {
    return (
      <main className="otp-page">
        <div className="otp-wrap">
          <div className="otp-card">
            <h1 className="otp-title">Verifikasi Dua Langkah</h1>
            <p className="otp-desc">
              Masukkan 6 digit kode dari aplikasi autentikator, atau gunakan
              kode pemulihan Anda.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (sedangVerifikasi || !tokenPending) return;
                /* Verifikasi SERVER: kode autentikator / kode
                   pemulihan dinilai terhadap secret & hash di
                   server; sisa percobaan juga dari server. Halaman
                   ini HANYA terpasang untuk akun berstatus 2FA
                   aktif sungguhan — akun tanpa secret terkonfirmasi
                   tidak pernah melihat halaman ini (aturan final). */
                setSedangVerifikasi(true);
                const hasil = await verifikasiKeServer(
                  tokenPending,
                  modeVerifikasi === "pemulihan"
                    ? { kodePemulihan }
                    : { kode: otp.join("") },
                );
                setSedangVerifikasi(false);
                if (hasil.ok && hasil.token && hasil.akun) {
                  setOtpError("");
                  if (modeVerifikasi === "pemulihan") {
                    // Beri tahu akunnya sendiri: satu kode pemulihan
                    // baru saja terpakai untuk masuk + sisa kodenya.
                    kirimNotif(
                      { tipe: "nama", nama: hasil.akun.nama },
                      "sandi",
                      "Kode Pemulihan Dipakai",
                      `Satu kode pemulihan baru saja dipakai untuk masuk. Sisa kode pemulihan Anda: ${hasil.sisaKodePemulihan ?? 0}. Buat ulang bila hampir habis.`,
                    );
                  }
                  berhasilMasuk(
                    hasil.akun,
                    hasil.token,
                    hasil.idSesi ?? "",
                    hasil.kedaluwarsa ?? null,
                  );
                  return;
                }
                const sisa = hasil.sisaPercobaan ?? 0;
                if (sisa <= 0) {
                  batalkanPutaranVerifikasi();
                  return;
                }
                setSisaPercobaanOtp(sisa);
                setOtpError(
                  modeVerifikasi === "pemulihan"
                    ? `Kode pemulihan salah, coba lagi. Sisa percobaan: ${sisa}.`
                    : `Kode autentikator salah, coba lagi. Sisa percobaan: ${sisa}.`,
                );
              }}
            >
              {modeVerifikasi === "autentikator" ? (
                <>
                  <div className="otp-row">
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => {
                          otpRefs.current[i] = el;
                        }}
                        className="otp-box"
                        type="text"
                        inputMode="numeric"
                        autoComplete={i === 0 ? "one-time-code" : "off"}
                        maxLength={1}
                        value={digit}
                        autoFocus={i === 0}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        onPaste={handleOtpPaste}
                        aria-label={`Digit kode ${i + 1}`}
                      />
                    ))}
                  </div>
                  {otpError && (
                    <p className="form-error" role="alert">
                      {otpError}
                    </p>
                  )}
                  <div className="otp-help-row">
                    <span className="otp-help-text">
                      Kode berubah setiap 30 detik di aplikasi
                      autentikator Anda.
                    </span>
                  </div>
                </>
              ) : (
                <>
                  {statusPemulihan === "ada" ? (
                    <div className="pemulihan-field">
                      <label className="field-label" htmlFor="kode-pemulihan">
                        Kode Pemulihan
                      </label>
                      <input
                        id="kode-pemulihan"
                        className="pemulihan-input"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="Contoh: 8492-1042"
                        value={kodePemulihan}
                        autoFocus
                        onChange={(e) => {
                          setKodePemulihan(e.target.value);
                          setOtpError("");
                        }}
                      />
                      <p className="otp-help-text pemulihan-petunjuk">
                        Masukkan salah satu kode pemulihan (kode cadangan)
                        yang Anda simpan. Setiap kode hanya dapat dipakai
                        satu kali.
                      </p>
                    </div>
                  ) : (
                    <p className="pemulihan-info" role="status">
                      {statusPemulihan === "belum-ada"
                        ? "Akun ini belum memiliki kode pemulihan. Masuk dengan kode autentikator, lalu buat kode pemulihan di Pengaturan → Kode Cadangan."
                        : "Semua kode pemulihan Anda sudah terpakai. Masuk dengan kode autentikator, lalu buat ulang kode pemulihan di Pengaturan → Kode Cadangan."}
                    </p>
                  )}
                  {otpError && (
                    <p className="form-error" role="alert">
                      {otpError}
                    </p>
                  )}
                </>
              )}
              {(modeVerifikasi === "autentikator" ||
                statusPemulihan === "ada") && (
                <button type="submit" className="verify-btn" disabled={sedangVerifikasi}>
                  {sedangVerifikasi ? "Memverifikasi…" : "Verifikasi & Masuk →"}
                </button>
              )}
              <div className="otp-mode-row">
                {modeVerifikasi === "autentikator" ? (
                  <button
                    type="button"
                    className="resend-link"
                    onClick={masukModePemulihan}
                  >
                    Gunakan Kode Pemulihan
                  </button>
                ) : (
                  <button
                    type="button"
                    className="resend-link"
                    onClick={kembaliModeAutentikator}
                  >
                    Gunakan Kode Autentikator
                  </button>
                )}
              </div>
            </form>
          </div>
          <button
            type="button"
            className="back-link"
            onClick={() => {
              setOtpError("");
              setModeVerifikasi("autentikator");
              setKodePemulihan("");
              setTokenPending("");
              setStep("login");
            }}
          >
            <span aria-hidden="true">←</span> Kembali ke Masuk Akun
          </button>
        </div>
        <footer className="otp-footer">
          <ShieldIcon />
          <span>Sesi terenkripsi · Zona waktu WIB (Asia/Jakarta)</span>
        </footer>
      </main>
    );
  }

  return (
    <main className="login-wrap">
      <div className="logo-box">
        <GraduationCapIcon />
      </div>
      <h1 className="login-title">Masuk Akun Guru</h1>
      <p className="login-subtitle"><NamaSekolah /> · SMP &amp; SMA</p>

      {catatan && (
        <p className="login-note" role="status">
          {catatan}
        </p>
      )}

      <form
        className="login-card"
        onSubmit={async (e) => {
          e.preventDefault();
          if (sedangVerifikasi) return;
          const id = identitas.trim();
          /* Login dinilai SERVER (Tahap B): sandi diverifikasi
             terhadap hash di Turso, CAPTCHA dihormati server
             (token widget diteruskan; server yang memutuskan wajib
             tidaknya dari hitungan gagal per akun miliknya), dan
             langkah kode hanya muncul bila server menjawab
             perluKode — yaitu akun ber-2FA aktif sungguhan (aturan
             final user). Token CAPTCHA sekali pakai — widget
             direset sesudah setiap percobaan. */
          if (wajibCaptcha && !tokenCaptcha) {
            setLoginError("Selesaikan verifikasi CAPTCHA dulu.");
            return;
          }
          setSedangVerifikasi(true);
          const hasil = await loginKeServer({
            identitas: id,
            sandi: kataSandi,
            ingatSaya,
            info: infoLoginSiap(),
            tokenCaptcha: tokenCaptcha || undefined,
          });
          setSedangVerifikasi(false);
          if (tokenCaptcha) {
            setTokenCaptcha("");
            turnstileRef.current?.reset();
          }
          if (hasil.ok && hasil.token && hasil.akun) {
            // Masuk berhasil: penghitung gagal lokal akun ini
            // dikosongkan (hitungan server juga dibersihkan server).
            kosongkanGagal(window.localStorage, kunciAkunGagal(id));
            kosongkanGagal(window.localStorage, kunciAkunGagal(hasil.akun.email));
            setJumlahGagal(0);
            setPerluCaptchaServer(false);
            berhasilMasuk(
              hasil.akun,
              hasil.token,
              hasil.idSesi ?? "",
              hasil.kedaluwarsa ?? null,
            );
            return;
          }
          if (hasil.ok && hasil.perluKode && hasil.tokenPending && hasil.akun) {
            kosongkanGagal(window.localStorage, kunciAkunGagal(id));
            setJumlahGagal(0);
            setAkunAktif({
              email: hasil.akun.email,
              tujuan: hasil.akun.peran === "guru" ? "/beranda" : "/admin",
              peran: hasil.akun.peran,
              nama: hasil.akun.nama,
            });
            setTokenPending(hasil.tokenPending);
            setStatusPemulihan(
              hasil.sisaKodePemulihan === null ||
                hasil.sisaKodePemulihan === undefined
                ? "belum-ada"
                : hasil.sisaKodePemulihan === 0
                  ? "habis"
                  : "ada",
            );
            setLoginError("");
            setOtp(["", "", "", "", "", ""]);
            setOtpError("");
            setSisaPercobaanOtp(MAKS_PERCOBAAN_VERIFIKASI);
            setModeVerifikasi("autentikator");
            setKodePemulihan("");
            setStep("otp");
            return;
          }
          if (hasil.perluCaptcha) {
            setPerluCaptchaServer(true);
            setLoginError(
              hasil.pesan ?? "Selesaikan verifikasi CAPTCHA dulu.",
            );
            return;
          }
          if (hasil.status === 0) {
            setLoginError(
              hasil.pesan ??
                "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
            );
            return;
          }
          // Gagal sandi: hitungan server (per akun) menjadi acuan
          // tampil; penghitung lokal tetap dicatat sebagai petunjuk.
          const jumlah = catatGagal(
            window.localStorage,
            kunciAkunGagal(id),
            Date.now()
          );
          setJumlahGagal(hasil.jumlahGagal ?? jumlah);
          setLoginError(hasil.pesan ?? "NIP/Email atau kata sandi salah.");
        }}
      >
        <div>
          <label className="field-label" htmlFor="identitas">
            NIP atau Email
          </label>
          <div className="field">
            <IdBadgeIcon />
            <input
              id="identitas"
              type="text"
              placeholder="Contoh: 198504122010011002"
              autoComplete="username"
              value={identitas}
              onChange={(e) => {
                setIdentitas(e.target.value);
                setLoginError("");
              }}
            />
          </div>
        </div>

        <div className="field-group-spaced">
          <label className="field-label" htmlFor="kata-sandi">
            Kata Sandi
          </label>
          <div className="field">
            <LockIcon />
            <input
              id="kata-sandi"
              type={showPassword ? "text" : "password"}
              placeholder="Masukkan kata sandi"
              autoComplete="current-password"
              value={kataSandi}
              onChange={(e) => {
                setKataSandi(e.target.value);
                setLoginError("");
              }}
            />
            <button
              type="button"
              className="eye-btn"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            >
              <EyeIcon off={showPassword} />
            </button>
          </div>
        </div>

        {wajibCaptcha && konfigCaptcha && (
          <div className="field-group-spaced">
            {konfigCaptcha.mode === "adaptif" && (
              <p
                role="status"
                style={{
                  margin: "0 0 8px",
                  color: "#5b6b66",
                  fontSize: "clamp(12.5px, 3.6vw, 13.5px)",
                  lineHeight: 1.5,
                }}
              >
                Untuk keamanan, selesaikan verifikasi berikut.
              </p>
            )}
            <TurnstileWidget
              ref={turnstileRef}
              siteKey={konfigCaptcha.siteKey}
              onToken={setTokenCaptcha}
            />
          </div>
        )}

        <div className="ingat-row">
          <label className="ingat-label" htmlFor="ingat-saya">
            <input
              id="ingat-saya"
              type="checkbox"
              className="ingat-input"
              checked={ingatSaya}
              onChange={(e) => setIngatSaya(e.target.checked)}
            />
            <span
              className={`ingat-box${ingatSaya ? " ingat-box-aktif" : ""}`}
              aria-hidden="true"
            >
              {ingatSaya && <CheckIcon />}
            </span>
            <span className="ingat-teks">
              Ingat saya di perangkat ini selama 60 hari
            </span>
          </label>
        </div>

        <div className="forgot-row">
          <button
            type="button"
            className="forgot-link"
            style={{ background: "none", border: "none", cursor: "pointer", font: "inherit", padding: 0 }}
            onClick={() => {
              setEmailLupa("");
              setErrorLupa("");
              setLupaTerkirim(false);
              setModalLupa(true);
            }}
          >
            Lupa Kata Sandi?
          </button>
        </div>

        {loginError && (
          <p className="form-error" role="alert">
            {loginError}
          </p>
        )}

        <button type="submit" className="submit-btn" disabled={sedangVerifikasi}>
          {sedangVerifikasi ? "Memverifikasi…" : "Masuk"} <LoginArrowIcon />
        </button>
      </form>

      <div className="login-footer">
        <p className="line1">Sistem Informasi Presensi &amp; Gaji Guru</p>
        <p className="line2">© 2025 YPP Iqomatur Risalah</p>
      </div>

      {modalLupa && (
        <div
          className="s-modal-backdrop"
          onClick={() => setModalLupa(false)}
          role="presentation"
        >
          <div
            className="s-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lupa-judul"
            style={{ position: "relative" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Tutup"
              onClick={() => setModalLupa(false)}
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                width: 48,
                height: 48,
                border: "none",
                borderRadius: "50%",
                background: "#eef4f0",
                color: "#44534d",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <CloseIcon />
            </button>
            <h2 className="s-modal-title" id="lupa-judul" style={{ marginTop: 0 }}>
              Lupa Kata Sandi
            </h2>
            {lupaTerkirim ? (
              <>
                <p className="s-modal-text" role="status">
                  Pengajuan terkirim. Admin Sekolah akan meninjau dan
                  mengatur ulang kata sandi Anda.
                </p>
                <button
                  type="button"
                  className="s-btn-green"
                  onClick={() => setModalLupa(false)}
                >
                  Selesai
                </button>
              </>
            ) : (
              <>
                <p className="s-modal-text">
                  Masukkan email akun Anda. Pengajuan akan diteruskan ke
                  Admin Sekolah untuk ditinjau; kata sandi lama tetap berlaku
                  sampai pengajuan di-ACC.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const email = emailLupa.trim().toLowerCase();
                    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                      const pesan = "Masukkan alamat email yang valid.";
                      setErrorLupa(pesan);
                      mintaPopupHasil({
                        sukses: false,
                        judul: "Pengajuan Gagal Dikirim",
                        pesan,
                      });
                      return;
                    }
                    /* Pengajuan kini dicatat di SERVER lewat endpoint
                       publik auth/lupa-sandi (pengerasan 2026-12-10):
                       jalur domain lama mensyaratkan sesi sehingga
                       pengajuan dari halaman masuk diam-diam gagal.
                       Server selalu menjawab generik — dedupe &
                       penahan per IP terjadi di sana; pesan sukses
                       yang sama selalu ditampilkan di sini. Antrean
                       Admin Sekolah membacanya dari domain server. */
                    void kirimLupaSandiPublik(email);
                    setErrorLupa("");
                    setLupaTerkirim(true);
                    mintaPopupHasil({
                      sukses: true,
                      judul: "Pengajuan Terkirim",
                      pesan: "Pengajuan lupa kata sandi diteruskan ke Admin Sekolah. Kata sandi lama tetap berlaku sampai pengajuan di-ACC.",
                    });
                  }}
                >
                  <label className="field-label" htmlFor="email-lupa">
                    Email Akun
                  </label>
                  <div className="field">
                    <IdBadgeIcon />
                    <input
                      id="email-lupa"
                      type="email"
                      placeholder="Contoh: nama@ypp.sch.id"
                      autoComplete="email"
                      value={emailLupa}
                      onChange={(e) => {
                        setEmailLupa(e.target.value);
                        setErrorLupa("");
                      }}
                    />
                  </div>
                  {errorLupa && (
                    <p className="form-error" role="alert">
                      {errorLupa}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="s-btn-green"
                    style={{ width: "100%", marginTop: 18 }}
                  >
                    Kirim Pengajuan
                  </button>
                </form>
                <button
                  type="button"
                  className="s-btn-ghost"
                  onClick={() => setModalLupa(false)}
                >
                  Batal
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
