/* Sisi SERVER Bot Telegram Presensi V2 — hanya route API.
   Token bot + rahasia webhook hanya hidup di tabel pengaturan
   Turso (kunci "telegram-bot") dan TIDAK PERNAH dikembalikan ke
   peramban. Konfigurasi (admin maks 5 by ID Telegram, grup, topik
   per jenis + switch, pengaturan kirim) di kunci "telegram-konfig".
   Pengiriman lewat antrean telegram_antrean (anti-duplikat per
   kunci peristiwa, diulang cron tiap menit); pesan terkirim
   dilacak telegram_pesan agar bisa diperbarui sesudah diputuskan
   dari web maupun bot — satu keputusan, tidak bisa dobel. */

import { randomBytes, timingSafeEqual } from "node:crypto";
import type { Client } from "@libsql/client";
import { DEFINISI_DOMAIN, bacaDomain, gantiDomain, slugDariNama } from "./data-server";
import { bacaSetelanServer } from "./setelan-server";
import { naikkanVersiDomain } from "./versi-domain-server";
import { kirimNotifikasiServer } from "./pengganti-server";
import { normalisasiSaklarJenisGlobal, type ItemNotif, type PeristiwaNotif } from "./notifikasi-inti";
import { normalisasiPetaPengganti, targetDariSesiIzin, type EntriJadwalLike } from "./pengganti-inti";
import { kodeSesiDariItem } from "./kebijakan-akses-server";
import {
  blok,
  DAFTAR_TOPIK_TELEGRAM,
  escapeHtmlTelegram,
  potongHtmlTelegram,
  deteksiAlpa,
  idTelegramSah,
  konfigTelegramBawaan,
  normalisasiKonfigTelegram,
  pesanAlpa,
  pesanRiwayatAdmin,
  pesanRiwayatGabungan,
  saringRahasiaRiwayat,
  pesanBanding,
  pesanIzin,
  pesanPiket,
  pesanPresensiMengajar,
  pesanRingkasan,
  pesanSandi,
  pesanUji,
  type AdminBotTelegram,
  type JenisTopikTelegram,
  type KeputusanTelegram,
  type EntriRiwayatAdmin,
  type KelompokRiwayat,
  type KonfigTelegram,
  type PesanTelegram,
} from "./telegram-inti";

type Item = Record<string, unknown>;
const teks = (v: unknown): string => (typeof v === "string" ? v : "");
const KUNCI_BOT = "telegram-bot";
const KUNCI_KONFIG = "telegram-konfig";
const KUNCI_TOLAK_PENDING = "telegram-tolak-pending";
const KUNCI_TOPIK_TERDETEKSI = "telegram-topik-terdeteksi";
export const URL_APLIKASI_TELEGRAM = "https://presensi.andxinstore.eu.org";

/* ---------- Waktu WIB ---------- */

const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const NAMA_BULAN_SINGKAT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export function bagianWibTelegram(ms: number): { tanggal: string; hari: string; menit: number; jam: string } {
  const d = new Date(ms + 7 * 3600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    tanggal: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    hari: NAMA_HARI[d.getUTCDay()],
    menit: d.getUTCHours() * 60 + d.getUTCMinutes(),
    jam: `${pad(d.getUTCHours())}.${pad(d.getUTCMinutes())}`,
  };
}

function labelTanggal(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${NAMA_HARI[d.getUTCDay()]}, ${Number(m[3])} ${NAMA_BULAN_SINGKAT[Number(m[2]) - 1]} ${m[1]}`;
}

function labelTanggalPanjang(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${NAMA_HARI[d.getUTCDay()]}, ${Number(m[3])} ${NAMA_BULAN[Number(m[2]) - 1]} ${m[1]}`;
}

function jamWibDariIso(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  return `${bagianWibTelegram(t).jam} WIB`;
}

function labelWaktuIso(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  const b = bagianWibTelegram(t);
  return `${labelTanggalPanjang(b.tanggal)} · ${b.jam} WIB`;
}

/* ---------- Rahasia + konfigurasi ---------- */

interface RahasiaBot {
  token: string;
  secret: string;
  asalWeb: string;
}

async function bacaPengaturan(db: Client, kunci: string): Promise<unknown> {
  const r = await db.execute({
    sql: "SELECT nilai FROM pengaturan WHERE kunci = ?",
    args: [kunci],
  });
  if (!r.rows.length) return null;
  try {
    return JSON.parse(String(r.rows[0].nilai));
  } catch {
    return null;
  }
}

