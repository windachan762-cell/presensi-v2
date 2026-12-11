/* Inti murni cron eksternal Presensi V2 — dipanggil tiap menit oleh
   cron-job.org lewat /api/cron/selesaikan-sesi?kunci=… (BUKAN cron
   Vercel). Tanpa akses DB/peramban: masukan data domain apa adanya +
   jam disuntik, keluaran data baru + hitungan tiap tugas. Semua
   tugas idempoten: jalan dua kali pada jam yang sama tidak
   menggandakan notifikasi maupun mengubah sesi lagi. */

import type { ItemNotif } from "./notifikasi-inti";

export type ItemCron = Record<string, unknown>;

export interface PengaturanHonorCron {
  tarifJp: number;
  menitPerJp: number;
  toleransiMenit: number;
}

export interface MasukanCron {
  /** Epoch ms sekarang (disuntik agar teruji). */
  sekarangMs: number;
  sesi: ItemCron[];
  izin: ItemCron[];
  banding: ItemCron[];
  pengajuanSandi: ItemCron[];
  lupaSandi: ItemCron[];
  notifikasi: ItemCron[];
  pengaturanHonor: PengaturanHonorCron;
}

export interface HasilCron {
  sesiBaru: ItemCron[];
  notifikasiBaru: ItemCron[];
  sesiBerubah: boolean;
  notifikasiBerubah: boolean;
  hitungan: {
    selesaiOtomatis: number;
    sesiMacet: number;
    pengingatAntrean: number;
    ringkasanPagi: number;
    notifikasiDibersihkan: number;
    antreanMenunggu: number;
    antreanLama: number;
  };
}

const teks = (v: unknown): string => (typeof v === "string" ? v : "");
const angka = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? v : 0;

