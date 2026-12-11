"use client";

/* Tampilan berkas bukti lampiran (izin/banding) dari server lewat
   jalur baca bersama ber-header otorisasi (lib/foto-klien).
   Gambar tampil sebagai foto; PDF tampil sebagai tautan buka berkas.
   Lampiran lama yang isinya memang tidak pernah tersimpan (dulu
   hanya nama berkas) tidak menggambar apa pun — nama berkasnya
   tetap ditampilkan permukaan pemanggil. */

import { useFotoLampiranServer } from "../lib/foto-klien";

export default function BuktiLampiran({
  kunci,
  nama,
  alt,
}: {
  kunci: string;
  nama?: string | null;
  alt: string;
}) {
  const lampiran = useFotoLampiranServer(kunci);
  if (lampiran.memuat) {
    return (
      <p style={{ marginTop: 10, fontSize: 13, opacity: 0.75 }}>
        Memuat berkas bukti…
      </p>
    );
  }
  if (!lampiran.src) return null;
  const pdf = (nama ?? "").toLowerCase().endsWith(".pdf");
  if (pdf) {
    return (
      <p style={{ marginTop: 10 }}>
        <a
          href={lampiran.src}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontWeight: 600 }}
        >
          Lihat berkas bukti (PDF){nama ? ` — ${nama}` : ""}
        </a>
      </p>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={lampiran.src}
      alt={alt}
      style={{
        marginTop: 10,
        width: "100%",
        maxHeight: 420,
        objectFit: "contain",
        borderRadius: 14,
        background: "rgba(0,0,0,0.04)",
      }}
    />
  );
}
