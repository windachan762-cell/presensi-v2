"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { kunciGesturApk } from "../lib/jembatan-apk";
import "./potong-foto.css";

/**
 * Pemotong foto profil: kotak potong persegi dengan pratinjau
 * lingkaran (avatar tampil bulat di semua permukaan). Foto bisa
 * digeser (seret sentuh/mouse), diperbesar/diperkecil (pinch dua
 * jari, roda mouse, slider, tombol −/+), lalu hasil potong persegi
 * 512×512 diserahkan ke pemanggil untuk disimpan lewat jalur foto
 * profil yang sudah ada. Gestur di dalam pemotong mengunci gestur
 * native APK (pull-refresh + geser-tepi) selama terbuka.
 */

const ZOOM_MIN = 1;
const ZOOM_MAKS = 4;
const UKURAN_HASIL = 512;

interface Keadaan {
  /** Perbesaran relatif terhadap skala "pas menutup kotak". */
  zoom: number;
  /** Posisi sudut kiri-atas foto relatif kotak (px layar, ≤ 0). */
  x: number;
  y: number;
}

export default function PotongFotoProfil({
  berkas,
  onSimpan,
  onBatal,
  onGalat,
}: {
  berkas: File;
  onSimpan: (dataUrl: string) => void;
  onBatal: () => void;
  onGalat: (pesan: string) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [alami, setAlami] = useState<{ w: number; h: number } | null>(null);
  const [kotak, setKotak] = useState(0);
  const [keadaan, setKeadaan] = useState<Keadaan>({ zoom: 1, x: 0, y: 0 });
  const [menyimpan, setMenyimpan] = useState(false);
  const panggungRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const penunjukRef = useRef(new Map<number, { x: number; y: number }>());
  const jepitRef = useRef<{ jarak: number; zoom: number } | null>(null);
  const keadaanRef = useRef(keadaan);
  keadaanRef.current = keadaan;
  const alamiRef = useRef(alami);
  alamiRef.current = alami;
  const kotakRef = useRef(kotak);
  kotakRef.current = kotak;

  /* Kunci gestur APK + kunci gulir halaman selama pemotong terbuka. */
  useEffect(() => {
    const lepas = kunciGesturApk();
    const overflowLama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKunci = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBatal();
    };
    window.addEventListener("keydown", onKunci);
    return () => {
      lepas();
      document.body.style.overflow = overflowLama;
      window.removeEventListener("keydown", onKunci);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const u = URL.createObjectURL(berkas);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [berkas]);

  /* Ukur kotak potong (persegi mengikuti lebar kartu). */
  useEffect(() => {
    const el = panggungRef.current;
    if (!el) return;
    const ukur = () => setKotak(el.clientWidth);
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const skalaDasar = useCallback((): number => {
    const a = alamiRef.current;
    const k = kotakRef.current;
    if (!a || !k) return 1;
    return Math.max(k / a.w, k / a.h);
  }, []);

  /** Jepit posisi agar foto selalu menutup seluruh kotak. */
  const jepit = useCallback(
    (k: Keadaan): Keadaan => {
      const a = alamiRef.current;
      const s = kotakRef.current;
      if (!a || !s) return k;
      const zoom = Math.min(ZOOM_MAKS, Math.max(ZOOM_MIN, k.zoom));
      const skala = skalaDasar() * zoom;
      const lebar = a.w * skala;
      const tinggi = a.h * skala;
      return {
        zoom,
        x: Math.min(0, Math.max(s - lebar, k.x)),
        y: Math.min(0, Math.max(s - tinggi, k.y)),
      };
    },
    [skalaDasar],
  );

  const pusatkan = useCallback(() => {
    const a = alamiRef.current;
    const s = kotakRef.current;
    if (!a || !s) return;
    const skala = skalaDasar();
    setKeadaan(
      jepit({ zoom: 1, x: (s - a.w * skala) / 2, y: (s - a.h * skala) / 2 }),
    );
  }, [jepit, skalaDasar]);

  /* Sesudah foto + kotak diketahui: tampil pas di tengah. */
  const sudahPusatRef = useRef(false);
  useEffect(() => {
    if (alami && kotak && !sudahPusatRef.current) {
      sudahPusatRef.current = true;
      pusatkan();
    }
  }, [alami, kotak, pusatkan]);

  /** Ubah zoom sambil mempertahankan titik tengah kotak tetap. */
  const aturZoom = useCallback(
    (zoomBaru: number, titik?: { x: number; y: number }) => {
      const s = kotakRef.current;
      const kini = keadaanRef.current;
      const zoom = Math.min(ZOOM_MAKS, Math.max(ZOOM_MIN, zoomBaru));
      if (!s || zoom === kini.zoom) {
        setKeadaan(jepit({ ...kini, zoom }));
        return;
      }
      const t = titik ?? { x: s / 2, y: s / 2 };
      const rasio = zoom / kini.zoom;
      setKeadaan(
        jepit({
          zoom,
          x: t.x - (t.x - kini.x) * rasio,
          y: t.y - (t.y - kini.y) * rasio,
        }),
      );
    },
    [jepit],
  );

  const titikRelatif = (e: React.PointerEvent) => {
    const rect = panggungRef.current?.getBoundingClientRect();
    return {
      x: e.clientX - (rect?.left ?? 0),
      y: e.clientY - (rect?.top ?? 0),
    };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    penunjukRef.current.set(e.pointerId, titikRelatif(e));
    if (penunjukRef.current.size === 2) {
      const [a, b] = Array.from(penunjukRef.current.values());
      jepitRef.current = {
        jarak: Math.hypot(a.x - b.x, a.y - b.y),
        zoom: keadaanRef.current.zoom,
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const lama = penunjukRef.current.get(e.pointerId);
    if (!lama) return;
    const kini = titikRelatif(e);
    penunjukRef.current.set(e.pointerId, kini);
    if (penunjukRef.current.size === 2 && jepitRef.current) {
      const [a, b] = Array.from(penunjukRef.current.values());
      const jarak = Math.hypot(a.x - b.x, a.y - b.y);
      if (jepitRef.current.jarak > 0) {
        aturZoom(jepitRef.current.zoom * (jarak / jepitRef.current.jarak), {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
        });
      }
      return;
    }
    if (penunjukRef.current.size === 1) {
      const k = keadaanRef.current;
      setKeadaan(
        jepit({ ...k, x: k.x + (kini.x - lama.x), y: k.y + (kini.y - lama.y) }),
      );
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    penunjukRef.current.delete(e.pointerId);
    if (penunjukRef.current.size < 2) jepitRef.current = null;
  };

  const onWheel = (e: React.WheelEvent) => {
    aturZoom(keadaanRef.current.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), titikRelatif(e as unknown as React.PointerEvent));
  };

  const simpan = () => {
    const img = imgRef.current;
    const a = alamiRef.current;
    const s = kotakRef.current;
    if (!img || !a || !s || menyimpan) return;
    setMenyimpan(true);
    try {
      const k = jepit(keadaanRef.current);
      const skala = skalaDasar() * k.zoom;
      const sx = -k.x / skala;
      const sy = -k.y / skala;
      const sisiSumber = s / skala;
      const canvas = document.createElement("canvas");
      canvas.width = UKURAN_HASIL;
      canvas.height = UKURAN_HASIL;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas tidak tersedia");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, UKURAN_HASIL, UKURAN_HASIL);
      ctx.drawImage(img, sx, sy, sisiSumber, sisiSumber, 0, 0, UKURAN_HASIL, UKURAN_HASIL);
      onSimpan(canvas.toDataURL("image/jpeg", 0.88));
    } catch {
      setMenyimpan(false);
      onGalat("Foto tidak dapat dipotong. Coba pilih foto lain.");
    }
  };

  const skala = alami && kotak ? Math.max(kotak / alami.w, kotak / alami.h) * keadaan.zoom : 1;

  return (
    <div
      className="pf-latar"
      role="dialog"
      aria-modal="true"
      aria-label="Atur foto profil"
      onClick={(e) => {
        if (e.target === e.currentTarget) onBatal();
      }}
    >
      <div className="pf-kartu">
        <h2 className="pf-judul">Atur Foto Profil</h2>
        <p className="pf-petunjuk">
          Geser foto agar wajah pas di dalam lingkaran. Cubit dua jari atau
          pakai penggeser untuk memperbesar dan memperkecil.
        </p>

        <div
          ref={panggungRef}
          className="pf-panggung"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
        >
          {url && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={imgRef}
              className="pf-foto"
              src={url}
              alt=""
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                setAlami({ w: img.naturalWidth, h: img.naturalHeight });
              }}
              onError={() => onGalat("Berkas yang dipilih bukan gambar yang dapat diproses.")}
              style={
                alami
                  ? {
                      width: alami.w * skala,
                      height: alami.h * skala,
                      transform: `translate(${keadaan.x}px, ${keadaan.y}px)`,
                    }
                  : { visibility: "hidden" }
              }
            />
          )}
          <div className="pf-redup" aria-hidden="true" />
          <div className="pf-lingkaran" aria-hidden="true" />
          <div className="pf-kisi" aria-hidden="true" />
        </div>

        <div className="pf-zoom-baris">
          <button
            type="button"
            className="pf-zoom-tombol"
            aria-label="Perkecil foto"
            onClick={() => aturZoom(keadaan.zoom / 1.2)}
          >
            −
          </button>
          <input
            type="range"
            className="pf-zoom-geser"
            aria-label="Perbesaran foto"
            min={ZOOM_MIN}
            max={ZOOM_MAKS}
            step={0.01}
            value={keadaan.zoom}
            onChange={(e) => aturZoom(Number(e.target.value))}
          />
          <button
            type="button"
            className="pf-zoom-tombol"
            aria-label="Perbesar foto"
            onClick={() => aturZoom(keadaan.zoom * 1.2)}
          >
            +
          </button>
        </div>

        <div className="pf-aksi">
          <button type="button" className="pf-btn pf-btn-batal" onClick={onBatal}>
            Batal
          </button>
          <button
            type="button"
            className="pf-btn pf-btn-simpan"
            onClick={simpan}
            disabled={!alami || menyimpan}
          >
            {menyimpan ? "Menyimpan…" : "Simpan Foto"}
          </button>
        </div>
      </div>
    </div>
  );
}
