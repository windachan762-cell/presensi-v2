"use client";
import { namaTampil } from "../../lib/nama-gelar";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  penggantiLogin,
  bacaKlaim,
  daftarGuruPiket,
  kunciSesi,
  simpanKlaim,
  simpanKlaimTunggu,
  simpanTerakhir,
  type GuruPiket,
} from "../../lib/piket";
import { EVT_DATA_DIKOSONGKAN } from "../../lib/data-dikosongkan";
import {
  bacaJadwalGuru,
  jamSelesaiDari,
  slugGuru,
  urutkanJadwal,
  type EntriJadwalGuru,
} from "../../lib/jadwal-guru";
import { sekarangWIB } from "../../lib/sesi";
import { NAMA_BULAN } from "../../lib/periode";
import {
  bacaDaftarIzin,
  kunciKlaimIzin,
  parseTanggalId,
  sesiById,
  teksJadwalIzin,
  type PengajuanIzin,
  type SesiIzin,
} from "../../lib/izin";
import {
  bacaSesi,
  sesiBerlangsung,
  tambahSesiTunggu,
  type LokasiPresensi,
  type SesiPresensi,
} from "../../lib/sesi";
import KartuLokasi from "../../components/KartuLokasi";
import { bacaModePiket, EVENT_MODE_PIKET, type ModePiket } from "../../lib/mode-piket";
import { normalisasiPetaPengganti } from "../../lib/pengganti-inti";
import { EVENT_SINKRON_SERVER } from "../../lib/sinkron-server";
import AvatarAkun from "../../components/AvatarAkun";
import AvatarGuru from "../../components/AvatarGuru";
import { useProfilAkun } from "../../lib/profil-akun";
import { kirimNotif } from "../../lib/notifikasi";
import { mintaPopupHasil } from "../../lib/popup-hasil";
import {
  bacaPengaturanHonor,
  hitungJpEfektif,
} from "../../lib/pengaturan-honor";
import {
  formatTanggalInput,
  liburBerjalanHariIni,
  type PeriodeLibur,
} from "../../lib/admin-lain";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width={20} height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 11v5" />
      <circle cx="12" cy="7.8" r="0.4" fill="currentColor" strokeWidth="2.4" />
    </svg>
  );
}

function BulbIcon() {
  return (
    <svg width={20} height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.5 18.5h5" />
      <path d="M10.5 21h3" />
      <path d="M12 3.5a6 6 0 0 1 3.5 10.9c-.7.5-1 1-1 1.9h-5c0-.9-.3-1.4-1-1.9A6 6 0 0 1 12 3.5Z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={24} height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2" />
      <path d="M3.6 9.8h16.8" />
      <path d="M8 2.8V6M16 2.8V6" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width={22} height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width={20} height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width={16} height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12.6 4.4 4.4L19 7.4" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width={23} height={23}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 3 10.2 13.8" />
      <path d="M21 3 14.4 21l-4.2-7.2L3 9.6 21 3Z" />
    </svg>
  );
}

function MengajarIcon() {
  return (
    <svg width={22} height={22}
      className="p-switch-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="13.5" height="10" rx="1.6" />
      <path d="M6.5 8h6M6.5 11h4" />
      <circle cx="19" cy="9.5" r="2.1" />
      <path d="M15.9 20c.5-2 1.6-3 3.1-3s2.6 1 3.1 3" />
      <path d="M9.7 14v3.2" />
    </svg>
  );
}

function IdCardIcon({ className = "p-switch-icon" }: { className?: string }) {
  return (
    <svg width={22} height={22}
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.6" y="4.6" width="18.8" height="14.8" rx="2" />
      <circle cx="8.6" cy="10.4" r="2" />
      <path d="M5.2 16.8c.6-1.9 1.8-2.8 3.4-2.8s2.8.9 3.4 2.8" />
      <path d="M15.4 9.4h3.4M15.4 12.8h3.4" />
    </svg>
  );
}

/* ---------- Bantu bentuk record sesi ---------- */

/* "Senin, 12 Mei 2026" -> "2026-05-12" ("" bila tak dikenal). */
function labelKeYmd(label: string): string {
  const d = parseTanggalId(label);
  if (!d) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/* "07.15 – 08.45 WIB" / "07:30 – 09:00" -> { mulai, selesai } format titik. */
function pisahJam(jam: string): { mulai: string; selesai: string } {
  const bersih = jam.replace(/WIB/g, "").replace(/:/g, ".").trim();
  const [a, b] = bersih.split("–").map((x) => x.trim());
  return { mulai: a ?? "", selesai: b ?? "" };
}

/** "HH.MM" -> total menit sejak tengah malam. */
function jamKeMenit(jam: string): number {
  const [j = "0", m = "0"] = jam.split(".");
  return Number(j) * 60 + Number(m);
}

/* "2 JP" -> 2; "JP 1–2" -> 2 (rentang inklusif). */
function jumlahJp(teks: string): number {
  const angka = (teks.match(/\d+/g) ?? []).map(Number);
  if (angka.length === 0) return 0;
  if (/^JP/i.test(teks.trim()) && angka.length >= 2) {
    return Math.max(0, angka[1] - angka[0] + 1);
  }
  return angka[0];
}

/* ---------- Tanggal hari ini (WIB) — piket hanya untuk hari ini ---------- */

const NAMA_HARI_DARI_GETDAY = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

/** Nama hari dari tanggal "yyyy-mm-dd" (komponen lokal, anti geser zona). */
function namaHariDariYmd(ymd: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!cocok) return "";
  const d = new Date(Number(cocok[1]), Number(cocok[2]) - 1, Number(cocok[3]));
  if (Number.isNaN(d.getTime())) return "";
  return NAMA_HARI_DARI_GETDAY[d.getDay()] ?? "";
}