async function simpanPengaturan(db: Client, kunci: string, nilai: unknown): Promise<void> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET nilai = excluded.nilai, diubah_pada = datetime('now')`,
    args: [kunci, JSON.stringify(nilai)],
  });
}

async function bacaRahasiaBot(db: Client): Promise<RahasiaBot | null> {
  const v = (await bacaPengaturan(db, KUNCI_BOT)) as Partial<RahasiaBot> | null;
  if (!v || typeof v.token !== "string" || !v.token) return null;
  return {
    token: v.token,
    secret: teks(v.secret),
    asalWeb: teks(v.asalWeb),
  };
}

export async function bacaKonfigTelegram(db: Client): Promise<KonfigTelegram> {
  return normalisasiKonfigTelegram(await bacaPengaturan(db, KUNCI_KONFIG));
}

export async function simpanKonfigTelegram(
  db: Client,
  konfig: KonfigTelegram,
): Promise<KonfigTelegram> {
  const bersih = normalisasiKonfigTelegram(konfig);
  await simpanPengaturan(db, KUNCI_KONFIG, bersih);
  return bersih;
}

export interface StatusTelegram {
  terhubung: boolean;
  botUsername: string;
  botNama: string;
  tokenTersamar: string;
  konfig: KonfigTelegram;
  antreanMenunggu: number;
  antreanGagal: number;
  auditTerakhir: {
    aksi: string;
    oleh: string;
    via: string;
    pada: string;
    kelompok: string;
    ringkas: string;
  }[];
  topikTerdeteksi: { threadId: number; nama: string }[];
}

export async function statusTelegram(db: Client): Promise<StatusTelegram> {
  const [rahasia, konfig] = await Promise.all([
    bacaRahasiaBot(db),
    bacaKonfigTelegram(db),
  ]);
  let menunggu = 0;
  let gagal = 0;
  let audit: StatusTelegram["auditTerakhir"] = [];
  try {
    const r = await db.execute(
      "SELECT status, COUNT(*) AS n FROM telegram_antrean GROUP BY status",
    );
    for (const baris of r.rows) {
      if (String(baris.status) === "menunggu") menunggu = Number(baris.n);
      if (String(baris.status) === "gagal") gagal = Number(baris.n);
    }
    const a = await db.execute(
      "SELECT aksi, oleh, via, pada, kelompok, rincian FROM telegram_audit ORDER BY rowid DESC LIMIT 10",
    );
    audit = a.rows.map((x) => {
      let ringkas = "";
      try {
        const r = JSON.parse(String(x.rincian || "{}")) as Item;
        ringkas = teks(r.ringkas);
      } catch {
        ringkas = "";
      }
      return {
        aksi: String(x.aksi),
        oleh: String(x.oleh),
        via: String(x.via),
        pada: String(x.pada),
        kelompok: String(x.kelompok ?? ""),
        ringkas,
      };
    });
  } catch {
    /* tabel belum terbentuk pada DB lama — status tetap terbaca */
  }
  const terdeteksiMentah = await bacaPengaturan(db, KUNCI_TOPIK_TERDETEKSI);
  const topikTerdeteksi = Array.isArray(terdeteksiMentah)
    ? terdeteksiMentah
        .filter((x) => x && typeof x === "object")
        .map((x) => ({
          threadId: Number((x as Item).threadId) || 0,
          nama: teks((x as Item).nama),
        }))
        .filter((x) => x.threadId > 0)
    : [];
  return {
    terhubung: Boolean(rahasia),
    botUsername: konfig.botUsername,
    botNama: konfig.botNama,
    tokenTersamar: rahasia ? `••••••••${rahasia.token.slice(-4)}` : "",
    konfig,
    antreanMenunggu: menunggu,
    antreanGagal: gagal,
    auditTerakhir: audit,
    topikTerdeteksi,
  };
}

/* ---------- Klien Bot API ---------- */

function basisApiTelegram(): string {
  return (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/$/, "");
}

interface HasilApiTelegram {
  ok: boolean;
  result?: unknown;
  description?: string;
  error_code?: number;
}

export async function apiTelegram(
  token: string,
  metode: string,
  params: Record<string, unknown>,
  foto?: { data: Uint8Array; mime: string; nama: string },
): Promise<HasilApiTelegram> {
  const url = `${basisApiTelegram()}/bot${token}/${metode}`;
  const pengendali = new AbortController();
  const batas = setTimeout(() => pengendali.abort(), 15_000);
  try {
    let respons: Response;
    if (foto) {
      const form = new FormData();
      for (const [k, v] of Object.entries(params)) {
        form.append(k, typeof v === "string" ? v : JSON.stringify(v));
      }
      form.append(
        "photo",
        new Blob([foto.data as BlobPart], { type: foto.mime }),
        foto.nama,
      );
      respons = await fetch(url, { method: "POST", body: form, signal: pengendali.signal });
    } else {
      respons = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(params),
        signal: pengendali.signal,
      });
    }
    const data = (await respons.json().catch(() => null)) as HasilApiTelegram | null;
    if (!data) return { ok: false, description: `Bot API menjawab ${respons.status} tanpa JSON.` };
    return data;
  } catch (e) {
    return {
      ok: false,
      description: e instanceof Error ? e.message : "Gagal menghubungi Bot API Telegram.",
    };
  } finally {
    clearTimeout(batas);
  }
}

function markupTombol(pesan: PesanTelegram): Record<string, unknown> | undefined {
  if (!pesan.tombol.length) return undefined;
  return {
    inline_keyboard: pesan.tombol.map((baris) =>
      baris.map((t) =>
        t.url ? { text: t.teks, url: t.url } : { text: t.teks, callback_data: t.callback },
      ),
    ),
  };
}

/** Simpan token sesudah uji getMe + pasang webhook terkunci. */
export async function simpanTokenTelegram(
  db: Client,
  tokenMentah: string,
  asalWeb: string,
): Promise<{ ok: true; status: StatusTelegram } | { ok: false; pesan: string }> {
  const token = tokenMentah.trim();
  if (!/^\d{5,}:[A-Za-z0-9_-]{20,}$/.test(token)) {
    return { ok: false, pesan: "Token bot tidak berbentuk token BotFather (angka:huruf). Periksa lagi salinannya." };
  }
  const me = await apiTelegram(token, "getMe", {});
  if (!me.ok) {
    return { ok: false, pesan: `Token ditolak Telegram: ${me.description ?? "getMe gagal"}.` };
  }
  const bot = (me.result ?? {}) as Item;
  const secret = randomBytes(24).toString("hex");
  const asal = asalWeb.replace(/\/$/, "") || URL_APLIKASI_TELEGRAM;
  const webhook = await apiTelegram(token, "setWebhook", {
    url: `${asal}/api/telegram/webhook`,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: true,
  });
  if (!webhook.ok) {
    return { ok: false, pesan: `Webhook gagal dipasang: ${webhook.description ?? "setWebhook gagal"}. Token tidak disimpan.` };
  }
  await simpanPengaturan(db, KUNCI_BOT, { token, secret, asalWeb: asal });
  const konfig = await bacaKonfigTelegram(db);
  konfig.botUsername = teks(bot.username);
  konfig.botNama = teks(bot.first_name);
  await simpanKonfigTelegram(db, konfig);
  return { ok: true, status: await statusTelegram(db) };
}

export async function hapusTokenTelegram(db: Client): Promise<void> {
  const rahasia = await bacaRahasiaBot(db);
  if (rahasia) {
    await apiTelegram(rahasia.token, "deleteWebhook", {}).catch(() => null);
  }
  await db.execute({ sql: "DELETE FROM pengaturan WHERE kunci = ?", args: [KUNCI_BOT] });
  const konfig = await bacaKonfigTelegram(db);
  konfig.botUsername = "";
  konfig.botNama = "";
  await simpanKonfigTelegram(db, konfig);
}

export function secretWebhookCocok(
  tersimpan: string,
  masuk: string | null,
): boolean {
  if (!tersimpan || !masuk) return false;
  const a = Buffer.from(tersimpan);
  const b = Buffer.from(masuk);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function rahasiaWebhookTelegram(db: Client): Promise<string> {
  return (await bacaRahasiaBot(db))?.secret ?? "";
}

/* ---------- Antrean kirim + pelacakan pesan ---------- */

interface PayloadAntrean {
  aksi: "pesan" | "edit" | "teks";
  kunciPesan?: string;
  chatId?: string;
  threadId?: number | null;
  teks: string;
  tombol: PesanTelegram["tombol"];
  fotoId?: string;
  /** Pesan Riwayat General tergabung: teks dibuat ulang dari
      daftar entri di konteks telegram_pesan saat kirim/edit. */
  riwayatKunciPesan?: string;
}

async function antrekan(
  db: Client,
  kunci: string,
  jenis: string,
  payload: PayloadAntrean,
): Promise<boolean> {
  const r = await db.execute({
    sql: `INSERT OR IGNORE INTO telegram_antrean (kunci, jenis, payload)
          VALUES (?, ?, ?)`,
    args: [kunci, jenis, JSON.stringify(payload)],
  });
  return Number(r.rowsAffected ?? 0) > 0;
}

interface BarisPesan {
  kunci: string;
  kode: string;
  jenis: string;
  chatId: string;
  threadId: number;
  messageId: number;
  berfoto: boolean;
  status: string;
  konteks: Item;
}

async function bacaPesan(db: Client, kunci: string): Promise<BarisPesan | null> {
  const r = await db.execute({
    sql: "SELECT * FROM telegram_pesan WHERE kunci = ?",
    args: [kunci],
  });
  if (!r.rows.length) return null;
  const x = r.rows[0];
  let konteks: Item = {};
  try {
    konteks = JSON.parse(String(x.konteks)) as Item;
  } catch {
    konteks = {};
  }
  return {
    kunci: String(x.kunci),
    kode: String(x.kode),
    jenis: String(x.jenis),
    chatId: String(x.chat_id),
    threadId: Number(x.thread_id) || 0,
    messageId: Number(x.message_id) || 0,
    berfoto: Number(x.berfoto) === 1,
    status: String(x.status),
    konteks,
  };
}

async function bacaPesanDariKode(db: Client, kode: string): Promise<BarisPesan | null> {
  const r = await db.execute({
    sql: "SELECT kunci FROM telegram_pesan WHERE kode = ?",
    args: [kode],
  });
  if (!r.rows.length) return null;
  return bacaPesan(db, String(r.rows[0].kunci));
}

function kodePesanBaru(): string {
  return randomBytes(6).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, 10);
}

/** Saklar global notifikasi yang menaungi tiap topik Telegram. */
const PERISTIWA_TOPIK: Partial<Record<JenisTopikTelegram, PeristiwaNotif>> = {
  mengajar: "presensi-masuk",
  piket: "presensi-piket-masuk",
  izin: "pengajuan-izin",
  banding: "banding",
  sandi: "pengajuan-sandi",
  ringkasan: "ringkasan-pagi",
};

async function topikBolehKirim(
  db: Client,
  konfig: KonfigTelegram,
  jenis: JenisTopikTelegram,
): Promise<boolean> {
  if (!konfig.grupId) return false;
  const topik = konfig.topik[jenis];
  if (!topik?.aktif || !topik.threadId) return false;
  const peristiwa = PERISTIWA_TOPIK[jenis];
  if (peristiwa) {
    const saklar = normalisasiSaklarJenisGlobal(
      await bacaSetelanServer(db, "notif-jenis-global").catch(() => null),
    );
    if (saklar[peristiwa] === false) return false;
  }
  return true;
}

/**
 * Buat (atau segarkan) pesan entitas dan antrekan pengirimannya.
 * Anti-duplikat: kunci entitas yang sama tidak pernah membuat
 * pesan kedua; penyegaran sesudah keputusan mengantrekan edit.
 */
async function terbitkanPesanEntitas(
  db: Client,
  masukan: {
    kunci: string;
    jenis: JenisTopikTelegram;
    konteks: Item;
    buatPesan: (kode: string) => PesanTelegram;
    fotoId?: string;
    editSaja?: boolean;
  },
): Promise<void> {
  try {
    const rahasia = await bacaRahasiaBot(db);
    if (!rahasia) return;
    const konfig = await bacaKonfigTelegram(db);
    let pesan = await bacaPesan(db, masukan.kunci);
    if (!pesan) {
      if (masukan.editSaja) return;
      if (!(await topikBolehKirim(db, konfig, masukan.jenis))) return;
      const kode = kodePesanBaru();
      await db.execute({
        sql: `INSERT OR IGNORE INTO telegram_pesan
              (kunci, kode, jenis, chat_id, thread_id, konteks)
              VALUES (?, ?, ?, ?, ?, ?)`,
        args: [
          masukan.kunci,
          kode,
          masukan.jenis,
          konfig.grupId,
          konfig.topik[masukan.jenis].threadId ?? 0,
          JSON.stringify(masukan.konteks),
        ],
      });
      pesan = await bacaPesan(db, masukan.kunci);
      if (!pesan) return;
    } else {
      await db.execute({
        sql: `UPDATE telegram_pesan SET konteks = ?, diubah_pada = datetime('now')
              WHERE kunci = ?`,
        args: [JSON.stringify(masukan.konteks), masukan.kunci],
      });
    }
    const isi = masukan.buatPesan(pesan.kode);
    if (pesan.messageId > 0) {
      await antrekan(db, `edit:${masukan.kunci}:${Date.now()}`, masukan.jenis, {
        aksi: "edit",
        kunciPesan: masukan.kunci,
        teks: isi.teks,
        tombol: isi.tombol,
      });
    } else if (!masukan.editSaja) {
      await antrekan(db, `kirim:${masukan.kunci}`, masukan.jenis, {
        aksi: "pesan",
        kunciPesan: masukan.kunci,
        chatId: pesan.chatId || konfig.grupId,
        threadId: pesan.threadId || konfig.topik[masukan.jenis].threadId,
        teks: isi.teks,
        tombol: isi.tombol,
        fotoId: konfig.kirimFoto ? masukan.fotoId : undefined,
      });
    }
    await cobaKirimAntreanTelegram(db, 5);
  } catch {
    /* Telegram tidak pernah menggagalkan simpan data aplikasi */
  }
}

async function fotoBuktiUntukTelegram(
  db: Client,
  fotoId: string,
): Promise<{ data: Uint8Array; mime: string; nama: string } | null> {
  try {
    const r = await db.execute({
      sql: "SELECT data, mime FROM foto_bukti WHERE id = ?",
      args: [fotoId],
    });
    if (!r.rows.length) return null;
    const data = Buffer.from(String(r.rows[0].data), "base64");
    if (!data.length || data.length > 9_000_000) return null;
    return {
      data: new Uint8Array(data),
      mime: String(r.rows[0].mime || "image/jpeg"),
      nama: "foto-bukti.jpg",
    };
  } catch {
    return null;
  }
}

/** Kirim antrean yang jatuh tempo; gagal diulang backoff oleh cron. */
export async function cobaKirimAntreanTelegram(
  db: Client,
  batas = 20,
): Promise<{ terkirim: number; gagal: number }> {
  let terkirim = 0;
  let gagal = 0;
  const rahasia = await bacaRahasiaBot(db);
  if (!rahasia) return { terkirim, gagal };
  let baris: { kunci: string; jenis: string; payload: string; percobaan: number }[] = [];
  try {
    const r = await db.execute({
      sql: `SELECT kunci, jenis, payload, percobaan FROM telegram_antrean
            WHERE status = 'menunggu'
              AND (coba_lagi_pada = '' OR coba_lagi_pada <= datetime('now'))
            ORDER BY rowid LIMIT ?`,
      args: [batas],
    });
    baris = r.rows.map((x) => ({
      kunci: String(x.kunci),
      jenis: String(x.jenis ?? ""),
      payload: String(x.payload),
      percobaan: Number(x.percobaan) || 0,
    }));
  } catch {
    return { terkirim, gagal };
  }
  for (const b of baris) {
    let payload: PayloadAntrean;
    try {
      payload = JSON.parse(b.payload) as PayloadAntrean;
    } catch {
      await db.execute({
        sql: "UPDATE telegram_antrean SET status='gagal', galat='payload rusak' WHERE kunci=?",
        args: [b.kunci],
      });
      gagal += 1;
      continue;
    }
    const pesan: PesanTelegram = { teks: payload.teks, tombol: payload.tombol ?? [] };
    // Antrean lama format polos: escape agar parse_mode HTML tidak menolak.
    if (!pesan.teks.startsWith("<b>")) pesan.teks = escapeHtmlTelegram(pesan.teks);
    if (payload.riwayatKunciPesan) {
      // Teks gabungan dibuat ulang dari daftar entri terkini agar
      // kiriman pertama yang tertunda pun memuat semua rincian.
      const pGabung = await bacaPesan(db, payload.riwayatKunciPesan);
      const daftar = Array.isArray(pGabung?.konteks.daftar)
        ? (pGabung.konteks.daftar as EntriRiwayatAdmin[])
        : [];
      if (daftar.length === 1) pesan.teks = pesanRiwayatAdmin(daftar[0]);
      else if (daftar.length > 1) pesan.teks = pesanRiwayatGabungan(daftar);
    }
    let hasil: HasilApiTelegram;
    let berfoto = false;
    try {
      if (payload.aksi === "edit" && payload.kunciPesan) {
        const p = await bacaPesan(db, payload.kunciPesan);
        if (!p || !p.messageId) throw new Error("Pesan asal belum terkirim; edit ditunda.");
        const params: Record<string, unknown> = {
          chat_id: p.chatId,
          message_id: p.messageId,
          parse_mode: "HTML",
          reply_markup: markupTombol(pesan) ?? { inline_keyboard: [] },
        };
        if (p.berfoto) {
          params.caption = potongHtmlTelegram(pesan.teks, 1024);
          hasil = await apiTelegram(rahasia.token, "editMessageCaption", params);
        } else {
          params.text = pesan.teks;
          hasil = await apiTelegram(rahasia.token, "editMessageText", params);
        }
        // "message is not modified" = keadaan sudah benar.
        if (!hasil.ok && /not modified/i.test(hasil.description ?? "")) {
          hasil = { ok: true };
        }
      } else {
        const chatId = payload.chatId ?? "";
        const params: Record<string, unknown> = { chat_id: chatId, parse_mode: "HTML" };
        if (payload.threadId) params.message_thread_id = payload.threadId;
        const markup = markupTombol(pesan);
        if (markup) params.reply_markup = markup;
        const foto = payload.fotoId
          ? await fotoBuktiUntukTelegram(db, payload.fotoId)
          : null;
        if (foto) {
          params.caption = potongHtmlTelegram(pesan.teks, 1024);
          hasil = await apiTelegram(rahasia.token, "sendPhoto", params, foto);
          berfoto = hasil.ok;
          if (!hasil.ok) {
            // Foto ditolak Telegram: kirim teks saja, jangan hilang.
            delete params.caption;
            params.text = pesan.teks;
            hasil = await apiTelegram(rahasia.token, "sendMessage", params);
            berfoto = false;
          }
        } else {
          params.text = pesan.teks;
          hasil = await apiTelegram(rahasia.token, "sendMessage", params);
        }
        if (hasil.ok && payload.kunciPesan) {
          const msg = (hasil.result ?? {}) as Item;
          await db.execute({
            sql: `UPDATE telegram_pesan
                  SET message_id = ?, chat_id = ?, berfoto = ?,
                      diubah_pada = datetime('now')
                  WHERE kunci = ?`,
            args: [
              Number(msg.message_id) || 0,
              chatId,
              berfoto ? 1 : 0,
              payload.kunciPesan,
            ],
          });
        }
      }
    } catch (e) {
      hasil = { ok: false, description: e instanceof Error ? e.message : "gagal kirim" };
    }
    if (b.jenis === "general") {
      // Deteksi General disembunyikan/ditutup dari jawaban Bot API
      // agar menu Telegram bisa memperingatkan admin.
      try {
        const konfigKini = await bacaKonfigTelegram(db);
        const tertutup =
          !hasil.ok &&
          /topic.*(closed|hidden)|general.*(closed|hidden)|message thread not found|TOPIC_CLOSED/i.test(
            hasil.description ?? "",
          );
        const statusBaru = hasil.ok ? "ok" : tertutup ? "tertutup" : konfigKini.generalStatus;
        if (statusBaru !== konfigKini.generalStatus) {
          konfigKini.generalStatus = statusBaru;
          await simpanKonfigTelegram(db, konfigKini);
        }
      } catch {
        /* abaikan */
      }
    }
    if (hasil.ok) {
      await db.execute({
        sql: `UPDATE telegram_antrean
              SET status='terkirim', terkirim_pada=datetime('now'), galat=''
              WHERE kunci=?`,
        args: [b.kunci],
      });
      terkirim += 1;
    } else {
      const percobaan = b.percobaan + 1;
      const tundaMenit = Math.min(60, 2 ** Math.min(percobaan, 6));
      const status = percobaan >= 12 ? "gagal" : "menunggu";
      await db.execute({
        sql: `UPDATE telegram_antrean
              SET status=?, percobaan=?, galat=?,
                  coba_lagi_pada=datetime('now', ?)
              WHERE kunci=?`,
        args: [
          status,
          percobaan,
          (hasil.description ?? "gagal").slice(0, 300),
          `+${tundaMenit} minutes`,
          b.kunci,
        ],
      });
      gagal += 1;
    }
  }
  return { terkirim, gagal };
}

/* ---------- Riwayat Admin (topik General) ----------
   SATU sumber audit: setiap aksi admin ditulis ke telegram_audit
   (audit aplikasi di menu Telegram membaca tabel yang sama), lalu
   — bila token + grup tertaut dan switch kelompoknya ON — dikirim
   ke General TANPA message_thread_id lewat antrean yang sama.
   Switch mati / belum ada token/grup: audit tetap tercatat,
   kiriman diam jujur. Sandi/token/rahasia/kode tidak pernah
   masuk: semua teks disaring saringRahasiaRiwayat dan pemanggil
   hanya menyerahkan label aman. */

export interface MasukanRiwayatAdmin {
  kelompok: KelompokRiwayat;
  simbol?: string;
  admin: string;
  aksi: string;
  baris?: [string, string][];
  via?: "Aplikasi" | "Telegram";
  telegramId?: string;
  /** Aksi sejenis beruntun dengan kunci sama digabung satu pesan
      dalam jendela 2 menit (kirim langsung, lalu edit menambah
      rincian — rincian tidak pernah hilang). */
  kunciGabung?: string;
  ringkas?: string;
  /** Kunci entitas asal (mis. sesi:<id>) untuk audit keputusan. */
  kunciEntitas?: string;
}

const JENDELA_GABUNG_MS = 2 * 60_000;

export async function catatRiwayatAdmin(
  db: Client,
  masukan: MasukanRiwayatAdmin,
): Promise<void> {
  try {
    const sekarang = Date.now();
    const wib = bagianWibTelegram(sekarang);
    const entri: EntriRiwayatAdmin = {
      kelompok: masukan.kelompok,
      simbol: masukan.simbol || "»",
      admin: saringRahasiaRiwayat(masukan.admin, 120) || "Admin Sekolah",
      aksi: saringRahasiaRiwayat(masukan.aksi, 200),
      baris: (masukan.baris ?? [])
        .map(
          ([k, v]) =>
            [k.slice(0, 24), saringRahasiaRiwayat(v, 400)] as [string, string],
        )
        .filter(([, v]) => v !== ""),
      padaWib: `${labelTanggal(wib.tanggal)} · ${wib.jam}`,
      via: masukan.via ?? "Aplikasi",
      kunciGabung: masukan.kunciGabung,
      ringkas: masukan.ringkas
        ? saringRahasiaRiwayat(masukan.ringkas, 220)
        : undefined,
    };
    if (!entri.aksi) return;
    const alasan =
      entri.baris?.find(([k]) => k === "Alasan")?.[1] ?? "";
    const idAudit = `audit-${sekarang}-${randomBytes(4).toString("hex")}`;

    const rahasia = await bacaRahasiaBot(db);
    const konfig = rahasia ? await bacaKonfigTelegram(db) : null;
    const bolehKirim = Boolean(
      rahasia && konfig?.grupId && konfig.riwayat[entri.kelompok] !== false,
    );

    await db.execute({
      sql: `INSERT INTO telegram_audit
            (id, kunci, aksi, oleh, telegram_id, via, alasan, kelompok,
             rincian, kunci_gabung, terkirim_general, pada_ms)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        idAudit,
        masukan.kunciEntitas ?? "",
        entri.aksi,
        entri.admin,
        masukan.telegramId ?? "",
        entri.via,
        alasan,
        entri.kelompok,
        JSON.stringify({
          simbol: entri.simbol,
          baris: entri.baris,
          ringkas: entri.ringkas ?? "",
          padaWib: entri.padaWib,
        }),
        entri.kunciGabung ?? "",
        bolehKirim ? 1 : 0,
        sekarang,
      ],
    });
    if (!bolehKirim || !konfig) return;

    if (entri.kunciGabung) {
      // Cari pesan gabungan sejenis yang masih dalam jendela 2 menit.
      const r = await db.execute(
        "SELECT kunci, konteks FROM telegram_pesan WHERE jenis='general' ORDER BY rowid DESC LIMIT 20",
      );
      let kunciPesan = "";
      let daftar: EntriRiwayatAdmin[] = [];
      for (const baris of r.rows) {
        let konteks: Item = {};
        try {
          konteks = JSON.parse(String(baris.konteks)) as Item;
        } catch {
          continue;
        }
        if (
          teks(konteks.kunciGabung) === entri.kunciGabung &&
          sekarang - (Number(konteks.mulaiMs) || 0) < JENDELA_GABUNG_MS &&
          Array.isArray(konteks.daftar)
        ) {
          kunciPesan = String(baris.kunci);
          daftar = konteks.daftar as EntriRiwayatAdmin[];
          break;
        }
      }
      if (kunciPesan) {
        daftar = [...daftar, entri];
        const pesanLama = await bacaPesan(db, kunciPesan);
        await db.execute({
          sql: `UPDATE telegram_pesan SET konteks = ?, diubah_pada = datetime('now')
                WHERE kunci = ?`,
          args: [
            JSON.stringify({
              ...(pesanLama?.konteks ?? {}),
              daftar,
            }),
            kunciPesan,
          ],
        });
        await antrekan(
          db,
          `riwayat-gabung-edit:${kunciPesan}:${daftar.length}`,
          "general",
          {
            aksi: "edit",
            kunciPesan,
            riwayatKunciPesan: kunciPesan,
            teks: pesanRiwayatGabungan(daftar),
            tombol: [],
          },
        );
      } else {
        kunciPesan = `riwayat-gabung:${entri.kunciGabung}:${sekarang}`;
        daftar = [entri];
        await db.execute({
          sql: `INSERT OR IGNORE INTO telegram_pesan
                (kunci, kode, jenis, chat_id, thread_id, konteks)
                VALUES (?, ?, 'general', ?, 0, ?)`,
          args: [
            kunciPesan,
            kodePesanBaru(),
            konfig.grupId,
            JSON.stringify({
              kunciGabung: entri.kunciGabung,
              mulaiMs: sekarang,
              daftar,
            }),
          ],
        });
        await antrekan(db, `riwayat-gabung-kirim:${kunciPesan}`, "general", {
          aksi: "pesan",
          kunciPesan,
          riwayatKunciPesan: kunciPesan,
          chatId: konfig.grupId,
          threadId: null,
          teks: pesanRiwayatAdmin(entri),
          tombol: [],
        });
      }
    } else {
      await antrekan(db, `riwayat:${idAudit}`, "general", {
        aksi: "teks",
        chatId: konfig.grupId,
        threadId: null,
        teks: pesanRiwayatAdmin(entri),
        tombol: [],
      });
    }
    await cobaKirimAntreanTelegram(db, 5);
  } catch {
    /* Riwayat tidak pernah menggagalkan aksi aplikasi */
  }
}

