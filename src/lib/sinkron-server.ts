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

import { headerOtorisasi } from "./auth-klien";
import { saringBenihDomain } from "./benih-domain";

export type DomainData =
  | "jadwal"
  | "sesi"
  | "izin"
  | "libur"
  /* Migrasi Tahap A — semua domain data non-auth: */
  | "guru"
  | "guru-edit"
  | "guru-hapus"
  | "mapel"
  | "mapel-guru"
  | "admin"
  | "jabatan"
  | "jabatan-guru"
  | "katalog-penyesuaian"
  | "penyesuaian"
  | "notifikasi"
  | "pengajuan-sandi"
  | "lupa-sandi"
  | "riwayat-keamanan"
  | "reset-sandi"
  | "pengajuan-contoh"
  | "verifikasi-contoh"
  | "gaji-cair"
  | "banding"
  | "kontak"
  | "riwayat-login"
  | "piket-klaim";

/** Seluruh domain tersinkron — dipakai Reset untuk melupakan
    keadaan sinkron semua domain sekaligus. */
export const SEMUA_DOMAIN: DomainData[] = [
  "jadwal",
  "sesi",
  "izin",
  "libur",
  "guru",
  "guru-edit",
  "guru-hapus",
  "mapel",
  "mapel-guru",
  "admin",
  "jabatan",
  "jabatan-guru",
  "katalog-penyesuaian",
  "penyesuaian",
  "notifikasi",
  "pengajuan-sandi",
  "lupa-sandi",
  "riwayat-keamanan",
  "reset-sandi",
  "pengajuan-contoh",
  "verifikasi-contoh",
  "gaji-cair",
  "banding",
  "kontak",
  "riwayat-login",
  "piket-klaim",
];

const kunciMigrasi = (d: DomainData) => `presensi-v2:migrasi-server:${d}`;

/* ---------- Catatan kegagalan sinkron (audit T1) ----------
   Kegagalan dorong terakhir dicatat agar TIDAK senyap: Beranda Admin
   menampilkan peringatan kecil selama catatan ini ada. Catatan
   dibersihkan oleh dorongan sukses berikutnya pada domain yang sama. */
export const KUNCI_SINKRON_GAGAL = "presensi-v2:sinkron-gagal";
export const EVENT_SINKRON_GAGAL = "presensi-v2:sinkron-gagal-berubah";

export interface CatatanGagalSinkron {
  domain: DomainData;
  /** ISO waktu kegagalan terakhir. */
  pada: string;
}

export function bacaCatatanGagalSinkron(): CatatanGagalSinkron | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(KUNCI_SINKRON_GAGAL);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<CatatanGagalSinkron>;
    if (typeof data.domain === "string" && typeof data.pada === "string") {
      return { domain: data.domain as DomainData, pada: data.pada };
    }
  } catch {
    /* abaikan */
  }
  return null;
}

function catatHasilDorong(domain: DomainData, ok: boolean) {
  if (typeof window === "undefined") return;
  try {
    const lama = bacaCatatanGagalSinkron();
    if (ok) {
      if (lama?.domain === domain) {
        window.localStorage.removeItem(KUNCI_SINKRON_GAGAL);
        window.dispatchEvent(new Event(EVENT_SINKRON_GAGAL));
      }
    } else {
      window.localStorage.setItem(
        KUNCI_SINKRON_GAGAL,
        JSON.stringify({ domain, pada: new Date().toISOString() })
      );
      window.dispatchEvent(new Event(EVENT_SINKRON_GAGAL));
    }
  } catch {
    /* abaikan */
  }
}

/** Nama event jendela yang disiarkan setelah cermin lokal diganti
    oleh hasil tarikan server (halaman yang mendengarkan boleh
    membaca ulang datanya). */
export const EVENT_SINKRON_SERVER = "presensi-v2:sinkron-server";