function jamKeMenit(jam: string): number {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec(jam.trim());
  if (!m) return Number.NaN;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Epoch ms dari tanggal + jam dinding WIB ("HH.MM"). */
export function waktuWIBKeMsCron(tanggal: string, jam: string): number {
  const [y, mo, d] = tanggal.split("-").map(Number);
  const menit = jamKeMenit(jam);
  if ([y, mo, d].some((n) => Number.isNaN(n)) || Number.isNaN(menit)) {
    return Number.NaN;
  }
  return Date.UTC(y, mo - 1, d, 0, menit, 0) - 7 * 3600_000;
}

/** Tanggal + menit-hari menurut WIB untuk epoch ms. */
export function bagianWIB(ms: number): { tanggal: string; menit: number } {
  const d = new Date(ms + 7 * 3600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    tanggal: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    menit: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
}

function formatRp(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

/** Hasil beku JP PENUH untuk selesai-otomatis tepat jam rencana —
    bentuk & keterangan sama persis dengan hitungJpEfektif klien
    pada menitAktual = jpRencana × menitPerJp. */
function hasilBekuPenuh(jpRencana: number, p: PengaturanHonorCron) {
  const mpj = p.menitPerJp > 0 ? p.menitPerJp : 45;
  return {
    jpDibayar: jpRencana,
    jpHangus: 0,
    keterangan: `Dihitung ${jpRencana} JP dari ${jpRencana} JP × ${formatRp(p.tarifJp)} = ${formatRp(jpRencana * p.tarifJp)}`,
    toleransiEfektif: Math.min(p.toleransiMenit, Math.max(0, mpj - 1)),
    jpTuntas: jpRencana,
    bonusToleransi: false,
    kekuranganMenit: null,
    sisaMenit: 0,
    tarifJp: p.tarifJp,
  };
}

function waktuPengajuan(it: ItemCron): number {
  for (const kunci of ["diajukanPada", "pada", "dibuatPada"]) {
    const t = Date.parse(teks(it[kunci]));
    if (!Number.isNaN(t)) return t;
  }
  // Izin lama tanpa cap waktu: id "izin-<ts36>-xxxx" membawa epoch.
  const m = /^izin-([0-9a-z]+)-/.exec(teks(it.id));
  if (m) {
    const t = parseInt(m[1], 36);
    if (Number.isFinite(t) && t > 0) return t;
  }
  return Number.NaN;
}

const ENAM_JAM_MS = 6 * 3600_000;
const SEMBILAN_PULUH_HARI_MS = 90 * 24 * 3600_000;
/** Ringkasan pagi dikirim sekali mulai 06.30 WIB. */
export const MENIT_RINGKASAN_PAGI = 6 * 60 + 30;

export function jalankanCronInti(m: MasukanCron): HasilCron {
  const sekarangIso = new Date(m.sekarangMs).toISOString();
  const wib = bagianWIB(m.sekarangMs);
  const hitungan = {
    selesaiOtomatis: 0,
    sesiMacet: 0,
    pengingatAntrean: 0,
    ringkasanPagi: 0,
    notifikasiDibersihkan: 0,
    antreanMenunggu: 0,
    antreanLama: 0,
  };

  /* (1) Selesai-otomatis: sesi berlangsung yang jam selesai
     rencananya sudah lewat → "selesai-otomatis", JP penuh dibekukan
     (waktu selesai = jam terencana, bukan jam cron jalan). */
  const sesiBaru = m.sesi.map((s) => {
    if (teks(s.statusSesi) !== "berlangsung") return s;
    const akhir = waktuWIBKeMsCron(teks(s.tanggal), teks(s.jamSelesai));
    if (Number.isNaN(akhir) || m.sekarangMs < akhir) return s;
    hitungan.selesaiOtomatis += 1;
    const jpRencana = Math.max(0, Math.floor(angka(s.jpRencana)));
    const menitPerJp =
      angka(s.menitPerJp) > 0 ? angka(s.menitPerJp) : m.pengaturanHonor.menitPerJp;
    return {
      ...s,
      statusSesi: "selesai-otomatis",
      hasilBeku: hasilBekuPenuh(jpRencana, {
        ...m.pengaturanHonor,
        menitPerJp,
      }),
    };
  });
  const sesiBerubah = hitungan.selesaiOtomatis > 0;

  /* Notifikasi: bersih >90 hari dulu, lalu tambah yang baru dengan
     anti-duplikat kunciEntitas (termasuk yang sudah selesai). */
  let notifikasi = m.notifikasi.filter((n) => {
    const pada = Date.parse(teks(n.pada));
    if (!Number.isNaN(pada) && m.sekarangMs - pada > SEMBILAN_PULUH_HARI_MS) {
      hitungan.notifikasiDibersihkan += 1;
      return false;
    }
    return true;
  });
  const kunciAda = new Set(
    notifikasi.map((n) => teks(n.kunciEntitas)).filter(Boolean),
  );
  const tambahNotif = (item: ItemNotif): boolean => {
    if (item.kunciEntitas && kunciAda.has(item.kunciEntitas)) return false;
    if (item.kunciEntitas) kunciAda.add(item.kunciEntitas);
    notifikasi = [item as unknown as ItemCron, ...notifikasi];
    return true;
  };
  const notifAdmin = (
    jenis: ItemNotif["jenis"],
    judul: string,
    isi: string,
    tautan: string,
    kunciEntitas: string,
  ): ItemNotif => ({
    peristiwa: kunciEntitas.startsWith("sesi-macet:")
      ? "sesi-macet"
      : kunciEntitas.startsWith("pengingat-antrean:")
        ? "pengingat-antrean"
        : kunciEntitas.startsWith("ringkasan-antrean:")
          ? "ringkasan-pagi"
          : "sesi-tidak-selesai",
    id: `notif-cron-${kunciEntitas.replace(/[^a-z0-9]+/gi, "-")}`,
    target: { tipe: "peran", peran: "admin" },
    jenis,
    judul,
    isi,
    pada: sekarangIso,
    dibacaOleh: [],
    saluran: "admin",
    kategori:
      jenis === "presensi"
        ? "presensi"
        : jenis === "izin"
          ? "izin"
          : jenis === "banding"
            ? "banding"
            : jenis === "sandi" || jenis === "data"
              ? "sandi-data"
              : "umum",
    tautan,
    kunciEntitas,
  });

  /* (2) Sesi macet: masih "berlangsung" padahal jam selesai rencana
     lewat jauh (>2 jam — selesai-otomatis di atas seharusnya sudah
     menutupnya; ini jaring pengaman bila data jam rusak) ATAU sesi
     tidak-selesai ber-JP hangus yang belum pernah diberitahukan.
     Sekali per sesi. */
  for (const s of sesiBaru) {
    const id = teks(s.id);
    if (!id) continue;
    const akhir = waktuWIBKeMsCron(teks(s.tanggal), teks(s.jamSelesai));
    const macet =
      teks(s.statusSesi) === "berlangsung" &&
      !Number.isNaN(akhir) &&
      m.sekarangMs - akhir > 2 * 3600_000;
    const hb = s.hasilBeku as ItemCron | undefined;
    const hangus =
      teks(s.statusSesi) === "tidak-selesai" && angka(hb?.jpHangus) > 0;
    if (!macet && !hangus) continue;
    const dibuat = tambahNotif(
      notifAdmin(
        "presensi",
        macet
          ? `Sesi macet — ${teks(s.guruNama)}`
          : `Sesi tidak selesai — ${teks(s.guruNama)}`,
        macet
          ? `${teks(s.mapel)} · Kelas ${teks(s.kelas)} · ${teks(s.tanggal)} ${teks(s.jamMulai)}–${teks(s.jamSelesai)} WIB masih tercatat berlangsung melewati jam selesai rencana.`
          : `${teks(s.mapel)} · Kelas ${teks(s.kelas)} · ${angka(hb?.jpHangus)} JP hangus. Alasan: ${teks(s.alasanTidakSelesai) || "—"}`,
        "/admin/verifikasi",
        `sesi-macet:${id}`,
      ),
    );
    if (dibuat) hitungan.sesiMacet += 1;
  }

  /* Antrean persetujuan admin saat ini + yang sudah >6 jam. */
  const sesiMenunggu = sesiBaru.filter(
    (s) => teks(s.statusVerifikasi) === "menunggu",
  );
  const izinMenunggu = m.izin.filter((i) => teks(i.status) === "Menunggu");
  const sandiMenunggu = m.pengajuanSandi.filter(
    (p) => teks(p.status) === "" || teks(p.status) === "Menunggu",
  );
  const lupaMenunggu = m.lupaSandi.filter(
    (p) => teks(p.status) === "menunggu",
  );
  const bandingMenunggu = m.banding.filter(
    (b) => teks(b.status) !== "selesai",
  );
  const antrean: { label: string; jumlah: number; lama: number }[] = [
    {
      label: "presensi",
      jumlah: sesiMenunggu.length,
      lama: sesiMenunggu.filter((s) => {
        const t = waktuPengajuan(s);
        const cadangan = waktuWIBKeMsCron(teks(s.tanggal), teks(s.jamMulai));
        const waktu = Number.isNaN(t) ? cadangan : t;
        return !Number.isNaN(waktu) && m.sekarangMs - waktu > ENAM_JAM_MS;
      }).length,
    },
    {
      label: "izin",
      jumlah: izinMenunggu.length,
      lama: izinMenunggu.filter((i) => {
        const t = waktuPengajuan(i);
        return !Number.isNaN(t) && m.sekarangMs - t > ENAM_JAM_MS;
      }).length,
    },
    {
      label: "banding",
      jumlah: bandingMenunggu.length,
      lama: bandingMenunggu.filter((b) => {
        const t = waktuPengajuan(b);
        return !Number.isNaN(t) && m.sekarangMs - t > ENAM_JAM_MS;
      }).length,
    },
    {
      label: "kata sandi",
      jumlah: sandiMenunggu.length + lupaMenunggu.length,
      lama: [...sandiMenunggu, ...lupaMenunggu].filter((p) => {
        const t = waktuPengajuan(p);
        return !Number.isNaN(t) && m.sekarangMs - t > ENAM_JAM_MS;
      }).length,
    },
  ];
  hitungan.antreanMenunggu = antrean.reduce((s, a) => s + a.jumlah, 0);
  hitungan.antreanLama = antrean.reduce((s, a) => s + a.lama, 0);
  const rincian = (ambil: (a: (typeof antrean)[number]) => number) =>
    antrean
      .filter((a) => ambil(a) > 0)
      .map((a) => `${ambil(a)} ${a.label}`)
      .join(", ");

  /* (3) Pengingat antrean >6 jam: satu ringkasan per hari WIB. */
  if (hitungan.antreanLama > 0) {
    const dibuat = tambahNotif(
      notifAdmin(
        "umum",
        "Antrean persetujuan menunggu lebih dari 6 jam",
        `${rincian((a) => a.lama)} masih menunggu keputusan Admin Sekolah. Ketuk untuk membuka antrean.`,
        "/admin",
        `pengingat-antrean:${wib.tanggal}`,
      ),
    );
    if (dibuat) hitungan.pengingatAntrean = 1;
  }

  /* (4) Ringkasan pagi: sekali per tanggal WIB mulai 06.30 WIB,
     hanya bila memang ada antrean. */
  if (wib.menit >= MENIT_RINGKASAN_PAGI && hitungan.antreanMenunggu > 0) {
    const dibuat = tambahNotif(
      notifAdmin(
        "umum",
        "Ringkasan antrean pagi",
        `Pagi ini ada ${hitungan.antreanMenunggu} antrean menunggu keputusan: ${rincian((a) => a.jumlah)}.`,
        "/admin",
        `ringkasan-antrean:${wib.tanggal}`,
      ),
    );
    if (dibuat) hitungan.ringkasanPagi = 1;
  }

  const notifikasiBaru = notifikasi
    .slice()
    .sort((a, b) => teks(b.pada).localeCompare(teks(a.pada)))
    .slice(0, 200);

  return {
    sesiBaru,
    notifikasiBaru,
    sesiBerubah,
    notifikasiBerubah:
      hitungan.sesiMacet > 0 ||
      hitungan.pengingatAntrean > 0 ||
      hitungan.ringkasanPagi > 0 ||
      hitungan.notifikasiDibersihkan > 0,
    hitungan,
  };
}