/* ---------- Data pesan dari item domain ---------- */

async function bacaDomainTelegram(db: Client, domain: string): Promise<Item[]> {
  const def = DEFINISI_DOMAIN[domain];
  if (!def) return [];
  return (await bacaDomain(db, def)) as Item[];
}

function dataPesanSesi(it: Item, keputusan?: KeputusanTelegram | null) {
  const lokasi = (it.lokasi ?? null) as
    | { lat?: number; lng?: number; alamat?: string }
    | null;
  const adaLokasi =
    lokasi && typeof lokasi.lat === "number" && typeof lokasi.lng === "number";
  const diajukan = teks(it.diajukanPada) || teks(it.dibuatPada);
  return {
    guru: teks(it.guruNama),
    mapel: teks(it.mapel),
    kelas: teks(it.kelas),
    jenjang: teks(it.jenjang),
    jadwal: `${labelTanggal(teks(it.tanggal))} · ${teks(it.jamMulai)}–${teks(it.jamSelesai)}`,
    jp: Math.max(0, Math.floor(Number(it.jpRencana) || 0)),
    presensiPada: diajukan ? jamWibDariIso(diajukan) : "",
    lokasiTeks: adaLokasi
      ? `${teks(lokasi.alamat) || `${lokasi.lat}, ${lokasi.lng}`} ✓`
      : "Lokasi tidak tersedia",
    mapsUrl: adaLokasi
      ? `https://www.google.com/maps?q=${lokasi.lat},${lokasi.lng}`
      : "",
    menggantikan: teks(it.menggantikan) || teks((it.piketInfo as Item | undefined)?.digantiNama),
    modePiket: teks(it.ditunjukOleh)
      ? `Ditunjuk (${teks(it.ditunjukOleh)})`
      : "Klaim bebas",
    keputusan: keputusan ?? null,
  };
}