interface KeadaanDomain {
  tarikBerjalan: boolean;
  tarikSelesai: boolean;
  /** true setelah ada SATU tarikan server yang sukses untuk domain
      ini pada sesi peramban ini. Dorongan DITAHAN sampai ini true
      (audit T2): tanpa bacaan server yang berhasil, cermin lokal bisa
      basi/kosong dan dorongan penuh-per-domain akan menimpa isi
      server yang tidak pernah berhasil dibaca perangkat ini. */
  tarikPernahSukses: boolean;
  /** Epoch ms percobaan tarik terakhir yang GAGAL (rem percobaan ulang). */
  tarikGagalPada: number;
  /** Bertambah pada setiap dorongan lokal — penanda kesegaran lokal. */
  versiTulis: number;
  dorongBerjalan: boolean;
  dorongMenunggu: unknown[] | null;
  /** Opsi tarik terakhir yang didaftarkan lib domain — registri
      penarik untuk mesin realtime (tarik-paksa per domain). */
  opsiTarik?: OpsiTarik;
}

const keadaan = new Map<DomainData, KeadaanDomain>();

function state(domain: DomainData): KeadaanDomain {
  let s = keadaan.get(domain);
  if (!s) {
    s = {
      tarikBerjalan: false,
      tarikSelesai: false,
      tarikPernahSukses: false,
      tarikGagalPada: 0,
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
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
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
 *
 * Dua penjaga hasil audit:
 * - K2: item benih contoh tidak pernah ikut terkirim ke server.
 * - T2: dorongan DITAHAN selama tarikan perdana domain ini belum
 *   pernah sukses pada sesi peramban ini — isi tertahan tetap di
 *   antrean dan dikirim oleh jalur tarik begitu tarikan sukses.
 * Kegagalan akhir (sesudah coba lagi sekali) DICATAT lewat
 * catatHasilDorong agar terlihat di Beranda Admin (audit T1) —
 * data lokal tetap utuh dan penulisan berikutnya mendorong ulang
 * seluruh isi terbaru.
 */
export function dorongKeServer(domain: DomainData, items: unknown[]): void {
  if (typeof window === "undefined") return;
  const s = state(domain);
  s.versiTulis += 1;
  s.dorongMenunggu = saringBenihDomain(domain, items);
  if (s.dorongBerjalan) return;
  if (!s.tarikPernahSukses) return; // ditahan — lihat catatan T2 di atas
  s.dorongBerjalan = true;
  void (async () => {
    try {
      while (s.dorongMenunggu) {
        const kirim = s.dorongMenunggu;
        s.dorongMenunggu = null;
        let ok = await kirimIsi(domain, kirim);
        if (!ok) ok = await kirimIsi(domain, kirim); // coba lagi sekali
        catatHasilDorong(domain, ok);
      }
    } finally {
      s.dorongBerjalan = false;
    }
  })();
}

/** Kirim antrean dorongan yang tertahan (dipanggil jalur tarik
    tepat sesudah tarikan perdana yang sukses). */
function teruskanDoronganTertahan(domain: DomainData) {
  const s = state(domain);
  const menunggu = s.dorongMenunggu;
  if (!menunggu || s.dorongBerjalan) return;
  s.dorongMenunggu = null;
  dorongKeServer(domain, menunggu);
}

export interface HasilDorongTunggu {
  ok: boolean;
  pesan?: string;
}

/**
 * Dorong isi domain ke server DAN TUNGGU hasilnya — untuk formulir
 * yang wajib menampilkan popup sukses/gagal yang jujur (mis. Mapel
 * yang Diampu guru). Berbeda dari dorongKeServer (fire-and-forget),
 * kegagalan server/jaringan dikembalikan ke pemanggil; catatan
 * gagal sinkron tetap diperbarui seperti jalur biasa. Aman untuk
 * domain gabung-milik walau tarikan perdana belum sukses: server
 * menggabungkan item milik pemanggil saja, item akun lain utuh.
 */
export async function dorongKeServerTunggu(
  domain: DomainData,
  items: unknown[]
): Promise<HasilDorongTunggu> {
  if (typeof window === "undefined") {
    return { ok: false, pesan: "Penyimpanan server tidak tersedia." };
  }
  const s = state(domain);
  s.versiTulis += 1;
  const kirim = saringBenihDomain(domain, items);
  try {
    const r = await fetch(`/api/db/data/${domain}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headerOtorisasi() },
      body: JSON.stringify(kirim),
    });
    let pesan: string | undefined;
    try {
      const data = (await r.json()) as { pesan?: unknown };
      if (typeof data?.pesan === "string" && data.pesan) pesan = data.pesan;
    } catch {
      /* badan bukan JSON — pesan bawaan di bawah */
    }
    catatHasilDorong(domain, r.ok);
    if (r.ok) {
      s.tarikPernahSukses = true;
      return { ok: true };
    }
    return {
      ok: false,
      pesan: pesan ?? `Server menolak penyimpanan (HTTP ${r.status}).`,
    };
  } catch {
    catatHasilDorong(domain, false);
    return {
      ok: false,
      pesan: "Tidak dapat menghubungi server. Periksa koneksi internet Anda.",
    };
  }
}

/**
 * Kosongkan satu domain DI SERVER secara langsung (menunggu hasil) —
 * dipakai Reset (audit K1) yang tidak boleh bergantung pada antrean
 * fire-and-forget. Mengembalikan true bila server mengonfirmasi.
 */
export async function kosongkanDomainDiServer(
  domain: DomainData
): Promise<boolean> {
  return kirimIsi(domain, []);
}

/**
 * Lupakan keadaan sinkron satu domain di perangkat ini: penanda
 * migrasi dihapus dan keadaan dalam memori diatur ulang, sehingga
 * tarikan berikutnya membaca ulang server apa adanya. Dipakai Reset
 * (audit K1) sesudah server dikosongkan — tanpa ini, tarikan lama
 * yang "sudah selesai" membuat cermin kosong lokal dianggap final
 * padahal server bisa saja masih berubah dari perangkat lain.
 */
export function lupakanSinkronDomain(domain: DomainData): void {
  keadaan.delete(domain);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(kunciMigrasi(domain));
  } catch {
    /* abaikan */
  }
}

/* ---------- Generasi data (Tahap B) ----------
   Server menaikkan penghitung "generasi data" setiap pulihkan /
   reset. Klien membandingkannya saat muat/fokus: bila berubah,
   SEMUA penanda "sudah tarik" dibatalkan agar cermin lokal dibaca
   ulang dari server — menutup sisa Tahap A (keadaan sinkron basi
   sesudah pulih dari perangkat lain). */

export const KUNCI_GENERASI_DATA = "presensi-v2:generasi-data";

export async function periksaGenerasiData(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const r = await fetch("/api/db/generasi", {
      cache: "no-store",
      headers: { ...headerOtorisasi() },
    });
    if (!r.ok) return;
    const data = (await r.json()) as { generasi?: unknown };
    if (typeof data.generasi !== "number") return;
    const tersimpan = window.localStorage.getItem(KUNCI_GENERASI_DATA);
    if (tersimpan === null) {
      window.localStorage.setItem(KUNCI_GENERASI_DATA, String(data.generasi));
      return;
    }
    if (Number(tersimpan) !== data.generasi) {
      for (const domain of SEMUA_DOMAIN) lupakanSinkronDomain(domain);
      window.localStorage.setItem(KUNCI_GENERASI_DATA, String(data.generasi));
    }
  } catch {
    /* jaringan gagal — coba lagi pada pemeriksaan berikutnya */
  }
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
  /** Gabung isi lokal dengan isi server sebelum ditulis ke cermin
      (domain notifikasi: tulisan lokal yang belum terkirim tidak
      boleh hilang tertimpa potret server). Hasil gabungan yang
      berbeda dari server didorong balik agar server ikut utuh. */
  gabung?: (lokal: unknown[], server: unknown[]) => unknown[];
}

/**
 * Tarik data server satu kali per sesi peramban untuk satu domain.
 * Aman dipanggil berulang dari fungsi baca lib domain: panggilan
 * setelah tarikan pertama (atau selama tarikan berjalan) tidak
 * melakukan apa-apa.
 */
/** Jeda minimum antar percobaan tarik ulang sesudah kegagalan. */
const JEDA_TARIK_ULANG_MS = 4000;

export function tarikDariServerSekali(domain: DomainData, opsi: OpsiTarik): void {
  tarikDomain(domain, opsi, false);
}

/** Tarik ulang satu domain dari server walau tarikan perdana sudah
    selesai — untuk domain yang harus segar berkala (notifikasi).
    Satu GET kecil; tarikan yang sedang berjalan tidak digandakan. */
export function tarikUlangDomain(domain: DomainData, opsi?: OpsiTarik): void {
  const pakai = opsi ?? state(domain).opsiTarik;
  if (!pakai) return;
  tarikDomain(domain, pakai, true);
}

/** Domain yang penariknya sudah terdaftar (pernah dibaca lib-nya
    pada sesi ini) — hanya domain ini yang bisa ditarik realtime. */
export function domainTerdaftarSinkron(): DomainData[] {
  return Array.from(keadaan.entries())
    .filter(([, s]) => s.opsiTarik !== undefined)
    .map(([d]) => d);
}

/** true bila domain punya dorongan lokal yang belum selesai
    terkirim — tarikan realtime melewatinya dulu (anti-timpa). */
export function domainAdaDoronganTertunda(domain: DomainData): boolean {
  const s = keadaan.get(domain);
  if (!s) return false;
  return s.dorongBerjalan || s.dorongMenunggu !== null;
}

function tarikDomain(domain: DomainData, opsi: OpsiTarik, paksa: boolean): void {
  if (typeof window === "undefined") return;
  const s = state(domain);
  s.opsiTarik = opsi;
  if (s.tarikBerjalan || (s.tarikSelesai && !paksa)) return;
  // Tarikan yang gagal boleh dicoba lagi oleh panggilan baca
  // berikutnya, tetapi tidak dibanjiri: beri jeda singkat.
  if (s.tarikGagalPada && Date.now() - s.tarikGagalPada < JEDA_TARIK_ULANG_MS) {
    return;
  }
  s.tarikBerjalan = true;
  const versiAwal = s.versiTulis;
  void (async () => {
    let sukses = false;
    try {
      const r = await fetch(`/api/db/data/${domain}`, { cache: "no-store", headers: { ...headerOtorisasi() } });
      if (!r.ok) return;
      const data = (await r.json()) as unknown;
      if (!Array.isArray(data)) return;
      sukses = true;
      s.tarikPernahSukses = true;
      let sudahMigrasi = false;
      try {
        sudahMigrasi = window.localStorage.getItem(kunciMigrasi(domain)) === "1";
      } catch {
        sudahMigrasi = false;
      }
      // Selama tarikan berjalan, pengguna menulis data baru — jangan
      // timpa cermin dengan potret server yang lebih lama. (Dorongan
      // tulisan itu sendiri ditahan sampai tarikan ini sukses, lalu
      // diteruskan di akhir blok ini.)
      const lokalLebihBaru = s.versiTulis !== versiAwal;
      if (data.length > 0) {
        tandaiMigrasi(domain);
        if (opsi.gabung) {
          // Gabungan aman walau ada tulisan lokal selama tarikan:
          // item lokal yang belum sampai server tetap dipertahankan.
          const gabungan = opsi.gabung(opsi.bacaLokal(), data);
          opsi.tulisCermin(gabungan);
          siarkan(domain);
          if (JSON.stringify(gabungan) !== JSON.stringify(data)) {
            dorongKeServer(domain, gabungan);
          }
        } else if (!lokalLebihBaru) {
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
        // Migrasi perdana perangkat ini: unggah isi lokal sekali —
        // TANPA item benih contoh (audit K2): benih hanya contoh
        // tampilan perangkat, bukan data nyata bersama.
        const lokal = saringBenihDomain(domain, opsi.bacaLokal());
        tandaiMigrasi(domain);
        if (lokal.length > 0) {
          await kirimIsi(domain, opsi.untukServer ? opsi.untukServer(lokal) : lokal);
        }
      }
    } catch {
      /* luring / server tak terjangkau — lokal tetap berfungsi */
    } finally {
      s.tarikBerjalan = false;
      if (sukses) {
        // Audit T2: penanda "sudah tarik" HANYA pada tarikan sukses.
        // Tarikan gagal membiarkan domain belum tertarik agar bacaan
        // berikutnya mencoba lagi, dan dorongan tetap tertahan
        // sampai ada bacaan server yang berhasil.
        s.tarikSelesai = true;
        s.tarikGagalPada = 0;
        teruskanDoronganTertahan(domain);
      } else {
        s.tarikGagalPada = Date.now();
      }
    }
  })();
}
