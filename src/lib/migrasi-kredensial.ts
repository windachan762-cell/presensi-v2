// Migrasi kredensial lokal → server (Tahap B, tanpa mengunci siapa pun).
//
// Pada muatan aplikasi, sisa auth tahap frontend yang masih ada di
// peramban ini — override sandi/email (`kredensial-ubah`), secret
// TOTP terkonfirmasi (`totp`), dan kode pemulihan (`kode-pemulihan`
// + warisan `kode-cadangan`) — diunggah ke endpoint migrasi server
// dengan PEMBUKTIAN sandi yang dikenal server (sandi benih/dataset).
// Server hanya menerima bila bukti cocok; yang gagal bukti TETAP
// tertanda "menunggu" di perangkat ini (tidak dipaksa, tidak
// dihapus). Sesudah server mengonfirmasi per akun, akun itu dicatat
// di penanda lokal `presensi-v2:migrasi-kredensial` dan kunci lokal
// lamanya TIDAK dibaca lagi untuk auth (datanya dibiarkan apa
// adanya, sesuai keputusan cutover).

import {
  AKUN_ADMIN,
  AKUN_ADMIN_BIASA,
  AKUN_DUMMY,
  KUNCI_KREDENSIAL_UBAH,
  akunDariDatasetGuru,
  bacaKredensialUbah,
  type OverrideKredensial,
} from "./dummy";
import { KUNCI_TOTP, type CatatanTotp } from "./totp";
import { KUNCI_KODE_PEMULIHAN, type CatatanKodePemulihan } from "./kode-pemulihan";
import { KUNCI_KODE_CADANGAN } from "./pengaturan";
import { migrasiKeServer, type MuatanMigrasi } from "./auth-klien";

export const KUNCI_MIGRASI_KREDENSIAL = "presensi-v2:migrasi-kredensial";
export const KUNCI_SANDI_ADMIN_DIUBAH = "presensi-v2:sandi-admin-diubah";

/* ---------- Penanda selesai ---------- */

interface PenandaMigrasi {
  selesai: string[];
  pada: string | null;
}

function bacaPenanda(): PenandaMigrasi {
  try {
    const mentah = window.localStorage.getItem(KUNCI_MIGRASI_KREDENSIAL);
    if (!mentah) return { selesai: [], pada: null };
    const data = JSON.parse(mentah) as Partial<PenandaMigrasi>;
    return {
      selesai: Array.isArray(data.selesai)
        ? data.selesai.filter((x): x is string => typeof x === "string")
        : [],
      pada: typeof data.pada === "string" ? data.pada : null,
    };
  } catch {
    return { selesai: [], pada: null };
  }
}

function tandaiSelesai(email: string) {
  try {
    const p = bacaPenanda();
    const kunci = email.trim().toLowerCase();
    if (!p.selesai.includes(kunci)) p.selesai.push(kunci);
    p.pada = new Date().toISOString();
    window.localStorage.setItem(KUNCI_MIGRASI_KREDENSIAL, JSON.stringify(p));
  } catch {
    /* abaikan */
  }
}

/* ---------- Sandi dasar yang dikenal server ---------- */

/** Sandi benih/dataset akun — satu-satunya sandi yang dikenal
    server sebelum migrasi; dipakai sebagai bukti. */
function sandiDasarAkun(email: string): string | null {
  const kunci = email.trim().toLowerCase();
  for (const akun of [AKUN_DUMMY, AKUN_ADMIN, AKUN_ADMIN_BIASA]) {
    if (akun.email.toLowerCase() === kunci) return akun.kataSandi;
  }
  try {
    const akun = akunDariDatasetGuru().find(
      (a) => a.emailAsli.trim().toLowerCase() === kunci,
    );
    if (akun?.kataSandi) return akun.kataSandi;
  } catch {
    /* dataset belum siap */
  }
  return null;
}

function bacaPetaMentah<T>(kunci: string): Record<string, T> {
  try {
    const mentah = window.localStorage.getItem(kunci);
    if (!mentah) return {};
    const data = JSON.parse(mentah) as unknown;
    return data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, T>)
      : {};
  } catch {
    return {};
  }
}

/* ---------- Kumpulkan sisa lokal per akun ---------- */

interface SisaAkun {
  email: string;
  override?: OverrideKredensial;
  totp?: CatatanTotp;
  kode?: CatatanKodePemulihan;
}