async function dataPesanIzin(
  db: Client,
  it: Item,
  keputusan?: KeputusanTelegram | null,
) {
  const jadwal = (await bacaDomainTelegram(db, "jadwal")) as unknown as EntriJadwalLike[];
  const sesiIds = Array.isArray(it.sesiIds) ? (it.sesiIds as string[]) : [];
  const sesiTeks = sesiIds
    .map((id) => {
      const t = targetDariSesiIzin(
        { guru: teks(it.guru), mulai: teks(it.mulai) },
        id,
        jadwal,
      );
      return t
        ? `${t.mapel} · Kelas ${t.kelas} · ${labelTanggal(t.tanggal)} ${t.jamMulai}–${t.jamSelesai}`
        : "";
    })
    .filter(Boolean)
    .join("; ");
  const mode = (await bacaSetelanServer(db, "mode-piket").catch(() => null)) as string | null;
  const peta = normalisasiPetaPengganti(it.pengganti);
  const namaPengganti = Array.from(
    new Set(
      Object.values(peta)
        .filter((p) => p.status === "ditunjuk")
        .map((p) => p.nama),
    ),
  );
  const penggantiTeks =
    mode === "ditunjuk"
      ? namaPengganti.length
        ? `${namaPengganti.join(", ")} (dipilih guru, Mode Ditunjuk)`
        : "Belum ditunjuk — perlu penunjukan Admin Sekolah"
      : "Bebas diklaim guru piket (Mode Bebas)";
  const mulai = teks(it.mulai);
  const selesai = teks(it.selesai);
  return {
    guru: teks(it.guru),
    kategori: teks(it.kategori),
    alasan: teks(it.alasan),
    rentang:
      selesai && selesai !== mulai
        ? `${labelTanggalPanjang(mulai)} – ${labelTanggalPanjang(selesai)}`
        : labelTanggalPanjang(mulai),
    sesiTeks: sesiTeks || (teks(it.mode) === "hari" ? "Izin hari penuh" : ""),
    penggantiTeks,
    diajukanPada: teks(it.diajukanPada) ? labelWaktuIso(teks(it.diajukanPada)) : "",
    keputusan: keputusan ?? null,
  };
}

function keputusanDariPesan(p: BarisPesan | null): KeputusanTelegram | null {
  if (!p || (p.status !== "acc" && p.status !== "tolak")) return null;
  const k = p.konteks.keputusan as KeputusanTelegram | undefined;
  return k && (k.status === "acc" || k.status === "tolak") ? k : null;
}

/** Terbitkan/segarkan pesan satu sesi sesuai keadaan domainnya. */
async function terbitkanPesanSesi(
  db: Client,
  it: Item,
  keputusan?: KeputusanTelegram | null,
  editSaja = false,
): Promise<void> {
  const jenis: JenisTopikTelegram = it.jenis === "piket" ? "piket" : "mengajar";
  const konfig = await bacaKonfigTelegram(db);
  await terbitkanPesanEntitas(db, {
    kunci: `sesi:${teks(it.id)}`,
    jenis,
    konteks: { sesiId: teks(it.id), keputusan: keputusan ?? null },
    fotoId: teks(it.fotoId) || undefined,
    editSaja,
    buatPesan: (kode) =>
      jenis === "piket"
        ? pesanPiket(dataPesanSesi(it, keputusan), kode, konfig.kirimMaps)
        : pesanPresensiMengajar(dataPesanSesi(it, keputusan), kode, konfig.kirimMaps),
  });
}

async function terbitkanPesanIzin(
  db: Client,
  it: Item,
  keputusan?: KeputusanTelegram | null,
  editSaja = false,
): Promise<void> {
  const data = await dataPesanIzin(db, it, keputusan);
  await terbitkanPesanEntitas(db, {
    kunci: `izin:${teks(it.id)}`,
    jenis: "izin",
    konteks: { izinId: teks(it.id), keputusan: keputusan ?? null },
    editSaja,
    buatPesan: (kode) => pesanIzin(data, kode),
  });
}

async function terbitkanPesanBanding(
  db: Client,
  it: Item,
  keputusan?: KeputusanTelegram | null,
  editSaja = false,
): Promise<void> {
  const sesi = await bacaDomainTelegram(db, "sesi");
  const cocok = sesi.find((s) => kodeSesiDariItem(s) === teks(it.id));
  const data = {
    guru: cocok ? teks(cocok.guruNama) : "",
    mapel: cocok ? teks(cocok.mapel) : "",
    kelas: cocok ? teks(cocok.kelas) : "",
    jadwal: cocok
      ? `${labelTanggal(teks(cocok.tanggal))} · ${teks(cocok.jamMulai)}–${teks(cocok.jamSelesai)}`
      : teks(it.id),
    alasanBanding: teks(it.alasan),
    diajukanPada: teks(it.diajukanPada) ? labelWaktuIso(teks(it.diajukanPada)) : "",
    keputusan: keputusan ?? null,
  };
  await terbitkanPesanEntitas(db, {
    kunci: `banding:${teks(it.id)}`,
    jenis: "banding",
    konteks: { kodeBanding: teks(it.id), keputusan: keputusan ?? null },
    editSaja,
    buatPesan: (kode) => pesanBanding(data, kode),
  });
}

/**
 * Diff tulisan domain -> pesan Telegram. Dipanggil gateway sesudah
 * tulisan berhasil (semua jalur) — inilah yang membuat keputusan
 * dari web memperbarui pesan bot, dan pengajuan baru terkirim.
 * Tidak pernah melempar.
 */
export async function prosesPerubahanDomainTelegram(
  db: Client,
  domain: string,
  lama: Item[],
  baru: Item[],
  aktorNama = "Admin Sekolah",
  aktorPeran = "",
): Promise<void> {
  const aktorAdmin = aktorPeran === "admin" || aktorPeran === "pemilik";
  try {
    if (!(await bacaRahasiaBot(db))) return;
    const lamaPeta = new Map(lama.map((it) => [teks(it.id), it]));
    const sekarangWib = bagianWibTelegram(Date.now()).jam;
    for (const it of baru) {
      const sebelum = lamaPeta.get(teks(it.id));
      if (domain === "sesi") {
        const status = teks(it.statusVerifikasi) || "menunggu";
        if (!sebelum) {
          if (status === "menunggu") await terbitkanPesanSesi(db, it);
          continue;
        }
        const statusLama = teks(sebelum.statusVerifikasi) || "menunggu";
        if (status === statusLama) continue;
        if (status === "acc" || status === "tolak") {
          const pesanLama = await bacaPesan(db, `sesi:${teks(it.id)}`);
          if (keputusanDariPesan(pesanLama)?.via === "Telegram") continue;
          const keputusan: KeputusanTelegram = {
            status,
            oleh: aktorNama,
            padaWib: sekarangWib,
            via: "Aplikasi",
            alasan: status === "tolak" ? teks(it.alasanTolak) : undefined,
          };
          await catatKeputusanPesan(db, `sesi:${teks(it.id)}`, keputusan, {
            aksi:
              status === "acc"
                ? it.jenis === "piket"
                  ? "Menyetujui presensi piket"
                  : "Menyetujui presensi mengajar"
                : it.jenis === "piket"
                  ? "Menolak presensi piket"
                  : "Menolak presensi mengajar",
            baris: barisRiwayatSesi(it),
            ringkas: `${status === "acc" ? "ACC" : "Tolak"} ${it.jenis === "piket" ? "piket" : "presensi"} ${teks(it.guruNama)} — ${teks(it.mapel)} ${teks(it.kelas)}`,
            kunciGabung: `keputusan:${aktorNama}`,
          });
          await terbitkanPesanSesi(db, it, keputusan, true);
          // Banding atas sesi ini ikut selesai di topik Banding.
          const kode = kodeSesiDariItem(it);
          const pesanBandingLama = await bacaPesan(db, `banding:${kode}`);
          if (pesanBandingLama && !keputusanDariPesan(pesanBandingLama)) {
            await catatKeputusanPesan(db, `banding:${kode}`, keputusan, false);
            await terbitkanPesanBanding(
              db,
              { id: kode, alasan: teks(pesanBandingLama.konteks.alasanBanding) },
              keputusan,
              true,
            );
          }
        } else if (status === "menunggu") {
          // Undo verifikasi dari web: tombol hidup lagi.
          await db.execute({
            sql: `UPDATE telegram_pesan SET status='menunggu', diputuskan_oleh='',
                  diputuskan_pada='', via='', alasan='' WHERE kunci=?`,
            args: [`sesi:${teks(it.id)}`],
          });
          await terbitkanPesanSesi(db, it, null, true);
          await catatRiwayatAdmin(db, {
            kelompok: "keputusan",
            admin: aktorNama,
            aksi: "Membatalkan verifikasi presensi (undo)",
            baris: barisRiwayatSesi(it),
            ringkas: `Undo verifikasi ${teks(it.guruNama)} — ${teks(it.mapel)}`,
            kunciEntitas: `sesi:${teks(it.id)}`,
          });
        }
      } else if (domain === "izin") {
        const status = teks(it.status) || "Menunggu";
        if (!sebelum) {
          if (status === "Menunggu") await terbitkanPesanIzin(db, it);
          continue;
        }
        const statusLama = teks(sebelum.status) || "Menunggu";
        if (status !== statusLama && (status === "Di-ACC" || status === "Ditolak")) {
          const pesanLama = await bacaPesan(db, `izin:${teks(it.id)}`);
          if (keputusanDariPesan(pesanLama)?.via === "Telegram") continue;
          const keputusan: KeputusanTelegram = {
            status: status === "Di-ACC" ? "acc" : "tolak",
            oleh: aktorNama,
            padaWib: sekarangWib,
            via: "Aplikasi",
            alasan: status === "Ditolak" ? teks(it.alasanTolak) : undefined,
          };
          await catatKeputusanPesan(db, `izin:${teks(it.id)}`, keputusan, {
            aksi: status === "Di-ACC" ? "Menyetujui izin" : "Menolak izin",
            baris: [
              ["Guru", teks(it.guru)],
              ["Kategori", teks(it.kategori)],
              [
                "Tanggal",
                teks(it.selesai) && teks(it.selesai) !== teks(it.mulai)
                  ? `${labelTanggalPanjang(teks(it.mulai))} – ${labelTanggalPanjang(teks(it.selesai))}`
                  : labelTanggalPanjang(teks(it.mulai)),
              ],
              ["Alasan Izin", teks(it.alasan)],
            ],
            ringkas: `${status === "Di-ACC" ? "ACC" : "Tolak"} izin ${teks(it.guru)} (${teks(it.kategori)})`,
            kunciGabung: `keputusan:${aktorNama}`,
          });
          await terbitkanPesanIzin(db, it, keputusan, true);
        } else if (
          status === "Menunggu" &&
          JSON.stringify(sebelum.pengganti ?? null) !==
            JSON.stringify(it.pengganti ?? null)
        ) {
          await terbitkanPesanIzin(db, it, null, true);
          if (aktorAdmin) {
            const namaPengganti = Array.from(
              new Set(
                Object.values(normalisasiPetaPengganti(it.pengganti))
                  .filter((x) => x.status === "ditunjuk")
                  .map((x) => x.nama),
              ),
            );
            await catatRiwayatAdmin(db, {
              kelompok: "keputusan",
              admin: aktorNama,
              aksi: namaPengganti.length
                ? "Menunjuk guru pengganti"
                : "Menghapus penunjukan guru pengganti",
              baris: [
                ["Guru Izin", teks(it.guru)],
                ["Pengganti", namaPengganti.join(", ")],
                ["Tanggal", labelTanggalPanjang(teks(it.mulai))],
              ],
              ringkas: `Pengganti ${teks(it.guru)}: ${namaPengganti.join(", ") || "dihapus"}`,
              kunciEntitas: `izin:${teks(it.id)}`,
            });
          }
        }
      } else if (domain === "banding") {
        if (!sebelum && teks(it.status) !== "selesai") {
          await terbitkanPesanBanding(db, it);
        } else if (
          sebelum &&
          teks(sebelum.status) !== "selesai" &&
          teks(it.status) === "selesai" &&
          aktorAdmin
        ) {
          /* Banding selesai dari web: bila sesi berakhir Di-ACC,
             keputusan sudah tercatat lewat domain sesi; bila sesi
             tetap ditolak, inilah keputusan tolak bandingnya. */
          const sesi = await bacaDomainTelegram(db, "sesi");
          const cocok = sesi.find((x) => kodeSesiDariItem(x) === teks(it.id));
          if (cocok && teks(cocok.statusVerifikasi) === "tolak") {
            await catatRiwayatAdmin(db, {
              kelompok: "keputusan",
              simbol: "✕",
              admin: aktorNama,
              aksi: "Menolak banding presensi",
              baris: [
                ...barisRiwayatSesi(cocok),
                ["Alasan Banding", teks(it.alasan)],
              ],
              ringkas: `Tolak banding ${teks(cocok.guruNama)} — ${teks(cocok.mapel)}`,
              kunciGabung: `keputusan:${aktorNama}`,
              kunciEntitas: `banding:${teks(it.id)}`,
            });
            const pesanBandingLama = await bacaPesan(db, `banding:${teks(it.id)}`);
            if (pesanBandingLama && !keputusanDariPesan(pesanBandingLama)) {
              const keputusan: KeputusanTelegram = {
                status: "tolak",
                oleh: aktorNama,
                padaWib: sekarangWib,
                via: "Aplikasi",
              };
              await catatKeputusanPesan(db, `banding:${teks(it.id)}`, keputusan, false);
              await terbitkanPesanBanding(db, it, keputusan, true);
            }
          }
        }
      } else if (domain === "pengajuan-sandi" || domain === "lupa-sandi") {
        if (!sebelum) {
          const konfig = await bacaKonfigTelegram(db);
          if (await topikBolehKirim(db, konfig, "sandi")) {
            const isi = pesanSandi({
              nama: teks(it.nama) || teks(it.email),
              email: teks(it.email),
              jenis:
                domain === "lupa-sandi"
                  ? "Lupa kata sandi"
                  : "Ubah kata sandi",
              diajukanPada: teks(it.diajukanPada) || teks(it.pada)
                ? labelWaktuIso(teks(it.diajukanPada) || teks(it.pada))
                : "",
              urlAplikasi: `${URL_APLIKASI_TELEGRAM}/admin/pengajuan-sandi`,
            });
            await antrekan(db, `sandi:${domain}:${teks(it.id)}`, "sandi", {
              aksi: "teks",
              chatId: konfig.grupId,
              threadId: konfig.topik.sandi.threadId,
              teks: isi.teks,
              tombol: isi.tombol,
            });
            await cobaKirimAntreanTelegram(db, 5);
          }
        }
      }
    }
  } catch {
    /* Telegram tidak pernah menggagalkan simpan data aplikasi */
  }
}

