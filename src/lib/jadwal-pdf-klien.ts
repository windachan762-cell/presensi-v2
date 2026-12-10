/* Klien berkas PDF jadwal (Kelola Jadwal) — Migrasi Tahap A.
   Pasangan lib/jadwal-pdf-server.ts lewat gateway yang sama.

   Metadata daftar tetap dicerminkan di kunci lokal
   "presensi-v2:jadwal-daftar" (lib/admin-lain) yang dibaca semua
   halaman secara sinkron; blob PDF kini juga hidup di Turso
   (terpotong, pola Pedoman dengan id unggahan utuh) di samping
   cache IndexedDB perangkat:
   - sinkronDaftarJadwalPdf(): sekali per sesi — daftar server
     menggantikan cermin; entri lokal ber-id nyata yang blob-nya ada
     di IndexedDB tetapi belum ada di server diunggah sekali
     (migrasi perdana / unggahan tertunda) dan dipertahankan di
     daftar; entri benih contoh tidak pernah diunggah.
   - unggahJadwalPdfKeServer(): dipanggil sesudah terbit lokal
     berhasil (fire-and-forget dari halaman; kegagalan tidak
     mengubah hasil lokal — sinkron berikutnya mencoba lagi).
   - ambilJadwalPdfDariServer(): isi utuh dari server, disimpan ke
     IndexedDB sebagai cache perangkat.
   - hapusJadwalPdfDiServer(): penghapusan menyusul ke server. */

import { headerOtorisasi } from "./auth-klien";
import {
  bacaDaftarJadwal,
  formatUkuran,
  simpanDaftarJadwal,
  type EntriJadwal,
} from "./admin-lain";
import { ambilPdf, simpanPdf } from "./pdf-store";
import { buatIdUnggahanPedoman, pecahBase64 } from "./pedoman";

/** Id berkas yang unggahannya SUDAH dituntaskan server di perangkat
    ini. Membedakan "belum terunggah" (pertahankan + coba lagi) dari
    "sudah terunggah lalu dihapus di perangkat lain" (buang lokal). */
const KUNCI_JADWAL_PDF_TERUNGGAH = "presensi-v2:jadwal-pdf-terunggah";

function bacaTerunggah(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const data = JSON.parse(
      window.localStorage.getItem(KUNCI_JADWAL_PDF_TERUNGGAH) ?? "[]"
    ) as unknown;
    return Array.isArray(data)
      ? data.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

function catatTerunggah(id: string) {
  if (typeof window === "undefined") return;
  try {
    const daftar = bacaTerunggah();
    if (!daftar.includes(id)) {
      window.localStorage.setItem(
        KUNCI_JADWAL_PDF_TERUNGGAH,
        JSON.stringify([...daftar, id])
      );
    }
  } catch {
    /* abaikan */
  }
}

export function lupakanTerunggahJadwalPdf(id: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      KUNCI_JADWAL_PDF_TERUNGGAH,
      JSON.stringify(bacaTerunggah().filter((x) => x !== id))
    );
  } catch {
    /* abaikan */
  }
}

/** Id entri contoh bawaan (daftarJadwalAwal/entriJadwalBenih) —
    tidak punya blob asli dan tidak pernah diunggah ke server. */
export function idJadwalBenih(id: string): boolean {
  return (
    id === "jadwal-lama-aktif" ||
    id === "jadwal-benih-guru" ||
    /^jadwal-lama-\d+$/.test(id)
  );
}

function blobKeBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const pembaca = new FileReader();
    pembaca.onload = () => {
      const hasil = String(pembaca.result ?? "");
      const koma = hasil.indexOf(",");
      resolve(koma >= 0 ? hasil.slice(koma + 1) : hasil);
    };
    pembaca.onerror = () => reject(new Error("Gagal membaca berkas."));
    pembaca.readAsDataURL(blob);
  });
}

function base64KeBlob(dataBase64: string): Blob {
  const biner = atob(dataBase64);
  const byte = new Uint8Array(biner.length);
  for (let i = 0; i < biner.length; i++) byte[i] = biner.charCodeAt(i);
  return new Blob([byte], { type: "application/pdf" });
}

interface MetaJadwalServer {
  id: string;
  judul: string;
  namaBerkas: string;
  jenjang: string;
  diterbitkan: string;
  ukuran: number;
  diubahPada: string;
}

/** Unggah satu berkas jadwal ke server secara terpotong.
    Mengembalikan true bila unggahan tuntas di server. */
