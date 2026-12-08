"use client";

/* Avatar akun login dari sumber tunggal profil (lib/profil-akun):
   foto hasil edit user bila ada, inisial nama terbaru sebagai cadangan.
   Kelas gambar & kelas inisial diberikan pemanggil agar ukuran/gaya
   tetap mengikuti desain tiap permukaan. */

interface PropsAvatarAkun {
  foto: string | null;
  inisial: string;
  nama: string;
  kelasImg: string;
  kelasInisial: string;
}

export default function AvatarAkun({
  foto,
  inisial,
  nama,
  kelasImg,
  kelasInisial,
}: PropsAvatarAkun) {
  if (foto) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={kelasImg} src={foto} alt={`Foto profil ${nama}`} />
    );
  }
  return (
    <span className={kelasInisial} aria-hidden="true">
      {inisial}
    </span>
  );
}
