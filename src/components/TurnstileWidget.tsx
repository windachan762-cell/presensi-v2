"use client";

/* Widget Cloudflare Turnstile (render eksplisit). Skrip Cloudflare
   hanya dimuat saat komponen ini dipakai — halaman login tanpa
   CAPTCHA aktif tidak memuat apa pun dari pihak ketiga. Token dari
   callback bersifat sekali pakai: sesudah satu percobaan verifikasi,
   induk memanggil reset() lewat ref agar token segar diterbitkan. */

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";

interface OpsiRenderTurnstile {
  sitekey: string;
  language?: string;
  theme?: "auto" | "light" | "dark";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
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

const TurnstileWidget = forwardRef<
  PeganganTurnstile,
  { siteKey: string; onToken: (token: string) => void }
>(function TurnstileWidget({ siteKey, onToken }, ref) {
  const wadahRef = useRef<HTMLDivElement>(null);
  const idRef = useRef<string | null>(null);
  const apiRef = useRef<ApiTurnstile | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useImperativeHandle(ref, () => ({
    reset() {
      if (apiRef.current && idRef.current) {
        try {
          apiRef.current.reset(idRef.current);
        } catch {
          /* widget sudah dibuang — abaikan */
        }
      }
    },
  }));

  useEffect(() => {
    let batal = false;
    muatSkrip()
      .then((api) => {
        if (batal || !wadahRef.current) return;
        apiRef.current = api;
        idRef.current = api.render(wadahRef.current, {
          sitekey: siteKey,
          language: "id",
          theme: "auto",
          callback: (token) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(""),
          "error-callback": () => onTokenRef.current(""),
        });
      })
      .catch(() => {
        /* Skrip gagal dimuat: token tidak pernah terbit, halaman
           login berpesan jujur saat verifikasi tak terjangkau. */
      });
    return () => {
      batal = true;
      if (apiRef.current && idRef.current) {
        try {
          apiRef.current.remove(idRef.current);
        } catch {
          /* abaikan */
        }
        idRef.current = null;
      }
    };
  }, [siteKey]);

  return (
    <div
      ref={wadahRef}
      aria-live="polite"
      style={{ minHeight: 65, display: "flex", justifyContent: "center" }}
    />
  );
});

export default TurnstileWidget;