export async function unggahJadwalPdfKeServer(
  entri: EntriJadwal,
  blob: Blob
): Promise<boolean> {
  try {
    const dataBase64 = await blobKeBase64(blob);
    const potongan = pecahBase64(dataBase64);
    const unggahanId = buatIdUnggahanPedoman();
    for (let urutan = 0; urutan < potongan.length; urutan++) {
      const isi: Record<string, unknown> = {
        id: entri.id,
        urutan,
        total: potongan.length,
        data: potongan[urutan],
        unggahanId,
      };
      if (urutan === 0) {
        isi.judul = entri.judul;
        isi.namaBerkas = entri.namaBerkas;
        isi.jenjang = entri.jenjang;
        isi.diterbitkan = entri.diterbitkan;
        isi.ukuran = blob.size;
      }
      const r = await fetch("/api/db/jadwal-pdf/chunk", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headerOtorisasi() },
        body: JSON.stringify(isi),
      });
      if (!r.ok) return false;
      const data = (await r.json()) as { ok?: boolean; tuntas?: boolean };
      if (!data.ok) return false;
      if (urutan === potongan.length - 1) {
        if (data.tuntas === true) catatTerunggah(entri.id);
        return data.tuntas === true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/** Ambil isi utuh satu berkas dari server; disimpan juga ke cache
    IndexedDB perangkat. Null bila tidak tersedia/gagal. */
export async function ambilJadwalPdfDariServer(
  id: string
): Promise<Blob | null> {
  try {
    const r = await fetch(
      `/api/db/jadwal-pdf/file?id=${encodeURIComponent(id)}`,
      { cache: "no-store", headers: { ...headerOtorisasi() } }
    );
    if (!r.ok) return null;
    const data = (await r.json()) as { ok?: boolean; dataBase64?: string };
    if (!data.ok || typeof data.dataBase64 !== "string") return null;
    const blob = base64KeBlob(data.dataBase64);
    await simpanPdf(id, blob);
    return blob;
  } catch {
    return null;
  }
}

/** Hapus satu berkas jadwal di server (fire-and-forget pemanggil). */
export async function hapusJadwalPdfDiServer(id: string): Promise<boolean> {
  try {
    const r = await fetch(
      `/api/db/jadwal-pdf?id=${encodeURIComponent(id)}`,
      { method: "DELETE", headers: { ...headerOtorisasi() } }
    );
    return r.ok;
  } catch {
    return false;
  }
}

let sinkronBerjalan = false;
let sinkronSelesai = false;

/** Lupakan keadaan sinkron daftar jadwal di perangkat ini (Reset):
    sinkron berikutnya membaca ulang server apa adanya. */
export function lupakanSinkronJadwalPdf() {
  sinkronSelesai = false;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KUNCI_JADWAL_PDF_TERUNGGAH);
  } catch {
    /* abaikan */
  }
}

/**
 * Sinkronkan daftar berkas jadwal dengan server — sekali per sesi
 * peramban (panggilan berikutnya memakai hasil yang sama). `terapkan`
 * dipanggil dengan daftar hasil akhir agar halaman membaca ulang
 * keadaannya. Kegagalan jaringan membiarkan cermin lokal apa adanya.
 */
export async function sinkronDaftarJadwalPdf(
  terapkan?: (daftar: EntriJadwal[]) => void
): Promise<void> {
  if (typeof window === "undefined") return;
  if (sinkronSelesai) {
    terapkan?.(bacaDaftarJadwal());
    return;
  }
  if (sinkronBerjalan) return;
  sinkronBerjalan = true;
  try {
    const r = await fetch("/api/db/jadwal-pdf", { cache: "no-store", headers: { ...headerOtorisasi() } });
    if (!r.ok) return;
    const data = (await r.json()) as { ok?: boolean; berkas?: MetaJadwalServer[] };
    if (!data.ok || !Array.isArray(data.berkas)) return;
    sinkronSelesai = true;

    // Urutan tampil daftar adalah terbaru-dulu; waktu tuntas unggahan
    // (diubahPada) menjadi kunci urut server.
    const dariServer: EntriJadwal[] = [...data.berkas]
      .sort((a, b) => (b.diubahPada ?? "").localeCompare(a.diubahPada ?? ""))
      .map((m) => ({
        id: m.id,
        judul: m.judul,
        namaBerkas: m.namaBerkas,
        ukuran: formatUkuran(m.ukuran),
        jenjang: m.jenjang,
        diterbitkan: m.diterbitkan,
      }));
    const idServer = new Set(dariServer.map((e) => e.id));

    // Entri lokal nyata yang belum ada di server:
    // - belum pernah terunggah → pertahankan & unggah blob-nya
    //   (migrasi perdana perangkat / unggahan terbit yang tertunda);
    // - sudah terunggah tetapi hilang dari server → dihapus di
    //   perangkat lain; buang dari daftar lokal juga.
    // (Sesudah Reset Total bacaDaftarJadwal memang mengembalikan
    // daftar kosong, jadi tidak ada yang bangkit dari sini.)
    const terunggah = new Set(bacaTerunggah());
    const lokal = bacaDaftarJadwal();
    const tertunda: EntriJadwal[] = [];
    for (const e of lokal) {
      if (idServer.has(e.id) || idJadwalBenih(e.id)) continue;
      if (terunggah.has(e.id)) continue;
      const blob = await ambilPdf(e.id);
      if (!blob) continue; // tanpa blob asli, entri tidak bisa hidup di server
      tertunda.push(e);
      void unggahJadwalPdfKeServer(e, blob);
    }
    // Urutan tampil lokal adalah terbaru-dulu; daftar server tidak
    // membawa urutan terbit selain labelnya, jadi entri tertunda
    // (yang lebih baru dari potret server) ditaruh di depan, lalu
    // isi server apa adanya.
    const hasil = [...tertunda, ...dariServer];
    simpanDaftarJadwal(hasil);
    terapkan?.(hasil);
  } catch {
    /* luring — cermin lokal tetap berfungsi */
  } finally {
    sinkronBerjalan = false;
  }
}
