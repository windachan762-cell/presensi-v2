"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "../../../components/PengaturanBersama";

function HeadsetIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 13.5a7.5 7.5 0 0 1 15 0" />
      <rect x="3" y="13" width="4" height="6.5" rx="2" />
      <rect x="17" y="13" width="4" height="6.5" rx="2" />
      <path d="M19.5 19.5c-.5 1.3-1.7 2-3.5 2h-2.5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.3-4.3" />
    </svg>
  );
}

function PersonCheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="8" r="3.4" />
      <path d="M3.5 20c.7-3.2 3.1-4.8 6.5-4.8 1.2 0 2.3.2 3.2.6" />
      <path d="m15.5 19 2 2 3.8-4" />
    </svg>
  );
}

function MoneyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.4" y="6" width="19.2" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.7" />
      <path d="M5.6 9.4h.01M18.4 14.6h.01" strokeWidth="2.4" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2 5 5.8v5.4c0 4.5 3 7.6 7 9.3 4-1.7 7-4.8 7-9.3V5.8L12 3.2Z" />
      <path d="m9.2 11.8 2 2 3.6-3.8" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-8 8c-1.2 0-2.4-.3-3.4-.7L4 20l.8-3.6A8 8 0 1 1 21 12Z" />
      <path d="M8.5 10.5h7M8.5 13.5h4.5" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 2" />
    </svg>
  );
}

const PANDUAN = [
  {
    id: "presensi",
    judul: "Cara Melakukan Presensi Mengajar",
    sub: "Check-in kelas, validasi GPS, & catat JP",
    warna: "mint" as const,
    Icon: PersonCheckIcon,
    jawaban:
      "Buka menu Presensi, pilih sesi mengajar, pastikan berada di area sekolah, ambil foto bukti, periksa JP, lalu Kirim Presensi.",
  },
  {
    id: "slip",
    judul: "Cara Membaca Slip Honor & Gaji",
    sub: "Rincian JP, tunjangan jabatan, & potongan",
    warna: "peach" as const,
    Icon: MoneyIcon,
    jawaban:
      "Buka menu Honor, pilih periode; total bersih = penerimaan (gaji pokok + tunjangan + honor mengajar + honor piket) dikurangi potongan.",
  },
  {
    id: "2fa",
    judul: "Cara Mengaktifkan Verifikasi 2FA",
    sub: "Amankan akun & data slip gaji Anda",
    warna: "pink" as const,
    Icon: ShieldIcon,
    jawaban:
      "Buka Pengaturan > Keamanan Akun & 2FA, nyalakan saklar, gunakan aplikasi autentikator untuk kode OTP 6 digit setiap masuk.",
  },
];

const FAQ = [
  {
    id: "lupa-presensi",
    judul: "Bagaimana jika saya lupa melakukan presensi masuk?",
    jawaban:
      "Hubungi Admin Sekolah untuk koreksi data presensi.",
  },
  {
    id: "gps",
    judul: "Mengapa lokasi GPS saya terdeteksi di luar area sekolah?",
    jawaban:
      "Pastikan GPS aktif dan Anda berada di area sekolah, lalu coba lagi.",
  },
  {
    id: "slip-terbit",
    judul: "Kapan slip honor & gaji bulanan diterbitkan?",
    jawaban:
      "Setelah periode berakhir dan seluruh presensi diverifikasi Admin Sekolah.",
  },
  {
    id: "reset-sandi",
    judul: "Bagaimana cara mereset kata sandi jika lupa?",
    jawaban:
      "Gunakan Lupa Kata Sandi di halaman masuk atau hubungi Admin Sekolah.",
  },
];

