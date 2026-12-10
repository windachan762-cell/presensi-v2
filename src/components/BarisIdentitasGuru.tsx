"use client";

/* Baris identitas guru di bawah nama (jabatan + mapel per jenjang) —
   SATU komponen untuk semua permukaan profil guru (kartu sapaan
   Beranda, Pengaturan, Informasi Pribadi, kartu guru Honor) agar
   jabatan & mapel tampil konsisten dari sumber tunggal ProfilAkun.
   Keadaan kosong jujur: baris yang tidak ada datanya tidak digambar
   sama sekali (tanpa teks palsu, tanpa baris hantu). Jabatan
   tampil-saja — ditetapkan Admin Sekolah, bukan diubah guru. */

import { barisMapelPerJenjang, type ProfilAkun } from "../lib/profil-akun";

function MedaliIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="14.5" r="5" />
      <path d="m8.8 10.2-2.3-6h4L12 8l1.5-3.8h4l-2.3 6" />
    </svg>
  );
}

function BukuIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" />
      <path d="M4 18V5.5" />
      <path d="M20 18H6.5A2.5 2.5 0 0 0 4 20.5" />
    </svg>
  );
}

export default function BarisIdentitasGuru({
  profil,
  rapat = false,
}: {
  profil: ProfilAkun;
  /** Varian rapat untuk kartu kecil (Honor). */
  rapat?: boolean;
}) {
  if (!profil.siap) return null;
  const barisMapel = barisMapelPerJenjang(profil);
  if (!profil.jabatan && barisMapel.length === 0) return null;
  return (
    <span className={`idg-wadah${rapat ? " idg-rapat" : ""}`}>
      {profil.jabatan && (
        <span className="idg-baris idg-jabatan">
          <MedaliIcon />
          <span>{profil.jabatan}</span>
        </span>
      )}
      {barisMapel.map((baris) => (
        <span className="idg-baris idg-mapel" key={baris}>
          <BukuIcon />
          <span>{baris}</span>
        </span>
      ))}
    </span>
  );
}
