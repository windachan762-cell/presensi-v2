/* Sinkronisasi domain data ke server (Turso lewat /api/db/data/<domain>) —
   TAHAP MIGRASI 1: jadwal guru, sesi presensi, izin, libur.

   Pola: localStorage tetap CERMIN/cache yang dibaca semua halaman
   secara sinkron persis seperti sebelumnya (tanda tangan fungsi baca
   lib domain TIDAK berubah). Lib ini:
   (a) menarik data server SATU KALI per sesi peramban per domain,
       dipicu dari fungsi baca lib domain saat pertama kali dipanggil:
       - server punya data → cermin lokal diganti isi server;
       - server kosong & perangkat belum pernah sinkron → isi lokal
         diunggah sekali (migrasi perdana perangkat ini), lalu ditandai;
       - server kosong & perangkat sudah pernah sinkron → server
         adalah keadaan sah (domain memang sedang kosong).
   (b) mendorong SETIAP penulisan lokal ke server (fire-and-forget,
       antrean isi-terbaru + coba lagi sekali). Kegagalan jaringan
       TIDAK PERNAH menghalangi pemakaian — lokal tetap berfungsi
       penuh secara luring dan dorongan berikutnya membawa isi terbaru.

   Konflik dua perangkat yang menulis bersamaan diselesaikan secara
   sederhana pada tahap ini: TULISAN TERAKHIR MENANG per domain
   (sinkronisasi penuh per domain, bukan per record). Penjagaan versi
   lokal di bawah mencegah hasil tarikan basi menimpa tulisan lokal
   yang lebih baru yang terjadi selama tarikan berjalan. */

export type DomainData = "jadwal" | "sesi" | "izin" | "libur";

const kunciMigrasi = (d: DomainData) => `presensi-v2:migrasi-server:${d}`;

/** Nama event jendela yang disiarkan setelah cermin lokal diganti
    oleh hasil tarikan server (halaman yang mendengarkan boleh
    membaca ulang datanya). */
export const EVENT_SINKRON_SERVER = "presensi-v2:sinkron-server";

interface KeadaanDomain {
  tarikBerjalan: boolean;
  tarikSelesai: boolean;
  /** Bertambah pada setiap dorongan lokal — penanda kesegaran lokal. */
  versiTulis: number;
  dorongBerjalan: boolean;
  dorongMenunggu: unknown[] | null;
}

const keadaan = new Map<DomainData, KeadaanDomain>();

function state(domain: DomainData): KeadaanDomain {
  let s = keadaan.get(domain);
  if (!s) {
    s = {
      tarikBerjalan: false,
      tarikSelesai: false,
      versiTulis: 0,
      dorongBerjalan: false,
      dorongMenunggu: null,
    };
    keadaan.set(domain, s);
  }
  return s;
}

async function kirimIsi(domain: DomainData, items: unknown[]): Promise<boolean> {
  try {
    const r = await fetch(`/api/db/data/${domain}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(items),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/**
 * Dorong isi terbaru satu domain ke server. Fire-and-forget:
 * pemanggil tidak menunggu. Bila dorongan sedang berjalan, isi
 * terbaru menggantikan antrean dan dikirim tepat setelahnya.
 */
export function dorongKeServer(domain: DomainData, items: unknown[]): void {
  if (typeof window === "undefined") return;
  const s = state(domain);
  s.versiTulis += 1;
  s.dorongMenunggu = items;
  if (s.dorongBerjalan) return;
  s.dorongBerjalan = true;
  void (async () => {
    try {
      while (s.dorongMenunggu) {
        const kirim = s.dorongMenunggu;
        s.dorongMenunggu = null;
        let ok = await kirimIsi(domain, kirim);
        if (!ok) ok = await kirimIsi(domain, kirim); // coba lagi sekali
        // Tetap gagal & tidak ada isi lebih baru → berhenti diam;
        // data lokal utuh dan penulisan berikutnya mendorong ulang
        // seluruh isi terbaru.
      }
    } finally {
      s.dorongBerjalan = false;
    }
  })();
}

function tandaiMigrasi(domain: DomainData) {
  try {
    window.localStorage.setItem(kunciMigrasi(domain), "1");
  } catch {
    /* abaikan */
  }
}

function siarkan(domain: DomainData) {
  try {
    window.dispatchEvent(
      new CustomEvent(EVENT_SINKRON_SERVER, { detail: { domain } })
    );
  } catch {
    /* abaikan */
  }
}

export interface OpsiTarik {
  /** Isi lokal saat ini (sumber migrasi perdana bila server kosong). */
  bacaLokal: () => unknown[];
  /** Tulis isi server ke cermin lokal TANPA memicu dorongan balik. */
  tulisCermin: (items: unknown[]) => void;
  /** Sesuaikan salinan yang DIUNGGAH saat migrasi perdana (bawaan:
      apa adanya). Dorongan rutin diatur lib domain masing-masing. */
  untukServer?: (items: unknown[]) => unknown[];
}

/**
 * Tarik data server satu kali per sesi peramban untuk satu domain.
 * Aman dipanggil berulang dari fungsi baca lib domain: panggilan
 * setelah tarikan pertama (atau selama tarikan berjalan) tidak
 * melakukan apa-apa.
 */
export function tarikDariServerSekali(domain: DomainData, opsi: OpsiTarik): void {
  if (typeof window === "undefined") return;
  const s = state(domain);
  if (s.tarikBerjalan || s.tarikSelesai) return;
  s.tarikBerjalan = true;
  const versiAwal = s.versiTulis;
  void (async () => {
    try {
      const r = await fetch(`/api/db/data/${domain}`, { cache: "no-store" });
      if (!r.ok) return;
      const data = (await r.json()) as unknown;
      if (!Array.isArray(data)) return;
      let sudahMigrasi = false;
      try {
        sudahMigrasi = window.localStorage.getItem(kunciMigrasi(domain)) === "1";
      } catch {
        sudahMigrasi = false;
      }
      // Selama tarikan berjalan, pengguna menulis data baru (yang
      // sudah didorong ke server oleh jalur dorong) — jangan timpa
      // cermin dengan potret server yang lebih lama.
      const lokalLebihBaru = s.versiTulis !== versiAwal;
      if (data.length > 0) {
        tandaiMigrasi(domain);
        if (!lokalLebihBaru) {
          opsi.tulisCermin(data);
          siarkan(domain);
        }
      } else if (sudahMigrasi) {
        // Server kosong adalah keadaan sah untuk domain ini.
        if (!lokalLebihBaru) {
          opsi.tulisCermin([]);
          siarkan(domain);
        }
      } else {
        // Migrasi perdana perangkat ini: unggah isi lokal sekali.
        const lokal = opsi.bacaLokal();
        tandaiMigrasi(domain);
        if (lokal.length > 0) {
          await kirimIsi(domain, opsi.untukServer ? opsi.untukServer(lokal) : lokal);
        }
      }
    } catch {
      /* luring / server tak terjangkau — lokal tetap berfungsi */
    } finally {
      s.tarikBerjalan = false;
      s.tarikSelesai = true;
    }
  })();
}
