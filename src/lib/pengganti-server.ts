/* Sisi server Guru Pengganti: konteks ketersediaan dari Turso +
   notifikasi penunjukan yang DIBUAT SERVER (sesi guru tidak boleh
   membuat notifikasi ke guru lain lewat domain notifikasi —
   kebijakan gabungNotifikasi menolaknya; penunjukan sah karena
   server sendiri yang memvalidasi ketersediaan pengganti). */

import type { Client } from "@libsql/client";
import { DEFINISI_DOMAIN, bacaDomain, gantiDomain } from "./data-server";
import { kirimPushNotifikasiBaru } from "./fcm-server";
import type { ItemNotif, PeristiwaNotif } from "./notifikasi-inti";
import { naikkanVersiDomain } from "./versi-domain-server";
import { bacaSetelanServer } from "./setelan-server";
import type { ModePiket } from "./mode-piket";
import {
  normalisasiPetaPengganti,
  slugPengganti,
  targetDariSesiIzin,
  type EntriJadwalLike,
  type GuruKandidatPengganti,
  type IzinLike,
  type KonteksPengganti,
  type SesiTargetPengganti,
} from "./pengganti-inti";

type Item = Record<string, unknown>;

function teks(v: unknown): string {
  return typeof v === "string" ? v : "";
}

async function baca(db: Client, domain: string): Promise<Item[]> {
  const def = DEFINISI_DOMAIN[domain];
  if (!def) return [];
  return (await bacaDomain(db, def)) as Item[];
}

export interface KeadaanPenggantiServer {
  kandidat: GuruKandidatPengganti[];
  konteks: KonteksPengganti;
  izinLama: Item[];
  modePiket: ModePiket;
}

/** Muat kandidat + konteks ketersediaan dari isi server terkini. */
export async function muatKeadaanPenggantiServer(
  db: Client,
): Promise<KeadaanPenggantiServer> {
  const [jadwal, izin, klaim, sesi, guru, guruEdit, guruHapus, mapelGuru, modeMentah] =
    await Promise.all([
      baca(db, "jadwal"),
      baca(db, "izin"),
      baca(db, "piket-klaim"),
      baca(db, "sesi"),
      baca(db, "guru"),
      baca(db, "guru-edit"),
      baca(db, "guru-hapus"),
      baca(db, "mapel-guru"),
      bacaSetelanServer(db, "mode-piket").catch(() => null),
    ]);
  const jadwalLike = jadwal as unknown as EntriJadwalLike[];
  const terhapus = new Set(guruHapus.map((it) => teks(it.id)));
  const editPeta = new Map(guruEdit.map((it) => [teks(it.id), it]));
  const penugasanPeta = new Map<string, { jenjang: string; mapel: string }[]>();
  for (const it of mapelGuru) {
    if (Array.isArray(it.penugasan)) {
      penugasanPeta.set(
        teks(it.id),
        (it.penugasan as Item[])
          .filter((p) => p && typeof p === "object")
          .map((p) => ({ jenjang: teks(p.jenjang), mapel: teks(p.mapel) }))
          .filter((p) => p.jenjang && p.mapel),
      );
    }
  }
  const kandidat: GuruKandidatPengganti[] = [];
  const terlihat = new Set<string>();
  for (const mentah of guru) {
    const it = editPeta.get(teks(mentah.id)) ?? mentah;
    if (terhapus.has(teks(it.id))) continue;
    const nama = teks(it.nama);
    const slug = slugPengganti(nama);
    if (!nama || !slug || terlihat.has(slug)) continue;
    terlihat.add(slug);
    let penugasan = penugasanPeta.get(teks(it.id)) ?? [];
    if (penugasan.length === 0 && teks(it.mapel)) {
      const jenjang = teks(it.jenjang);
      if (jenjang === "SMP" || jenjang === "SMP/SMA") {
        penugasan.push({ jenjang: "SMP", mapel: teks(it.mapel) });
      }
      if (jenjang === "SMA" || jenjang === "SMP/SMA") {
        penugasan.push({ jenjang: "SMA", mapel: teks(it.mapel) });
      }
    }
    kandidat.push({
      id: teks(it.id),
      nama,
      slug,
      aktif: it.aktif !== false,
      penugasan,
    });
  }
  for (const e of jadwalLike) {
    if (!e.guruSlug || terlihat.has(e.guruSlug)) continue;
    terlihat.add(e.guruSlug);
    kandidat.push({
      nama: e.guruNama ?? e.guruSlug,
      slug: e.guruSlug,
      aktif: true,
      penugasan: jadwalLike
        .filter((x) => x.guruSlug === e.guruSlug)
        .map((x) => ({ jenjang: x.jenjang, mapel: x.mapel })),
    });
  }
  return {
    kandidat,
    modePiket: modeMentah === "ditunjuk" ? "ditunjuk" : "bebas",
    izinLama: izin,
    konteks: {
      jadwal: jadwalLike,
      izin: izin as unknown as IzinLike[],
      klaim: klaim.map((it) => teks(it.id)).filter(Boolean),
      sesi: sesi as KonteksPengganti["sesi"],
    },
  };
}

