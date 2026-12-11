/* Pelaksana cron eksternal di server — dipanggil tiap menit oleh
   cron-job.org lewat /api/cron/selesaikan-sesi?kunci=<kunci-cron>
   (kunci dari setelan admin "kunci-cron"), dan sebagai cadangan
   manual lewat /api/db/cron (Bearer CRON_SECRET). Keduanya menjalankan
   logika yang SAMA persis di sini; tidak ada cron Vercel.
   Tugas: selesai-otomatis sesi, notifikasi sesi macet/tidak selesai,
   pengingat antrean >6 jam, ringkasan pagi 06.30 WIB, bersih
   notifikasi >90 hari, hapus foto bukti >60 hari. Idempoten dan
   ringan: domain hanya ditulis ulang bila benar-benar berubah. */

import { timingSafeEqual } from "node:crypto";
import type { Client } from "@libsql/client";
import { DEFINISI_DOMAIN, bacaDomain, gantiDomain } from "./data-server";
import { hapusFotoBuktiKedaluwarsa } from "./foto-server";
import { bacaSetelanServer, simpanSetelanServer } from "./setelan-server";
import { jalankanCronInti, type ItemCron } from "./cron-inti";
import { naikkanVersiDomain } from "./versi-domain-server";
import { kirimPushNotifikasiBaru } from "./fcm-server";
import { itemNotifBaru } from "./fcm-inti";
import type { ItemNotif } from "./notifikasi-inti";
import { jalankanCronTelegram } from "./telegram-server";

export interface RingkasanCron {
  ok: true;
  dijalankanPada: string;
  durasiMs: number;
  selesaiOtomatis: number;
  sesiMacet: number;
  pengingatAntrean: number;
  ringkasanPagi: number;
  notifikasiDibersihkan: number;
  fotoTerhapus: number;
  antreanMenunggu: number;
  antreanLama: number;
  telegramTerkirim: number;
  telegramGagal: number;
  telegramAlpa: number;
}

/** Perbandingan kunci tahan timing; kunci kosong selalu ditolak. */
export function kunciCronCocok(
  kunciTersimpan: unknown,
  kunciMasuk: string | null,
): boolean {
  if (typeof kunciTersimpan !== "string" || !kunciTersimpan) return false;
  if (!kunciMasuk) return false;
  const a = Buffer.from(kunciTersimpan);
  const b = Buffer.from(kunciMasuk);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

async function bacaDomainCron(
  db: Client,
  domain: string,
): Promise<ItemCron[]> {
  const def = DEFINISI_DOMAIN[domain];
  if (!def) return [];
  return (await bacaDomain(db, def)) as ItemCron[];
}

/** Jalankan semua tugas cron sekali. Melempar Error bila DB gagal —
    pemanggil membalas 500 ringkas tanpa membocorkan kunci. */
export async function jalankanCronServer(
  db: Client,
  sekarangMs: number = Date.now(),
): Promise<RingkasanCron> {
  const mulai = Date.now();
  const [sesi, izin, banding, pengajuanSandi, lupaSandi, notifikasi, honor] =
    await Promise.all([
      bacaDomainCron(db, "sesi"),
      bacaDomainCron(db, "izin"),
      bacaDomainCron(db, "banding"),
      bacaDomainCron(db, "pengajuan-sandi"),
      bacaDomainCron(db, "lupa-sandi"),
      bacaDomainCron(db, "notifikasi"),
      bacaSetelanServer(db, "pengaturan-honor"),
    ]);
  const h = (honor ?? {}) as Record<string, unknown>;
  const hasil = jalankanCronInti({
    sekarangMs,
    sesi,
    izin,
    banding,
    pengajuanSandi,
    lupaSandi,
    notifikasi,
    pengaturanHonor: {
      tarifJp: typeof h.tarifJp === "number" ? h.tarifJp : 100_000,
      menitPerJp: typeof h.menitPerJp === "number" ? h.menitPerJp : 45,
      toleransiMenit:
        typeof h.toleransiMenit === "number" ? h.toleransiMenit : 10,
    },
  });

  if (hasil.sesiBerubah) {
    await gantiDomain(db, DEFINISI_DOMAIN["sesi"], hasil.sesiBaru);
  }
  if (hasil.notifikasiBerubah) {
    await gantiDomain(db, DEFINISI_DOMAIN["notifikasi"], hasil.notifikasiBaru);
    // Push FCM hanya untuk notifikasi yang benar-benar baru dibuat
    // cron ini (sesi macet/pengingat/ringkasan) — pembersihan
    // notifikasi lama tidak mendorong apa pun.
    const baru = itemNotifBaru(
      notifikasi as unknown as ItemNotif[],
      hasil.notifikasiBaru as unknown as ItemNotif[],
    );
    if (baru.length) await kirimPushNotifikasiBaru(db, baru);
  }
  const foto = await hapusFotoBuktiKedaluwarsa(db);
  // Bot Telegram: antrean ulang kirim, deteksi guru alpa,
  // pengingat antrean ACC + ringkasan pagi ke topik ringkasan.
  // Tanpa token bot tugas ini diam (nol) — cron lain tetap jalan.
  const telegram = await jalankanCronTelegram(db, sekarangMs).catch(() => ({
    antreanTerkirim: 0,
    antreanGagal: 0,
    alpaBaru: 0,
    alpaDiperbarui: 0,
    pengingat: 0,
    ringkasan: 0,
  }));
  const domainBerubah: string[] = [];
  if (hasil.sesiBerubah) domainBerubah.push("sesi");
  if (hasil.notifikasiBerubah) domainBerubah.push("notifikasi");
  if (foto.terhapus > 0) domainBerubah.push("foto-bukti");
  await naikkanVersiDomain(db, ...domainBerubah);

  const ringkasan: RingkasanCron = {
    ok: true,
    dijalankanPada: new Date(sekarangMs).toISOString(),
    durasiMs: Date.now() - mulai,
    selesaiOtomatis: hasil.hitungan.selesaiOtomatis,
    sesiMacet: hasil.hitungan.sesiMacet,
    pengingatAntrean: hasil.hitungan.pengingatAntrean,
    ringkasanPagi: hasil.hitungan.ringkasanPagi,
    notifikasiDibersihkan: hasil.hitungan.notifikasiDibersihkan,
    fotoTerhapus: foto.terhapus,
    antreanMenunggu: hasil.hitungan.antreanMenunggu,
    antreanLama: hasil.hitungan.antreanLama,
    telegramTerkirim: telegram.antreanTerkirim,
    telegramGagal: telegram.antreanGagal,
    telegramAlpa: telegram.alpaBaru,
  };
  // Status "Terakhir dijalankan" untuk kartu Cron Eksternal admin.
  await simpanSetelanServer(db, "cron-terakhir", ringkasan);
  return ringkasan;
}