async function catatKeputusanPesan(
  db: Client,
  kunci: string,
  keputusan: KeputusanTelegram,
  riwayat?:
    | {
        aksi: string;
        baris: [string, string][];
        ringkas: string;
        kunciGabung?: string;
      }
    | false,
): Promise<void> {
  const pesan = await bacaPesan(db, kunci);
  const konteks = { ...(pesan?.konteks ?? {}), keputusan };
  await db.execute({
    sql: `UPDATE telegram_pesan
          SET status=?, konteks=?, diputuskan_oleh=?, diputuskan_pada=datetime('now'),
              via=?, alasan=?, diubah_pada=datetime('now')
          WHERE kunci=?`,
    args: [
      keputusan.status,
      JSON.stringify(konteks),
      keputusan.oleh,
      keputusan.via,
      keputusan.alasan ?? "",
      kunci,
    ],
  });
  if (riwayat) {
    // Satu sumber audit: keputusan tercatat sebagai Riwayat Admin
    // kelompok Keputusan (terkirim ke General bila switch ON).
    await catatRiwayatAdmin(db, {
      kelompok: "keputusan",
      simbol: keputusan.status === "acc" ? "✓" : "✕",
      admin: keputusan.oleh,
      aksi: riwayat.aksi,
      baris: [
        ...riwayat.baris,
        ...(keputusan.status === "tolak" && keputusan.alasan
          ? [["Alasan", keputusan.alasan] as [string, string]]
          : []),
      ],
      via: keputusan.via,
      kunciGabung: riwayat.kunciGabung,
      ringkas: riwayat.ringkas,
      kunciEntitas: kunci,
    });
  } else if (riwayat !== false) {
    await db.execute({
      sql: `INSERT INTO telegram_audit (id, kunci, aksi, oleh, telegram_id, via, alasan, kelompok, pada_ms)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'keputusan', ?)`,
      args: [
        `audit-${Date.now()}-${randomBytes(4).toString("hex")}`,
        kunci,
        keputusan.status,
        keputusan.oleh,
        "",
        keputusan.via,
        keputusan.alasan ?? "",
        Date.now(),
      ],
    });
  }
}

/** Baris sasaran keputusan sesi untuk Riwayat Admin. */
function barisRiwayatSesi(it: Item): [string, string][] {
  const piket = it.jenis === "piket";
  return [
    [piket ? "Pengganti" : "Guru", teks(it.guruNama)],
    ...(piket && teks(it.menggantikan)
      ? [["Digantikan", teks(it.menggantikan)] as [string, string]]
      : []),
    ["Mapel", teks(it.mapel)],
    [
      "Kelas",
      [teks(it.kelas), teks(it.jenjang)].filter(Boolean).join(" · "),
    ],
    [
      "Jadwal",
      `${labelTanggal(teks(it.tanggal))} · ${teks(it.jamMulai)}–${teks(it.jamSelesai)} · ${Number(it.jpRencana) || 0} JP`,
    ],
  ];
}

/* ---------- Keputusan dari bot (logika server yang sama) ---------- */

export interface HasilKeputusanBot {
  ok: boolean;
  pesan: string;
  sudahDiputuskan?: boolean;
}

function notifGuruKeputusan(
  targetNama: string,
  jenis: ItemNotif["jenis"],
  judul: string,
  isi: string,
  tautan: string,
  kunciEntitas: string,
  peristiwa: PeristiwaNotif,
): ItemNotif {
  return {
    id: `notif-telegram-${Date.now()}-${randomBytes(4).toString("hex")}`,
    target: { tipe: "nama", nama: targetNama },
    jenis,
    judul,
    isi,
    pada: new Date().toISOString(),
    dibacaOleh: [],
    saluran: "guru",
    kategori: peristiwa.startsWith("keputusan-izin") ? "izin" : "presensi",
    peristiwa,
    tautan,
    kunciEntitas,
  };
}

async function tandaiSelesaiEntitasServer(db: Client, kunciEntitas: string): Promise<void> {
  try {
    const lama = await bacaDomainTelegram(db, "notifikasi");
    let berubah = false;
    const baru = lama.map((n) => {
      if (teks(n.kunciEntitas) === kunciEntitas && !teks(n.selesaiPada)) {
        berubah = true;
        return { ...n, selesaiPada: new Date().toISOString() };
      }
      return n;
    });
    if (berubah) {
      await gantiDomain(db, DEFINISI_DOMAIN["notifikasi"], baru);
      await naikkanVersiDomain(db, "notifikasi").catch(() => null);
    }
  } catch {
    /* abaikan */
  }
}

/**
 * Putuskan entitas dari tombol Telegram. Keputusan pertama menang:
 * status domain terkini diperiksa ulang di server; yang kedua
 * hanya menerima keterangan siapa yang sudah memutuskan.
 */