/** "2026-12-08" -> "Selasa, 8 Desember 2026". */
function labelTanggalDariYmd(ymd: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!cocok) return ymd;
  return `${namaHariDariYmd(ymd)}, ${Number(cocok[3])} ${
    NAMA_BULAN[Number(cocok[2]) - 1]
  } ${cocok[1]}`;
}

/* ---------- Halaman ---------- */

export default function PiketPage() {
  const router = useRouter();
  const profil = useProfilAkun();
  /* Guru pengganti pada semua record piket = akun yang sedang login. */
  const PENGGANTI = penggantiLogin();
  /* Tanggal piket TERKUNCI hari ini (WIB berjalan), sama seperti form
     presensi mengajar — tidak bisa melompat ke tanggal lain. */
  const [tanggalYmd, setTanggalYmd] = useState("");
  /* Seluruh entri Setting Jadwal Guru (sumber sesi yang digantikan). */
  const [entriSemua, setEntriSemua] = useState<EntriJadwalGuru[]>([]);
  /* Daftar guru yang bisa digantikan — dibangun dari dataset Data
     Guru admin + nama unik Setting Jadwal Guru (bukan nama statis).
     null = belum selesai dibaca dari perangkat ini; [] = selesai
     dibaca dan memang kosong (mis. sesudah Reset Total) — keadaan
     kosong yang jujur, BUKAN guru contoh statis. */
  const [daftarGuru, setDaftarGuru] = useState<GuruPiket[] | null>(null);
  const [guruId, setGuruId] = useState("");
  /* Menit WIB sekarang — pengaman jam lewat sesi piket. */
  const [menitSekarang, setMenitSekarang] = useState<number | null>(null);
  /* Sesi nyata hari ini — untuk menyembunyikan sesi yang guru aslinya
     sudah presensi sendiri. */
  const [sesiHariIni, setSesiHariIni] = useState<SesiPresensi[]>([]);
  /* Modal penjelasan piket (tombol Info). */
  const [infoTerbuka, setInfoTerbuka] = useState(false);
  const [guruTerbuka, setGuruTerbuka] = useState(false);
  const [cariGuru, setCariGuru] = useState("");
  const [pilihanJadwalId, setPilihanJadwalId] = useState<string | null>(null);
  const [alasan, setAlasan] = useState("");
  const [error, setErrorMentah] = useState("");
  /* Galat proses piket juga tampil sebagai popup hasil beserta
     penyebabnya (permintaan user); membersihkan galat tidak popup. */
  function setError(teks: string) {
    setErrorMentah(teks);
    if (teks) {
      mintaPopupHasil({
        sukses: false,
        judul: "Piket Gagal Dikirim",
        pesan: teks,
      });
    }
  }
  const [klaimSaya, setKlaimSaya] = useState<string[]>([]);
  const [daftarIzin, setDaftarIzin] = useState<PengajuanIzin[]>([]);
  const [modePiket, setModePiket] = useState<ModePiket>("bebas");
  const [mengirim, setMengirim] = useState(false);
  const [pilihanIzinId, setPilihanIzinId] = useState<string | null>(null);
  const [liburAktif, setLiburAktif] = useState<PeriodeLibur | null>(null);
  /* Titik lokasi realtime terbaru dari KartuLokasi; null bila izin
     ditolak / perangkat tidak mendukung (piket tetap terkirim). */
  const lokasiRef = useRef<LokasiPresensi | null>(null);

  /* Klaim + pengajuan izin tersimpan di perangkat ini dibaca setelah
     halaman tampil, bersama tanggal hari ini (WIB) dan Setting Jadwal
     Guru. Selama periode libur yang diatur Admin Sekolah, presensi
     piket baru tidak dapat dikirim. */
  useEffect(() => {
    setKlaimSaya(bacaKlaim());
    setDaftarIzin(bacaDaftarIzin());
    setModePiket(bacaModePiket());
    const dengarSinkron = () => {
      setDaftarIzin(bacaDaftarIzin());
      setModePiket(bacaModePiket());
      setKlaimSaya(bacaKlaim());
      setSesiHariIni(bacaSesi());
    };
    window.addEventListener(EVENT_SINKRON_SERVER, dengarSinkron);
    window.addEventListener(EVENT_MODE_PIKET, dengarSinkron);
    setLiburAktif(liburBerjalanHariIni());
    setTanggalYmd(sekarangWIB().tanggal);
    /* Jadwal + daftar guru dibaca lewat satu penyegar agar penanda
       Reset Total yang tiba belakangan (sinkron server oleh
       PenjagaSesi) ikut menyegarkan halaman ini — pola yang sama
       dengan halaman Verifikasi: data contoh tidak boleh muncul
       lagi begitu penanda aktif. guruId diselaraskan ke guru
       pertama agar kunci klaim selalu memakai guru yang tampil. */
    const muatDataGuru = () => {
      setEntriSemua(bacaJadwalGuru());
      // Guru tidak bisa menggantikan dirinya sendiri.
      const daftar = daftarGuruPiket().filter(
        (g) => slugGuru(g.nama) !== slugGuru(PENGGANTI.nama),
      );
      setDaftarGuru(daftar);
      setGuruId((lama) =>
        daftar.some((g) => g.id === lama) ? lama : (daftar[0]?.id ?? "")
      );
    };
    muatDataGuru();
    window.addEventListener(EVT_DATA_DIKOSONGKAN, muatDataGuru);
    setSesiHariIni(bacaSesi());
    /* Jam WIB berjalan: nilai awal + evaluasi ulang tiap 30 detik
       agar sesi yang baru lewat jam selesainya langsung terkunci. */
    const segarkan = () => setMenitSekarang(sekarangWIB().menit);
    segarkan();
    const id = window.setInterval(segarkan, 30_000);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(EVT_DATA_DIKOSONGKAN, muatDataGuru);
      window.removeEventListener(EVENT_SINKRON_SERVER, dengarSinkron);
      window.removeEventListener(EVENT_MODE_PIKET, dengarSinkron);
    };
  }, []);

  /* Modal Info Piket: tutup dengan tombol Escape (audit R9,
     pola yang sama dengan DetailSesiModal). */
  useEffect(() => {
    if (!infoTerbuka) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInfoTerbuka(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [infoTerbuka]);

  /* Deep link dari kartu Ditunjuk Menggantikan: ?izin=<id>&sesi=<id>
     memilih guru + sesi izin tertunjuk secara otomatis. */
  useEffect(() => {
    if (!daftarGuru || daftarIzin.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const izinId = params.get("izin");
    const sesiId = params.get("sesi");
    if (!izinId) return;
    const iz = daftarIzin.find((x) => x.id === izinId);
    if (!iz) return;
    const g = daftarGuru.find(
      (x) => slugGuru(x.nama) === slugGuru(iz.guru),
    );
    if (g) setGuruId(g.id);
    if (sesiId) setPilihanIzinId(sesiId);
  }, [daftarGuru, daftarIzin]);

  const namaHariIni = namaHariDariYmd(tanggalYmd);
  const labelTanggal = labelTanggalDariYmd(tanggalYmd);

  /* Guru terpilih efektif; null bila daftar belum terbaca atau
     memang kosong (tidak ada guru yang bisa digantikan). */
  const guru = useMemo(
    () => daftarGuru?.find((g) => g.id === guruId) ?? daftarGuru?.[0] ?? null,
    [daftarGuru, guruId]
  );

  /* Kotak cari guru yang digantikan (ala repo: ketik nama/mapel). */
  const guruTampil = useMemo(() => {
    const sumber = daftarGuru ?? [];
    const q = cariGuru.trim().toLowerCase();
    if (!q) return sumber;
    return sumber.filter(
      (g) =>
        g.nama.toLowerCase().includes(q) || g.mapel.toLowerCase().includes(q)
    );
  }, [daftarGuru, cariGuru]);

  /* Sesi yang bisa digantikan = entri Setting Jadwal Guru MILIK guru
     terpilih untuk HARI INI (hari WIB berjalan), terurut jam mulai.
     Jadwal-guru adalah satu-satunya sumber — katalog contoh statis
     piket tidak dipakai lagi. Guru tanpa entri hari ini menghasilkan
     daftar kosong (keadaan kosong yang jelas di bawah). */
  const sesiJadwal = useMemo<EntriJadwalGuru[]>(() => {
    if (!guru) return [];
    return urutkanJadwal(
      entriSemua.filter(
        (e) => e.guruSlug === slugGuru(guru.nama) && e.hari === namaHariIni
      )
    );
  }, [entriSemua, guru, namaHariIni]);

  type StatusPiket =
    | "bebas"
    | "saya"
    | "sendiri"
    | "lewat"
    | "nanti"
    | "terkunci";

  /* Anti-ganda berlapis + jendela waktu:
     - "saya": entri sudah pernah SAYA klaim sebagai piket hari ini.
     - "sendiri": guru aslinya sudah presensi mengajar sendiri untuk
       sesi ini hari ini (cek store sesi terpusat) — tidak bebas lagi.
     - "nanti": jam mulai sesi BELUM tiba menurut jam WIB berjalan —
       piket hanya bisa diklaim saat jam sesi sedang berlangsung.
     - "lewat": jam selesai sesi sudah lewat menurut jam WIB berjalan
       (pengaman yang sama dengan form presensi) — ditandai Tidak Masuk. */
  const izinHariIniGuru = daftarIzin.filter((iz) => {
    if (iz.status !== "Di-ACC" || !tanggalYmd || !guru) return false;
    if (slugGuru(iz.guru) !== slugGuru(guru.nama)) return false;
    const mulai = parseTanggalId(iz.mulai);
    const selesai = parseTanggalId(iz.selesai);
    if (!mulai || !selesai) return false;
    const [ty, tm, td] = tanggalYmd.split("-").map(Number);
    const tgl = new Date(ty, (tm ?? 1) - 1, td ?? 1);
    return (
      tgl.getTime() >= mulai.getTime() && tgl.getTime() <= selesai.getTime()
    );
  });
  function statusJadwal(e: EntriJadwalGuru): StatusPiket {
    if (klaimSaya.includes(kunciSesi(guruId, tanggalYmd, e.id))) {
      return "saya";
    }
    if (modePiket === "ditunjuk") {
      const sesiId = `jadwal:${e.id}`;
      const izTerkait = izinHariIniGuru.find((iz) =>
        iz.sesiIds.includes(sesiId),
      );
      if (izTerkait) {
        const penunjukan =
          normalisasiPetaPengganti(izTerkait.pengganti)[sesiId];
        const untukSaya =
          penunjukan?.status === "ditunjuk" &&
          penunjukan.slug === slugGuru(PENGGANTI.nama);
        if (!untukSaya) return "terkunci";
      }
    }
    const sudahSendiri = sesiHariIni.some(
      (s) =>
        s.jenis === "mengajar" &&
        s.tanggal === tanggalYmd &&
        s.jamMulai === e.jamMulai &&
        s.mapel === e.mapel &&
        slugGuru(s.guruNama) === e.guruSlug
    );
    if (sudahSendiri) return "sendiri";
    if (menitSekarang !== null && menitSekarang < jamKeMenit(e.jamMulai)) {
      return "nanti";
    }
    if (
      menitSekarang !== null &&
      menitSekarang >= jamKeMenit(jamSelesaiDari(e))
    ) {
      return "lewat";
    }
    return "bebas";
  }

  const jadwalBebas = sesiJadwal.filter((e) => statusJadwal(e) === "bebas");
  const jadwalTerpilih =
    jadwalBebas.find((e) => e.id === pilihanJadwalId) ??
    jadwalBebas[0] ??
    null;

  /* Sesi dari pengajuan izin guru terpilih: SEMUA pengajuan Di-ACC
     yang mencakup hari ini (bukan hanya izin sendiri). Mode
     Ditunjuk: hanya sesi yang ditunjuk untuk saya yang tampil
     sebagai bisa diklaim; sesi izin lain terkunci. */
  const izin = izinHariIniGuru[0] ?? null;
  const tampilIzin = izinHariIniGuru.length > 0;
  type SesiIzinTampil = SesiIzin & {
    izinId: string;
    izinMulai: string;
    ditunjukUntukSaya: boolean;
    ditunjukOleh?: string;
  };
  const sesiIzin: SesiIzinTampil[] = izinHariIniGuru.flatMap((iz) =>
    iz.sesiIds
      .map((id) => {
        const sesi = sesiById(id);
        if (!sesi) return null;
        const penunjukan = normalisasiPetaPengganti(iz.pengganti)[id];
        const untukSaya =
          penunjukan?.status === "ditunjuk" &&
          penunjukan.slug === slugGuru(PENGGANTI.nama);
        return {
          ...sesi,
          izinId: iz.id,
          izinMulai: iz.mulai,
          ditunjukUntukSaya: untukSaya,
          ...(penunjukan?.ditunjukOleh
            ? { ditunjukOleh: penunjukan.ditunjukOleh }
            : {}),
        };
      })
      .filter((x): x is SesiIzinTampil => Boolean(x)),
  ).filter(
    (sesi) => modePiket !== "ditunjuk" || sesi.ditunjukUntukSaya,
  );

  function statusIzin(sesi: SesiIzinTampil): StatusPiket {
    if (klaimSaya.includes(kunciKlaimIzin(sesi.id, sesi.izinMulai))) {
      return "saya";
    }
    const { mulai, selesai } = pisahJam(sesi.jam);
    /* Jendela waktu yang sama dengan sesi jadwal: belum mulai =
       "nanti" (tidak bisa diklaim), sudah lewat jam selesai = lewat. */
    if (
      menitSekarang !== null &&
      mulai &&
      menitSekarang < jamKeMenit(mulai)
    ) {
      return "nanti";
    }
    if (
      menitSekarang !== null &&
      selesai &&
      menitSekarang >= jamKeMenit(selesai)
    ) {
      return "lewat";
    }
    return "bebas";
  }

  const izinTerpilih =
    sesiIzin.find(
      (s) => s.id === pilihanIzinId && statusIzin(s) === "bebas"
    ) ?? null;
  /* Radio tunggal lintas daftar: memilih sesi izin membatalkan pilihan
     sesi jadwal, dan sebaliknya. */
  const regulerTerpilih = izinTerpilih ? null : jadwalTerpilih;
  const jumlahTerpilih = regulerTerpilih || izinTerpilih ? 1 : 0;
  const kosong =
    !guru || (sesiJadwal.length === 0 && sesiIzin.length === 0);

  function gantiKonteks(g: string) {
    setGuruId(g);
    setPilihanJadwalId(null);
    setPilihanIzinId(null);
    setError("");
  }

  /* Kirim piket juga menulis record sesi ke store terpusat
     (presensi-v2:sesi): jenis piket, sesi langsung selesai dengan
     hasil beku terhitung penuh, menunggu verifikasi Admin Sekolah. */
  async function buatRecordPiket(data: {
    mapel: string;
    jenjang: string;
    kelas: string;
    ruang: string;
    tanggalYmd: string;
    jamMulai: string;
    jamSelesai: string;
    jp: number;
    ditunjukOleh?: string;
  }): Promise<SesiPresensi | null> {
    // Piket = sesi BERLANGSUNG seperti mengajar: JP dibekukan saat
    // diselesaikan (manual/otomatis) dari durasi nyata, bukan penuh
    // seketika saat klaim.
    const hasil = await tambahSesiTunggu({
      guruNama: PENGGANTI.nama,
      jenis: "piket",
      mapel: data.mapel,
      jenjang: data.jenjang,
      kelas: data.kelas,
      ruang: data.ruang,
      tanggal: data.tanggalYmd,
      jamMulai: data.jamMulai,
      jamSelesai: data.jamSelesai,
      jpRencana: data.jp,
      lokasi: lokasiRef.current ?? null,
      statusVerifikasi: "menunggu",
      statusSesi: "berlangsung",
      menggantikan: guru?.nama ?? "",
      alasanPiket: alasan.trim(),
      ...(data.ditunjukOleh ? { ditunjukOleh: data.ditunjukOleh } : {}),
      diajukanPada: new Date().toISOString(),
    });
    if (!hasil.ok) {
      setError(hasil.pesan);
      return null;
    }
    const record = hasil.sesi;
    kirimNotif(
      { tipe: "peran", peran: "admin" },
      "presensi",
      `Presensi piket masuk — ${PENGGANTI.nama}`,
      `Menggantikan ${namaTampil(guru?.nama ?? "")} · ${data.mapel} · Kelas ${data.kelas} · ${data.jp} JP`,
      { tautan: "/admin/verifikasi", kunciEntitas: `sesi:${record.id}`, peristiwa: "presensi-piket-masuk" }
    );
    return record;
  }

  async function kirim() {
    /* Penjaga satu-sesi-aktif (audit S5): sama seperti presensi
       mengajar — selama masih ada sesi yang berlangsung (mengajar
       atau piket), klaim piket baru tidak boleh terbit, agar dua
       kewajiban berbayar tidak tumpang tindih pada jam yang sama. */
    const aktif = sesiBerlangsung();
    if (aktif) {
      setError(
        `Masih ada sesi ${aktif.jenis === "piket" ? "piket" : "mengajar"} yang berlangsung (${aktif.mapel} · ${aktif.jamMulai}–${aktif.jamSelesai}). Selesaikan sesi itu dulu sebelum mengklaim piket.`
      );
      return;
    }
    if (!guru) {
      setError(
        "Belum ada guru yang bisa digantikan — data guru masih kosong."
      );
      return;
    }
    if (!regulerTerpilih && !izinTerpilih) {
      setError("Pilih jadwal yang digantikan terlebih dahulu.");
      return;
    }
    if (!alasan.trim()) {
      setError("Alasan penggantian wajib diisi.");
      return;
    }
    if (izinTerpilih) {
      const jamIzin = pisahJam(izinTerpilih.jam);
      /* Periksa ulang jendela waktu tepat saat kirim: sesi izin hanya
         bisa diklaim saat jam sesinya SEDANG berlangsung. */
      const menitKirimIzin = sekarangWIB().menit;
      if (jamIzin.mulai && menitKirimIzin < jamKeMenit(jamIzin.mulai)) {
        setError(
          `Sesi piket hanya bisa dikirim saat jam sesi berlangsung (mulai ${jamIzin.mulai}).`
        );
        return;
      }
      if (jamIzin.selesai && menitKirimIzin >= jamKeMenit(jamIzin.selesai)) {
        setError(
          "Sesi ini sudah lewat jam selesainya dan ditandai Tidak Masuk."
        );
        return;
      }
      const kunci = kunciKlaimIzin(izinTerpilih.id, izinTerpilih.izinMulai);
      const klaimBaru = klaimSaya.includes(kunci)
        ? klaimSaya
        : [...klaimSaya, kunci];
      setMengirim(true);
      const hasilKlaim = await simpanKlaimTunggu(klaimBaru);
      if (!hasilKlaim.ok) {
        setMengirim(false);
        setError(hasilKlaim.pesan ?? "Klaim piket ditolak server.");
        return;
      }
      setKlaimSaya(klaimBaru);
      simpanTerakhir({
        guruDigantikan: guru.nama,
        mapel: guru.mapel,
        jadwalTeks: teksJadwalIzin(izinTerpilih),
        tanggal: labelTanggal,
        alasan: alasan.trim(),
        pengganti: PENGGANTI.nama,
      });
      const recordIzin = await buatRecordPiket({
        mapel: izinTerpilih.mapel,
        jenjang: /^(X|XI|XII)\b/.test(izinTerpilih.kelas) ? "SMA" : "SMP",
        kelas: izinTerpilih.kelas,
        ruang: "",
        /* Record piket selalu bertanggal HARI INI (tanggal piket
           terkunci), bukan tanggal mulai izin. */
        tanggalYmd,
        jamMulai: jamIzin.mulai,
        jamSelesai: jamIzin.selesai,
        jp: jumlahJp(izinTerpilih.jp),
        ditunjukOleh: izinTerpilih.ditunjukUntukSaya
          ? izinTerpilih.ditunjukOleh
          : undefined,
      });
      setMengirim(false);
      if (!recordIzin) {
        simpanKlaim(klaimSaya);
        setKlaimSaya(klaimSaya);
        return;
      }
      mintaPopupHasil({
        sukses: true,
        judul: "Piket Terkirim",
        pesan: `Menggantikan ${guru.nama} · ${izinTerpilih.mapel} · Kelas ${izinTerpilih.kelas}. Menunggu verifikasi Admin Sekolah.`,
      });
      router.push(`/detail-piket?id=${recordIzin.id}`);
      return;
    }
    const entri = regulerTerpilih;
    if (!entri) return;
    /* Periksa ulang pengaman tepat saat kirim: sesi hanya bisa
       diklaim saat jam sesinya SEDANG berlangsung — yang belum mulai
       maupun yang jam selesainya baru saja lewat sama-sama ditolak. */
    if (sekarangWIB().menit < jamKeMenit(entri.jamMulai)) {
      setError(
        `Sesi piket hanya bisa dikirim saat jam sesi berlangsung (mulai ${entri.jamMulai}).`
      );
      return;
    }
    if (sekarangWIB().menit >= jamKeMenit(jamSelesaiDari(entri))) {
      setError(
        "Sesi ini sudah lewat jam selesainya dan ditandai Tidak Masuk."
      );
      return;
    }
    const kunci = kunciSesi(guruId, tanggalYmd, entri.id);
    const klaimBaru = klaimSaya.includes(kunci)
      ? klaimSaya
      : [...klaimSaya, kunci];
    setMengirim(true);
    const hasilKlaim = await simpanKlaimTunggu(klaimBaru);
    if (!hasilKlaim.ok) {
      setMengirim(false);
      setError(hasilKlaim.pesan ?? "Klaim piket ditolak server.");
      return;
    }
    setKlaimSaya(klaimBaru);
    const selesaiEntri = jamSelesaiDari(entri);
    simpanTerakhir({
      guruDigantikan: guru.nama,
      mapel: `${entri.mapel} · ${entri.jenjang}`,
      jadwalTeks: `${entri.jamMulai} – ${selesaiEntri} WIB · ${entri.jp} JP · Kelas ${entri.kelas}`,
      tanggal: labelTanggal,
      alasan: alasan.trim(),
      pengganti: PENGGANTI.nama,
    });
    const recordReguler = await buatRecordPiket({
      mapel: entri.mapel,
      jenjang: entri.jenjang,
      kelas: entri.kelas,
      ruang: entri.ruang,
      tanggalYmd,
      jamMulai: entri.jamMulai,
      jamSelesai: selesaiEntri,
      jp: entri.jp,
    });
    setMengirim(false);
    if (!recordReguler) {
      simpanKlaim(klaimSaya);
      setKlaimSaya(klaimSaya);
      return;
    }
    mintaPopupHasil({
      sukses: true,
      judul: "Piket Terkirim",
      pesan: `Menggantikan ${guru.nama} · ${entri.mapel} · Kelas ${entri.kelas} · ${entri.jp} JP. Menunggu verifikasi Admin Sekolah.`,
    });
    router.push(`/detail-piket?id=${recordReguler.id}`);
  }

  return (
    <main className="b-page">
      <div className="k-content">
        <div className="k-topbar">
          <button
            type="button"
            className="k-icon-btn"
            aria-label="Kembali"
            onClick={() => router.back()}
          >
            <ArrowLeftIcon />
          </button>
          <h1 className="k-topbar-title">Presensi Piket</h1>
          <button
            type="button"
            className="k-icon-btn"
            aria-label="Info piket"
            aria-haspopup="dialog"
            onClick={() => setInfoTerbuka(true)}
          >
            <InfoIcon />
          </button>
        </div>

        {infoTerbuka && (
          <div
            className="s-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Tentang presensi piket"
            onClick={() => setInfoTerbuka(false)}
          >
            <div
              className="s-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="s-modal-x"
                aria-label="Tutup penjelasan piket"
                onClick={() => setInfoTerbuka(false)}
              >
                <svg width={22} height={22}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
              <h2 className="s-modal-title" style={{ marginTop: 0 }}>
                Tentang Presensi Piket
              </h2>
              <p className="k-info-teks">
                Presensi piket mencatat Anda menggantikan jam mengajar guru
                yang berhalangan hadir hari ini. Pilih guru yang
                digantikan, pilih sesi dari jadwal resminya, lalu isi
                alasan penggantian.
              </p>
              <p className="k-info-teks">
                Sesi hanya bisa diklaim saat jam sesinya sedang
                berlangsung: sesi yang belum mulai ditandai Nanti, dan
                sesi yang jam selesainya sudah lewat ditandai Tidak Masuk
                — keduanya tidak bisa diklaim. Honor piket dihitung dari
                JP sesi yang Anda isi dan masuk rekap setelah
                diverifikasi Admin Sekolah.
              </p>
            </div>
          </div>
        )}

        <div
          className="p-switch"
          role="tablist"
          aria-label="Mode presensi"
          style={{ marginTop: "clamp(10px, 3vw, 14px)" }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={false}
            className="p-switch-btn"
            onClick={() => router.push("/presensi")}
          >
            <MengajarIcon />
            Mengajar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={true}
            className="p-switch-btn active"
          >
            <IdCardIcon />
            Piket
          </button>
        </div>

        <div className="k-banner">
          <span className="k-banner-icon">
            <BulbIcon />
          </span>
          <p className="k-banner-text">
            Catat penggantian jam mengajar untuk guru yang berhalangan hadir
            agar terhitung dalam rekap honor piket.
          </p>
        </div>

        <section className="p-card k-card-first">
          <span className="p-label" id="k-tanggal-label">
            Tanggal Piket
          </span>
          <div className="k-date-wrap">
            <span className="k-date-icon">
              <CalendarIcon />
            </span>
            <div
              className="k-date-terkunci"
              role="note"
              aria-labelledby="k-tanggal-label"
            >
              {labelTanggal || "Memuat tanggal…"}
            </div>
            <span className="k-chevron">
              <LockIcon />
            </span>
          </div>
          <p className="k-note">
            Tanggal terkunci — presensi piket hanya untuk hari ini. Sesi yang
            bisa digantikan diambil dari Setting Jadwal Guru Admin Sekolah.
          </p>
        </section>

        <section className="p-card">
          <span className="p-label" id="k-guru-label">
            Pilih Guru yang Digantikan
          </span>
          {daftarGuru === null ? (
            <p className="k-note" style={{ marginTop: 0 }}>
              Memuat daftar guru…
            </p>
          ) : !guru ? (
            <p className="k-empty">
              Belum ada guru yang bisa digantikan — data guru masih
              kosong. Guru akan tampil di sini setelah ditambahkan oleh
              Admin Sekolah beserta jadwal mengajarnya.
            </p>
          ) : (
            <>
          <button
            type="button"
            className="k-person-field"
            aria-labelledby="k-guru-label"
            aria-expanded={guruTerbuka}
            onClick={() => setGuruTerbuka((v) => !v)}
          >
            <AvatarGuru email={guru.email} slug={guru.id} inisial={guru.inisial} nama={guru.nama} kelas="k-avatar k-avatar-green" />
            <span className="k-person-text">
              <strong>{namaTampil(guru.nama)}</strong>
              <span>{guru.mapel}</span>
            </span>
            <span className="k-chevron">
              <ChevronDownIcon />
            </span>
          </button>

          {guruTerbuka && (
            <>
              <input
                type="search"
                className="p-input"
                style={{ marginTop: 10 }}
                placeholder="Cari nama atau mapel guru..."
                aria-label="Cari guru yang digantikan"
                value={cariGuru}
                onChange={(e) => setCariGuru(e.target.value)}
              />
              <div className="k-guru-list" role="listbox" aria-label="Daftar guru">
              {guruTampil.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  role="option"
                  aria-selected={g.id === guruId}
                  className={`k-guru-option${g.id === guruId ? " active" : ""}`}
                  onClick={() => {
                    gantiKonteks(g.id);
                    setGuruTerbuka(false);
                    setCariGuru("");
                  }}
                >
                  <AvatarGuru
                    email={g.email}
                    slug={g.id}
                    inisial={g.inisial}
                    nama={g.nama}
                    kelas="k-avatar k-avatar-green k-avatar-sm"
                  />
                  <span className="k-person-text">
                    <strong>{namaTampil(g.nama)}</strong>
                    <span>{g.mapel}</span>
                  </span>
                  {g.id === guruId && (
                    <span className="k-option-check">
                      <CheckIcon />
                    </span>
                  )}
                </button>
              ))}
              {guruTampil.length === 0 && (
                <p className="k-note" style={{ marginTop: 0, padding: "12px 14px" }}>
                  Tidak ada guru yang cocok dengan pencarian.
                </p>
              )}
              </div>
            </>
          )}
            </>
          )}
        </section>

        {liburAktif && (
          <div className="libur-banner" role="alert">
            Sekolah sedang libur: {liburAktif.keterangan} (
            {formatTanggalInput(liburAktif.mulai)} –{" "}
            {formatTanggalInput(liburAktif.selesai)}). Presensi baru tidak
            dapat dikirim.
          </div>
        )}

        <section className="p-card">
          <div className="k-schedule-head">
            <span className="p-label">Pilih Jadwal yang Digantikan</span>
            <span className="k-count-pill">{jumlahTerpilih} Terpilih</span>
          </div>

          {tampilIzin && (
            <p className="k-izin-banner">
              {modePiket === "ditunjuk"
                ? "Mode Ditunjuk aktif: sesi izin hanya bisa diambil guru pengganti tertunjuk."
                : "Pengajuan izin guru ini sudah Di-ACC Admin Sekolah — sesi izinnya masuk daftar piket."}
            </p>
          )}

          {sesiJadwal.length === 0 ? (
            <p className="k-empty">
              {guru ? (
                <>
                  Guru ini tidak memiliki jadwal mengajar hari ini
                  {namaHariIni ? ` (${namaHariIni})` : ""} menurut Setting
                  Jadwal Guru Admin Sekolah, jadi tidak ada sesi yang bisa
                  digantikan.
                </>
              ) : (
                "Belum ada guru yang bisa digantikan, jadi belum ada sesi yang bisa dipilih."
              )}
            </p>
          ) : (
            <div className="k-schedule-list" role="radiogroup" aria-label="Jadwal yang digantikan">
              {sesiJadwal.map((entri) => {
                const status = statusJadwal(entri);
                const aktif = regulerTerpilih?.id === entri.id;
                return (
                  <button
                    key={entri.id}
                    type="button"
                    role="radio"
                    aria-checked={aktif}
                    disabled={status !== "bebas"}
                    className={`k-schedule-option${aktif ? " active" : ""}${
                      status !== "bebas" ? " claimed" : ""
                    }`}
                    onClick={() => {
                      setPilihanJadwalId(entri.id);
                      setPilihanIzinId(null);
                      if (error) setError("");
                    }}
                  >
                    <span
                      className={`k-radio${aktif ? " checked" : ""}`}
                      aria-hidden="true"
                    >
                      {aktif && <CheckIcon />}
                    </span>
                    <span className="k-schedule-text">
                      <strong>
                        {entri.jamMulai} – {jamSelesaiDari(entri)} WIB ·{" "}
                        {entri.jp} JP
                      </strong>
                      <span>
                        {entri.mapel} · Kelas {entri.kelas} · {entri.ruang}
                      </span>
                      {status === "saya" && (
                        <span className="k-claimed-tag">
                          Sudah Anda isi sebagai piket
                        </span>
                      )}
                      {status === "sendiri" && (
                        <span className="k-claimed-tag">
                          Sudah diisi guru yang bersangkutan
                        </span>
                      )}
                      {status === "nanti" && (
                        <span className="k-claimed-tag">
                          Nanti — bisa diklaim mulai pukul {entri.jamMulai}
                        </span>
                      )}
                      {status === "lewat" && (
                        <span className="k-claimed-tag">Tidak Masuk</span>
                      )}
                      {status === "terkunci" && (
                        <span className="k-claimed-tag">
                          Mode Ditunjuk — hanya guru pengganti tertunjuk
                          yang bisa mengambil sesi ini
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {sesiIzin.length > 0 && (
                <div
                  className="k-schedule-list k-izin-list"
                  role="radiogroup"
                  aria-label="Jadwal dari pengajuan izin"
                >
                  {sesiIzin.map((sesi) => {
                    const status = statusIzin(sesi);
                    const aktif = izinTerpilih?.id === sesi.id;
                    return (
                      <button
                        key={sesi.id}
                        type="button"
                        role="radio"
                        aria-checked={aktif}
                        disabled={status !== "bebas"}
                        className={`k-schedule-option${aktif ? " active" : ""}${
                          status !== "bebas" ? " claimed" : ""
                        }`}
                        onClick={() => {
                          setPilihanIzinId(sesi.id);
                          if (error) setError("");
                        }}
                      >
                        <span
                          className={`k-radio${aktif ? " checked" : ""}`}
                          aria-hidden="true"
                        >
                          {aktif && <CheckIcon />}
                        </span>
                        <span className="k-schedule-text">
                          <strong>
                            {sesi.jam} · {sesi.jp}
                          </strong>
                          <span>
                            {sesi.mapel} · Kelas {sesi.kelas}
                          </span>
                          <span className="k-izin-tag">Dari Pengajuan Izin</span>
                          {sesi.ditunjukUntukSaya && (
                            <span className="k-izin-tag">
                              Ditunjuk untuk Anda
                            </span>
                          )}
                          {status === "saya" && (
                            <span className="k-claimed-tag">
                              Sudah Anda isi sebagai piket
                            </span>
                          )}
                          {status === "nanti" && (
                            <span className="k-claimed-tag">
                              Nanti — bisa diklaim mulai pukul{" "}
                              {pisahJam(sesi.jam).mulai}
                            </span>
                          )}
                          {status === "lewat" && (
                            <span className="k-claimed-tag">
                              Tidak Masuk
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
        </section>

        <section className="p-card">
          <label className="p-label" htmlFor="k-alasan">
            Alasan Penggantian
          </label>
          <label className="k-sub-label" htmlFor="k-alasan">
            Keterangan Tambahan
          </label>
          <textarea
            id="k-alasan"
            className="p-textarea k-textarea"
            placeholder="Tuliskan alasan atau catatan materi yang dititipkan..."
            value={alasan}
            maxLength={500}
            onChange={(e) => {
              setAlasan(e.target.value);
              if (error) setError("");
            }}
          />
          <p
            className="k-note"
            style={{ marginTop: 6, textAlign: "right" }}
            aria-live="polite"
          >
            {alasan.length}/500 karakter
          </p>
        </section>

        <section className="p-card">
          <span className="p-label">Guru Pengganti (Akun Anda)</span>
          <div className="k-person-field k-person-static">
            <AvatarAkun
              foto={profil.foto}
              inisial={profil.inisial}
              nama={profil.nama}
              kelasImg="k-avatar-img"
              kelasInisial="k-avatar k-avatar-peach"
            />
            <span className="k-person-text">
              <strong>{profil.nama}</strong>
              <span>Otomatis tercatat sebagai guru pengganti</span>
            </span>
          </div>
        </section>

        <KartuLokasi
          onBerubah={(lok) => {
            lokasiRef.current = lok;
          }}
        />

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="button"
          className="p-submit"
          onClick={() => void kirim()}
          disabled={kosong || Boolean(liburAktif) || mengirim}
        >
          <SendIcon />
          {mengirim ? "Mengirim…" : "Kirim Presensi Piket"}
        </button>
      </div>
    </main>
  );
}
