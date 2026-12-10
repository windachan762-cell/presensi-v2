"use client";
import { headerOtorisasi } from "./auth-klien";

/* Pembantu KLIEN pedoman (fitur Bantuan) — berbicara ke gateway
   /api/db/pedoman. Berbeda dari foto, kegagalan di sini DILEMPAR
   sebagai Error berpesan jelas: admin/guru yang membuka pedoman
   harus tahu persis apa yang gagal, bukan gagal diam-diam. */

import {
  buatIdUnggahanPedoman,
  pecahBase64,
  validasiBerkasPedoman,
  type MetaPedoman,
  type PeranPedoman,
} from "./pedoman";

/** Baca berkas menjadi teks base64 murni (tanpa awalan data URL). */
export function berkasKeBase64(berkas: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const hasil = typeof fr.result === "string" ? fr.result : "";
      const koma = hasil.indexOf(",");
      resolve(koma >= 0 ? hasil.slice(koma + 1) : hasil);
    };
    fr.onerror = () => reject(new Error("Berkas tidak dapat dibaca dari perangkat."));
    fr.readAsDataURL(berkas);
  });
}

/** Ubah teks base64 menjadi Blob PDF (diolah per potongan agar hemat memori). */
export function base64KeBlobPdf(dataBase64: string): Blob {
  const bagian: Uint8Array[] = [];
  const LANGKAH = 32_768;
  for (let i = 0; i < dataBase64.length; i += LANGKAH) {
    const teks = atob(dataBase64.slice(i, i + LANGKAH));
    const arr = new Uint8Array(teks.length);
    for (let j = 0; j < teks.length; j++) arr[j] = teks.charCodeAt(j);
    bagian.push(arr);
  }
  return new Blob(bagian as BlobPart[], { type: "application/pdf" });
}

async function pesanDariRespons(r: Response, bawaan: string): Promise<string> {
  try {
    const data = (await r.json()) as { pesan?: unknown };
    if (typeof data.pesan === "string" && data.pesan) return data.pesan;
  } catch {
    /* isi bukan JSON — pakai pesan bawaan */
  }
  return bawaan;
}

/** Metadata pedoman yang tersedia untuk satu peran; null bila belum ada. */
export async function ambilMetaPedoman(
  peran: PeranPedoman
): Promise<MetaPedoman | null> {
  const r = await fetch(`/api/db/pedoman?peran=${peran}`, { cache: "no-store", headers: { ...headerOtorisasi() } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(await pesanDariRespons(r, "Gagal memeriksa pedoman di server."));
  const data = (await r.json()) as { ok?: boolean; meta?: MetaPedoman | null };
  return data.meta ?? null;
}

/** Unduh isi pedoman utuh sebagai Blob; null bila belum tersedia. */
export async function ambilFilePedoman(
  peran: PeranPedoman
): Promise<{ namaFile: string; blob: Blob } | null> {
  const r = await fetch(`/api/db/pedoman/file?peran=${peran}`, { cache: "no-store", headers: { ...headerOtorisasi() } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(await pesanDariRespons(r, "Gagal mengunduh pedoman dari server."));
  const data = (await r.json()) as {
    ok?: boolean;
    namaFile?: string;
    dataBase64?: string;
  };
  if (!data.dataBase64) return null;
  return {
    namaFile: data.namaFile || "pedoman.pdf",
    blob: base64KeBlobPdf(data.dataBase64),
  };
}

/**
 * Unggah (atau ganti) pedoman satu peran: berkas divalidasi, dibaca
 * sebagai base64, dipecah, lalu dikirim chunk demi chunk berurutan.
 * onKemajuan dipanggil sesudah tiap chunk terkirim (terkirim, total).
 * Melempar Error berpesan jelas bila gagal — termasuk pada chunk ke
 * berapa unggahan berhenti.
 */
export async function unggahPedoman(
  peran: PeranPedoman,
  berkas: File,
  onKemajuan?: (terkirim: number, total: number) => void
): Promise<void> {
  const pesanValidasi = validasiBerkasPedoman({
    nama: berkas.name,
    tipe: berkas.type,
    ukuran: berkas.size,
  });
  if (pesanValidasi) throw new Error(pesanValidasi);

  const dataBase64 = await berkasKeBase64(berkas);
  const potongan = pecahBase64(dataBase64);
  const total = potongan.length;
  // Satu id kesatuan untuk SELURUH chunk unggahan ini (audit S3).
  const unggahanId = buatIdUnggahanPedoman();
  for (let urutan = 0; urutan < total; urutan++) {
    const r = await fetch("/api/db/pedoman/chunk", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({
        peran,
        urutan,
        total,
        namaFile: berkas.name,
        ukuran: berkas.size,
        data: potongan[urutan],
        unggahanId,
      }),
    });
    if (!r.ok) {
      const pesan = await pesanDariRespons(r, "Server menolak chunk unggahan.");
      throw new Error(
        `Unggahan berhenti pada bagian ${urutan + 1} dari ${total}: ${pesan}`
      );
    }
    onKemajuan?.(urutan + 1, total);
  }
}

/** Hapus pedoman satu peran dari server. */
export async function hapusPedomanKlien(peran: PeranPedoman): Promise<void> {
  const r = await fetch(`/api/db/pedoman?peran=${peran}`, { method: "DELETE", headers: { ...headerOtorisasi() } });
  if (!r.ok) throw new Error(await pesanDariRespons(r, "Gagal menghapus pedoman di server."));
}
