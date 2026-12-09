/* Pembantu SERVER Backup & Pulihkan DATABASE Turso — hanya route API.
   Format berkas: { aplikasi:"presensi-v2", jenis:"backup-db",
   versiSkema, dibuatPada, tabel: { nama: [baris...] } }.
   Foto ikut sebagai base64 di kolom data (foto_bukti & foto_profil),
   termasuk tanggal aslinya — aturan 60 hari foto bukti tetap berlaku
   dari tanggal foto dibuat, bukan dari tanggal pemulihan. */

import type { Client, InStatement } from "@libsql/client";
import { TABEL_V2, VERSI_SKEMA, VERSI_SKEMA_DIKENAL } from "./turso-skema";

export interface BerkasBackupDb {
  aplikasi: string;
  jenis: string;
  versiSkema: string;
  dibuatPada: string;
  tabel: Record<string, Record<string, unknown>[]>;
}

type NilaiSel = string | number | null;

/** Ubah nilai sel libsql menjadi nilai JSON yang aman. */
function nilaiAman(v: unknown): NilaiSel {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "number") return v;
  if (typeof v === "bigint") return Number(v);
  if (v instanceof Uint8Array) return Buffer.from(v).toString("base64");
  if (v instanceof ArrayBuffer) return Buffer.from(v).toString("base64");
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

/** Baca SEMUA tabel aplikasi menjadi satu berkas backup terstruktur. */
export async function bacaBackupDb(db: Client): Promise<BerkasBackupDb> {
  const tabel: BerkasBackupDb["tabel"] = {};
  for (const nama of TABEL_V2) {
    const r = await db.execute(`SELECT * FROM "${nama}"`);
    tabel[nama] = r.rows.map((baris) => {
      const o: Record<string, unknown> = {};
      for (const k of Object.keys(baris)) o[k] = nilaiAman(baris[k]);
      return o;
    });
  }
  return {
    aplikasi: "presensi-v2",
    jenis: "backup-db",
    versiSkema: VERSI_SKEMA,
    dibuatPada: new Date().toISOString(),
    tabel,
  };
}

export interface HasilValidasiBackup {
  ok: boolean;
  pesan?: string;
  berkas?: BerkasBackupDb;
}

/** Validasi bentuk berkas backup DB; pesan jelas bila ditolak. */
export function validasiBackupDb(data: unknown): HasilValidasiBackup {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, pesan: "Berkas bukan JSON backup database yang sah (isi bukan objek)." };
  }
  const b = data as Partial<BerkasBackupDb>;
  if (b.aplikasi !== "presensi-v2" || b.jenis !== "backup-db") {
    return {
      ok: false,
      pesan: "Berkas ini bukan Backup Database Presensi V2 (penanda aplikasi/jenis tidak cocok). Gunakan berkas hasil \"Unduh Backup DB\".",
    };
  }
  if (typeof b.versiSkema !== "string" || !VERSI_SKEMA_DIKENAL.includes(b.versiSkema)) {
    return {
      ok: false,
      pesan: `Versi skema backup (${String(b.versiSkema ?? "—")}) tidak dikenal aplikasi ini (dikenal: ${VERSI_SKEMA_DIKENAL.join(", ")}).`,
    };
  }
  if (!b.tabel || typeof b.tabel !== "object" || Array.isArray(b.tabel)) {
    return { ok: false, pesan: "Berkas backup tidak memuat daftar tabel." };
  }
  for (const [nama, baris] of Object.entries(b.tabel)) {
    if (!TABEL_V2.includes(nama)) {
      return { ok: false, pesan: `Berkas memuat tabel yang tidak dikenal: ${nama}.` };
    }
    if (!Array.isArray(baris)) {
      return { ok: false, pesan: `Isi tabel ${nama} bukan daftar baris.` };
    }
  }
  return { ok: true, berkas: b as BerkasBackupDb };
}

/** Kolom nyata satu tabel di database tujuan. */
async function kolomTabel(db: Client, nama: string): Promise<string[]> {
  const r = await db.execute(`PRAGMA table_info("${nama}")`);
  return r.rows.map((x) => String(x.name));
}

/**
 * Pulihkan per tabel secara transaksional (satu batch tulis per tabel):
 * tabel tujuan dikosongkan lalu diisi baris backup — kecuali _meta
 * yang cukup disisipkan/diperbarui (upsert per kunci).
 * Mengembalikan jumlah baris terpulihkan per tabel.
 */
export async function pulihkanBackupDb(
  db: Client,
  berkas: BerkasBackupDb
): Promise<Record<string, number>> {
  const ringkasan: Record<string, number> = {};
  for (const nama of TABEL_V2) {
    const barisBackup = berkas.tabel[nama];
    if (!barisBackup) continue;
    const kolom = await kolomTabel(db, nama);
    if (kolom.length === 0) continue;

    const pernyataan: InStatement[] = [];
    if (nama !== "_meta") {
      pernyataan.push(`DELETE FROM "${nama}"`);
    }
    for (const baris of barisBackup) {
      const pakai = kolom.filter((k) => k in baris);
      if (pakai.length === 0) continue;
      const kolomSql = pakai.map((k) => `"${k}"`).join(", ");
      const tanda = pakai.map(() => "?").join(", ");
      const kata = nama === "_meta" ? "INSERT OR REPLACE" : "INSERT";
      pernyataan.push({
        sql: `${kata} INTO "${nama}" (${kolomSql}) VALUES (${tanda})`,
        args: pakai.map((k) => {
          const v = baris[k];
          return typeof v === "string" || typeof v === "number" || v === null
            ? v
            : v === undefined
              ? null
              : String(v as unknown);
        }),
      });
    }
    if (pernyataan.length > 0) {
      await db.batch(pernyataan, "write");
    }
    ringkasan[nama] = barisBackup.length;
  }
  return ringkasan;
}