export default function BantuanPage() {
  const router = useRouter();
  const [cari, setCari] = useState("");
  const [terbuka, setTerbuka] = useState<string | null>(null);

  const kata = cari.trim().toLowerCase();
  const panduan = useMemo(
    () =>
      PANDUAN.filter(
        (p) =>
          !kata ||
          p.judul.toLowerCase().includes(kata) ||
          p.sub.toLowerCase().includes(kata)
      ),
    [kata]
  );
  const faq = useMemo(
    () => FAQ.filter((f) => !kata || f.judul.toLowerCase().includes(kata)),
    [kata]
  );
  const kosong = panduan.length === 0 && faq.length === 0;

  const alih = (id: string) =>
    setTerbuka((sebelum) => (sebelum === id ? null : id));

  return (
    <main className="s-page s-page-sub">
      <header className="s-subheader s-subheader-left">
        <button
          type="button"
          className="s-back-btn"
          aria-label="Kembali"
          onClick={() => router.back()}
        >
          <ArrowLeftIcon />
        </button>
        <div className="s-subheader-text s-subheader-text-left">
          <h1 className="s-subheader-title">Bantuan &amp; Panduan</h1>
          <p className="s-subheader-sub">YPP Iqomatur Risalah</p>
        </div>
        <span className="s-headset-box">
          <HeadsetIcon />
        </span>
      </header>

      <div className="s-content">
        <div className="s-field s-search-field">
          <SearchIcon />
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari panduan atau kendala..."
            aria-label="Cari panduan atau kendala"
          />
        </div>

        {kosong ? (
          <p className="s-empty" role="status">
            Tidak ada hasil untuk pencarian ini.
          </p>
        ) : null}

        {panduan.length > 0 ? (
          <>
            <div className="s-section-head">
              <h2 className="s-section-title">Panduan Cepat</h2>
              <span className="s-total-pill">3 Langkah Utama</span>
            </div>
            <div className="s-stack">
              {panduan.map(({ id, judul, sub, warna, Icon, jawaban }) => (
                <section className="s-card s-akordeon" key={id}>
                  <button
                    type="button"
                    className="s-akordeon-head"
                    aria-expanded={terbuka === id}
                    onClick={() => alih(id)}
                  >
                    <span className={`s-menu-box s-menu-box-${warna}`}>
                      <Icon />
                    </span>
                    <span className="s-akordeon-text">
                      <span className="s-akordeon-title">{judul}</span>
                      <span className="s-akordeon-sub">{sub}</span>
                    </span>
                    <span
                      className={`s-chev${terbuka === id ? " s-chev-open" : ""}`}
                    >
                      <ChevronIcon />
                    </span>
                  </button>
                  {terbuka === id ? (
                    <p className="s-akordeon-body">{jawaban}</p>
                  ) : null}
                </section>
              ))}
            </div>
          </>
        ) : null}

        {faq.length > 0 ? (
          <>
            <div className="s-section-head">
              <h2 className="s-section-title">Pertanyaan Umum (FAQ)</h2>
            </div>
            <section className="s-menu-card">
              {faq.map(({ id, judul, jawaban }) => (
                <div className="s-faq-item" key={id}>
                  <button
                    type="button"
                    className="s-faq-head"
                    aria-expanded={terbuka === id}
                    onClick={() => alih(id)}
                  >
                    <span className="s-faq-title">{judul}</span>
                    <span
                      className={`s-chev${terbuka === id ? " s-chev-open" : ""}`}
                    >
                      <ChevronIcon />
                    </span>
                  </button>
                  {terbuka === id ? (
                    <p className="s-akordeon-body s-faq-body">{jawaban}</p>
                  ) : null}
                </div>
              ))}
            </section>
          </>
        ) : null}

        <section className="s-contact-card">
          <div className="s-contact-head">
            <span className="s-contact-box">
              <ChatIcon />
            </span>
            <h2 className="s-contact-title">Hubungi Admin Sekolah</h2>
          </div>
          <p className="s-contact-text">
            Mengalami kendala teknis atau butuh koreksi data? Tim Admin Sekolah
            YPP Iqomatur Risalah siap membantu Anda.
          </p>
          <p className="s-contact-jam">
            <ClockIcon />
            Senin – Sabtu, 07.00 – 15.00 WIB
          </p>
          <a
            className="s-wa-btn"
            href="https://wa.me/6281234567890"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ChatIcon />
            Hubungi WhatsApp Admin Sekolah
          </a>
        </section>
      </div>
    </main>
  );
}
