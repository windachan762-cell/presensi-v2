/* Pengirim push FCM Presensi V2 — SERVER saja (route API & cron).
   Alur: Service Account tersimpan (pengaturan "firebase-sa", sama
   dengan kartu Firebase admin) → JWT RS256 (node:crypto) → access
   token OAuth2 scope firebase.messaging → FCM HTTP v1 per token
   perangkat. Private key tidak pernah keluar dari berkas ini:
   tidak ke peramban, tidak ke log, tidak ke pesan galat.
   Semua fungsi pengiriman TIDAK PERNAH melempar: Service Account
   belum diunggah / FCM gagal = push dilewati, notifikasi dalam
   aplikasi tetap jalan seperti sebelumnya. */

import { createSign } from "node:crypto";
import type { Client } from "@libsql/client";
import {
  KUNCI_FIREBASE_SA,
  validasiServiceAccount,
} from "./firebase-server";
import {
  normalisasiPreferensiNotif,
  normalisasiSaklarJenisGlobal,
  type SaklarJenisGlobal,
  PREFERENSI_NOTIF_AWAL,
  type AkunNotif,
  type ItemNotif,
  type PreferensiNotif,
} from "./notifikasi-inti";
import {
  base64Url,
  klaimJwtServiceAccount,
  klasifikasiGalatFcm,
  payloadFcm,
  penerimaPush,
  tokenFcmSah,
} from "./fcm-inti";
import { emailPasanganProfil as emailPasangan } from "./pasangan-profil";

