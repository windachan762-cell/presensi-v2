/**
 * PENYIMPANAN BERKAS PDF (IndexedDB) — Presensi V2.
 *
 * Berkas PDF asli (jadwal dari Admin Sekolah, dst.) disimpan sebagai
 * Blob di IndexedDB perangkat ini — localStorage tidak cukup besar dan
 * tidak cocok untuk biner. Tanpa library tambahan: janji (Promise)
 * dibungkus manual di atas API IndexedDB bawaan peramban.
 *
 *   DB: "presensi-v2-pdf"  •  store: "berkas" (keyPath "id")
 *
 * Semua fungsi aman dipanggil di server (no-op / null) dan tidak pernah
 * melempar: kegagalan penyimpanan tidak boleh menjatuhkan halaman.
 */

const NAMA_DB = "presensi-v2-pdf";
const NAMA_STORE = "berkas";
const VERSI_DB = 1;

let janjiDb: Promise<IDBDatabase | null> | null = null;

function bukaDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  if (!janjiDb) {
    janjiDb = new Promise((resolve) => {
      let req: IDBOpenDBRequest;
      try {
        req = window.indexedDB.open(NAMA_DB, VERSI_DB);
      } catch {
        resolve(null);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(NAMA_STORE)) {
          db.createObjectStore(NAMA_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    });
  }
  return janjiDb;
}

function jalankan<T>(
  mode: IDBTransactionMode,
  aksi: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  return bukaDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) {
          resolve(null);
          return;
        }
        try {
          const tx = db.transaction(NAMA_STORE, mode);
          const req = aksi(tx.objectStore(NAMA_STORE));
          req.onsuccess = () => resolve(req.result ?? null);
          req.onerror = () => resolve(null);
          tx.onerror = () => resolve(null);
          tx.onabort = () => resolve(null);
        } catch {
          resolve(null);
        }
      })
  );
}

/** Simpan (atau timpa) berkas PDF untuk id tertentu. */
export async function simpanPdf(id: string, blob: Blob): Promise<void> {
  await jalankan("readwrite", (store) =>
    store.put({ id, blob, disimpanPada: Date.now() })
  );
}

/** Ambil berkas PDF tersimpan; null bila belum ada / gagal. */
export async function ambilPdf(id: string): Promise<Blob | null> {
  const baris = await jalankan<{ id: string; blob: Blob } | undefined>(
    "readonly",
    (store) => store.get(id) as IDBRequest<{ id: string; blob: Blob } | undefined>
  );
  return baris?.blob ?? null;
}

/** Hapus berkas PDF tersimpan untuk id tertentu. */
export async function hapusPdf(id: string): Promise<void> {
  await jalankan("readwrite", (store) => store.delete(id));
}
