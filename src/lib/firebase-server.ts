/* Pembantu SERVER konfigurasi Firebase (Service Account) —
   hanya boleh diimpor route API. Migrasi Tahap A.

   JSON Service Account UTUH (termasuk private_key) hanya disimpan
   di tabel `pengaturan` Turso (kunci "firebase-sa") dan TIDAK PERNAH
   dikembalikan ke peramban: jalur baca hanya menyajikan status
   terhubung + project_id + client_email. Satu-satunya arah
   private_key bergerak adalah dari berkas yang diunggah admin ke
   server (POST) — persis berkas yang sebelumnya admin simpan di
   localStorage perangkatnya sendiri. */

import type { Client } from "@libsql/client";

export const KUNCI_FIREBASE_SA = "firebase-sa";

export interface StatusFirebase {
  terhubung: boolean;
  projectId: string;
  clientEmail: string;
}

const STATUS_KOSONG: StatusFirebase = {
  terhubung: false,
  projectId: "",
  clientEmail: "",
};

/** Urai & validasi objek Service Account; pesan galat jelas bila
    tidak sah (cermin validasi kartu Firebase di klien). */
export function validasiServiceAccount(
  data: unknown
): { ok: true; obj: Record<string, unknown> } | { ok: false; pesan: string } {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, pesan: "Isi berkas bukan objek JSON Service Account yang benar." };
  }
  const obj = data as Record<string, unknown>;
  if (obj.type !== "service_account") {
    return { ok: false, pesan: 'Kolom "type" harus bernilai "service_account". Berkas ini tampaknya bukan kunci Service Account Firebase.' };
  }
  if (typeof obj.project_id !== "string" || !obj.project_id) {
    return { ok: false, pesan: 'Kolom "project_id" tidak ditemukan dalam berkas. Pastikan berkas yang dipakai adalah kunci Service Account utuh.' };
  }
  if (typeof obj.client_email !== "string" || !obj.client_email) {
    return { ok: false, pesan: 'Kolom "client_email" tidak ditemukan dalam berkas. Pastikan berkas yang dipakai adalah kunci Service Account utuh.' };
  }
  if (typeof obj.private_key !== "string" || !obj.private_key) {
    return { ok: false, pesan: 'Kolom "private_key" tidak ditemukan dalam berkas. Pastikan berkas yang dipakai adalah kunci Service Account utuh.' };
  }
  return { ok: true, obj };
}

function statusDari(obj: Record<string, unknown>): StatusFirebase {
  return {
    terhubung: true,
    projectId: String(obj.project_id ?? ""),
    clientEmail: String(obj.client_email ?? ""),
  };
}

/** Status Firebase untuk peramban — TANPA private_key, selamanya. */
export async function bacaStatusFirebaseServer(
  db: Client
): Promise<StatusFirebase> {
  const r = await db.execute('SELECT * FROM "pengaturan"');
  const baris = r.rows.find((x) => String(x.kunci) === KUNCI_FIREBASE_SA);
  if (!baris) return STATUS_KOSONG;
  try {
    const data = JSON.parse(String(baris.nilai)) as unknown;
    const hasil = validasiServiceAccount(data);
    return hasil.ok ? statusDari(hasil.obj) : STATUS_KOSONG;
  } catch {
    return STATUS_KOSONG;
  }
}

/** Simpan Service Account utuh di server; kembalikan status redaksi. */
export async function simpanFirebaseServer(
  db: Client,
  obj: Record<string, unknown>
): Promise<StatusFirebase> {
  await db.execute({
    sql: `INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)
          ON CONFLICT(kunci) DO UPDATE SET nilai = excluded.nilai, diubah_pada = datetime('now')`,
    args: [KUNCI_FIREBASE_SA, JSON.stringify(obj)],
  });
  return statusDari(obj);
}

/** Putuskan Firebase: hapus Service Account dari server. */
export async function hapusFirebaseServer(db: Client): Promise<void> {
  await db.execute({
    sql: "DELETE FROM pengaturan WHERE kunci = ?",
    args: [KUNCI_FIREBASE_SA],
  });
}
