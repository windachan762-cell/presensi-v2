"use client";

import { useCallback, useEffect, useRef } from "react";
import { kunciGesturApk } from "../lib/jembatan-apk";

/**
 * Papan gambar TTD digital (dipakai Pengaturan Guru & Pengaturan Admin).
 * Garis panduan putus-putus digambar sebagai lapisan HTML di belakang
 * canvas transparan, jadi TIDAK ikut tersimpan. Hasil diekspor sebagai
 * PNG dataURL dengan tepi transparan yang dipangkas rapat ke goresan.
 *
 * onHasil dipanggil setiap goresan selesai (dataURL hasil pangkas) dan
 * saat papan dibersihkan (null).
 */
export default function TtdPad({
  onHasil,
  awal,
}: {
  onHasil: (dataUrl: string | null) => void;
  /* Coretan belum tersimpan dari pemasangan sebelumnya (hasil
     ekspor terpangkas). Digambar ulang ke kanvas agar render
     ulang/remount permukaan tidak mengosongkan TTD yang sedang
     dibuat. */
  awal?: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gambarRef = useRef(false);
  const titikRef = useRef<{ x: number; y: number } | null>(null);
  const adaGoresanRef = useRef(false);

  const LEBAR = 640;
  const TINGGI = 320;

  const eksporTerpangkas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let minX = canvas.width;
    let minY = canvas.height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const alpha = data[(y * canvas.width + x) * 4 + 3];
        if (alpha > 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return null;
    const PAD = 10;
    minX = Math.max(0, minX - PAD);
    minY = Math.max(0, minY - PAD);
    maxX = Math.min(canvas.width - 1, maxX + PAD);
    maxY = Math.min(canvas.height - 1, maxY + PAD);
    const potong = document.createElement("canvas");
    potong.width = maxX - minX + 1;
    potong.height = maxY - minY + 1;
    const pctx = potong.getContext("2d");
    if (!pctx) return null;
    pctx.drawImage(
      canvas,
      minX,
      minY,
      potong.width,
      potong.height,
      0,
      0,
      potong.width,
      potong.height,
    );
    return potong.toDataURL("image/png");
  }, []);

  const posisi = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }, []);

  const mulai = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    gambarRef.current = true;
    const p = posisi(e);
    titikRef.current = p;
    ctx.fillStyle = "#14201c";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
    ctx.fill();
    adaGoresanRef.current = true;
  };

  const gerak = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!gambarRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const dari = titikRef.current;
    if (!canvas || !ctx || !dari) return;
    const ke = posisi(e);
    ctx.strokeStyle = "#14201c";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(dari.x, dari.y);
    ctx.lineTo(ke.x, ke.y);
    ctx.stroke();
    titikRef.current = ke;
  };

  const selesai = () => {
    if (!gambarRef.current) return;
    gambarRef.current = false;
    titikRef.current = null;
    if (adaGoresanRef.current) onHasil(eksporTerpangkas());
  };

  const hapusUlang = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    adaGoresanRef.current = false;
    onHasil(null);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cegah = (e: TouchEvent) => e.preventDefault();
    canvas.addEventListener("touchmove", cegah, { passive: false });
    canvas.addEventListener("touchstart", cegah, { passive: false });
    return () => {
      canvas.removeEventListener("touchmove", cegah);
      canvas.removeEventListener("touchstart", cegah);
    };
  }, []);

  /* Selama papan TTD tampil, kunci gestur native APK
     (pull-to-refresh + geser-tepi-kembali): usap menurun saat
     menggambar di paling atas halaman tidak lagi diambil alih
     APK menjadi refresh yang menghapus coretan. Di peramban
     biasa tidak berpengaruh. */
  useEffect(() => kunciGesturApk(), []);

  /* Gambar ulang coretan belum tersimpan bila papan dipasang
     ulang (render ulang/realtime/fokus tidak boleh mengosongkan
     TTD yang sedang dibuat). Hanya sekali saat pemasangan. */
  const awalRef = useRef(awal);
  useEffect(() => {
    const dataAwal = awalRef.current;
    const canvas = canvasRef.current;
    if (!dataAwal || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      /* Posisikan kembali mendekati tempat semula: ekspor
         terpangkas tidak menyimpan offset, jadi letakkan
         terpusat di atas garis panduan. */
      const skala = Math.min(
        (canvas.width * 0.84) / img.width,
        (canvas.height * 0.62) / img.height,
        1,
      );
      const w = img.width * skala;
      const h = img.height * skala;
      ctx.drawImage(img, (canvas.width - w) / 2, canvas.height * 0.76 - h, w, h);
      adaGoresanRef.current = true;
    };
    img.src = dataAwal;
  }, []);

  return (
    <div>
      <div
        style={{
          position: "relative",
          border: "1.5px solid #cbd5e1",
          borderRadius: 14,
          background: "#ffffff",
          overflow: "hidden",
        }}
      >
        {/* Garis panduan — lapisan HTML, tidak ikut tersimpan */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "8%",
            right: "8%",
            bottom: "24%",
            borderTop: "2px dashed #7d948a",
            pointerEvents: "none",
          }}
        />
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "8%",
            bottom: "calc(24% + 8px)",
            color: "#55645e",
            fontSize: 12,
            pointerEvents: "none",
          }}
        >
          Tanda tangan di atas garis ini
        </span>
        <canvas
          ref={canvasRef}
          width={LEBAR}
          height={TINGGI}
          role="img"
          aria-label="Papan gambar tanda tangan digital"
          style={{
            display: "block",
            width: "100%",
            height: "auto",
            touchAction: "none",
            cursor: "crosshair",
            position: "relative",
            userSelect: "none",
            WebkitUserSelect: "none",
            WebkitTouchCallout: "none",
            overscrollBehavior: "none",
          }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={mulai}
          onPointerMove={gerak}
          onPointerUp={selesai}
          onPointerCancel={selesai}
          onPointerLeave={selesai}
        />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
        <button
          type="button"
          onClick={hapusUlang}
          style={{
            minHeight: 48,
            padding: "10px 18px",
            borderRadius: 10,
            border: "1.5px solid #cbd5e1",
            background: "#ffffff",
            color: "#55645e",
            font: "inherit",
            fontWeight: 700,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          Hapus Ulang
        </button>
      </div>
    </div>
  );
}