/* ---------- Notifikasi perubahan penunjukan ---------- */

type Peristiwa = "ditunjuk" | "disetujui" | "dibatalkan" | "ditolak-pengganti";

function teksSesi(izin: Item, target: SesiTargetPengganti | null): string {
  if (!target) return teks(izin.mulai);
  return `${target.mapel} kelas ${target.kelas}, ${teks(izin.mulai)} pukul ${target.jamMulai}–${target.jamSelesai}`;
}

function peristiwaDariKunci(
  kunciEntitas: string,
  saluran: "guru" | "admin",
): PeristiwaNotif {
  if (kunciEntitas.startsWith("pengganti-manual:")) return "pengganti-manual";
  if (kunciEntitas.startsWith("pengganti-bentrok:")) return "pengganti-bentrok";
  if (kunciEntitas.startsWith("pengganti-admin:")) return "pengganti-menolak-admin";
  if (kunciEntitas.startsWith("mode-piket-bebas:")) return "mode-piket-bebas";
  if (kunciEntitas.startsWith("mode-piket-")) return "mode-piket-berubah";
  if (kunciEntitas.includes(":ditunjuk")) return "pengganti-ditunjuk";
  if (kunciEntitas.includes(":disetujui")) return "pengganti-disetujui";
  if (kunciEntitas.includes(":dibatalkan")) return "pengganti-dibatalkan";
  if (kunciEntitas.includes(":ditolak")) {
    return saluran === "admin"
      ? "pengganti-menolak-admin"
      : "pengganti-menolak-guru";
  }
  return saluran === "admin" ? "pengganti-manual" : "pengganti-ditunjuk";
}