export async function putuskanDariTelegram(
  db: Client,
  kode: string,
  aksi: "acc" | "tolak",
  admin: AdminBotTelegram,
  alasan?: string,
): Promise<HasilKeputusanBot> {
  const pesan = await bacaPesanDariKode(db, kode);
  if (!pesan) return { ok: false, pesan: "Pesan ini tidak dikenal lagi." };
  const keputusanLama = keputusanDariPesan(pesan);
  if (keputusanLama) {
    return {
      ok: false,
      sudahDiputuskan: true,
      pesan: `Sudah diputuskan: ${keputusanLama.status === "acc" ? "DISETUJUI" : "DITOLAK"} oleh ${keputusanLama.oleh} pukul ${keputusanLama.padaWib} WIB via ${keputusanLama.via}. Tidak ada perubahan.`,
    };
  }
  const oleh = admin.nama || `Admin ${admin.id}`;
  const keputusan: KeputusanTelegram = {
    status: aksi,
    oleh,
    padaWib: bagianWibTelegram(Date.now()).jam,
    via: "Telegram",
    alasan: aksi === "tolak" ? (alasan ?? "").trim() : undefined,
  };
  if (aksi === "tolak" && !keputusan.alasan) {
    return { ok: false, pesan: "Penolakan wajib disertai alasan." };
  }

  if (pesan.kunci.startsWith("sesi:")) {
    const sesiId = pesan.kunci.slice("sesi:".length);
    const daftar = await bacaDomainTelegram(db, "sesi");
    const it = daftar.find((x) => teks(x.id) === sesiId);
    if (!it) return { ok: false, pesan: "Sesi presensi tidak ditemukan lagi." };
    const status = teks(it.statusVerifikasi) || "menunggu";
    if (status !== "menunggu") {
      return {
        ok: false,
        sudahDiputuskan: true,
        pesan: `Sudah diputuskan di aplikasi: ${status === "acc" ? "DISETUJUI" : "DITOLAK"}. Tidak ada perubahan.`,
      };
    }
    if (aksi === "acc" && teks(it.statusSesi) === "berlangsung") {
      return {
        ok: false,
        pesan: "Sesi masih berlangsung — JP belum final, belum bisa di-ACC. Tunggu sesi selesai.",
      };
    }
    const baru = daftar.map((x) =>
      teks(x.id) === sesiId
        ? {
            ...x,
            statusVerifikasi: aksi,
            alasanTolak: aksi === "tolak" ? keputusan.alasan : undefined,
          }
        : x,
    );
    await gantiDomain(db, DEFINISI_DOMAIN["sesi"], baru);
    await naikkanVersiDomain(db, "sesi").catch(() => null);
    await tandaiSelesaiEntitasServer(db, `sesi:${sesiId}`);
    const kodeBanding = kodeSesiDariItem(it);
    await tandaiSelesaiEntitasServer(db, `banding:${kodeBanding}`);
    await kirimNotifikasiServer(db, [
      notifGuruKeputusan(
        teks(it.guruNama),
        aksi === "acc" ? "acc" : "tolak",
        aksi === "acc" ? "Presensi Di-ACC" : "Presensi Ditolak",
        aksi === "acc"
          ? `${teks(it.mapel)} · ${Number(it.jpRencana) || 0} JP · ${teks(it.jamMulai)}–${teks(it.jamSelesai)} — telah disetujui Admin Sekolah.`
          : `${teks(it.mapel)} · ${teks(it.jamMulai)}–${teks(it.jamSelesai)} — Alasan: ${keputusan.alasan}`,
        "/riwayat",
        `keputusan-sesi:${sesiId}:${aksi}`,
        aksi === "acc" ? "presensi-acc" : "presensi-tolak",
      ),
    ]);
    const diperbarui = baru.find((x) => teks(x.id) === sesiId) as Item;
    await catatKeputusanPesan(db, pesan.kunci, keputusan, {
      aksi:
        aksi === "acc"
          ? it.jenis === "piket"
            ? "Menyetujui presensi piket"
            : "Menyetujui presensi mengajar"
          : it.jenis === "piket"
            ? "Menolak presensi piket"
            : "Menolak presensi mengajar",
      baris: barisRiwayatSesi(it),
      ringkas: `${aksi === "acc" ? "ACC" : "Tolak"} ${it.jenis === "piket" ? "piket" : "presensi"} ${teks(it.guruNama)} — ${teks(it.mapel)} ${teks(it.kelas)}`,
      kunciGabung: `keputusan:${oleh}`,
    });
    await terbitkanPesanSesi(db, diperbarui, keputusan, true);
    const pesanBanding = await bacaPesan(db, `banding:${kodeBanding}`);
    if (pesanBanding && !keputusanDariPesan(pesanBanding)) {
      await catatKeputusanPesan(db, `banding:${kodeBanding}`, keputusan, false);
      await terbitkanPesanBanding(
        db,
        { id: kodeBanding, alasan: teks(pesanBanding.konteks.alasanBanding) },
        keputusan,
        true,
      );
    }
    return {
      ok: true,
      pesan: aksi === "acc" ? "Presensi disetujui ✓" : "Presensi ditolak, alasan terkirim ke guru.",
    };
  }

  if (pesan.kunci.startsWith("izin:")) {
    const izinId = pesan.kunci.slice("izin:".length);
    const daftar = await bacaDomainTelegram(db, "izin");
    const it = daftar.find((x) => teks(x.id) === izinId);
    if (!it) return { ok: false, pesan: "Pengajuan izin tidak ditemukan lagi." };
    const status = teks(it.status) || "Menunggu";
    if (status !== "Menunggu") {
      return {
        ok: false,
        sudahDiputuskan: true,
        pesan: `Sudah diputuskan di aplikasi: ${status}. Tidak ada perubahan.`,
      };
    }
    const statusBaru = aksi === "acc" ? "Di-ACC" : "Ditolak";
    const baru = daftar.map((x) =>
      teks(x.id) === izinId
        ? {
            ...x,
            status: statusBaru,
            alasanTolak: aksi === "tolak" ? keputusan.alasan : undefined,
          }
        : x,
    );
    await gantiDomain(db, DEFINISI_DOMAIN["izin"], baru);
    await naikkanVersiDomain(db, "izin").catch(() => null);
    await tandaiSelesaiEntitasServer(db, `izin:${izinId}`);
    await kirimNotifikasiServer(db, [
      notifGuruKeputusan(
        teks(it.guru),
        "izin",
        aksi === "acc" ? "Pengajuan izin Di-ACC" : "Pengajuan izin Ditolak",
        aksi === "acc"
          ? `Izin ${teks(it.kategori)} Anda telah disetujui Admin Sekolah.`
          : `Izin ${teks(it.kategori)} Anda ditolak Admin Sekolah. Alasan: ${keputusan.alasan}`,
        "/izin",
        `keputusan-izin:${izinId}:${statusBaru}`,
        "keputusan-izin",
      ),
    ]);
    // Notifikasi penunjukan pengganti mengikuti jalur server yang
    // sama seperti keputusan dari web.
    try {
      const { muatKeadaanPenggantiServer, notifikasiPerubahanPengganti } =
        await import("./pengganti-server");
      const keadaan = await muatKeadaanPenggantiServer(db);
      await notifikasiPerubahanPengganti(
        db,
        daftar,
        baru,
        keadaan.konteks.jadwal,
        keadaan.modePiket,
      );
    } catch {
      /* notifikasi pengganti gagal tidak membatalkan keputusan */
    }
    const diperbarui = baru.find((x) => teks(x.id) === izinId) as Item;
    await catatKeputusanPesan(db, pesan.kunci, keputusan, {
      aksi: aksi === "acc" ? "Menyetujui izin" : "Menolak izin",
      baris: [
        ["Guru", teks(it.guru)],
        ["Kategori", teks(it.kategori)],
        [
          "Tanggal",
          teks(it.selesai) && teks(it.selesai) !== teks(it.mulai)
            ? `${labelTanggalPanjang(teks(it.mulai))} – ${labelTanggalPanjang(teks(it.selesai))}`
            : labelTanggalPanjang(teks(it.mulai)),
        ],
        ["Alasan Izin", teks(it.alasan)],
      ],
      ringkas: `${aksi === "acc" ? "ACC" : "Tolak"} izin ${teks(it.guru)} (${teks(it.kategori)})`,
      kunciGabung: `keputusan:${oleh}`,
    });
    await terbitkanPesanIzin(db, diperbarui, keputusan, true);
    return {
      ok: true,
      pesan: aksi === "acc" ? "Izin disetujui ✓" : "Izin ditolak, alasan terkirim ke guru.",
    };
  }

  if (pesan.kunci.startsWith("banding:")) {
    const kodeBanding = pesan.kunci.slice("banding:".length);
    const daftar = await bacaDomainTelegram(db, "sesi");
    const it = daftar.find((x) => kodeSesiDariItem(x) === kodeBanding);
    if (!it) return { ok: false, pesan: "Sesi banding tidak ditemukan lagi." };
    const status = teks(it.statusVerifikasi) || "menunggu";
    if (status === "acc") {
      return {
        ok: false,
        sudahDiputuskan: true,
        pesan: "Presensi ini sudah Di-ACC. Tidak ada perubahan.",
      };
    }
    if (aksi === "acc") {
      const baru = daftar.map((x) =>
        teks(x.id) === teks(it.id)
          ? { ...x, statusVerifikasi: "acc", alasanTolak: undefined }
          : x,
      );
      await gantiDomain(db, DEFINISI_DOMAIN["sesi"], baru);
      await naikkanVersiDomain(db, "sesi").catch(() => null);
      await kirimNotifikasiServer(db, [
        notifGuruKeputusan(
          teks(it.guruNama),
          "acc",
          "Presensi Di-ACC",
          `${teks(it.mapel)} · ${Number(it.jpRencana) || 0} JP — banding Anda disetujui Admin Sekolah.`,
          "/riwayat",
          `keputusan-sesi:${teks(it.id)}:acc`,
          "presensi-acc",
        ),
      ]);
      const diperbarui = baru.find((x) => teks(x.id) === teks(it.id)) as Item;
      await terbitkanPesanSesi(db, diperbarui, keputusan, true);
    } else {
      await kirimNotifikasiServer(db, [
        notifGuruKeputusan(
          teks(it.guruNama),
          "tolak",
          "Banding Ditolak",
          `${teks(it.mapel)} — banding Anda ditolak Admin Sekolah. Alasan: ${keputusan.alasan}`,
          "/riwayat",
          `keputusan-banding:${kodeBanding}:tolak`,
          "presensi-tolak",
        ),
      ]);
    }
    // Tandai catatan banding selesai.
    try {
      const banding = await bacaDomainTelegram(db, "banding");
      await gantiDomain(
        db,
        DEFINISI_DOMAIN["banding"],
        banding.map((b) =>
          teks(b.id) === kodeBanding ? { ...b, status: "selesai" } : b,
        ),
      );
      await naikkanVersiDomain(db, "banding").catch(() => null);
    } catch {
      /* abaikan */
    }
    await tandaiSelesaiEntitasServer(db, `banding:${kodeBanding}`);
    await catatKeputusanPesan(db, pesan.kunci, keputusan, {
      aksi: aksi === "acc" ? "Menyetujui banding presensi" : "Menolak banding presensi",
      baris: barisRiwayatSesi(it),
      ringkas: `${aksi === "acc" ? "ACC" : "Tolak"} banding ${teks(it.guruNama)} — ${teks(it.mapel)}`,
      kunciGabung: `keputusan:${oleh}`,
    });
    await terbitkanPesanBanding(
      db,
      { id: kodeBanding, alasan: teks(pesan.konteks.alasanBanding) },
      keputusan,
      true,
    );
    return {
      ok: true,
      pesan: aksi === "acc" ? "Banding disetujui, presensi Di-ACC ✓" : "Banding ditolak, alasan terkirim ke guru.",
    };
  }

  return { ok: false, pesan: "Jenis pesan ini tidak bisa diputuskan dari bot." };
}

/* ---------- Webhook ---------- */

interface UpdateTelegram {
  message?: {
    message_id?: number;
    text?: string;
    chat?: { id?: number; type?: string; title?: string };
    from?: { id?: number; first_name?: string; username?: string };
    message_thread_id?: number;
    reply_to_message?: { message_id?: number; text?: string };
    forum_topic_created?: { name?: string };
    forum_topic_closed?: Record<string, unknown>;
    forum_topic_reopened?: Record<string, unknown>;
  };
  callback_query?: {
    id?: string;
    data?: string;
    from?: { id?: number; first_name?: string; username?: string };
    message?: {
      message_id?: number;
      chat?: { id?: number };
      message_thread_id?: number;
    };
  };
}

async function jawabCallback(
  db: Client,
  callbackId: string,
  teksJawab: string,
): Promise<void> {
  const rahasia = await bacaRahasiaBot(db);
  if (!rahasia || !callbackId) return;
  await apiTelegram(rahasia.token, "answerCallbackQuery", {
    callback_query_id: callbackId,
    text: teksJawab.slice(0, 200),
    show_alert: true,
  }).catch(() => null);
}

