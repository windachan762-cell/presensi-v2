/* Pencatatan Riwayat Admin (topik General Telegram) dari diff
   tulisan domain + setelan — hanya route API. Gateway menyerahkan
   potret lama/baru sesudah tulisan berhasil; berkas ini menerjemah-
   kannya menjadi entri riwayat berlabel aman (tanpa sandi/token/
   rahasia) lewat catatRiwayatAdmin (satu sumber audit).
   Aktivitas guru biasa tidak pernah dicatat: semua jalur di sini
   mensyaratkan aktor admin/pemilik. */

import type { Client } from "@libsql/client";
import { DEFINISI_DOMAIN, bacaDomain, slugDariNama } from "./data-server";
import { bacaSetelanServer } from "./setelan-server";
import { catatRiwayatAdmin, type MasukanRiwayatAdmin } from "./telegram-server";
import { DAFTAR_PERISTIWA_NOTIF } from "./notifikasi-inti";

type Item = Record<string, unknown>;
const teks = (v: unknown): string => (typeof v === "string" ? v : "");

export interface AktorRiwayat {
  nama: string;
  peran: string;
  email: string;
}

const aktorAdmin = (a: AktorRiwayat): boolean =>
  a.peran === "admin" || a.peran === "pemilik";

export function rupiahRiwayat(n: unknown): string {
  const v = Math.round(Number(n) || 0);
  return `Rp${v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const NAMA_BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

/** Label periode dari kunci gaji-cair: "2026-12" (bulanan) atau
    "2026-12-07" (blok 14 hari mulai tanggal itu). */
export function labelPeriodeRiwayat(kunci: string): string {
  const bulan = /^(\d{4})-(\d{2})$/.exec(kunci);
  if (bulan) {
    return `${NAMA_BULAN[Number(bulan[2]) - 1] ?? bulan[2]} ${bulan[1]}`;
  }
  const blok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(kunci);
  if (blok) {
    const mulai = Date.UTC(Number(blok[1]), Number(blok[2]) - 1, Number(blok[3]));
    const akhir = new Date(mulai + 13 * 86400_000);
    return `${Number(blok[3])} ${NAMA_BULAN_SINGKAT[Number(blok[2]) - 1]} – ${akhir.getUTCDate()} ${NAMA_BULAN_SINGKAT[akhir.getUTCMonth()]} ${akhir.getUTCFullYear()}`;
  }
  return kunci;
}

function labelTanggalRiwayat(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  return `${Number(m[3])} ${NAMA_BULAN[Number(m[2]) - 1]} ${m[1]}`;
}

const samaJson = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

function petaId(items: Item[]): Map<string, Item> {
  const peta = new Map<string, Item>();
  for (const it of items) {
    const id = teks(it.id);
    if (id) peta.set(id, it);
  }
  return peta;
}

/** Peta id guru + slug nama -> nama tampil, dari dataset server. */
async function petaNamaGuru(db: Client): Promise<Map<string, string>> {
  const peta = new Map<string, string>();
  for (const domain of ["guru", "guru-edit"]) {
    const def = DEFINISI_DOMAIN[domain];
    if (!def) continue;
    const items = (await bacaDomain(db, def).catch(() => [])) as Item[];
    for (const it of items) {
      const nama = teks(it.nama);
      if (!nama) continue;
      if (teks(it.id)) peta.set(teks(it.id), nama);
      peta.set(slugDariNama(nama), nama);
    }
  }
  return peta;
}

const namaDariPeta = (peta: Map<string, string>, id: string): string =>
  peta.get(id) ?? id;

/**
 * Terjemahkan diff satu domain menjadi entri Riwayat Admin.
 * Dipanggil gateway sesudah tulisan domain berhasil. Tidak pernah
 * melempar (catatRiwayatAdmin sendiri sudah menelan galat).
 */
export async function catatRiwayatDomain(
  db: Client,
  domain: string,
  lama: Item[],
  baru: Item[],
  aktor: AktorRiwayat,
): Promise<void> {
  if (!aktorAdmin(aktor)) return;
  const admin = aktor.nama || "Admin Sekolah";
  const lamaPeta = petaId(lama);
  const baruPeta = petaId(baru);
  const ditambah = baru.filter((it) => teks(it.id) && !lamaPeta.has(teks(it.id)));
  const dihapus = lama.filter((it) => teks(it.id) && !baruPeta.has(teks(it.id)));
  const diubah = baru.filter((it) => {
    const sebelum = lamaPeta.get(teks(it.id));
    return sebelum && !samaJson(sebelum, it);
  });
  const catat = (m: Omit<MasukanRiwayatAdmin, "admin">) =>
    catatRiwayatAdmin(db, { ...m, admin });

  try {
    switch (domain) {
      case "guru": {
        for (const it of ditambah) {
          await catat({
            kelompok: "data",
            aksi: "Menambah guru",
            baris: [
              ["Guru", teks(it.nama)],
              ["Email", teks(it.email)],
              ["Jenjang", teks(it.jenjang)],
              ["Mapel", teks(it.mapel)],
              ["Peran Akun", teks(it.peranAkun)],
            ],
            ringkas: `Tambah guru ${teks(it.nama)} (${teks(it.jenjang)})`,
            kunciGabung: `data-guru:${aktor.email}`,
          });
        }
        for (const it of diubah) {
          await catatUbahGuru(catat, lamaPeta.get(teks(it.id)) as Item, it, aktor);
        }
        for (const it of dihapus) {
          await catat({
            kelompok: "data",
            aksi: "Menghapus data guru tambahan",
            baris: [["Guru", teks(it.nama)], ["Email", teks(it.email)]],
            ringkas: `Hapus guru ${teks(it.nama)}`,
            kunciGabung: `data-guru:${aktor.email}`,
          });
        }
        break;
      }
      case "guru-edit": {
        for (const it of [...ditambah, ...diubah]) {
          await catatUbahGuru(catat, lamaPeta.get(teks(it.id)), it, aktor);
        }
        break;
      }
      case "guru-hapus": {
        if (ditambah.length || dihapus.length) {
          const nama = await petaNamaGuru(db);
          for (const it of ditambah) {
            await catat({
              kelompok: "data",
              simbol: "[!]",
              aksi: "Menghapus guru",
              baris: [["Guru", namaDariPeta(nama, teks(it.id))]],
              ringkas: `Hapus guru ${namaDariPeta(nama, teks(it.id))}`,
              kunciGabung: `data-guru:${aktor.email}`,
            });
          }
          for (const it of dihapus) {
            await catat({
              kelompok: "data",
              aksi: "Memulihkan guru terhapus",
              baris: [["Guru", namaDariPeta(nama, teks(it.id))]],
              ringkas: `Pulihkan guru ${namaDariPeta(nama, teks(it.id))}`,
              kunciGabung: `data-guru:${aktor.email}`,
            });
          }
        }
        break;
      }
      case "admin": {
        for (const it of ditambah) {
          await catat({
            kelompok: "keamanan",
            aksi: "Menambah akun Admin Sekolah",
            baris: [["Nama", teks(it.nama)], ["Email", teks(it.email)], ["Peran", teks(it.peran)]],
            ringkas: `Tambah admin ${teks(it.nama) || teks(it.email)}`,
          });
        }
        for (const it of dihapus) {
          await catat({
            kelompok: "keamanan",
            simbol: "[!]",
            aksi: "Menghapus akun Admin Sekolah",
            baris: [["Nama", teks(it.nama)], ["Email", teks(it.email)]],
            ringkas: `Hapus admin ${teks(it.nama) || teks(it.email)}`,
          });
        }
        for (const it of diubah) {
          await catat({
            kelompok: "keamanan",
            aksi: "Mengubah akun Admin Sekolah",
            baris: [["Nama", teks(it.nama)], ["Email", teks(it.email)], ["Peran", teks(it.peran)]],
            ringkas: `Ubah admin ${teks(it.nama) || teks(it.email)}`,
          });
        }
        break;
      }
      case "mapel": {
        const katalog = (items: Item[]) => {
          const k = items[0] ?? {};
          return {
            smp: Array.isArray(k.smp) ? (k.smp as string[]) : [],
            sma: Array.isArray(k.sma) ? (k.sma as string[]) : [],
          };
        };
        const a = katalog(lama);
        const b = katalog(baru);
        const rincian: string[] = [];
        for (const jenjang of ["smp", "sma"] as const) {
          for (const m of b[jenjang]) {
            if (!a[jenjang].includes(m)) rincian.push(`+ ${m} (${jenjang.toUpperCase()})`);
          }
          for (const m of a[jenjang]) {
            if (!b[jenjang].includes(m)) rincian.push(`- ${m} (${jenjang.toUpperCase()})`);
          }
        }
        if (rincian.length) {
          await catat({
            kelompok: "data",
            aksi: "Mengubah katalog mapel",
            baris: [["Perubahan", rincian.join(", ")]],
            ringkas: `Katalog mapel: ${rincian.join(", ")}`,
            kunciGabung: `data-guru:${aktor.email}`,
          });
        }
        break;
      }
      case "mapel-guru": {
        const berubah = [...ditambah, ...diubah, ...dihapus];
        if (berubah.length) {
          const nama = await petaNamaGuru(db);
          for (const it of berubah) {
            const penugasan = Array.isArray(it.penugasan)
              ? (it.penugasan as Item[])
                  .map((p) => `${teks(p.mapel)} (${teks(p.jenjang)})`)
                  .filter(Boolean)
                  .join(", ")
              : "";
            await catat({
              kelompok: "data",
              aksi: "Mengatur mapel guru",
              baris: [
                ["Guru", namaDariPeta(nama, teks(it.id))],
                ["Mapel", penugasan || "Tidak ada penugasan"],
              ],
              ringkas: `Mapel ${namaDariPeta(nama, teks(it.id))}: ${penugasan || "kosong"}`,
              kunciGabung: `data-guru:${aktor.email}`,
            });
          }
        }
        break;
      }
      case "jabatan": {
        for (const it of ditambah) {
          await catat({
            kelompok: "data",
            aksi: "Menambah jabatan",
            baris: [["Jabatan", teks(it.nama)], ["Tunjangan", `${rupiahRiwayat(it.tunjangan)} / periode`]],
            ringkas: `Tambah jabatan ${teks(it.nama)}`,
            kunciGabung: `data-guru:${aktor.email}`,
          });
        }
        for (const it of diubah) {
          await catat({
            kelompok: "data",
            aksi: "Mengubah jabatan",
            baris: [["Jabatan", teks(it.nama)], ["Tunjangan", `${rupiahRiwayat(it.tunjangan)} / periode`]],
            ringkas: `Ubah jabatan ${teks(it.nama)}`,
            kunciGabung: `data-guru:${aktor.email}`,
          });
        }
        for (const it of dihapus) {
          await catat({
            kelompok: "data",
            aksi: "Menghapus jabatan",
            baris: [["Jabatan", teks(it.nama)]],
            ringkas: `Hapus jabatan ${teks(it.nama)}`,
            kunciGabung: `data-guru:${aktor.email}`,
          });
        }
        break;
      }
      case "jabatan-guru": {
        const berubah = [...ditambah, ...diubah, ...dihapus];
        if (berubah.length) {
          const nama = await petaNamaGuru(db);
          const defJabatan = DEFINISI_DOMAIN["jabatan"];
          const katalog = defJabatan
            ? ((await bacaDomain(db, defJabatan).catch(() => [])) as Item[])
            : [];
          const namaJabatan = new Map(katalog.map((j) => [teks(j.id), teks(j.nama)]));
          for (const it of berubah) {
            const jabatan = namaJabatan.get(teks(it.jabatanId)) ?? teks(it.jabatanId);
            await catat({
              kelompok: "data",
              aksi: jabatan ? "Menetapkan jabatan guru" : "Menghapus jabatan guru",
              baris: [
                ["Guru", namaDariPeta(nama, teks(it.id))],
                ["Jabatan", jabatan || "Tidak ada"],
              ],
              ringkas: `Jabatan ${namaDariPeta(nama, teks(it.id))}: ${jabatan || "tidak ada"}`,
              kunciGabung: `data-guru:${aktor.email}`,
            });
          }
        }
        break;
      }
      case "jadwal": {
        if (!ditambah.length && !dihapus.length && !diubah.length) break;
        const totalSmp = baru.filter((it) => teks(it.jenjang) === "SMP").length;
        const totalSma = baru.filter((it) => teks(it.jenjang) === "SMA").length;
        const satu = ditambah.length + dihapus.length + diubah.length === 1
          ? (ditambah[0] ?? diubah[0] ?? dihapus[0])
          : null;
        await catat({
          kelompok: "data",
          aksi:
            ditambah.length > 3
              ? "Mengimpor jadwal guru"
              : satu
                ? ditambah.length
                  ? "Menambah sesi jadwal guru"
                  : dihapus.length
                    ? "Menghapus sesi jadwal guru"
                    : "Mengubah sesi jadwal guru"
                : "Mengubah jadwal guru",
          baris: satu
            ? [
                ["Guru", teks(satu.guruNama)],
                ["Mapel", teks(satu.mapel)],
                ["Kelas", [teks(satu.kelas), teks(satu.jenjang)].filter(Boolean).join(" · ")],
                ["Jadwal", `${teks(satu.hari)} ${teks(satu.jamMulai)}–${teks(satu.jamSelesai)}`],
              ]
            : [
                ["Ditambah", `${ditambah.length} sesi`],
                ["Diubah", `${diubah.length} sesi`],
                ["Dihapus", `${dihapus.length} sesi`],
                ["Total Kini", `${baru.length} sesi (SMP ${totalSmp} · SMA ${totalSma})`],
              ],
          ringkas: `Jadwal: +${ditambah.length} ubah ${diubah.length} -${dihapus.length}, total ${baru.length} sesi`,
        });
        break;
      }
      case "libur": {
        for (const it of ditambah) {
          await catat({
            kelompok: "data",
            aksi: "Menambah hari libur",
            baris: [
              ["Rentang", `${labelTanggalRiwayat(teks(it.mulai))} – ${labelTanggalRiwayat(teks(it.selesai || it.mulai))}`],
              ["Keterangan", teks(it.keterangan)],
            ],
            ringkas: `Libur ${teks(it.keterangan)}`,
            kunciGabung: `libur:${aktor.email}`,
          });
        }
        for (const it of diubah) {
          await catat({
            kelompok: "data",
            aksi: "Mengubah hari libur",
            baris: [
              ["Rentang", `${labelTanggalRiwayat(teks(it.mulai))} – ${labelTanggalRiwayat(teks(it.selesai || it.mulai))}`],
              ["Keterangan", teks(it.keterangan)],
            ],
            ringkas: `Ubah libur ${teks(it.keterangan)}`,
            kunciGabung: `libur:${aktor.email}`,
          });
        }
        for (const it of dihapus) {
          await catat({
            kelompok: "data",
            aksi: "Menghapus hari libur",
            baris: [
              ["Rentang", `${labelTanggalRiwayat(teks(it.mulai))} – ${labelTanggalRiwayat(teks(it.selesai || it.mulai))}`],
              ["Keterangan", teks(it.keterangan)],
            ],
            ringkas: `Hapus libur ${teks(it.keterangan)}`,
            kunciGabung: `libur:${aktor.email}`,
          });
        }
        break;
      }
      case "katalog-penyesuaian": {
        for (const it of ditambah) {
          await catat({
            kelompok: "keuangan",
            aksi: "Menambah jenis bonus/potongan",
            baris: [["Jenis", teks(it.nama)], ["Arah", teks(it.arah) === "potongan" ? "Potongan" : "Bonus"]],
            ringkas: `Jenis penyesuaian baru: ${teks(it.nama)}`,
            kunciGabung: `keuangan:${aktor.email}`,
          });
        }
        for (const it of dihapus) {
          await catat({
            kelompok: "keuangan",
            aksi: "Menghapus jenis bonus/potongan",
            baris: [["Jenis", teks(it.nama)]],
            ringkas: `Hapus jenis penyesuaian ${teks(it.nama)}`,
            kunciGabung: `keuangan:${aktor.email}`,
          });
        }
        break;
      }
      case "penyesuaian": {
        const berubah = [...ditambah, ...diubah, ...dihapus];
        if (berubah.length) {
          const nama = await petaNamaGuru(db);
          for (const it of ditambah) {
            await catat({
              kelompok: "keuangan",
              aksi: teks(it.jenis) === "potongan" ? "Menambah potongan honor" : "Menambah bonus honor",
              baris: [
                ["Guru", namaDariPeta(nama, teks(it.guruId))],
                ["Alasan", teks(it.alasan)],
                ["Nominal", rupiahRiwayat(it.nominal)],
                ["Tanggal", labelTanggalRiwayat(teks(it.tanggal))],
              ],
              ringkas: `${teks(it.jenis) === "potongan" ? "Potongan" : "Bonus"} ${namaDariPeta(nama, teks(it.guruId))} ${rupiahRiwayat(it.nominal)} (${teks(it.alasan)})`,
              kunciGabung: `keuangan:${aktor.email}`,
            });
          }
          for (const it of dihapus) {
            await catat({
              kelompok: "keuangan",
              aksi: "Menghapus bonus/potongan honor",
              baris: [
                ["Guru", namaDariPeta(nama, teks(it.guruId))],
                ["Alasan", teks(it.alasan)],
                ["Nominal", rupiahRiwayat(it.nominal)],
              ],
              ringkas: `Hapus penyesuaian ${namaDariPeta(nama, teks(it.guruId))} ${rupiahRiwayat(it.nominal)}`,
              kunciGabung: `keuangan:${aktor.email}`,
            });
          }
          for (const it of diubah) {
            await catat({
              kelompok: "keuangan",
              aksi: "Mengubah bonus/potongan honor",
              baris: [
                ["Guru", namaDariPeta(nama, teks(it.guruId))],
                ["Alasan", teks(it.alasan)],
                ["Nominal", rupiahRiwayat(it.nominal)],
              ],
              ringkas: `Ubah penyesuaian ${namaDariPeta(nama, teks(it.guruId))} ${rupiahRiwayat(it.nominal)}`,
              kunciGabung: `keuangan:${aktor.email}`,
            });
          }
        }
        break;
      }
      case "gaji-cair": {
        const nama = await petaNamaGuru(db);
        const metodeMentah = await bacaSetelanServer(db, "metode-pembayaran").catch(() => null);
        const metode =
          metodeMentah === "transfer" ||
          (metodeMentah && typeof metodeMentah === "object" &&
            (metodeMentah as Item).metode === "transfer")
            ? "Transfer Bank"
            : "Tunai";
        for (const it of baru) {
          const sebelum = lamaPeta.get(teks(it.id));
          const daftarLama = new Set(
            Array.isArray(sebelum?.daftar) ? (sebelum.daftar as string[]) : [],
          );
          const daftarBaru = Array.isArray(it.daftar) ? (it.daftar as string[]) : [];
          const nominal = (it.nominal ?? {}) as Record<string, unknown>;
          for (const guruId of daftarBaru) {
            if (daftarLama.has(guruId)) continue;
            const nominalGuru = Number(nominal[guruId]) || 0;
            await catat({
              kelompok: "keuangan",
              simbol: "✓",
              aksi: "Mencairkan honor guru",
              baris: [
                ["Guru", namaDariPeta(nama, guruId)],
                ["Periode", labelPeriodeRiwayat(teks(it.id))],
                ["Nominal", nominalGuru > 0 ? rupiahRiwayat(nominalGuru) : ""],
                ["Metode", metode],
              ],
              ringkas: `${namaDariPeta(nama, guruId)} — ${nominalGuru > 0 ? rupiahRiwayat(nominalGuru) : "cair"} (${labelPeriodeRiwayat(teks(it.id))}, ${metode})`,
              kunciGabung: `cair:${aktor.email}:${teks(it.id)}`,
            });
          }
          for (const guruId of Array.from(daftarLama)) {
            if (daftarBaru.includes(guruId)) continue;
            await catat({
              kelompok: "keuangan",
              aksi: "Membatalkan status cair honor",
              baris: [
                ["Guru", namaDariPeta(nama, guruId)],
                ["Periode", labelPeriodeRiwayat(teks(it.id))],
              ],
              ringkas: `Batal cair ${namaDariPeta(nama, guruId)} (${labelPeriodeRiwayat(teks(it.id))})`,
              kunciGabung: `cair:${aktor.email}:${teks(it.id)}`,
            });
          }
        }
        break;
      }
      case "pengajuan-sandi":
      case "lupa-sandi": {
        for (const it of diubah) {
          const sebelum = lamaPeta.get(teks(it.id));
          const statusLama = teks(sebelum?.status) || "menunggu";
          const statusBaru = teks(it.status);
          if (statusLama === statusBaru) continue;
          if (statusBaru !== "Di-ACC" && statusBaru !== "Ditolak") continue;
          const jenis =
            domain === "lupa-sandi" ? "lupa kata sandi" : "ubah kata sandi";
          await catat({
            kelompok: "keputusan",
            simbol: statusBaru === "Di-ACC" ? "✓" : "✕",
            aksi:
              statusBaru === "Di-ACC"
                ? `Menyetujui pengajuan ${jenis}`
                : `Menolak pengajuan ${jenis}`,
            baris: [
              ["Guru", teks(it.nama)],
              ["Email", teks(it.email)],
            ],
            ringkas: `${statusBaru === "Di-ACC" ? "ACC" : "Tolak"} ${jenis} ${teks(it.nama) || teks(it.email)}`,
            kunciGabung: `keputusan:${admin}`,
          });
        }
        break;
      }
      case "notifikasi": {
        for (const it of ditambah) {
          if (teks(it.peristiwa) !== "pengumuman") continue;
          const target = (it.target ?? {}) as Item;
          const targetTeks =
            teks(target.tipe) === "nama"
              ? teks(target.nama)
              : teks(target.peran) === "guru"
                ? "Semua Guru"
                : teks(target.peran);
          // Notifikasi uji ke diri sendiri bukan pengumuman.
          if (targetTeks && targetTeks === admin) continue;
          await catat({
            kelompok: "pengumuman",
            aksi: "Mengirim notifikasi khusus",
            baris: [
              ["Target", targetTeks],
              ["Judul", teks(it.judul)],
              ["Isi", teks(it.isi).slice(0, 200)],
            ],
            ringkas: `Pengumuman ke ${targetTeks}: ${teks(it.judul)}`,
          });
        }
        break;
      }
      default:
        break;
    }
  } catch {
    /* riwayat tidak pernah menggagalkan simpan data */
  }
}

async function catatUbahGuru(
  catat: (m: Omit<MasukanRiwayatAdmin, "admin">) => Promise<void>,
  sebelum: Item | undefined,
  it: Item,
  aktor: AktorRiwayat,
): Promise<void> {
  const labelField: [string, string][] = [
    ["nama", "Nama"],
    ["email", "Email"],
    ["nip", "NIP"],
    ["jenjang", "Jenjang"],
    ["mapel", "Mapel utama"],
    ["peranAkun", "Peran Akun"],
    ["tunjanganJabatan", "Tunjangan jabatan"],
    ["tautanGuru", "Tautan guru"],
  ];
  const berubah: string[] = [];
  if (sebelum) {
    for (const [kunci, label] of labelField) {
      if (!samaJson(sebelum[kunci] ?? "", it[kunci] ?? "")) berubah.push(label);
    }
    if (teks(sebelum.sandiAwal) !== teks(it.sandiAwal) && teks(it.sandiAwal)) {
      berubah.push("Sandi awal diatur (nilai tidak dicatat)");
    }
  }
  const aktifLama = sebelum ? sebelum.aktif !== false : true;
  const aktifBaru = it.aktif !== false;
  if (sebelum && aktifLama === aktifBaru && berubah.length === 0) return;
  await catat({
    kelompok: "data",
    aksi:
      sebelum && aktifLama && !aktifBaru
        ? "Menonaktifkan guru"
        : sebelum && !aktifLama && aktifBaru
          ? "Mengaktifkan guru"
          : sebelum
            ? "Mengubah data guru"
            : "Menambah data guru (edit)",
    baris: [
      ["Guru", teks(it.nama)],
      ["Email", teks(it.email)],
      ["Jenjang", teks(it.jenjang)],
      ["Perubahan", berubah.join(", ")],
    ],
    ringkas: `${sebelum && aktifLama && !aktifBaru ? "Nonaktifkan" : "Ubah data"} guru ${teks(it.nama)}${berubah.length ? ` (${berubah.join(", ")})` : ""}`,
    kunciGabung: `data-guru:${aktor.email}`,
  });
}

/**
 * Riwayat dari perubahan setelan generik. Hanya kunci yang dikenal
 * dan aman yang dicatat; nilai rahasia (kunci cron, TTD, logo data
 * URL, preferensi per akun) tidak pernah ditulis.
 */
export async function catatRiwayatSetelan(
  db: Client,
  kunci: string,
  lama: unknown,
  baru: unknown,
  aktor: AktorRiwayat,
): Promise<void> {
  if (!aktorAdmin(aktor) || samaJson(lama, baru)) return;
  const admin = aktor.nama || "Admin Sekolah";
  const catat = (m: Omit<MasukanRiwayatAdmin, "admin">) =>
    catatRiwayatAdmin(db, { ...m, admin });
  try {
    switch (kunci) {
      case "mode-gajian": {
        await catat({
          kelompok: "pengaturan",
          aksi: "Mengubah mode gajian",
          baris: [["Mode", baru === "bulan" ? "Per Bulan" : "Per 2 Minggu"]],
          ringkas: `Mode gajian: ${baru === "bulan" ? "Per Bulan" : "Per 2 Minggu"}`,
        });
        break;
      }
      case "jangkar-gajian": {
        await catat({
          kelompok: "pengaturan",
          aksi: "Mengubah awal periode gajian pertama",
          baris: [["Mulai", labelTanggalRiwayat(teks(baru))]],
          ringkas: `Jangkar gajian: ${labelTanggalRiwayat(teks(baru))}`,
        });
        break;
      }
      case "pengaturan-honor": {
        const a = (lama ?? {}) as Item;
        const b = (baru ?? {}) as Item;
        const baris: [string, string][] = [];
        if (Number(a.tarifJp) !== Number(b.tarifJp)) {
          baris.push(["Tarif JP", `${rupiahRiwayat(a.tarifJp)} → ${rupiahRiwayat(b.tarifJp)}`]);
        }
        if (Number(a.menitPerJp) !== Number(b.menitPerJp)) {
          baris.push(["Menit per JP", `${Number(a.menitPerJp) || "-"} → ${Number(b.menitPerJp) || "-"} menit`]);
        }
        if (Number(a.toleransiMenit) !== Number(b.toleransiMenit)) {
          baris.push(["Toleransi", `${Number(a.toleransiMenit) || 0} → ${Number(b.toleransiMenit) || 0} menit`]);
        }
        if (baris.length) {
          await catat({
            kelompok: "keuangan",
            aksi: "Mengubah pengaturan honor",
            baris,
            ringkas: baris.map(([k, v]) => `${k} ${v}`).join("; "),
          });
        }
        break;
      }
      case "mode-piket": {
        await catat({
          kelompok: "pengaturan",
          aksi: "Mengubah mode guru piket",
          baris: [["Mode", baru === "ditunjuk" ? "Ditunjuk Guru yang Absen" : "Bebas"]],
          ringkas: `Mode piket: ${baru === "ditunjuk" ? "Ditunjuk" : "Bebas"}`,
        });
        break;
      }
      case "logo-sekolah": {
        await catat({
          kelompok: "pengaturan",
          aksi: baru ? "Mengganti logo sekolah" : "Menghapus logo sekolah",
          baris: [["Logo", baru ? "Logo baru terpasang" : "Kembali ke lambang bawaan"]],
          ringkas: baru ? "Logo sekolah diganti" : "Logo sekolah dihapus",
        });
        break;
      }
      case "notif-jenis-global": {
        const a = (lama ?? {}) as Record<string, unknown>;
        const b = (baru ?? {}) as Record<string, unknown>;
        const perubahan: string[] = [];
        for (const d of DAFTAR_PERISTIWA_NOTIF) {
          const lamaOn = a[d.kunci] !== false;
          const baruOn = b[d.kunci] !== false;
          if (lamaOn !== baruOn) {
            perubahan.push(`${d.label}: ${baruOn ? "ON" : "OFF"}`);
          }
        }
        if (perubahan.length) {
          await catat({
            kelompok: "pengaturan",
            aksi: "Mengubah saklar notifikasi global",
            baris: [["Perubahan", perubahan.join(", ")]],
            ringkas: `Saklar notifikasi: ${perubahan.join(", ")}`,
          });
        }
        break;
      }
      case "notif-setelan": {
        await catat({
          kelompok: "pengaturan",
          aksi: "Mengubah setelan notifikasi",
          baris: [["Setelan", "Saklar kategori notifikasi diperbarui"]],
          ringkas: "Setelan notifikasi diperbarui",
        });
        break;
      }
      case "kunci-cron": {
        await catat({
          kelompok: "keamanan",
          simbol: "[!]",
          aksi: baru ? "Membuat ulang kunci cron eksternal" : "Menghapus kunci cron eksternal",
          baris: [["Kunci Cron", baru ? "Kunci baru dibuat (nilai tidak dicatat)" : "Dihapus"]],
          ringkas: baru ? "Kunci cron dibuat ulang" : "Kunci cron dihapus",
        });
        break;
      }
      case "ttd-admin":
      case "ttd-admin-nama": {
        await catat({
          kelompok: "pengaturan",
          aksi: "Memperbarui tanda tangan Admin Sekolah",
          baris: [["Tanda Tangan", "Diperbarui (gambar tidak dicatat)"]],
          ringkas: "Tanda tangan admin diperbarui",
        });
        break;
      }
      case "kalender-rekap": {
        await catat({
          kelompok: "pengaturan",
          aksi: "Mengubah kalender rekap",
          baris: [["Kalender", "Pengaturan kalender rekap diperbarui"]],
          ringkas: "Kalender rekap diperbarui",
        });
        break;
      }
      default:
        break;
    }
  } catch {
    /* abaikan */
  }
}