function buatNotif(
  target: ItemNotif["target"],
  saluran: "guru" | "admin",
  judul: string,
  isi: string,
  kunciEntitas: string,
): ItemNotif {
  return {
    id: `notif-pengganti-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    target,
    jenis: "izin",
    judul,
    isi,
    pada: new Date().toISOString(),
    dibacaOleh: [],
    saluran,
    kategori: "izin",
    peristiwa: peristiwaDariKunci(kunciEntitas, saluran),
    tautan: saluran === "admin" ? "/admin/pengajuan" : "/beranda",
    kunciEntitas,
  };
}

/**
 * Bandingkan daftar izin lama vs baru sesudah tulisan berhasil dan
 * buat notifikasi penunjukan yang memang berubah:
 * - penunjukan baru -> guru pengganti (menunggu/kepastian);
 * - izin Di-ACC -> kepastian; Ditolak/dibatalkan -> pembatalan;
 * - pengganti menolak -> guru izin + Admin Sekolah;
 * - admin mengganti pengganti -> yang baru ditunjuk, yang lama batal.
 * Notifikasi ditulis ke domain notifikasi + push FCM (menghormati
 * saklar kategori lewat pengirim yang sudah live). Tidak pernah
 * melempar: kegagalan notifikasi tidak menggagalkan simpan izin.
 */
export async function notifikasiPerubahanPengganti(
  db: Client,
  izinLama: Item[],
  izinBaru: Item[],
  jadwal: EntriJadwalLike[],
  modePiket: ModePiket = "bebas",
): Promise<void> {
  // Mode Bebas: tidak ada logika penunjukan — penunjukan lama
  // tidak lagi mengikat dan tidak menimbulkan notifikasi.
  if (modePiket !== "ditunjuk") return;
  try {
    const lamaPeta = new Map(izinLama.map((it) => [teks(it.id), it]));
    const baruPeta = new Map(izinBaru.map((it) => [teks(it.id), it]));
    const notif: ItemNotif[] = [];
    const terkirim = new Set<string>();
    const tambah = (
      peristiwa: Peristiwa,
      izin: Item,
      sesiId: string,
      penggantiNama: string,
      penggantiSlug: string,
    ) => {
      const kunci = `${teks(izin.id)}|${sesiId}|${penggantiSlug}|${peristiwa}`;
      if (terkirim.has(kunci)) return;
      terkirim.add(kunci);
      const target = targetDariSesiIzin(
        izin as unknown as IzinLike,
        sesiId,
        jadwal,
      );
      const sesi = teksSesi(izin, target);
      if (peristiwa === "ditunjuk") {
        notif.push(
          buatNotif(
            { tipe: "nama", nama: penggantiNama },
            "guru",
            "Ditunjuk Guru Pengganti",
            `Kamu ditunjuk menggantikan ${teks(izin.guru)} — ${sesi} (menunggu persetujuan Admin Sekolah).`,
            `pengganti:${teks(izin.id)}:${sesiId}:ditunjuk`,
          ),
        );
      } else if (peristiwa === "disetujui") {
        notif.push(
          buatNotif(
            { tipe: "nama", nama: penggantiNama },
            "guru",
            "Penunjukan Pengganti Disetujui",
            `Izin ${teks(izin.guru)} telah disetujui Admin Sekolah. Kamu menggantikan ${sesi}; sesi ini ter-reservasi untukmu.`,
            `pengganti:${teks(izin.id)}:${sesiId}:disetujui`,
          ),
        );
      } else if (peristiwa === "dibatalkan") {
        notif.push(
          buatNotif(
            { tipe: "nama", nama: penggantiNama },
            "guru",
            "Penunjukan Pengganti Dibatalkan",
            `Penunjukanmu menggantikan ${teks(izin.guru)} — ${sesi} — dibatalkan. Kamu tidak perlu menggantikan sesi itu.`,
            `pengganti:${teks(izin.id)}:${sesiId}:dibatalkan:${Date.now()}`,
          ),
        );
      } else {
        const isi = `${penggantiNama} menolak ditunjuk menggantikan ${teks(izin.guru)} — ${sesi}. Sesi belum punya guru pengganti; Admin Sekolah dapat menunjuk pengganti lain dari halaman Pengajuan.`;
        notif.push(
          buatNotif(
            { tipe: "nama", nama: teks(izin.guru) },
            "guru",
            "Guru Pengganti Menolak",
            isi,
            `pengganti:${teks(izin.id)}:${sesiId}:ditolak:${Date.now()}`,
          ),
          buatNotif(
            { tipe: "peran", peran: "admin" },
            "admin",
            modePiket === "ditunjuk"
              ? "Mendesak: Guru Pengganti Menolak"
              : "Guru Pengganti Menolak",
            modePiket === "ditunjuk"
              ? `${isi} Mode Ditunjuk aktif: sesi tak bertuan, mohon tunjuk pengganti dari halaman Pengajuan.`
              : isi,
            `pengganti-admin:${teks(izin.id)}:${sesiId}:ditolak:${Date.now()}`,
          ),
        );
      }
    };

    for (const baru of izinBaru) {
      const lama = lamaPeta.get(teks(baru.id));
      const petaBaru = normalisasiPetaPengganti(baru.pengganti);
      const petaLama = lama ? normalisasiPetaPengganti(lama.pengganti) : {};
      const statusBaru = teks(baru.status);
      const statusLama = lama ? teks(lama.status) : "";
      for (const [sesiId, p] of Object.entries(petaBaru)) {
        const sebelum = petaLama[sesiId];
        if (p.status === "ditolak") {
          if (sebelum?.status === "ditunjuk" && sebelum.slug === p.slug) {
            tambah("ditolak-pengganti", baru, sesiId, p.nama, p.slug);
          }
          continue;
        }
        const baruDitunjuk =
          !sebelum || sebelum.status !== "ditunjuk" || sebelum.slug !== p.slug;
        if (sebelum?.status === "ditunjuk" && sebelum.slug !== p.slug) {
          tambah("dibatalkan", baru, sesiId, sebelum.nama, sebelum.slug);
        }
        if (statusBaru === "Di-ACC" && statusLama !== "Di-ACC") {
          tambah("disetujui", baru, sesiId, p.nama, p.slug);
        } else if (statusBaru === "Ditolak" && statusLama !== "Ditolak") {
          tambah("dibatalkan", baru, sesiId, p.nama, p.slug);
        } else if (baruDitunjuk && statusBaru !== "Ditolak") {
          tambah(
            statusBaru === "Di-ACC" ? "disetujui" : "ditunjuk",
            baru,
            sesiId,
            p.nama,
            p.slug,
          );
        }
      }
      // Penunjukan yang dihapus admin dari peta.
      for (const [sesiId, sebelum] of Object.entries(petaLama)) {
        if (sebelum.status === "ditunjuk" && !petaBaru[sesiId]) {
          tambah("dibatalkan", baru, sesiId, sebelum.nama, sebelum.slug);
        }
      }
    }
    // Mode Ditunjuk: sesi izin tanpa pengganti tertunjuk perlu
    // penunjukan manual Admin Sekolah (tidak ada guru kosong saat
    // pengajuan, atau pengganti menolak). Beri tahu admin sekali
    // per keadaan baru (pengajuan baru / baru disetujui / baru
    // kehilangan pengganti).
    if (modePiket === "ditunjuk") {
      for (const baru of izinBaru) {
        if (teks(baru.status) === "Ditolak") continue;
        const lama = lamaPeta.get(teks(baru.id));
        const petaBaru = normalisasiPetaPengganti(baru.pengganti);
        const petaLama = lama ? normalisasiPetaPengganti(lama.pengganti) : {};
        for (const sesiId of Array.isArray(baru.sesiIds)
          ? (baru.sesiIds as string[])
          : []) {
          if (petaBaru[sesiId]?.status === "ditunjuk") continue;
          const sebelumnyaDitunjuk = petaLama[sesiId]?.status === "ditunjuk";
          const baruMasuk = !lama;
          const baruDiAcc =
            teks(baru.status) === "Di-ACC" && teks(lama?.status) !== "Di-ACC";
          if (!baruMasuk && !baruDiAcc && !sebelumnyaDitunjuk) continue;
          const target = targetDariSesiIzin(
            baru as unknown as IzinLike,
            sesiId,
            jadwal,
          );
          notif.push(
            buatNotif(
              { tipe: "peran", peran: "admin" },
              "admin",
              "Perlu Penunjukan Manual Guru Pengganti",
              `Sesi ${teksSesi(baru, target)} milik ${teks(baru.guru)} belum punya guru pengganti. Mode Ditunjuk aktif: mohon tunjuk pengganti dari halaman Pengajuan.`,
              `pengganti-manual:${teks(baru.id)}:${sesiId}:${Date.now()}`,
            ),
          );
        }
      }
    }
    // Pengajuan dibatalkan/dihapus: penunjukan aktif ikut batal.
    for (const lama of izinLama) {
      if (baruPeta.has(teks(lama.id))) continue;
      for (const [sesiId, p] of Object.entries(
        normalisasiPetaPengganti(lama.pengganti),
      )) {
        if (p.status === "ditunjuk") {
          tambah("dibatalkan", lama, sesiId, p.nama, p.slug);
        }
      }
    }

    if (notif.length === 0) return;
    const def = DEFINISI_DOMAIN["notifikasi"];
    if (!def) return;
    const lamaNotif = (await bacaDomain(db, def)) as ItemNotif[];
    const gabungan = [...notif, ...lamaNotif]
      .sort((a, b) => teks(b.pada).localeCompare(teks(a.pada)))
      .slice(0, 200);
    await gantiDomain(db, def, gabungan as unknown as Item[]);
    try {
      await naikkanVersiDomain(db, "notifikasi");
    } catch {
      /* abaikan */
    }
    await kirimPushNotifikasiBaru(db, notif);
  } catch {
    /* notifikasi gagal tidak menggagalkan simpan izin */
  }
}

/** Tulis + dorong notifikasi buatan server (peringatan bentrok
    pengganti saat mulai piket dsb.). Tidak pernah melempar. */
export async function kirimNotifikasiServer(
  db: Client,
  items: ItemNotif[],
): Promise<void> {
  try {
    if (items.length === 0) return;
    const def = DEFINISI_DOMAIN["notifikasi"];
    if (!def) return;
    const lamaNotif = (await bacaDomain(db, def)) as ItemNotif[];
    const gabungan = [...items, ...lamaNotif]
      .sort((a, b) => teks(b.pada).localeCompare(teks(a.pada)))
      .slice(0, 200);
    await gantiDomain(db, def, gabungan as unknown as Item[]);
    try {
      await naikkanVersiDomain(db, "notifikasi");
    } catch {
      /* abaikan */
    }
    await kirimPushNotifikasiBaru(db, items);
  } catch {
    /* abaikan */
  }
}

export function buatNotifPenggantiServer(
  target: ItemNotif["target"],
  saluran: "guru" | "admin",
  judul: string,
  isi: string,
  kunciEntitas: string,
): ItemNotif {
  return buatNotif(target, saluran, judul, isi, kunciEntitas);
}
