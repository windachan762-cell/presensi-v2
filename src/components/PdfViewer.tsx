"use client";

/**
 * PENAMPIL PDF SUNGGUHAN (pdf.js) — Presensi V2.
 *
 * Modal layar penuh: semua halaman PDF dirender ke canvas bertumpuk
 * vertikal dengan scroll halus; zoom − / % / + dan Reset me-render
 * ulang pada skala lebih tinggi (tajam, bukan sekadar CSS); pinch-zoom
 * dasar dua jari dan ketuk-dua-kali untuk reset. Worker pdf.js dimuat
 * dari berkas statis proyek "/pdf.worker.min.mjs"; modul pdfjs-dist
 * sendiri diimpor DINAMIS hanya saat penampil dibuka.
 *
 * Dipakai bersama oleh Jadwal guru, Kelola Jadwal admin, pratinjau
 * slip honor guru, dan pratinjau slip admin.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist";
import "./pdf-viewer.css";
import { unduhBerkas } from "../lib/unduh-berkas";
import { kunciGesturApk } from "../lib/jembatan-apk";
import { mintaPopupHasil } from "../lib/popup-hasil";

export interface PropertiPdfViewer {
  /** Judul berkas yang tampil di kepala penampil. */
  judul: string;
  /** Isi PDF; null = keadaan kosong yang rapi. */
  sumber: Blob | ArrayBuffer | null;
  /** Nama berkas saat diunduh dari dalam penampil. */
  namaUnduh: string;
  onClose: () => void;
}

type Status = "memuat" | "siap" | "gagal" | "kosong";

const ZOOM_MIN = 0.5;
const ZOOM_MAKS = 3;
const LANGKAH_ZOOM = 0.25;

function PdfGlyph() {
  return (
    <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 2.8h7.6L19 7.7v12.5a1.3 1.3 0 0 1-1.3 1.3H6.5a1.3 1.3 0 0 1-1.3-1.3V4.1a1.3 1.3 0 0 1 1.3-1.3Z" />
      <path d="M13.8 2.8v5.2H19" />
      <text x="12.1" y="17.4" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="currentColor" stroke="none">
        PDF
      </text>
    </svg>
  );
}