export interface ServiceAccountFcm {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

/** Baca Service Account utuh dari server (null bila belum diunggah
    atau tersimpan rusak). Hanya untuk pemakaian server ini. */
export async function bacaServiceAccountFcm(
  db: Client,
): Promise<ServiceAccountFcm | null> {
  try {
    const r = await db.execute('SELECT * FROM "pengaturan"');
    const baris = r.rows.find((x) => String(x.kunci) === KUNCI_FIREBASE_SA);
    if (!baris) return null;
    const hasil = validasiServiceAccount(JSON.parse(String(baris.nilai)));
    if (!hasil.ok) return null;
    return {
      projectId: String(hasil.obj.project_id),
      clientEmail: String(hasil.obj.client_email),
      privateKey: String(hasil.obj.private_key),
    };
  } catch {
    return null;
  }
}

/* ---------- Token perangkat (tabel token_fcm) ---------- */

export interface TokenPerangkat {
  token: string;
  email: string;
}

/** Daftarkan/perbarui token perangkat untuk akun sesi. Token yang
    sama berpindah akun mengikuti login terakhir di perangkat itu. */
export async function daftarkanTokenFcm(
  db: Client,
  args: { token: string; email: string; penggunaId: string; perangkat: string },
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO token_fcm (token, email, pengguna_id, perangkat, dibuat_pada, diubah_pada)
          VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
          ON CONFLICT(token) DO UPDATE SET
            email = excluded.email,
            pengguna_id = excluded.pengguna_id,
            perangkat = excluded.perangkat,
            diubah_pada = datetime('now')`,
    args: [
      args.token,
      args.email.trim().toLowerCase(),
      args.penggunaId,
      args.perangkat.slice(0, 200),
    ],
  });
  // Batas 5 perangkat per akun: buang yang paling lama tidak aktif.
  await db.execute({
    sql: `DELETE FROM token_fcm WHERE email = ? AND token NOT IN (
            SELECT token FROM token_fcm WHERE email = ?
            ORDER BY diubah_pada DESC LIMIT 5)`,
    args: [args.email.trim().toLowerCase(), args.email.trim().toLowerCase()],
  });
}

/** Hapus satu token — hanya bila milik salah satu email pemanggil
    (akun sendiri + wajah pasangannya), atau tanpa syarat email
    bila pemanggil server membersihkan token mati. */
export async function hapusTokenFcm(
  db: Client,
  token: string,
  emailMilik?: string[],
): Promise<void> {
  if (emailMilik && emailMilik.length > 0) {
    const tanda = emailMilik.map(() => "?").join(", ");
    await db.execute({
      sql: `DELETE FROM token_fcm WHERE token = ? AND email IN (${tanda})`,
      args: [token, ...emailMilik.map((e) => e.trim().toLowerCase())],
    });
    return;
  }
  await db.execute({
    sql: "DELETE FROM token_fcm WHERE token = ?",
    args: [token],
  });
}

export async function hitungPerangkatFcm(db: Client): Promise<number> {
  try {
    const r = await db.execute("SELECT COUNT(*) AS n FROM token_fcm");
    return Number(r.rows[0]?.n ?? 0);
  } catch {
    return 0;
  }
}

async function semuaTokenFcm(db: Client): Promise<TokenPerangkat[]> {
  const r = await db.execute("SELECT token, email FROM token_fcm");
  return r.rows
    .map((x) => ({
      token: String(x.token ?? ""),
      email: String(x.email ?? "").trim().toLowerCase(),
    }))
    .filter((t) => tokenFcmSah(t.token) && t.email);
}

/* ---------- Access token OAuth2 (JWT RS256) ---------- */

interface CacheAccess {
  kunci: string;
  token: string;
  kedaluwarsaMs: number;
}
let cacheAccess: CacheAccess | null = null;

/** Buat JWT bertanda tangan RS256 dari Service Account. Diekspor
    untuk uji unit dengan kunci buatan lokal. */
export function buatJwtServiceAccount(
  sa: ServiceAccountFcm,
  sekarangDetik: number = Math.floor(Date.now() / 1000),
): string {
  const kepala = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const klaim = base64Url(
    JSON.stringify(klaimJwtServiceAccount(sa.clientEmail, sekarangDetik)),
  );
  const penanda = createSign("RSA-SHA256");
  penanda.update(`${kepala}.${klaim}`);
  penanda.end();
  const tanda = penanda
    .sign(sa.privateKey)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${kepala}.${klaim}.${tanda}`;
}

async function ambilAccessToken(
  sa: ServiceAccountFcm,
): Promise<{ ok: true; token: string } | { ok: false; sebab: string }> {
  const kunci = `${sa.projectId}|${sa.clientEmail}`;
  if (
    cacheAccess &&
    cacheAccess.kunci === kunci &&
    cacheAccess.kedaluwarsaMs > Date.now() + 60_000
  ) {
    return { ok: true, token: cacheAccess.token };
  }
  let jwt: string;
  try {
    jwt = buatJwtServiceAccount(sa);
  } catch {
    return {
      ok: false,
      sebab:
        "Private key Service Account tidak dapat dipakai menandatangani permintaan. Unggah ulang berkas Service Account yang benar.",
    };
  }
  try {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await r.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const token =
      typeof data.access_token === "string" ? data.access_token : "";
    if (!r.ok || !token) {
      const sebab =
        typeof data.error_description === "string" && data.error_description
          ? data.error_description.slice(0, 300)
          : typeof data.error === "string" && data.error
            ? `Google menolak Service Account (${data.error}).`
            : `Google menjawab HTTP ${r.status} saat meminta access token.`;
      return { ok: false, sebab };
    }
    const umurDetik =
      typeof data.expires_in === "number" ? data.expires_in : 3600;
    cacheAccess = {
      kunci,
      token,
      kedaluwarsaMs: Date.now() + umurDetik * 1000,
    };
    return { ok: true, token };
  } catch {
    return {
      ok: false,
      sebab: "Tidak dapat menghubungi Google untuk meminta access token.",
    };
  }
}

/* ---------- Kirim satu push ---------- */

export interface HasilKirimSatu {
  ok: boolean;
  tokenMati: boolean;
  sebab?: string;
}

async function kirimKeToken(
  sa: ServiceAccountFcm,
  accessToken: string,
  token: string,
  item: ItemNotif,
): Promise<HasilKirimSatu> {
  try {
    const r = await fetch(
      `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.projectId)}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payloadFcm(token, item)),
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (r.ok) return { ok: true, tokenMati: false };
    const badan = await r.json().catch(() => null);
    const k = klasifikasiGalatFcm(r.status, badan);
    return { ok: false, tokenMati: k.tokenMati, sebab: k.sebab };
  } catch {
    return {
      ok: false,
      tokenMati: false,
      sebab: "Tidak dapat menghubungi FCM.",
    };
  }
}

/* ---------- Penerima & preferensi dari server ---------- */

async function akunAktifServer(db: Client): Promise<AkunNotif[]> {
  const r = await db.execute(
    "SELECT email, nama, peran FROM pengguna WHERE aktif = 1",
  );
  return r.rows
    .map((x) => ({
      email: String(x.email ?? "").trim().toLowerCase(),
      nama: String(x.nama ?? ""),
      peran: String(x.peran ?? "guru"),
    }))
    .filter((a) => a.email);
}

async function preferensiSemuaAkun(
  db: Client,
): Promise<Map<string, PreferensiNotif>> {
  const peta = new Map<string, PreferensiNotif>();
  try {
    const r = await db.execute('SELECT * FROM "pengaturan"');
    for (const baris of r.rows) {
      const kunci = String(baris.kunci ?? "");
      const awalan = "setelan:notif-pref:";
      if (!kunci.startsWith(awalan)) continue;
      const email = kunci.slice(awalan.length).trim().toLowerCase();
      if (!email) continue;
      try {
        peta.set(email, normalisasiPreferensiNotif(JSON.parse(String(baris.nilai))));
      } catch {
        /* preferensi rusak → bawaan aktif */
      }
    }
  } catch {
    /* tanpa preferensi terbaca → semua bawaan aktif */
  }
  return peta;
}

/** Saklar global per jenis dari setelan Admin Sekolah. */
async function saklarJenisGlobalServer(
  db: Client,
): Promise<SaklarJenisGlobal> {
  try {
    const r = await db.execute('SELECT * FROM "pengaturan"');
    const baris = r.rows.find(
      (x) => String(x.kunci ?? "") === "setelan:notif-jenis-global",
    );
    if (!baris) return normalisasiSaklarJenisGlobal(null);
    return normalisasiSaklarJenisGlobal(JSON.parse(String(baris.nilai)));
  } catch {
    return normalisasiSaklarJenisGlobal(null);
  }
}

/** Email token yang mewakili akun: emailnya sendiri + wajah
    pasangannya (pemilik↔guru adalah satu orang; token terdaftar
    mengikuti wajah yang sedang login di perangkat itu). */
function emailTokenUntuk(email: string): string[] {
  const e = email.trim().toLowerCase();
  const pasangan = emailPasangan(e);
  return pasangan ? [e, pasangan.trim().toLowerCase()] : [e];
}

export interface RingkasanPush {
  /** "terkirim" | "belum-terhubung" | "tanpa-perangkat" | "gagal" */
  keadaan: string;
  terkirim: number;
  gagal: number;
  tokenMatiDibersihkan: number;
  sebab?: string;
}

const RINGKASAN_AWAL: RingkasanPush = {
  keadaan: "tanpa-perangkat",
  terkirim: 0,
  gagal: 0,
  tokenMatiDibersihkan: 0,
};

/** Dorong push untuk notifikasi yang baru dibuat. Dipanggil semua
    jalur pembuatan notifikasi (POST domain notifikasi, lupa-sandi
    server, cron). Tidak pernah melempar; kegagalan push tidak
    mengubah hasil jalur pemanggil. */
export async function kirimPushNotifikasiBaru(
  db: Client,
  items: ItemNotif[],
): Promise<RingkasanPush> {
  try {
    if (!items.length) return { ...RINGKASAN_AWAL };
    const sa = await bacaServiceAccountFcm(db);
    if (!sa) {
      return { ...RINGKASAN_AWAL, keadaan: "belum-terhubung" };
    }
    const [akun, preferensi, tokens, global] = await Promise.all([
      akunAktifServer(db),
      preferensiSemuaAkun(db),
      semuaTokenFcm(db),
      saklarJenisGlobalServer(db),
    ]);
    if (!tokens.length || !akun.length) return { ...RINGKASAN_AWAL };

    // Susun pekerjaan: (item, token) unik, dibatasi agar satu
    // permintaan tidak meledak (cairkan-semua puluhan guru tetap
    // jauh di bawah batas ini).
    const pekerjaan: { item: ItemNotif; token: string }[] = [];
    const terlihat = new Set<string>();
    for (const item of items.slice(0, 100)) {
      const penerima = penerimaPush(
        item,
        akun,
        preferensi,
        PREFERENSI_NOTIF_AWAL,
        global,
      );
      const emailPenerima = new Set<string>();
      for (const p of penerima) {
        for (const e of emailTokenUntuk(p.email)) emailPenerima.add(e);
      }
      for (const t of tokens) {
        if (!emailPenerima.has(t.email)) continue;
        const kunci = `${item.id}|${t.token}`;
        if (terlihat.has(kunci)) continue;
        terlihat.add(kunci);
        pekerjaan.push({ item, token: t.token });
        if (pekerjaan.length >= 300) break;
      }
      if (pekerjaan.length >= 300) break;
    }
    if (!pekerjaan.length) return { ...RINGKASAN_AWAL };

    const akses = await ambilAccessToken(sa);
    if (!akses.ok) {
      return {
        keadaan: "gagal",
        terkirim: 0,
        gagal: pekerjaan.length,
        tokenMatiDibersihkan: 0,
        sebab: akses.sebab,
      };
    }

    let terkirim = 0;
    let gagal = 0;
    let sebabPertama: string | undefined;
    const tokenMati = new Set<string>();
    const UKURAN_ROMBONGAN = 10;
    for (let i = 0; i < pekerjaan.length; i += UKURAN_ROMBONGAN) {
      const rombongan = pekerjaan.slice(i, i + UKURAN_ROMBONGAN);
      const hasil = await Promise.all(
        rombongan.map((p) => kirimKeToken(sa, akses.token, p.token, p.item)),
      );
      hasil.forEach((h, idx) => {
        if (h.ok) terkirim += 1;
        else {
          gagal += 1;
          if (!sebabPertama && h.sebab) sebabPertama = h.sebab;
          if (h.tokenMati) tokenMati.add(rombongan[idx].token);
        }
      });
    }
    for (const token of Array.from(tokenMati)) {
      try {
        await hapusTokenFcm(db, token);
      } catch {
        /* pembersihan gagal tidak menggagalkan kiriman lain */
      }
    }
    return {
      keadaan: terkirim > 0 ? "terkirim" : "gagal",
      terkirim,
      gagal,
      tokenMatiDibersihkan: tokenMati.size,
      sebab: sebabPertama,
    };
  } catch {
    return {
      keadaan: "gagal",
      terkirim: 0,
      gagal: 0,
      tokenMatiDibersihkan: 0,
      sebab: "Pengiriman push gagal di server.",
    };
  }
}

/** Push uji ke perangkat akun pemanggil (tombol Kirim Uji kartu
    Firebase admin). Melaporkan hasil nyata FCM apa adanya. */
export async function kirimPushUji(
  db: Client,
  emailPemanggil: string,
): Promise<{ ok: boolean; pesan: string; terkirim: number }> {
  const sa = await bacaServiceAccountFcm(db);
  if (!sa) {
    return {
      ok: false,
      terkirim: 0,
      pesan:
        "Service Account belum diunggah. Unggah berkas Service Account Firebase dulu, lalu coba lagi.",
    };
  }
  const emails = emailTokenUntuk(emailPemanggil);
  const tokens = (await semuaTokenFcm(db)).filter((t) =>
    emails.includes(t.email),
  );
  if (!tokens.length) {
    return {
      ok: false,
      terkirim: 0,
      pesan:
        "Belum ada perangkat terdaftar untuk akun Anda. Buka aplikasi Presensi (APK) dan masuk dengan akun ini, lalu coba lagi.",
    };
  }
  const akses = await ambilAccessToken(sa);
  if (!akses.ok) {
    return { ok: false, terkirim: 0, pesan: akses.sebab };
  }
  const itemUji: ItemNotif = {
    id: `uji-fcm-${Date.now()}`,
    target: { tipe: "peran", peran: "admin" },
    jenis: "umum",
    judul: "Uji Notifikasi Push",
    isi: "Notifikasi push Presensi berfungsi di perangkat ini.",
    pada: new Date().toISOString(),
    dibacaOleh: [],
    saluran: "admin",
    kategori: "umum",
    tautan: "/admin/pengaturan/firebase",
  };
  let terkirim = 0;
  let sebabPertama: string | undefined;
  for (const t of tokens) {
    const h = await kirimKeToken(sa, akses.token, t.token, itemUji);
    if (h.ok) terkirim += 1;
    else {
      if (!sebabPertama && h.sebab) sebabPertama = h.sebab;
      if (h.tokenMati) {
        try {
          await hapusTokenFcm(db, t.token);
        } catch {
          /* abaikan */
        }
      }
    }
  }
  if (terkirim > 0) {
    return {
      ok: true,
      terkirim,
      pesan: `Push uji terkirim ke ${terkirim} perangkat akun Anda. Periksa bilah notifikasi HP.`,
    };
  }
  return {
    ok: false,
    terkirim: 0,
    pesan: sebabPertama ?? "FCM menolak push uji tanpa sebab yang jelas.",
  };
}
