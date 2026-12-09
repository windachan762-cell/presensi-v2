/* Pembantu SERVER CAPTCHA Turnstile — hanya boleh diimpor route API.
   Config disimpan sebagai satu baris JSON di tabel `pengaturan`
   (kunci "captcha-turnstile"). Secret Key hidup HANYA di sini dan di
   env-nya Cloudflare: tidak pernah ditulis ke log, tidak pernah
   dikirim ke klien — config-admin hanya memuat penanda terdaftar.
   Bentuk baca mengikuti pola yang terbukti mutakhir di basis data
   ini: SELECT * dari nama tabel berpetik, baris dipilih di kode. */

import type { Client } from "@libsql/client";
import {
  KONFIG_CAPTCHA_BAWAAN,
  uraiKonfigCaptcha,
  type KonfigCaptchaPenuh,
} from "./captcha";

export const KUNCI_KONFIG_CAPTCHA = "captcha-turnstile";

const URL_SITEVERIFY =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Baca config penuh (termasuk secret) dari tabel pengaturan. */
export async function bacaKonfigCaptcha(
  db: Client
): Promise<KonfigCaptchaPenuh> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find(
    (x) => String(x.kunci) === KUNCI_KONFIG_CAPTCHA
  );
  if (!baris) return { ...KONFIG_CAPTCHA_BAWAAN };
  try {
    return uraiKonfigCaptcha(JSON.parse(String(baris.nilai ?? "")));
  } catch {
    return { ...KONFIG_CAPTCHA_BAWAAN };
  }
}

/** Simpan config penuh menggantikan baris config yang lama. */
export async function simpanKonfigCaptcha(
  db: Client,
  konfig: KonfigCaptchaPenuh
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET
            nilai = excluded.nilai,
            diubah_pada = datetime('now')`,
    args: [KUNCI_KONFIG_CAPTCHA, JSON.stringify(konfig)],
  });
}

export interface HasilVerifikasiTurnstile {
  sukses: boolean;
  /** Alasan umum untuk log server — tidak memuat kredensial/token. */
  alasan?: string;
}

/**
 * Verifikasi token Turnstile ke Cloudflare memakai secret tersimpan.
 * Token kosong / config tak lengkap / Cloudflare menolak / jaringan
 * ke Cloudflare gagal → sukses:false (gagal tertutup, bukan lolos).
 */
export async function verifikasiTokenTurnstile(
  db: Client,
  token: unknown,
  remoteip?: string
): Promise<HasilVerifikasiTurnstile> {
  if (typeof token !== "string" || !token.trim()) {
    return { sukses: false, alasan: "Token kosong." };
  }
  const konfig = await bacaKonfigCaptcha(db);
  if (!konfig.siteKey.trim() || !konfig.secretKey.trim()) {
    return { sukses: false, alasan: "Kredensial CAPTCHA belum lengkap." };
  }
  const form = new URLSearchParams();
  form.set("secret", konfig.secretKey);
  form.set("response", token);
  if (remoteip) form.set("remoteip", remoteip);
  let data: { success?: unknown };
  try {
    const r = await fetch(URL_SITEVERIFY, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    data = (await r.json()) as { success?: unknown };
  } catch {
    return { sukses: false, alasan: "Cloudflare tidak terjangkau." };
  }
  return data.success === true
    ? { sukses: true }
    : { sukses: false, alasan: "Cloudflare menolak token." };
}