function DownloadGlyph() {
  return (
    <svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v10.5" />
      <path d="m6.8 10.2 5.2 5.2 5.2-5.2" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

function CloseGlyph() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export default function PdfViewer({ judul, sumber, namaUnduh, onClose }: PropertiPdfViewer) {
  const [status, setStatus] = useState<Status>(sumber ? "memuat" : "kosong");
  const [pesanGagal, setPesanGagal] = useState("");
  const [jumlahHalaman, setJumlahHalaman] = useState(0);
  const [halamanAktif, setHalamanAktif] = useState(1);
  const [zoom, setZoom] = useState(1);
  /* Penghitung percobaan ulang: menaikkan nilai ini memuat ulang berkas. */
  const [percobaan, setPercobaan] = useState(0);

  const wadahRef = useRef<HTMLDivElement>(null);
  const tutupRef = useRef<HTMLButtonElement>(null);
  const kanvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const muatRef = useRef<PDFDocumentLoadingTask | null>(null);
  const tugasRef = useRef<RenderTask[]>([]);
  const generasiRef = useRef(0);
  const penunjukRef = useRef(new Map<number, { x: number; y: number }>());
  const jarakCubitRef = useRef(0);
  const ketukTerakhirRef = useRef(0);

  /* Kunci scroll badan + tutup dengan Escape selama penampil terbuka. */
  useEffect(() => {
    /* Kunci gestur native APK selama penampil terbuka: seret
       menurun/pinch tidak diambil alih pull-to-refresh. */
    const lepasKunci = kunciGesturApk();
    const asal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      lepasKunci();
      document.body.style.overflow = asal;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  /* Muat dokumen setiap kali sumber berubah. */
  useEffect(() => {
    generasiRef.current += 1;
    const generasi = generasiRef.current;
    docRef.current = null;
    setJumlahHalaman(0);
    setHalamanAktif(1);
    setZoom(1);
    if (!sumber) {
      setStatus("kosong");
      return;
    }
    setStatus("memuat");
    setPesanGagal("");
    let batal = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const mentah =
          sumber instanceof Blob ? await sumber.arrayBuffer() : sumber;
        if (batal || generasi !== generasiRef.current) return;
        // Salin agar buffer pemanggil tidak terlepas (detach) oleh pdf.js.
        const data = new Uint8Array(mentah.slice(0));
        const tugasMuat = pdfjs.getDocument({ data });
        muatRef.current = tugasMuat;
        const doc = await tugasMuat.promise;
        if (batal || generasi !== generasiRef.current) {
          void tugasMuat.destroy();
          return;
        }
        docRef.current = doc;
        setJumlahHalaman(doc.numPages);
        setStatus("siap");
      } catch {
        if (batal || generasi !== generasiRef.current) return;
        setPesanGagal(
          "Berkas PDF tidak dapat dibuka di penampil ini. Berkasnya mungkin rusak — silakan unduh untuk membukanya di aplikasi lain."
        );
        setStatus("gagal");
      }
    })();
    return () => {
      batal = true;
    };
  }, [sumber, percobaan]);

  /* Fokus awal ke tombol tutup (aksesibilitas dialog). */
  useEffect(() => {
    tutupRef.current?.focus();
  }, []);

  /* Render semua halaman pada zoom saat ini (render ulang tajam). */
  useEffect(() => {
    if (status !== "siap") return;
    const doc = docRef.current;
    const wadah = wadahRef.current;
    if (!doc || !wadah) return;
    const generasi = generasiRef.current;
    for (const t of tugasRef.current) {
      try {
        t.cancel();
      } catch {
        /* abaikan */
      }
    }
    tugasRef.current = [];
    let batal = false;

    (async () => {
      const lebarTersedia = Math.max(wadah.clientWidth - 28, 200);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (let i = 1; i <= doc.numPages; i++) {
        if (batal || generasi !== generasiRef.current) return;
        const canvas = kanvasRefs.current[i - 1];
        if (!canvas) continue;
        try {
          const page = await doc.getPage(i);
          if (batal || generasi !== generasiRef.current) return;
          const dasar = page.getViewport({ scale: 1 });
          const skala = (lebarTersedia / dasar.width) * zoom * dpr;
          const viewport = page.getViewport({ scale: skala });
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
          canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          const tugas = page.render({ canvas, canvasContext: ctx, viewport });
          tugasRef.current.push(tugas);
          await tugas.promise;
        } catch {
          /* render halaman ini dibatalkan oleh zoom/render berikutnya */
        }
      }
    })();

    return () => {
      batal = true;
    };
  }, [status, zoom, jumlahHalaman]);

  /* Hancurkan dokumen saat penampil ditutup. */
  useEffect(() => {
    return () => {
      generasiRef.current += 1;
      docRef.current = null;
      const tugasMuat = muatRef.current;
      muatRef.current = null;
      if (tugasMuat) void tugasMuat.destroy();
    };
  }, []);

  const unduh = useCallback(() => {
    if (!sumber) return;
    const blob =
      sumber instanceof Blob
        ? sumber
        : new Blob([sumber], { type: "application/pdf" });
    /* Satu jalur unduhan bersama (APK: jembatan native ke folder
       Download; peramban: jangkar blob). Gagal = popup penyebab
       spesifik, pratinjau ini tetap terbuka sebagai cadangan baca. */
    void unduhBerkas(blob, namaUnduh || "dokumen.pdf")
      .then((hasil) =>
        mintaPopupHasil({
          sukses: true,
          judul: "PDF Terunduh",
          pesan:
            hasil.jalur === "apk"
              ? `Berkas tersimpan di ${hasil.lokasi}.`
              : `Berkas ${hasil.namaBerkas} diunduh ke perangkat.`,
        })
      )
      .catch((e: unknown) =>
        mintaPopupHasil({
          sukses: false,
          judul: "Unduhan Gagal",
          pesan:
            e instanceof Error && e.message
              ? e.message
              : "Terjadi kesalahan tak terduga saat menyimpan berkas.",
        })
      );
  }, [sumber, namaUnduh]);

  const aturZoom = useCallback((z: number) => {
    setZoom(Math.min(ZOOM_MAKS, Math.max(ZOOM_MIN, Math.round(z * 100) / 100)));
  }, []);

  const resetZoom = useCallback(() => {
    setZoom(1);
    wadahRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  /* Indikator halaman mengikuti posisi scroll. */
  const onScroll = useCallback(() => {
    const wadah = wadahRef.current;
    if (!wadah) return;
    const ambang = wadah.scrollTop + wadah.clientHeight * 0.35;
    let aktif = 1;
    for (let i = 0; i < kanvasRefs.current.length; i++) {
      const c = kanvasRefs.current[i];
      if (c && c.offsetTop <= ambang) aktif = i + 1;
    }
    setHalamanAktif(aktif);
  }, []);

  /* Pinch-zoom dasar (dua penunjuk) + ketuk dua kali untuk reset. */
  const onPointerDown = (e: React.PointerEvent) => {
    penunjukRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (penunjukRef.current.size === 2) {
      const [a, b] = Array.from(penunjukRef.current.values());
      jarakCubitRef.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!penunjukRef.current.has(e.pointerId)) return;
    penunjukRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (penunjukRef.current.size === 2 && jarakCubitRef.current > 0) {
      const [a, b] = Array.from(penunjukRef.current.values());
      const jarak = Math.hypot(a.x - b.x, a.y - b.y);
      const rasio = jarak / jarakCubitRef.current;
      if (Math.abs(rasio - 1) > 0.04) {
        jarakCubitRef.current = jarak;
        setZoom((z) =>
          Math.min(ZOOM_MAKS, Math.max(ZOOM_MIN, Math.round(z * rasio * 100) / 100))
        );
      }
    }
  };
  const akhiriPenunjuk = (e: React.PointerEvent) => {
    const dua = penunjukRef.current.size === 2;
    penunjukRef.current.delete(e.pointerId);
    if (penunjukRef.current.size < 2) jarakCubitRef.current = 0;
    if (!dua && e.type === "pointerup") {
      const kini = Date.now();
      if (kini - ketukTerakhirRef.current < 320) {
        resetZoom();
        ketukTerakhirRef.current = 0;
      } else {
        ketukTerakhirRef.current = kini;
      }
    }
  };

  return (
    <div className="pv-overlay" role="dialog" aria-modal="true" aria-label={`Penampil PDF: ${judul}`}>
      <div className="pv-kepala">
        <span className="pv-kepala-ikon">
          <PdfGlyph />
        </span>
        <div className="pv-kepala-teks">
          <div className="pv-kepala-judul">{judul}</div>
          <div className="pv-kepala-sub">{namaUnduh}</div>
        </div>
        <div className="pv-kepala-aksi">
          {sumber && (
            <button type="button" className="pv-btn-ikon" aria-label="Unduh PDF" onClick={unduh}>
              <DownloadGlyph />
            </button>
          )}
          <button ref={tutupRef} type="button" className="pv-btn-ikon" aria-label="Tutup penampil PDF" onClick={onClose}>
            <CloseGlyph />
          </button>
        </div>
      </div>

      <div
        ref={wadahRef}
        className="pv-badan"
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={akhiriPenunjuk}
        onPointerCancel={akhiriPenunjuk}
        onDoubleClick={resetZoom}
      >
        {status === "memuat" && (
          <div className="pv-tengah">
            <span className="pv-spinner" aria-hidden="true" />
            <p className="pv-teks-status">Memuat PDF…</p>
          </div>
        )}

        {status === "kosong" && (
          <div className="pv-tengah">
            <span className="pv-ikon-besar">
              <PdfGlyph />
            </span>
            <p className="pv-teks-status pv-teks-judul">{judul}</p>
            <p className="pv-teks-status">
              Berkas PDF untuk dokumen ini belum tersimpan di perangkat ini,
              jadi belum bisa ditampilkan.
            </p>
          </div>
        )}

        {status === "gagal" && (
          <div className="pv-tengah">
            <span className="pv-ikon-besar">
              <PdfGlyph />
            </span>
            <p className="pv-teks-status">{pesanGagal}</p>
            <button
              type="button"
              className="pv-btn-coba"
              onClick={() => setPercobaan((n) => n + 1)}
            >
              Coba Lagi
            </button>
            {sumber && (
              <button type="button" className="pv-btn-unduh" onClick={unduh}>
                <DownloadGlyph />
                Unduh PDF
              </button>
            )}
          </div>
        )}

        {status === "siap" && (
          <div className="pv-halaman-daftar">
            {Array.from({ length: jumlahHalaman }, (_, i) => (
              <canvas
                key={i}
                className="pv-halaman"
                ref={(el) => {
                  kanvasRefs.current[i] = el;
                }}
              />
            ))}
          </div>
        )}
      </div>

      {status === "siap" && (
        <div className="pv-toolbar">
          <button
            type="button"
            className="pv-tool-btn"
            aria-label="Perkecil"
            disabled={zoom <= ZOOM_MIN}
            onClick={() => aturZoom(zoom - LANGKAH_ZOOM)}
          >
            −
          </button>
          <span className="pv-tool-persen">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="pv-tool-btn"
            aria-label="Perbesar"
            disabled={zoom >= ZOOM_MAKS}
            onClick={() => aturZoom(zoom + LANGKAH_ZOOM)}
          >
            +
          </button>
          <span className="pv-tool-divider" aria-hidden="true" />
          <button type="button" className="pv-tool-reset" onClick={resetZoom}>
            Reset
          </button>
          <span className="pv-tool-halaman">
            Hal {halamanAktif} / {jumlahHalaman}
          </span>
        </div>
      )}
    </div>
  );
}
