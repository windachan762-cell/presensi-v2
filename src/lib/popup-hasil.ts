/* POPUP HASIL PROSES — permintaan user 2026-12-10: "setiap proses
   ada popup gagal atau berhasil beserta penyebab".

   Sistem siaran sederhana (pola yang sama dengan notifikasi &
   profil-akun): proses apa pun memanggil `mintaPopupHasil(...)`,
   komponen <PopupHasilGlobal/> yang dipasang di layout akar
   menampilkan hasilnya sebagai modal di tengah layar — ikon ✓
   hijau untuk berhasil, ✕ merah untuk gagal, judul, dan PESAN
   PENYEBAB di bawahnya. Pesan gagal WAJIB berasal dari galat nyata
   prosesnya (pesan validasi / pesan server / alasan jaringan) —
   pakai `pesanGalat(err, cadanganJujur)` untuk meneruskannya;
   jangan mengarang penyebab.

   Bila beberapa proses selesai beruntun, popup mengANTRE dan
   ditampilkan satu per satu (tombol "Mengerti" / Esc / klik latar
   menutup yang aktif dan memunculkan berikutnya).

   Inti antrean (`buatAntreanPopup`) MURNI tanpa React/DOM agar
   logikanya bisa diuji langsung. */

export interface PermintaanPopupHasil {
  sukses: boolean;
  judul: string;
  /** Penyebab/penjelasan — untuk gagal: penyebab spesifik proses. */
  pesan?: string;
  /** Tombol aksi opsional di samping "Mengerti" (mis. jalan ke
      halaman Rekap saat ekspor periode berjalan belum ada data). */
  aksi?: { label: string; href: string };
}

export interface PopupHasil extends PermintaanPopupHasil {
  id: number;
}

export interface AntreanPopup {
  dorong: (p: PermintaanPopupHasil) => PopupHasil;
  /** Item yang sedang tampil (kepala antrean), atau null. */
  depan: () => PopupHasil | null;
  /** Tutup item yang sedang tampil; berikutnya naik. */
  selesaiDepan: () => void;
  ukuran: () => number;
  /** Berlangganan perubahan antrean; mengembalikan fungsi berhenti. */
  langganan: (fn: () => void) => () => void;
}

/** Buat satu antrean popup (instans global dibuat di bawah;
    instans terpisah dipakai pengujian). */
export function buatAntreanPopup(): AntreanPopup {
  const isi: PopupHasil[] = [];
  const pendengar = new Set<() => void>();
  let idBerikut = 1;
  const beritahu = () => {
    pendengar.forEach((fn) => {
      try {
        fn();
      } catch {
        /* pendengar rusak tidak boleh menjatuhkan antrean */
      }
    });
  };
  return {
    dorong(p) {
      const item: PopupHasil = {
        id: idBerikut++,
        sukses: p.sukses === true,
        judul: String(p.judul ?? ""),
        pesan: p.pesan ? String(p.pesan) : undefined,
        aksi:
          p.aksi && p.aksi.label && p.aksi.href
            ? { label: String(p.aksi.label), href: String(p.aksi.href) }
            : undefined,
      };
      isi.push(item);
      beritahu();
      return item;
    },
    depan() {
      return isi[0] ?? null;
    },
    selesaiDepan() {
      if (isi.length > 0) {
        isi.shift();
        beritahu();
      }
    },
    ukuran() {
      return isi.length;
    },
    langganan(fn) {
      pendengar.add(fn);
      return () => {
        pendengar.delete(fn);
      };
    },
  };
}

/** Antrean global yang dipakai seluruh aplikasi. */
export const antreanPopupHasil: AntreanPopup = buatAntreanPopup();

/** Minta popup hasil ditampilkan (berhasil/gagal + penyebab).
    Aman dipanggil dari mana pun di sisi klien. */
export function mintaPopupHasil(p: PermintaanPopupHasil): void {
  antreanPopupHasil.dorong(p);
}

/**
 * Ambil pesan penyebab dari sebuah galat apa adanya:
 * Error → pesannya; string → string itu; respons berbentuk
 * {pesan} → pesannya. Bila sumber tidak memberi pesan apa pun,
 * kembalikan `cadangan` — teks jujur yang disediakan pemanggil
 * (mis. "tidak ada respons dari server"), BUKAN karangan.
 */
export function pesanGalat(err: unknown, cadangan: string): string {
  if (err instanceof Error && err.message.trim()) return err.message;
  if (typeof err === "string" && err.trim()) return err;
  if (err && typeof err === "object") {
    const pesan = (err as { pesan?: unknown }).pesan;
    if (typeof pesan === "string" && pesan.trim()) return pesan;
  }
  return cadangan;
}

/** Jalan pintas: tampilkan popup GAGAL dengan penyebab dari galat. */
export function popupGagal(
  judul: string,
  err: unknown,
  cadangan: string,
): void {
  mintaPopupHasil({ sukses: false, judul, pesan: pesanGalat(err, cadangan) });
}

/** Jalan pintas: tampilkan popup BERHASIL. */
export function popupBerhasil(judul: string, pesan?: string): void {
  mintaPopupHasil({ sukses: true, judul, pesan });
}