async function kirimTeksLangsung(
  db: Client,
  chatId: string,
  isi: string,
  threadId?: number,
  replyTo?: number,
  forceReply = false,
): Promise<number> {
  const rahasia = await bacaRahasiaBot(db);
  if (!rahasia) return 0;
  const params: Record<string, unknown> = { chat_id: chatId, text: isi, parse_mode: "HTML" };
  if (threadId) params.message_thread_id = threadId;
  if (replyTo) params.reply_to_message_id = replyTo;
  if (forceReply) params.reply_markup = { force_reply: true, selective: true };
  const hasil = await apiTelegram(rahasia.token, "sendMessage", params);
  return hasil.ok ? Number((hasil.result as Item)?.message_id) || 0 : 0;
}

export async function tanganiUpdateTelegram(
  db: Client,
  update: UpdateTelegram,
): Promise<void> {
  const konfig = await bacaKonfigTelegram(db);
  const adminDariId = (id: unknown): AdminBotTelegram | null => {
    const sah = idTelegramSah(id);
    if (!sah) return null;
    return konfig.admins.find((a) => a.id === sah) ?? null;
  };

  const cb = update.callback_query;
  if (cb) {
    const admin = adminDariId(cb.from?.id);
    if (!admin) {
      await jawabCallback(db, teks(cb.id), "Akun ini tidak terdaftar sebagai Admin Sekolah.");
      return;
    }
    const m = /^([at]):([A-Za-z0-9_-]+)$/.exec(teks(cb.data));
    if (!m) {
      await jawabCallback(db, teks(cb.id), "Tombol tidak dikenal.");
      return;
    }
    const [, aksiHuruf, kode] = m;
    if (aksiHuruf === "a") {
      const hasil = await putuskanDariTelegram(db, kode, "acc", admin);
      await jawabCallback(db, teks(cb.id), hasil.pesan);
      return;
    }
    // Tolak: minta alasan lewat force-reply; hanya admin penekan
    // yang balasannya diterima untuk pengajuan itu.
    const pesan = await bacaPesanDariKode(db, kode);
    if (!pesan) {
      await jawabCallback(db, teks(cb.id), "Pesan ini tidak dikenal lagi.");
      return;
    }
    const keputusanLama = keputusanDariPesan(pesan);
    if (keputusanLama) {
      await jawabCallback(
        db,
        teks(cb.id),
        `Sudah diputuskan: ${keputusanLama.status === "acc" ? "DISETUJUI" : "DITOLAK"} oleh ${keputusanLama.oleh} pukul ${keputusanLama.padaWib} WIB via ${keputusanLama.via}.`,
      );
      return;
    }
    const chatId = String(cb.message?.chat?.id ?? pesan.chatId);
    const promptId = await kirimTeksLangsung(
      db,
      chatId,
      blok("» ALASAN PENOLAKAN", [
        ["Admin", admin.nama || "Admin Sekolah"],
        ["Tugas", "Balas pesan ini dengan alasan menolak"],
        ["Catatan", "Alasan akan sampai ke guru. Ketik batal untuk membatalkan"],
      ]),
      cb.message?.message_thread_id ?? (pesan.threadId || undefined),
      cb.message?.message_id,
      true,
    );
    const pending = ((await bacaPengaturan(db, KUNCI_TOLAK_PENDING)) ?? {}) as Record<string, unknown>;
    pending[String(admin.id)] = {
      kode,
      chatId,
      promptId,
      threadId: cb.message?.message_thread_id ?? pesan.threadId ?? 0,
      pada: Date.now(),
    };
    await simpanPengaturan(db, KUNCI_TOLAK_PENDING, pending);
    await jawabCallback(db, teks(cb.id), "Tulis alasan penolakan dengan membalas pesan bot.");
    return;
  }

  const msg = update.message;
  if (!msg) return;
  const chatId = String(msg.chat?.id ?? "");
  const tipeChat = teks(msg.chat?.type);
  const admin = adminDariId(msg.from?.id);
  const isiTeks = teks(msg.text).trim();

  // General ditutup/dibuka lagi di grup tertaut (thread 1 = General):
  // catat agar menu Telegram memperingatkan riwayat tidak terkirim.
  if (
    (msg.forum_topic_closed || msg.forum_topic_reopened) &&
    chatId &&
    chatId === konfig.grupId &&
    (!msg.message_thread_id || msg.message_thread_id === 1)
  ) {
    konfig.generalStatus = msg.forum_topic_closed ? "tertutup" : "ok";
    await simpanKonfigTelegram(db, konfig);
    return;
  }

  // Topik forum baru dibuat di grup tertaut: catat untuk deteksi.
  if (msg.forum_topic_created && chatId && chatId === konfig.grupId) {
    const daftar = ((await bacaPengaturan(db, KUNCI_TOPIK_TERDETEKSI)) ?? []) as Item[];
    const threadId = msg.message_thread_id ?? msg.message_id ?? 0;
    if (threadId && !daftar.some((d) => Number(d.threadId) === threadId)) {
      daftar.push({ threadId, nama: teks(msg.forum_topic_created.name) });
      await simpanPengaturan(db, KUNCI_TOPIK_TERDETEKSI, daftar.slice(-30));
    }
    return;
  }

  // Balasan alasan penolakan (force-reply).
  if (admin && isiTeks) {
    const pending = ((await bacaPengaturan(db, KUNCI_TOLAK_PENDING)) ?? {}) as Record<
      string,
      {
        kode?: string;
        chatId?: string;
        promptId?: number;
        threadId?: number;
        pada?: number;
      }
    >;
    const milik = pending[String(admin.id)];
    if (
      milik?.kode &&
      milik.chatId === chatId &&
      Date.now() - (milik.pada ?? 0) < 30 * 60_000 &&
      (msg.reply_to_message?.message_id === milik.promptId ||
        (milik.threadId !== undefined &&
          milik.threadId !== 0 &&
          msg.message_thread_id === milik.threadId) ||
        tipeChat === "private")
    ) {
      delete pending[String(admin.id)];
      await simpanPengaturan(db, KUNCI_TOLAK_PENDING, pending);
      if (/^batal$/i.test(isiTeks)) {
        await kirimTeksLangsung(db, chatId, blok("» PENOLAKAN DIBATALKAN", [["Status", "Pengajuan tetap menunggu keputusan"]]), msg.message_thread_id);
        return;
      }
      const hasil = await putuskanDariTelegram(db, milik.kode, "tolak", admin, isiTeks.slice(0, 500));
      await kirimTeksLangsung(db, chatId, blok(hasil.ok ? "✓ KEPUTUSAN TERCATAT" : "[!] KEPUTUSAN GAGAL", [["Keterangan", hasil.pesan]]), msg.message_thread_id);
      return;
    }
  }

  if (!isiTeks.startsWith("/")) return;
  const [perintahMentah, ...argumen] = isiTeks.split(/\s+/);
  const perintah = perintahMentah.split("@")[0].toLowerCase();

  if (perintah === "/id") {
    await kirimTeksLangsung(
      db,
      chatId,
      blok("» ID TELEGRAM ANDA", [
        ["ID", String(msg.from?.id ?? "-")],
        ["Langkah", "Berikan ID ini ke Admin Sekolah untuk didaftarkan sebagai admin bot (maksimal 5)"],
      ]),
      msg.message_thread_id,
    );
    return;
  }
  if (perintah === "/start") {
    await kirimTeksLangsung(
      db,
      chatId,
      admin
        ? blok("» BOT PRESENSI", [
            ["Salam", `Assalamu'alaikum, ${admin.nama || "Admin Sekolah"}`],
            ["Status", "Anda terdaftar sebagai admin bot Presensi"],
            ["Keputusan", "ACC/Tolak dari tombol di grup Admin Sekolah"],
          ])
        : blok("» BOT PRESENSI", [
            ["Salam", "Assalamu'alaikum"],
            ["Status", "Bot ini khusus Admin Sekolah"],
            ["Langkah", "Ketik /id untuk melihat ID Telegram Anda"],
          ]),
      msg.message_thread_id,
    );
    return;
  }
  if (!admin) {
    if (perintah === "/tautkan" || perintah === "/topik") {
      await kirimTeksLangsung(
        db,
        chatId,
        blok("[!] TIDAK TERDAFTAR", [
          ["Status", "Akun ini tidak terdaftar sebagai Admin Sekolah"],
          ["Langkah", "Daftarkan ID Telegram Anda dulu di menu Admin → Telegram"],
        ]),
        msg.message_thread_id,
      );
    }
    return;
  }
  if (perintah === "/tautkan") {
    if (tipeChat !== "group" && tipeChat !== "supergroup") {
      await kirimTeksLangsung(db, chatId, blok("[!] PERINTAH /TAUTKAN", [["Keterangan", "Dipakai di dalam grup forum Admin Sekolah"]]), msg.message_thread_id);
      return;
    }
    konfig.grupId = chatId;
    konfig.grupNama = teks(msg.chat?.title) || konfig.grupNama;
    await simpanKonfigTelegram(db, konfig);
    await kirimTeksLangsung(
      db,
      chatId,
      blok("» GRUP TERTAUT", [
        ["Grup", konfig.grupNama || chatId],
        ["Status", "Terhubung ✓"],
        ["Langkah", "Di tiap topik ketik /topik mengajar, /topik piket, /topik izin, /topik alpa (dan banding/sandi/ringkasan bila dipakai), atau isi ID topik manual di menu Admin → Telegram"],
      ]),
      msg.message_thread_id,
    );
    return;
  }
  if (perintah === "/topik") {
    if ((argumen[0] ?? "").toLowerCase() === "general") {
      await kirimTeksLangsung(
        db,
        chatId,
        blok("» TOPIK GENERAL", [
          ["Keterangan", "Topik bawaan grup ini, tidak memakai ID topik"],
          ["Riwayat", "Otomatis masuk ke General selama grup tertaut dan switch kelompoknya ON di menu Admin → Telegram"],
          ["Pastikan", "General tidak disembunyikan/ditutup"],
        ]),
        msg.message_thread_id,
      );
      return;
    }
    const jenis = (argumen[0] ?? "").toLowerCase() as JenisTopikTelegram;
    const sah = DAFTAR_TOPIK_TELEGRAM.some((t) => t.kunci === jenis);
    const threadId = msg.message_thread_id ?? 0;
    if (!sah || !threadId) {
      await kirimTeksLangsung(
        db,
        chatId,
        blok("[!] PERINTAH /TOPIK", [
          ["Pakai", "Di dalam topik grup"],
          ["Pilihan", "/topik mengajar | piket | izin | alpa | banding | sandi | ringkasan"],
        ]),
        msg.message_thread_id,
      );
      return;
    }
    if (konfig.grupId !== chatId) {
      konfig.grupId = chatId;
      konfig.grupNama = teks(msg.chat?.title) || konfig.grupNama;
    }
    konfig.topik[jenis] = { threadId, aktif: true };
    await simpanKonfigTelegram(db, konfig);
    const label = DAFTAR_TOPIK_TELEGRAM.find((t) => t.kunci === jenis)?.label;
    await kirimTeksLangsung(
      db,
      chatId,
      blok("✓ TOPIK TERTAUT", [
        ["Notifikasi", label ?? jenis],
        ["Topik", `#${threadId}`],
        ["Status", "Aktif ✓"],
      ]),
      threadId,
    );
  }
}

/* ---------- Cron Telegram: antrean, alpa, pengingat, ringkasan ---------- */

