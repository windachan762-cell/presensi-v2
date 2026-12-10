"use client";

/* Widget Cloudflare Turnstile (render eksplisit) dalam wadah
   bermerek "Verifikasi Keamanan" (pempercantik CAPTCHA 2026-12-10).

   Skrip Cloudflare hanya dimuat saat komponen ini dipakai — halaman
   login tanpa CAPTCHA aktif tidak memuat apa pun dari pihak ketiga.
   Token dari callback bersifat sekali pakai: sesudah satu percobaan
   verifikasi, induk memanggil reset() lewat ref agar token segar
   diterbitkan (kontrak reset TIDAK berubah).

   Opsi resmi (dokumentasi Cloudflare Turnstile, widget
   configurations): theme "light", language "id" (ISO 639-1), dan
   callback resmi callback / error-callback / expired-callback /
   timeout-callback yang menggerakkan status wadah:
   Memuat → Menunggu → Berhasil / Gagal (ada tombol Coba Lagi) /
   Kedaluwarsa (widget diatur ulang otomatis). Logika token tidak
   berubah dari versi sebelumnya. */

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import "./turnstile.css";

interface OpsiRenderTurnstile {
  sitekey: string;
  language?: string;
  theme?: "auto" | "light" | "dark";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
  "timeout-callback"?: () => void;
}

interface ApiTurnstile {
  render: (wadah: HTMLElement, opsi: OpsiRenderTurnstile) => string;
  reset: (idWidget: string) => void;
  remove: (idWidget: string) => void;
}

declare global {
  interface Window {
    turnstile?: ApiTurnstile;
  }
}

const URL_SKRIP =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let janjiSkrip: Promise<ApiTurnstile> | null = null;

function muatSkrip(): Promise<ApiTurnstile> {
  if (typeof window !== "undefined" && window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (janjiSkrip) return janjiSkrip;
  janjiSkrip = new Promise<ApiTurnstile>((resolve, reject) => {
    const skrip = document.createElement("script");
    skrip.src = URL_SKRIP;
    skrip.async = true;
    skrip.defer = true;
    skrip.onload = () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error("API Turnstile tidak tersedia."));
    };
    skrip.onerror = () => {
      janjiSkrip = null;
      reject(new Error("Skrip Turnstile gagal dimuat."));
    };
    document.head.appendChild(skrip);
  });
  return janjiSkrip;
}

export interface PeganganTurnstile {
  reset: () => void;
}

type StatusCaptcha = "memuat" | "menunggu" | "berhasil" | "gagal" | "kedaluwarsa";

const TEKS_STATUS: Record<StatusCaptcha, string> = {
  memuat: "Memuat…",
  menunggu: "Menunggu",
  berhasil: "Berhasil",
  gagal: "Gagal",
  kedaluwarsa: "Kedaluwarsa",
};

function PerisaiIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3 5 5.8v5.4c0 4.3 2.9 7.4 7 9.3 4.1-1.9 7-5 7-9.3V5.8L12 3Z" />
      <path d="m9.2 11.8 2 2 3.6-3.9" />
    </svg>
  );
}

const TurnstileWidget = forwardRef<
  PeganganTurnstile,
  { siteKey: string; onToken: (token: string) => void }
>(function TurnstileWidget({ siteKey, onToken }, ref) {
  const wadahRef = useRef<HTMLDivElement>(null);
  const idRef = useRef<string | null>(null);
  const apiRef = useRef<ApiTurnstile | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const [status, setStatus] = useState<StatusCaptcha>("memuat");
  const [catatan, setCatatan] = useState("");
  const statusRef = useRef<StatusCaptcha>("memuat");
  const ubahStatus = useCallback((s: StatusCaptcha, note = "") => {
    statusRef.current = s;
    setStatus(s);
    setCatatan(note);
  }, []);

  const renderWidget = useCallback(() => {
    muatSkrip()
      .then((api) => {
        if (!wadahRef.current) return;
        apiRef.current = api;
        if (idRef.current) {
          try {
            api.remove(idRef.current);
          } catch {
            /* abaikan */
          }
          idRef.current = null;
        }
        idRef.current = api.render(wadahRef.current, {
          sitekey: siteKey,
          language: "id",
          theme: "light",
          callback: (token) => {
            ubahStatus("berhasil");
            onTokenRef.current(token);
          },
          "expired-callback": () => {
            onTokenRef.current("");
            ubahStatus(
              "kedaluwarsa",
              "Kode verifikasi kedaluwarsa — verifikasi diulang otomatis.",
            );
            if (apiRef.current && idRef.current) {
              try {
                apiRef.current.reset(idRef.current);
              } catch {
                /* abaikan */
              }
            }
          },
          "error-callback": () => {
            onTokenRef.current("");
            ubahStatus(
              "gagal",
              "Verifikasi tidak dapat berjalan. Periksa koneksi internet, lalu coba lagi.",
            );
          },
          "timeout-callback": () => {
            onTokenRef.current("");
            ubahStatus(
              "gagal",
              "Waktu verifikasi habis. Silakan coba lagi.",
            );
          },
        });
        if (statusRef.current !== "berhasil") ubahStatus("menunggu");
      })
      .catch(() => {
        ubahStatus(
          "gagal",
          "Verifikasi gagal dimuat. Periksa koneksi internet, lalu coba lagi.",
        );
      });
  }, [siteKey, ubahStatus]);

  useImperativeHandle(ref, () => ({
    reset() {
      if (apiRef.current && idRef.current) {
        try {
          apiRef.current.reset(idRef.current);
        } catch {
          /* widget sudah dibuang — abaikan */
        }
      }
      ubahStatus("menunggu");
    },
  }));

  useEffect(() => {
    renderWidget();
    return () => {
      if (apiRef.current && idRef.current) {
        try {
          apiRef.current.remove(idRef.current);
        } catch {
          /* abaikan */
        }
        idRef.current = null;
      }
    };
  }, [renderWidget]);

  return (
    <div className={`ts-shell ts-${status}`}>
      <div className="ts-head">
        <span className="ts-shield">
          <PerisaiIcon />
        </span>
        <span className="ts-title">Verifikasi Keamanan</span>
        <span className="ts-status" role="status">
          {TEKS_STATUS[status]}
        </span>
      </div>
      <div className="ts-body">
        <div ref={wadahRef} className="ts-mount" aria-live="polite" />
        {status === "memuat" && (
          <p className="ts-note ts-note-melayang">Memuat verifikasi keamanan…</p>
        )}
        {catatan && status !== "gagal" && (
          <p className="ts-note">{catatan}</p>
        )}
        {status === "gagal" && (
          <>
            {catatan && <p className="ts-note ts-note-gagal">{catatan}</p>}
            <button
              type="button"
              className="ts-retry"
              onClick={() => {
                ubahStatus("memuat");
                renderWidget();
              }}
            >
              Coba Lagi
            </button>
          </>
        )}
      </div>
    </div>
  );
});

export default TurnstileWidget;
