import "./loading-screen.css";

/**
 * Layar memuat bermerek untuk loading.tsx (akar app & segmen admin):
 * logo topi wisuda berdenyut halus + teks "Memuat…".
 */
export default function LoadingScreen() {
  return (
    <div className="ls-layar" role="status" aria-live="polite" aria-label="Memuat…">
      <div className="ls-logo" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="#ffffff">
          <path d="M12 3.6 22.2 8.7 12 13.8 1.8 8.7 12 3.6Z" />
          <path d="M5.9 11.2v4.1c0 1.6 2.7 3 6.1 3s6.1-1.4 6.1-3v-4.1l-6.1 3.1-6.1-3.1Z" />
          <path d="M20.9 10.2v4.6c0 .5.4.9.9.9s.9-.4.9-.9v-4.6l-1.8-.9v.9Z" />
        </svg>
      </div>
      <div className="ls-putar" aria-hidden="true" />
      <p className="ls-teks">Memuat…</p>
    </div>
  );
}
