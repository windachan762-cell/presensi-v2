import { headerOtorisasi } from "./auth-klien";
/* Sinkronisasi SETELAN aplikasi generik ke server (Migrasi Tahap A) —
   pasangan klien lib/setelan-server.ts lewat gateway yang sama.

   Setelan bernilai tunggal (mode gajian, jangkar periode, logo, TTD,
   setelan notifikasi, kunci cron, paket Turso, kalender rekap, setelan
   honor) sebelumnya hanya hidup di localStorage perangkat. Polanya
   persis sinkron domain (lib/sinkron-server.ts), disesuaikan untuk
   nilai tunggal:
   - localStorage tetap CERMIN yang dibaca semua kode secara sinkron
     persis seperti sebelumnya (tanda tangan fungsi baca TIDAK berubah);
   - tarik SATU KALI per sesi peramban per setelan, dipicu pembaca
     pemiliknya: server punya nilai → cermin diganti; server kosong &
     perangkat belum pernah sinkron → nilai lokal diunggah sekali
     (migrasi perdana); server kosong & sudah pernah sinkron → server
     adalah keadaan sah (setelan memang belum diatur/dihapus);
   - dorongan DITAHAN sampai ada tarikan yang sukses (audit T2) dan
     kegagalan tarik tidak menandai selesai (boleh dicoba lagi
     berjeda) — data lokal tidak pernah terhalang oleh jaringan.

   Konversi nilai ↔ cermin mentah bersifat seragam: nilai string
   disimpan apa adanya di cermin; nilai lain sebagai JSON. Membaca
   cermin: coba JSON.parse, gagal → string mentah itu sendiri. Ini
   persis bentuk simpanan lokal yang sudah ada untuk semua setelan
   yang bermigrasi, jadi tidak ada konversi data perangkat. */

const kunciMigrasiSetelan = (nama: string) =>
  `presensi-v2:migrasi-setelan:${nama}`;

interface KeadaanSetelan {
  tarikBerjalan: boolean;
  tarikSelesai: boolean;
  tarikPernahSukses: boolean;
  tarikGagalPada: number;
  versiTulis: number;
  dorongBerjalan: boolean;
  dorongMenunggu: { ada: boolean; nilai: unknown };
  opsiTarik?: OpsiTarikSetelan;
}

const keadaan = new Map<string, KeadaanSetelan>();

function state(nama: string): KeadaanSetelan {
  let s = keadaan.get(nama);
  if (!s) {
    s = {
      tarikBerjalan: false,
      tarikSelesai: false,
      tarikPernahSukses: false,
      tarikGagalPada: 0,
      versiTulis: 0,
      dorongBerjalan: false,
      dorongMenunggu: { ada: false, nilai: null },
    };
    keadaan.set(nama, s);
  }
  return s;
}

/** Nilai JS → bentuk cermin mentah localStorage. */
export function nilaiKeMentah(nilai: unknown): string {
  return typeof nilai === "string" ? nilai : JSON.stringify(nilai);
}

/** Bentuk cermin mentah → nilai JS (JSON bila terbaca, else string). */
export function mentahKeNilai(mentah: string): unknown {
  try {
    return JSON.parse(mentah);
  } catch {
    return mentah;
  }
}

