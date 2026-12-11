"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFotoBuktiServer } from "../lib/foto-klien";
import { kunciGesturApk } from "../lib/jembatan-apk";

/* Foto bukti di halaman detail (dipakai /detail, /detail-piket,
   /detail-ditolak): foto bisa diklik untuk membuka penampil popup
   layar penuh. Di dalam popup, memperbesar/mengecilkan HANYA dengan
   gerakan cubit (pinch) dua jari — tidak ada bilah alat zoom di foto
   (bilah −/+/Reset hanya ada di penampil PDF /jadwal). */

const LOKASI = "Area Sekolah YPP Iqomatur Risalah";
const MIN_SCALE = 1;
const MAX_SCALE = 3;

function CameraSmallIcon() {
  return (
    <svg width={26} height={26}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 8h2.2l1.7-2.6a1 1 0 0 1 .84-.45h6.52a1 1 0 0 1 .84.45L17.8 8H20a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8Z" />
      <circle cx="12" cy="13.2" r="3.4" />
    </svg>
  );
}

function PinSmallIcon() {
  return (
    <svg width={20} height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21s-6.8-5.6-6.8-10.4a6.8 6.8 0 1 1 13.6 0C18.8 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.2" r="2.5" />
    </svg>
  );
}

function ZoomInIcon() {
  return (
    <svg width={19} height={19}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20.5 20.5-4.6-4.6" />
      <path d="M11 8.2v5.6M8.2 11h5.6" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width={22} height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

interface Point {
  x: number;
  y: number;
}

const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

/* Jepit pergeseran agar foto tidak lepas jauh dari area tampil */
function clampPan(t: Point, scale: number, stageW: number, stageH: number): Point {
  if (scale <= 1) return { x: 0, y: 0 };
  const maxX = ((scale - 1) / 2) * stageW + 48;
  const maxY = ((scale - 1) / 2) * stageH + 48;
  return {
    x: Math.min(maxX, Math.max(-maxX, t.x)),
    y: Math.min(maxY, Math.max(-maxY, t.y)),
  };
}

export interface FotoBuktiProps {
  photoSrc: string;
  photoAlt: string;
  photoDate: string;
  /** Id foto bukti di server (Turso). Bila terisi, foto dimuat dari
   *  /api/db/foto/bukti/<id>; bila server menjawab 404 berarti foto
   *  sudah otomatis terhapus setelah 60 hari → placeholder khusus. */
  fotoId?: string;
}

export default function FotoBukti({ photoSrc, photoAlt, photoDate, fotoId }: FotoBuktiProps) {
  const [open, setOpen] = useState(false);
  /* Foto gagal dimuat (berkas rusak/hilang): tampilkan placeholder,
     jangan kotak kosong / ikon gambar rusak bawaan peramban. */
  const [gagalMuat, setGagalMuat] = useState(false);
  /* Foto server tidak ditemukan lagi = sudah terhapus (>60 hari). */
  const [terhapus, setTerhapus] = useState(false);

  /* Foto server dibaca ber-header otorisasi (lib/foto-klien) —
     <img> mentah ke route foto bergantung cookie sesi yang hilang
     sesudah aplikasi ditutup-buka, sehingga foto yang ada di server
     tampil sebagai "sudah dihapus". 404 server = memang terhapus
     (>60 hari); kegagalan lain = gagal muat, bukan terhapus. */
  const fotoServer = useFotoBuktiServer(fotoId ?? null);
  const srcEfektif = fotoId ? (fotoServer.src ?? "") : photoSrc;

  useEffect(() => {
    setGagalMuat(false);
    setTerhapus(false);
  }, [srcEfektif]);

  useEffect(() => {
    if (!fotoId) return;
    if (fotoServer.terhapus && !fotoServer.memuat) setTerhapus(true);
    else if (fotoServer.gagal) setGagalMuat(true);
  }, [fotoId, fotoServer.terhapus, fotoServer.gagal, fotoServer.memuat]);

  const tanganiGalat = () => {
    setGagalMuat(true);
  };
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef(new Map<number, Point>());
  const pinchRef = useRef<{
    startDist: number;
    startScale: number;
    startMid: Point; // relatif ke sudut stage
    startPan: Point;
  } | null>(null);
  const dragRef = useRef<{ start: Point; startPan: Point } | null>(null);
  const scaleRef = useRef(1);
  const panRef = useRef<Point>({ x: 0, y: 0 });
  const movedRef = useRef(false);

  const applyTransform = useCallback((s: number, t: Point) => {
    scaleRef.current = s;
    panRef.current = t;
    setScale(s);
    setPan(t);
  }, []);

  const resetZoom = useCallback(() => {
    pointersRef.current.clear();
    pinchRef.current = null;
    dragRef.current = null;
    movedRef.current = false;
    applyTransform(1, { x: 0, y: 0 });
  }, [applyTransform]);

  const openViewer = useCallback(() => {
    resetZoom(); // popup selalu mulai dari skala 1x
    setOpen(true);
  }, [resetZoom]);

  const close = useCallback(() => {
    setOpen(false);
    resetZoom();
  }, [resetZoom]);

  /* Kunci gulir halaman belakang + tombol Escape selama popup terbuka */
  useEffect(() => {
    if (!open) return;
    /* Kunci gestur native APK selama penampil terbuka: seret
       menurun/pinch tidak diambil alih pull-to-refresh. */
    const lepasKunci = kunciGesturApk();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      lepasKunci();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  /* ---------- Gestur cubit (pinch) + seret (pan) via Pointer Events ---------- */

  const stagePoint = (clientX: number, clientY: number): Point => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: clientX, y: clientY };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (pointersRef.current.size === 0) movedRef.current = false;
    pointersRef.current.set(e.pointerId, stagePoint(e.clientX, e.clientY));

    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      pinchRef.current = {
        startDist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        startScale: scaleRef.current,
        startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        startPan: { ...panRef.current },
      };
      dragRef.current = null;
    } else if (pointersRef.current.size === 1) {
      dragRef.current = {
        start: stagePoint(e.clientX, e.clientY),
        startPan: { ...panRef.current },
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, stagePoint(e.clientX, e.clientY));
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const center = { x: rect.width / 2, y: rect.height / 2 };

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const [a, b] = Array.from(pointersRef.current.values());
      const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const pinch = pinchRef.current;
      const nextScale = clampScale(pinch.startScale * (dist / pinch.startDist));
      /* Titik foto yang berada di tengah cubit dipertahankan di bawah cubit */
      const content = {
        x: (pinch.startMid.x - center.x - pinch.startPan.x) / pinch.startScale,
        y: (pinch.startMid.y - center.y - pinch.startPan.y) / pinch.startScale,
      };
      const nextPan = clampPan(
        {
          x: mid.x - center.x - content.x * nextScale,
          y: mid.y - center.y - content.y * nextScale,
        },
        nextScale,
        rect.width,
        rect.height
      );
      movedRef.current = true;
      applyTransform(nextScale, nextPan);
    } else if (pointersRef.current.size === 1 && dragRef.current) {
      if (scaleRef.current <= 1) return;
      const now = stagePoint(e.clientX, e.clientY);
      const dx = now.x - dragRef.current.start.x;
      const dy = now.y - dragRef.current.start.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) movedRef.current = true;
      const nextPan = clampPan(
        { x: dragRef.current.startPan.x + dx, y: dragRef.current.startPan.y + dy },
        scaleRef.current,
        rect.width,
        rect.height
      );
      applyTransform(scaleRef.current, nextPan);
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      dragRef.current = null;
    } else if (pointersRef.current.size === 1) {
      /* Satu jari tersisa setelah cubit: jadikan awal seret baru */
      const [only] = Array.from(pointersRef.current.values());
      dragRef.current = { start: only, startPan: { ...panRef.current } };
    }
    if (scaleRef.current <= 1) applyTransform(1, { x: 0, y: 0 });
  };

  /* Klik latar gelap menutup — kecuali bila klik itu sisa akhir gestur cubit/seret */
  const onOverlayClick = () => {
    if (movedRef.current) {
      movedRef.current = false;
      return;
    }
    close();
  };

  return (
    <>
      {fotoId && fotoServer.memuat ? (
        <div className="d-photo-wrap d-photo-gagal" role="img" aria-label="Memuat foto bukti">
          <CameraSmallIcon />
          <span>Memuat foto bukti…</span>
        </div>
      ) : terhapus ? (
        <div className="d-photo-wrap d-photo-gagal" role="img" aria-label="Foto bukti sudah dihapus">
          <CameraSmallIcon />
          <span>Foto bukti sudah dihapus (lebih dari 60 hari)</span>
        </div>
      ) : gagalMuat || !srcEfektif ? (
        <div className="d-photo-wrap d-photo-gagal" role="img" aria-label="Foto tidak dapat dimuat">
          <CameraSmallIcon />
          <span>
            {gagalMuat
              ? "Foto bukti gagal dimuat. Periksa koneksi lalu coba lagi."
              : "Foto bukti tidak tersimpan untuk sesi ini."}
          </span>
        </div>
      ) : (
      <div
        className="d-photo-wrap d-photo-clickable"
        role="button"
        tabIndex={0}
        aria-label="Perbesar foto bukti"
        onClick={openViewer}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openViewer();
          }
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="d-photo"
          src={srcEfektif}
          alt={photoAlt}
          onError={tanganiGalat}
        />
        <span className="d-photo-zoom-hint" aria-hidden="true">
          <ZoomInIcon />
        </span>
        <div className="d-photo-overlay">
          <p className="d-photo-line">
            <CameraSmallIcon />
            {photoDate}
          </p>
          <p className="d-photo-line">
            <PinSmallIcon />
            {LOKASI}
          </p>
        </div>
      </div>
      )}

      {open && (
        <div
          className="fv-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Penampil foto bukti"
          onClick={onOverlayClick}
        >
          <button type="button" className="fv-close" onClick={close} aria-label="Tutup penampil foto">
            <XIcon />
          </button>

          <div
            ref={stageRef}
            className="fv-stage"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
          >
            <div
              className="fv-frame"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})` }}
              onClick={(e) => e.stopPropagation()}
            >
              {terhapus ? (
                <div className="fv-gagal" role="img" aria-label="Foto bukti sudah dihapus">
                  <CameraSmallIcon />
                  <span>Foto bukti sudah dihapus (lebih dari 60 hari)</span>
                </div>
              ) : gagalMuat ? (
                <div className="fv-gagal" role="img" aria-label="Foto tidak dapat dimuat">
                  <CameraSmallIcon />
                  <span>Foto tidak dapat dimuat</span>
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  className="fv-img"
                  src={srcEfektif}
                  alt={photoAlt}
                  draggable={false}
                  onError={tanganiGalat}
                />
              )}
            </div>
          </div>

          <div className="fv-caption" onClick={(e) => e.stopPropagation()}>
            <p className="d-photo-line">
              <CameraSmallIcon />
              {photoDate}
            </p>
            <p className="d-photo-line">
              <PinSmallIcon />
              {LOKASI}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