export function kumpulkanSisaLokal(): SisaAkun[] {
  if (typeof window === "undefined") return [];
  const perAkun = new Map<string, SisaAkun>();
  const ambil = (email: string): SisaAkun => {
    const kunci = email.trim().toLowerCase();
    let ada = perAkun.get(kunci);
    if (!ada) {
      ada = { email: kunci };
      perAkun.set(kunci, ada);
    }
    return ada;
  };

  const petaOverride = bacaKredensialUbah();
  for (const [email, override] of Object.entries(petaOverride)) {
    if (override && (override.sandiBaru || override.emailBaru)) {
      ambil(email).override = override;
    }
  }

  const petaTotp = bacaPetaMentah<CatatanTotp>(KUNCI_TOTP);
  for (const [email, catatan] of Object.entries(petaTotp)) {
    if (catatan?.secret) ambil(email).totp = catatan;
  }

  const petaKode = bacaPetaMentah<CatatanKodePemulihan>(KUNCI_KODE_PEMULIHAN);
  for (const [email, catatan] of Object.entries(petaKode)) {
    if (Array.isArray(catatan?.kode) && catatan.kode.length > 0) {
      ambil(email).kode = catatan;
    }
  }

  // Warisan `kode-cadangan`: daftar kode polos milik akun guru
  // bawaan (format lama sebelum peta per akun ada).
  if (!perAkun.get(AKUN_DUMMY.email.toLowerCase())?.kode) {
    try {
      const mentah = window.localStorage.getItem(KUNCI_KODE_CADANGAN);
      if (mentah) {
        const data = JSON.parse(mentah) as unknown;
        if (
          Array.isArray(data) &&
          data.length > 0 &&
          data.every((k) => typeof k === "string")
        ) {
          ambil(AKUN_DUMMY.email).kode = {
            kode: (data as string[]).map((kode) => ({ kode, terpakai: false })),
          };
        }
      }
    } catch {
      /* abaikan */
    }
  }

  // `sandi-admin-diubah` hanya penanda waktu — perubahan sandinya
  // sendiri hidup di `kredensial-ubah` pemilik (sudah tercakup).

  return Array.from(perAkun.values());
}

/** Status jujur untuk kartu Admin → Keamanan. */
export function statusMigrasiPerangkatIni(): {
  adaSisa: boolean;
  menunggu: string[];
  selesaiPada: string | null;
} {
  if (typeof window === "undefined")
    return { adaSisa: false, menunggu: [], selesaiPada: null };
  const penanda = bacaPenanda();
  const sisa = kumpulkanSisaLokal();
  const menunggu = sisa
    .map((s) => s.email)
    .filter((email) => !penanda.selesai.includes(email));
  return {
    adaSisa: sisa.length > 0,
    menunggu,
    selesaiPada: penanda.pada,
  };
}

/* ---------- Jalankan migrasi (idempoten, gagal-lembut) ---------- */

let sedangBerjalan = false;

export async function jalankanMigrasiKredensialLokal(): Promise<void> {
  if (typeof window === "undefined" || sedangBerjalan) return;
  sedangBerjalan = true;
  try {
    const penanda = bacaPenanda();
    for (const sisa of kumpulkanSisaLokal()) {
      if (penanda.selesai.includes(sisa.email)) continue;
      const dasar = sandiDasarAkun(sisa.email);
      if (!dasar) continue; // bukti tak dikenal di perangkat ini
      const muatan: MuatanMigrasi = { email: sisa.email, sandiBukti: dasar };
      if (sisa.override?.sandiBaru) muatan.sandiBaru = sisa.override.sandiBaru;
      if (sisa.override?.emailBaru) muatan.emailBaru = sisa.override.emailBaru;
      if (sisa.totp?.secret) {
        muatan.totp = {
          secret: sisa.totp.secret,
          aktif: sisa.totp.aktif === true,
          sejak: sisa.totp.disiapkanPada ?? null,
        };
      }
      if (sisa.kode?.kode?.length) {
        muatan.kodePemulihan = sisa.kode.kode.map((k) => ({
          kode: k.kode,
          terpakai: k.terpakai === true,
        }));
      }
      const hasil = await migrasiKeServer(muatan);
      if (hasil.ok) tandaiSelesai(sisa.email);
      // Gagal bukti (401) / akun belum ada di server (404): biarkan
      // menunggu — dicoba lagi pada muatan berikutnya, tanpa paksa.
    }
  } catch {
    /* gagal-lembut: migrasi tidak boleh mengganggu aplikasi */
  } finally {
    sedangBerjalan = false;
  }
}

export { KUNCI_KREDENSIAL_UBAH };