export interface RingkasanCronTelegram {
  antreanTerkirim: number;
  antreanGagal: number;
  alpaBaru: number;
  alpaDiperbarui: number;
  pengingat: number;
  ringkasan: number;
}

export async function jalankanCronTelegram(
  db: Client,
  sekarangMs: number = Date.now(),
): Promise<RingkasanCronTelegram> {
  const hasil: RingkasanCronTelegram = {
    antreanTerkirim: 0,
    antreanGagal: 0,
    alpaBaru: 0,
    alpaDiperbarui: 0,
    pengingat: 0,
    ringkasan: 0,
  };
  if (!(await bacaRahasiaBot(db))) return hasil;
  const konfig = await bacaKonfigTelegram(db);
  const wib = bagianWibTelegram(sekarangMs);

  // (1) Guru alpa hari ini + pembaruan presensi terlambat.
  try {
    if (await topikBolehKirim(db, konfig, "alpa")) {
      const [jadwal, sesi, izin, libur] = await Promise.all([
        bacaDomainTelegram(db, "jadwal"),
        bacaDomainTelegram(db, "sesi"),
        bacaDomainTelegram(db, "izin"),
        bacaDomainTelegram(db, "libur"),
      ]);
      const hariLibur = libur.some(
        (l) => wib.tanggal >= teks(l.mulai) && wib.tanggal <= teks(l.selesai || l.mulai),
      );
      if (!hariLibur && wib.hari !== "Minggu") {
        const alpa = deteksiAlpa({
          tanggal: wib.tanggal,
          hari: wib.hari,
          menitSekarangWib: wib.menit,
          ambangMenit: konfig.ambangAlpaMenit,
          jadwal: jadwal as never,
          sesi: sesi as never,
          izin: izin as never,
          slugDariNama,
        });
        for (const e of alpa) {
          const kunci = `alpa:${e.id}:${wib.tanggal}`;
          const sudah = await bacaPesan(db, kunci);
          if (sudah) continue;
          await terbitkanPesanEntitas(db, {
            kunci,
            jenis: "alpa",
            konteks: { jadwalId: e.id, tanggal: wib.tanggal, guruSlug: e.guruSlug },
            buatPesan: () =>
              pesanAlpa(
                {
                  guru: e.guruNama,
                  mapel: e.mapel,
                  kelas: e.kelas,
                  jenjang: e.jenjang,
                  jadwal: `${labelTanggal(wib.tanggal)} · ${e.jamMulai}–${e.jamSelesai}`,
                  jp: e.jp,
                  keterangan: `Tidak ada presensi dan tidak ada izin s.d. ${wib.jam} WIB (${konfig.ambangAlpaMenit} menit sesudah jam mulai)`,
                },
                `${URL_APLIKASI_TELEGRAM}/admin/data`,
              ),
          });
          hasil.alpaBaru += 1;
        }
        // Pesan alpa hari ini yang gurunya kini sudah presensi.
        const r = await db.execute({
          sql: "SELECT kunci, konteks FROM telegram_pesan WHERE jenis='alpa' AND status='menunggu'",
        });
        for (const baris of r.rows) {
          const kunci = String(baris.kunci);
          let konteks: Item = {};
          try {
            konteks = JSON.parse(String(baris.konteks)) as Item;
          } catch {
            continue;
          }
          if (teks(konteks.tanggal) !== wib.tanggal) continue;
          const entri = (jadwal as Item[]).find((j) => teks(j.id) === teks(konteks.jadwalId));
          if (!entri) continue;
          const sesiGuru = sesi.find(
            (s) =>
              teks(s.tanggal) === wib.tanggal &&
              teks(s.statusVerifikasi) !== "tolak" &&
              slugDariNama(teks(s.guruNama)) === teks(konteks.guruSlug),
          );
          if (!sesiGuru) continue;
          const diajukan = teks(sesiGuru.diajukanPada) || teks(sesiGuru.dibuatPada);
          await db.execute({
            sql: "UPDATE telegram_pesan SET status='selesai' WHERE kunci=?",
            args: [kunci],
          });
          await terbitkanPesanEntitas(db, {
            kunci,
            jenis: "alpa",
            konteks,
            editSaja: true,
            buatPesan: () =>
              pesanAlpa(
                {
                  guru: teks(entri.guruNama),
                  mapel: teks(entri.mapel),
                  kelas: teks(entri.kelas),
                  jenjang: teks(entri.jenjang),
                  jadwal: `${labelTanggal(wib.tanggal)} · ${teks(entri.jamMulai)}–${teks(entri.jamSelesai)}`,
                  jp: Number(entri.jp) || 0,
                  keterangan: "Guru kemudian presensi terlambat.",
                  sudahPresensiPada: diajukan
                    ? bagianWibTelegram(Date.parse(diajukan)).jam
                    : wib.jam,
                },
                `${URL_APLIKASI_TELEGRAM}/admin/data`,
              ),
          });
          hasil.alpaDiperbarui += 1;
        }
      }
    }
  } catch {
    /* alpa gagal tidak menggagalkan cron lain */
  }

  // (2) Pengingat antrean ACC + (3) ringkasan pagi ke topik ringkasan.
  try {
    if (await topikBolehKirim(db, konfig, "ringkasan")) {
      const [sesi, izin] = await Promise.all([
        bacaDomainTelegram(db, "sesi"),
        bacaDomainTelegram(db, "izin"),
      ]);
      const menungguSesi = sesi.filter(
        (s) => (teks(s.statusVerifikasi) || "menunggu") === "menunggu",
      );
      const menungguIzin = izin.filter((i) => (teks(i.status) || "Menunggu") === "Menunggu");
      const batasMs = konfig.pengingatAntreanJam * 3600_000;
      const lama = [...menungguSesi, ...menungguIzin].filter((it) => {
        const t = Date.parse(teks(it.diajukanPada) || teks(it.dibuatPada));
        return !Number.isNaN(t) && sekarangMs - t > batasMs;
      });
      if (lama.length) {
        const isi = pesanRingkasan("[!] PENGINGAT ANTREAN ACC", [
          ["Terlambat", `${lama.length} pengajuan menunggu lebih dari ${konfig.pengingatAntreanJam} jam`],
          ["Presensi", `${menungguSesi.length} menunggu`],
          ["Izin", `${menungguIzin.length} menunggu`],
          ["Tindakan", "Putuskan dari tombol di topik masing-masing atau dari aplikasi"],
        ]);
        const baru = await antrekan(
          db,
          `pengingat-antrean:${wib.tanggal}`,
          "ringkasan",
          {
            aksi: "teks",
            chatId: konfig.grupId,
            threadId: konfig.topik.ringkasan.threadId,
            teks: isi.teks,
            tombol: [],
          },
        );
        if (baru) hasil.pengingat += 1;
      }
      if (wib.menit >= 6 * 60 + 30 && (menungguSesi.length || menungguIzin.length)) {
        const isi = pesanRingkasan("» RINGKASAN ANTREAN PAGI", [
          ["Tanggal", labelTanggalPanjang(wib.tanggal)],
          ["Presensi", `${menungguSesi.length} menunggu keputusan`],
          ["Izin", `${menungguIzin.length} menunggu keputusan`],
          ["Tindakan", "Putuskan dari tombol di topik masing-masing atau dari aplikasi"],
        ]);
        const baru = await antrekan(db, `ringkasan-pagi:${wib.tanggal}`, "ringkasan", {
          aksi: "teks",
          chatId: konfig.grupId,
          threadId: konfig.topik.ringkasan.threadId,
          teks: isi.teks,
          tombol: [],
        });
        if (baru) hasil.ringkasan += 1;
      }
    }
  } catch {
    /* abaikan */
  }

  const kirim = await cobaKirimAntreanTelegram(db, 30);
  hasil.antreanTerkirim = kirim.terkirim;
  hasil.antreanGagal = kirim.gagal;
  return hasil;
}

/** Kirim pesan uji ke semua topik aktif yang sudah ber-thread. */
export async function kirimPesanUjiTelegram(
  db: Client,
): Promise<{ ok: boolean; pesan: string; terkirim: number }> {
  const rahasia = await bacaRahasiaBot(db);
  if (!rahasia) return { ok: false, pesan: "Token bot belum disimpan.", terkirim: 0 };
  const konfig = await bacaKonfigTelegram(db);
  if (!konfig.grupId) {
    return {
      ok: false,
      pesan: "Grup belum tertaut. Masukkan bot ke grup forum, jadikan admin, lalu ketik /tautkan di grup.",
      terkirim: 0,
    };
  }
  let diantrekan = 0;
  // General — Riwayat Admin: tanpa ID topik, selama ada switch
  // kelompok yang ON.
  if (Object.values(konfig.riwayat).some(Boolean)) {
    const isiGeneral = pesanUji("General — Riwayat Admin", konfig.botUsername);
    await antrekan(db, `uji:general:${Date.now()}`, "general", {
      aksi: "teks",
      chatId: konfig.grupId,
      threadId: null,
      teks: isiGeneral.teks,
      tombol: [],
    });
    diantrekan += 1;
  }
  for (const t of DAFTAR_TOPIK_TELEGRAM) {
    const topik = konfig.topik[t.kunci];
    if (!topik.aktif || !topik.threadId) continue;
    const isi = pesanUji(t.label, konfig.botUsername);
    await antrekan(db, `uji:${t.kunci}:${Date.now()}`, t.kunci, {
      aksi: "teks",
      chatId: konfig.grupId,
      threadId: topik.threadId,
      teks: isi.teks,
      tombol: [],
    });
    diantrekan += 1;
  }
  if (!diantrekan) {
    return {
      ok: false,
      pesan: "Belum ada topik ber-ID dan semua switch Riwayat General mati. Ketik /topik mengajar di tiap topik grup atau isi ID topik manual.",
      terkirim: 0,
    };
  }
  const kirim = await cobaKirimAntreanTelegram(db, 20);
  return {
    ok: kirim.terkirim > 0,
    pesan:
      kirim.terkirim > 0
        ? `Pesan uji terkirim ke ${kirim.terkirim} topik.`
        : "Pesan uji gagal terkirim — periksa bot masih admin grup dan ID topik benar. Antrean akan diulang cron.",
    terkirim: kirim.terkirim,
  };
}

/** Sapaan uji ke admin baru (gagal diam bila belum /start). */
export async function sapaAdminBaruTelegram(
  db: Client,
  admin: AdminBotTelegram,
): Promise<boolean> {
  const rahasia = await bacaRahasiaBot(db);
  if (!rahasia) return false;
  const konfig = await bacaKonfigTelegram(db);
  const hasil = await apiTelegram(rahasia.token, "sendMessage", {
    chat_id: admin.id,
    parse_mode: "HTML",
    text: blok("» ADMIN BOT PRESENSI", [
      ["Salam", `Assalamu'alaikum, ${admin.nama || "Admin Sekolah"}`],
      ["Bot", konfig.botUsername ? `@${konfig.botUsername}` : "Bot Presensi"],
      ["Status", "Anda terdaftar sebagai admin bot Presensi"],
      ["Tombol", "Setujui/Tolak di grup Admin Sekolah kini bekerja dari akun Anda"],
    ]),
  });
  return hasil.ok;
}

export { konfigTelegramBawaan, idTelegramSah };
