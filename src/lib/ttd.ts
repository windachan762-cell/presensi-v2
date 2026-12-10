/* Tanda tangan (TTD) guru & Admin Sekolah — Presensi V2.
   TTD guru PER AKUN ("ttd-guru:<email>", perbaikan celah
   2026-12-11: satu kunci global lama membuat semua guru saling
   menimpa TTD dan guru bisa menimpa TTD orang lain; gateway kini
   hanya mengizinkan pemilik email itu). TTD Admin Sekolah tetap
   "ttd-admin" + "ttd-admin-nama". Cermin localStorage per email
   untuk TTD guru. */

import {
  dorongSetelan,
  hapusSetelanDiServer,
  tarikSetelanSekali,
} from "./setelan-klien";
import {
  bacaGuruEdit,
  bacaGuruTambahan,
  bacaGuruTerhapus,
  gabungGuru,
} from "./admin-data";
import { bacaSnapshotAkunServer } from "./akun-server";
import {
  bacaJabatan,
  bacaPenugasanJabatan,
  kepalaSekolahDariDataset,
} from "./jabatan";

export const KUNCI_TTD_GURU = "presensi-v2:ttd-guru";
export const KUNCI_TTD_ADMIN = "presensi-v2:ttd-admin";
export const KUNCI_TTD_ADMIN_NAMA = "presensi-v2:ttd-admin-nama";

function aksesCermin(kunci: string, sesudahTarik?: () => void) {
  return {
    bacaCerminMentah: () =>
      typeof window === "undefined" ? null : window.localStorage.getItem(kunci),
    tulisCerminMentah: (mentah: string | null) => {
      if (typeof window === "undefined") return;
      try {
        if (mentah === null) window.localStorage.removeItem(kunci);
        else window.localStorage.setItem(kunci, mentah);
      } catch {
        /* abaikan */
      }
    },
    sesudahTarik,
  };
}

/** Email akun sesi berjalan (snapshot server), "" bila belum ada. */
function emailSesiBerjalan(): string {
  try {
    return bacaSnapshotAkunServer()?.email.trim().toLowerCase() ?? "";
  } catch {
    return "";
  }
}

function namaSetelanTtdGuru(email: string): string {
  return `ttd-guru:${email.trim().toLowerCase()}`;
}

function kunciCerminTtdGuru(email: string): string {
  return `${KUNCI_TTD_GURU}:${email.trim().toLowerCase()}`;
}

/** Picu tarikan server setelan TTD (sekali per sesi): TTD guru akun
    ini + TTD Admin Sekolah. */
export function tarikTtdSekali(sesudahTarik?: () => void) {
  const email = emailSesiBerjalan();
  if (email) {
    tarikSetelanSekali(
      namaSetelanTtdGuru(email),
      aksesCermin(kunciCerminTtdGuru(email), sesudahTarik),
    );
  }
  tarikSetelanSekali("ttd-admin", aksesCermin(KUNCI_TTD_ADMIN, sesudahTarik));
  tarikSetelanSekali(
    "ttd-admin-nama",
    aksesCermin(KUNCI_TTD_ADMIN_NAMA, sesudahTarik)
  );
}

function bacaKunci(kunci: string): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(kunci) ?? "";
  } catch {
    return "";
  }
}

function tulisKunci(kunci: string, nama: string, nilai: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (nilai) window.localStorage.setItem(kunci, nilai);
    else window.localStorage.removeItem(kunci);
  } catch {
    return false;
  }
  if (nilai) dorongSetelan(nama, nilai);
  else void hapusSetelanDiServer(nama);
  return true;
}

/** Data URL TTD guru tersimpan ("" bila belum ada). Tanpa argumen:
    TTD akun sesi berjalan; dengan email: TTD guru itu (mis. Kepala
    Sekolah pada slip). */
