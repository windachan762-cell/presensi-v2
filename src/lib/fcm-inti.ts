/* Inti murni FCM Presensi V2 — tanpa akses peramban/server/jaringan,
   agar keputusan penerima, saringan kategori, bentuk payload,
   klasifikasi galat FCM, dan klaim JWT dapat diuji di Node.
   Pengiriman sungguhan ada di lib/fcm-server (server saja). */

import {
  lolosPreferensi,
  normalisasiDaftarNotif,
  saluranItem,
  saluranUntukAkun,
  tautanItem,
  type AkunNotif,
  type ItemNotif,
  type PreferensiNotif,
  type SaklarJenisGlobal,
} from "./notifikasi-inti";

/** Bentuk token registrasi FCM yang masuk akal: string panjang
    tanpa spasi. Token asli Android umumnya >100 karakter; batas
    bawah longgar agar format masa depan tidak tertolak, batas atas
    mencegah penyalahgunaan penyimpanan. */
export function tokenFcmSah(token: unknown): token is string {
  return (
    typeof token === "string" &&
    token.length >= 20 &&
    token.length <= 4096 &&
    !/\s/.test(token)
  );
}

/** Item notifikasi yang BENAR-BENAR baru: id belum ada di daftar
    lama. Inilah pemicu push — perubahan dibacaOleh/selesaiPada pada
    item lama tidak pernah mendorong push ulang. */
export function itemNotifBaru(
  lama: ItemNotif[],
  baru: ItemNotif[],
): ItemNotif[] {
  const idLama = new Set(normalisasiDaftarNotif(lama).map((it) => it.id));
  const terlihat = new Set<string>();
  const hasil: ItemNotif[] = [];
  for (const it of normalisasiDaftarNotif(baru)) {
    if (idLama.has(it.id) || terlihat.has(it.id)) continue;
    terlihat.add(it.id);
    hasil.push(it);
  }
  return hasil;
}

/** Akun yang berhak menerima push satu item: persis aturan kotak
    masuk (saluran Admin hanya admin/pemilik apa pun mode tampilnya;
    saluran Guru siaran/target nama) DAN lolos saklar kategori akun
    itu (keamanan penting selalu lolos — aturan lolosPreferensi). */
export function penerimaPush(
  item: ItemNotif,
  akun: AkunNotif[],
  preferensiPerEmail: Map<string, PreferensiNotif>,
  preferensiBawaan: PreferensiNotif,
  global?: SaklarJenisGlobal,
): AkunNotif[] {
  return akun.filter((a) => {
    if (!saluranUntukAkun(item, a)) return false;
    const pref =
      preferensiPerEmail.get(a.email.trim().toLowerCase()) ??
      preferensiBawaan;
    return lolosPreferensi(item, pref, global);
  });
}

/** Muatan FCM HTTP v1 untuk satu token perangkat. Judul/isi sama
    persis notifikasi dalam aplikasi; data membawa tautan tujuan
    agar ketuk push membuka halaman yang benar di APK. */
export function payloadFcm(
  token: string,
  item: ItemNotif,
): Record<string, unknown> {
  const tautan = tautanItem(item) ?? "/beranda";
  return {
    message: {
      token,
      notification: {
        title: String(item.judul ?? "").slice(0, 200),
        body: String(item.isi ?? "").slice(0, 1000),
      },
      data: {
        tautan,
        notifId: String(item.id ?? ""),
        jenis: String(item.jenis ?? "umum"),
        saluran: saluranItem(item),
      },
      android: {
        // Prioritas TINGGI agar tiba tepat waktu walau aplikasi
        // tertutup/HP hemat daya; TTL 1 hari — notifikasi sekolah
        // yang lebih lama dari itu sudah tidak relevan.
        priority: "HIGH",
        ttl: "86400s",
        notification: {
          sound: "default",
        },
      },
    },
  };
}

export interface HasilKlasifikasiFcm {
  /** Token sudah mati untuk proyek ini → hapus dari server. */
  tokenMati: boolean;
  /** Sebab ringkas yang aman ditampilkan (tanpa token/kredensial). */
  sebab: string;
}

/** Klasifikasi jawaban galat FCM HTTP v1. Token mati: UNREGISTERED
    (aplikasi dicopot/token kedaluwarsa), SENDER_ID_MISMATCH (token
    milik proyek Firebase lain), INVALID_ARGUMENT yang menyebut
    registration token. Galat lain (kuota, server FCM, payload)
    TIDAK menghapus token. */
export function klasifikasiGalatFcm(
  statusHttp: number,
  badan: unknown,
): HasilKlasifikasiFcm {
  let kode = "";
  let pesan = "";
  if (badan && typeof badan === "object") {
    const galat = (badan as Record<string, unknown>).error;
    if (galat && typeof galat === "object") {
      const g = galat as Record<string, unknown>;
      if (typeof g.status === "string") kode = g.status;
      if (typeof g.message === "string") pesan = g.message;
      const rincian = g.details;
      if (Array.isArray(rincian)) {
        for (const d of rincian) {
          if (d && typeof d === "object") {
            const ec = (d as Record<string, unknown>).errorCode;
            if (typeof ec === "string" && ec) kode = ec;
          }
        }
      }
    }
  }
  const tokenMati =
    kode === "UNREGISTERED" ||
    kode === "SENDER_ID_MISMATCH" ||
    (kode === "INVALID_ARGUMENT" &&
      /registration token|not a valid fcm/i.test(pesan));
  const sebab =
    pesan.slice(0, 300) ||
    (kode
      ? `FCM menolak kiriman (${kode}).`
      : `FCM menjawab HTTP ${statusHttp}.`);
  return { tokenMati, sebab };
}

/** Klaim JWT OAuth2 Service Account untuk scope firebase.messaging.
    Penandatanganan RS256 dilakukan lib/fcm-server (node:crypto). */
export function klaimJwtServiceAccount(
  clientEmail: string,
  sekarangDetik: number,
): Record<string, unknown> {
  return {
    iss: clientEmail,
    sub: clientEmail,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: sekarangDetik,
    exp: sekarangDetik + 3600,
  };
}

/** Base64url tanpa padding (format JWT). */
export function base64Url(teks: string): string {
  return Buffer.from(teks, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}
