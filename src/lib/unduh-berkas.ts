/* UNDUHAN BERKAS — SATU JALUR BERSAMA (perbaikan 2026-12-11).

   Akar "unduhan gagal" di APK: semua unduhan web memakai URL blob:
   + <a download>. Di WebView Android, klik itu diteruskan ke
   DownloadListener APK yang menyerahkan URL blob: ke
   DownloadManager — DownloadManager tidak bisa mengambil blob
   (blob hanya hidup di dalam halaman), jadi unduhan SELALU gagal
   di APK walau berkasnya berhasil dibuat. Di peramban biasa jalur
   blob memang bekerja.

   Jalur benar:
   - Di dalam APK v2.6+: berkas dikirim berpotong (base64) lewat
     jembatan PresensiNative.saveFileBegin/Chunk/End; APK menulisnya
     ke folder Download + notifikasi. Berpotong agar backup besar
     tidak menabrak batas transaksi jembatan.
   - Di dalam APK lama (tanpa saveFile): GAGAL JUJUR dengan pesan
     spesifik menyuruh memperbarui APK — bukan "unduhan gagal"
     generik, dan bukan pura-pura berhasil.
   - Peramban biasa: <a download> blob seperti semula.

   Semua titik unduhan (slip PDF, Excel rekap, template jadwal,
   Jadwal/Pedoman PDF lewat PdfViewer, backup JSON) wajib lewat
   fungsi ini. Kegagalan dilempar sebagai Error berpesan spesifik;
   pemanggil menampilkannya di popup hasil. */

import { jembatanApk } from "./jembatan-apk";

export interface HasilUnduh {
  jalur: "apk" | "peramban";
  namaBerkas: string;
  /** Keterangan lokasi simpan dari APK (mis. "Download/nama.pdf"). */
  lokasi?: string;
}

/** Ukuran potongan mentah per kiriman jembatan (base64 ±341 KB). */
const POTONGAN = 256 * 1024;

function base64DariPotongan(bytes: Uint8Array): string {
  let biner = "";
  for (let i = 0; i < bytes.length; i++) {
    biner += String.fromCharCode(bytes[i]);
  }
  return btoa(biner);
}

interface BalasanApk {
  ok?: boolean;
  pesan?: string;
  lokasi?: string;
  id?: string;
}

function bacaBalasanApk(mentah: unknown, tahap: string): BalasanApk {
  let data: unknown = mentah;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      throw new Error(
        `APK menjawab tidak sah pada tahap ${tahap} unduhan. Perbarui aplikasi Presensi lalu coba lagi.`
      );
    }
  }
  if (!data || typeof data !== "object") {
    throw new Error(
      `APK tidak menjawab pada tahap ${tahap} unduhan. Perbarui aplikasi Presensi lalu coba lagi.`
    );
  }
  const balasan = data as BalasanApk;
  if (balasan.ok !== true) {
    throw new Error(
      balasan.pesan?.trim() ||
        `APK menolak menyimpan berkas pada tahap ${tahap}.`
    );
  }
  return balasan;
}

async function unduhViaApk(
  blob: Blob,
  namaBerkas: string
): Promise<HasilUnduh> {
  const j = jembatanApk();
  if (
    !j ||
    typeof j.saveFileBegin !== "function" ||
    typeof j.saveFileChunk !== "function" ||
    typeof j.saveFileEnd !== "function"
  ) {
    throw new Error(
      "Aplikasi Presensi di HP ini versi lama dan belum bisa menyimpan unduhan. Perbarui APK Presensi ke versi terbaru (v2.6 atau lebih baru), lalu coba unduh lagi. Untuk PDF, tombol Pratinjau tetap bisa dipakai membaca isinya."
    );
  }
  const mime = blob.type || "application/octet-stream";
  const mulai = bacaBalasanApk(
    j.saveFileBegin(namaBerkas, mime),
    "memulai"
  );
  const id = mulai.id;
  if (!id) {
    throw new Error("APK tidak memberi nomor sesi unduhan. Coba lagi.");
  }
  try {
    const buf = new Uint8Array(await blob.arrayBuffer());
    for (let i = 0; i < buf.length; i += POTONGAN) {
      bacaBalasanApk(
        j.saveFileChunk(
          id,
          base64DariPotongan(buf.subarray(i, i + POTONGAN))
        ),
        "mengirim isi berkas"
      );
    }
    if (buf.length === 0) {
      bacaBalasanApk(j.saveFileChunk(id, ""), "mengirim isi berkas");
    }
    const selesai = bacaBalasanApk(j.saveFileEnd(id, false), "menyelesaikan");
    return {
      jalur: "apk",
      namaBerkas,
      lokasi: selesai.lokasi || `Download/${namaBerkas}`,
    };
  } catch (e) {
    try {
      j.saveFileEnd(id, true);
    } catch {
      /* pembatalan terbaik-sebisanya */
    }
    throw e;
  }
}

function unduhViaPeramban(blob: Blob, namaBerkas: string): HasilUnduh {
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = namaBerkas;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  return { jalur: "peramban", namaBerkas };
}

/**
 * Unduh/simpan `blob` sebagai `namaBerkas` lewat jalur yang benar
 * untuk lingkungan saat ini. Melempar Error berpesan spesifik bila
 * gagal — pemanggil WAJIB menampilkannya (popup hasil), tidak boleh
 * mengklaim berhasil.
 */
export async function unduhBerkas(
  blob: Blob,
  namaBerkas: string
): Promise<HasilUnduh> {
  const nama = (namaBerkas || "unduhan").replace(/[\\/:*?"<>|]/g, "-");
  if (jembatanApk()) return unduhViaApk(blob, nama);
  return unduhViaPeramban(blob, nama);
}