export function bacaTtdGuru(email?: string): string {
  tarikTtdSekali();
  const target = (email ?? emailSesiBerjalan()).trim().toLowerCase();
  if (!target) return "";
  if (target !== emailSesiBerjalan()) {
    // TTD guru lain (Kepala Sekolah): tarik setelannya ke cerminnya.
    tarikSetelanSekali(
      namaSetelanTtdGuru(target),
      aksesCermin(kunciCerminTtdGuru(target)),
    );
  }
  return bacaKunci(kunciCerminTtdGuru(target));
}

/** Data URL TTD Admin Sekolah tersimpan ("" bila belum ada). */
export function bacaTtdAdmin(): string {
  tarikTtdSekali();
  return bacaKunci(KUNCI_TTD_ADMIN);
}

/** Nama penanda tangan Admin Sekolah ("" bila belum diisi). */
export function bacaNamaTtdAdmin(): string {
  tarikTtdSekali();
  return bacaKunci(KUNCI_TTD_ADMIN_NAMA);
}

/** Simpan TTD guru AKUN SENDIRI (data URL; "" menghapus) + dorong
    ke server. Mengembalikan false bila email sesi tidak dikenal
    atau cermin lokal gagal ditulis. */
export function simpanTtdGuru(dataUrl: string): boolean {
  const email = emailSesiBerjalan();
  if (!email) return false;
  return tulisKunci(
    kunciCerminTtdGuru(email),
    namaSetelanTtdGuru(email),
    dataUrl,
  );
}

/** Simpan TTD Admin Sekolah (data URL; "" menghapus) + dorong. */
export function simpanTtdAdmin(dataUrl: string): boolean {
  return tulisKunci(KUNCI_TTD_ADMIN, "ttd-admin", dataUrl);
}

/** Simpan nama penanda tangan Admin Sekolah + dorong. */
export function simpanNamaTtdAdmin(nama: string): boolean {
  return tulisKunci(KUNCI_TTD_ADMIN_NAMA, "ttd-admin-nama", nama);
}

export interface PenandaTanganMengetahui {
  /** Nama yang tercetak di bawah "Mengetahui,". */
  nama: string;
  /** Data URL gambar TTD orang itu; null = ruang kosong. */
  ttd: string | null;
  /** true bila nama berasal dari jabatan Kepala Sekolah. */
  kepalaSekolah: boolean;
}

/**
 * Penanda tangan "Mengetahui" slip gaji: orang yang jabatannya
 * Kepala Sekolah (dataset guru + penugasan jabatan admin; yang
 * pertama menurut urutan dataset bila lebih dari satu), dengan
 * gambar TTD dari simpanan sesuai akunnya (akun admin/pemilik →
 * ttd-admin; akun guru → ttd-guru). Bila belum ada yang berjabatan
 * Kepala Sekolah, cadangan perilaku lama: nama TTD admin tersimpan
 * atau "Admin Sekolah" + gambar ttd-admin bila ada — slip tidak
 * pernah rusak. Gambar TTD guru kini per akun (email), jadi slip
 * memakai TTD orang yang benar.
 */
export function penandaTanganMengetahui(): PenandaTanganMengetahui {
  try {
    const dataset = gabungGuru(
      bacaGuruTambahan(),
      bacaGuruEdit(),
      bacaGuruTerhapus(),
    );
    const ks = kepalaSekolahDariDataset(
      dataset,
      bacaJabatan(),
      bacaPenugasanJabatan(),
    );
    if (ks) {
      const mentah =
        ks.peranAkun === "admin" || ks.peranAkun === "pemilik"
          ? bacaTtdAdmin()
          : bacaTtdGuru(ks.email);
      return {
        nama: ks.nama,
        ttd: mentah && mentah.startsWith("data:image/") ? mentah : null,
        kepalaSekolah: true,
      };
    }
  } catch {
    /* jatuh ke cadangan di bawah */
  }
  const namaTersimpan = bacaNamaTtdAdmin().trim();
  const mentahAdmin = bacaTtdAdmin();
  return {
    nama: namaTersimpan || "Admin Sekolah",
    ttd:
      mentahAdmin && mentahAdmin.startsWith("data:image/")
        ? mentahAdmin
        : null,
    kepalaSekolah: false,
  };
}