async function kirimNilai(nama: string, nilai: unknown): Promise<boolean> {
  try {
    const r = await fetch(`/api/db/setelan/${encodeURIComponent(nama)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify({ nilai }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/**
 * Dorong nilai terbaru satu setelan ke server (fire-and-forget,
 * antrean nilai-terbaru, coba lagi sekali). Ditahan sampai tarikan
 * perdana setelan ini sukses pada sesi ini.
 */
export function dorongSetelan(nama: string, nilai: unknown): void {
  if (typeof window === "undefined") return;
  const s = state(nama);
  s.versiTulis += 1;
  s.dorongMenunggu = { ada: true, nilai };
  if (s.dorongBerjalan) return;
  if (!s.tarikPernahSukses) return;
  s.dorongBerjalan = true;
  void (async () => {
    try {
      while (s.dorongMenunggu.ada) {
        const kirim = s.dorongMenunggu.nilai;
        s.dorongMenunggu = { ada: false, nilai: null };
        let ok = await kirimNilai(nama, kirim);
        if (!ok) ok = await kirimNilai(nama, kirim);
      }
    } finally {
      s.dorongBerjalan = false;
    }
  })();
}

function teruskanDoronganTertahan(nama: string) {
  const s = state(nama);
  if (!s.dorongMenunggu.ada || s.dorongBerjalan) return;
  const nilai = s.dorongMenunggu.nilai;
  s.dorongMenunggu = { ada: false, nilai: null };
  dorongSetelan(nama, nilai);
}

export interface OpsiTarikSetelan {
  /** Isi cermin lokal mentah saat ini; null bila kunci tidak ada. */
  bacaCerminMentah: () => string | null;
  /** Tulis cermin mentah TANPA memicu dorongan balik; null = hapus. */
  tulisCerminMentah: (mentah: string | null) => void;
  /** Dipanggil setelah cermin diganti hasil tarikan (komponen boleh
      membaca ulang keadaannya). */
  sesudahTarik?: () => void;
}

const JEDA_TARIK_ULANG_MS = 4000;

/** Tarik satu setelan dari server — sekali per sesi peramban. */
export function tarikSetelanSekali(nama: string, opsi: OpsiTarikSetelan): void {
  tarikSetelan(nama, opsi, false);
}

/** Tarik ulang setelan yang penariknya sudah terdaftar (realtime). */
export function tarikUlangSetelan(nama: string): void {
  const opsi = state(nama).opsiTarik;
  if (!opsi) return;
  tarikSetelan(nama, opsi, true);
}

export function setelanTerdaftarSinkron(): string[] {
  return Array.from(keadaan.entries())
    .filter(([, s]) => s.opsiTarik !== undefined)
    .map(([n]) => n);
}

export function setelanAdaDoronganTertunda(nama: string): boolean {
  const s = keadaan.get(nama);
  if (!s) return false;
  return s.dorongBerjalan || s.dorongMenunggu.ada;
}

function tarikSetelan(nama: string, opsi: OpsiTarikSetelan, paksa: boolean): void {
  if (typeof window === "undefined") return;
  const s = state(nama);
  s.opsiTarik = opsi;
  if (s.tarikBerjalan || (s.tarikSelesai && !paksa)) return;
  if (s.tarikGagalPada && Date.now() - s.tarikGagalPada < JEDA_TARIK_ULANG_MS) {
    return;
  }
  s.tarikBerjalan = true;
  const versiAwal = s.versiTulis;
  void (async () => {
    let sukses = false;
    try {
      const r = await fetch(`/api/db/setelan/${encodeURIComponent(nama)}`, {
        cache: "no-store",
        headers: { ...headerOtorisasi() },
      });
      if (!r.ok) return;
      const data = (await r.json()) as { ok?: boolean; nilai?: unknown };
      if (!data || data.ok !== true) return;
      sukses = true;
      s.tarikPernahSukses = true;
      let sudahMigrasi = false;
      try {
        sudahMigrasi =
          window.localStorage.getItem(kunciMigrasiSetelan(nama)) === "1";
      } catch {
        sudahMigrasi = false;
      }
      const lokalLebihBaru = s.versiTulis !== versiAwal;
      const tandai = () => {
        try {
          window.localStorage.setItem(kunciMigrasiSetelan(nama), "1");
        } catch {
          /* abaikan */
        }
      };
      if (data.nilai !== null && data.nilai !== undefined) {
        tandai();
        if (!lokalLebihBaru) {
          opsi.tulisCerminMentah(nilaiKeMentah(data.nilai));
          opsi.sesudahTarik?.();
        }
      } else if (sudahMigrasi) {
        // Server kosong adalah keadaan sah (belum diatur / dihapus).
        if (!lokalLebihBaru) {
          opsi.tulisCerminMentah(null);
          opsi.sesudahTarik?.();
        }
      } else {
        // Migrasi perdana perangkat ini: unggah nilai lokal sekali.
        tandai();
        const mentah = opsi.bacaCerminMentah();
        if (mentah !== null && mentah !== "") {
          await kirimNilai(nama, mentahKeNilai(mentah));
        }
      }
    } catch {
      /* luring — cermin lokal tetap berfungsi */
    } finally {
      s.tarikBerjalan = false;
      if (sukses) {
        s.tarikSelesai = true;
        s.tarikGagalPada = 0;
        teruskanDoronganTertahan(nama);
      } else {
        s.tarikGagalPada = Date.now();
      }
    }
  })();
}

/** Hapus satu setelan DI SERVER (menunggu hasil) — dipakai Reset. */
export async function hapusSetelanDiServer(nama: string): Promise<boolean> {
  try {
    const r = await fetch(`/api/db/setelan/${encodeURIComponent(nama)}`, {
      method: "DELETE",
      headers: { ...headerOtorisasi() },
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** Lupakan keadaan sinkron satu setelan di perangkat ini (Reset):
    tarikan berikutnya membaca ulang server apa adanya. */
export function lupakanSinkronSetelan(nama: string): void {
  keadaan.delete(nama);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(kunciMigrasiSetelan(nama));
  } catch {
    /* abaikan */
  }
}
