# Cek independen — Login V2 vs screenshot user (2026-12-08 ~10:12 WIB)

Dibuat oleh riset proaktif, BUKAN oleh agen side chat. Tujuannya: bandingkan
kode yang sudah dibangun di `presensi-v2/` dengan dua screenshot user,
supaya yang belum cocok ketahuan sebelum deploy dilaporkan selesai.

## Yang sudah dibangun (fakta, dicek langsung dari file)

- Folder baru `~/workspace/presensi-v2/` — terpisah total dari V1
  (`absensi-guru/`). V1 tidak disentuh.
- `package.json`: Next.js 14.2.35, React 18.3.1, nama `presensi-v2`.
- `src/app/page.tsx` + `src/app/globals.css` sudah berisi halaman login DAN
  layar Verifikasi Dua Langkah (dua step dalam satu page, state `login`/`otp`).
- Build lokal SUDAH jalan: `.next/BUILD_ID` ada (`jRqCc5uh7IUPGDLVe0hYI`).
- Deploy Vercel BELUM: tidak ada folder `.vercel`, belum ada repo git.
  Langkah "deploy project Vercel baru + verifikasi URL live" masih pending.

## Yang cocok persis dengan screenshot

Gambar 1 — login (`image-c98a0d09.png`, 706×1600):
- Ikon topi wisuda putih di kotak hijau membulat, judul "Masuk Akun Guru",
  subjudul "YPP Iqomatur Risalah · SMP & SMA".
- Label "NIP atau Email", placeholder "Contoh: 198504122010011002"
  (angka ini contoh dari gambar, BUKAN kredensial).
- Label "Kata Sandi", placeholder "Masukkan kata sandi", tombol mata
  tampil/sembunyi sandi, link "Lupa Kata Sandi?" rata kanan.
- Tombol hijau "Masuk" + ikon pintu panah.
- Footer "Sistem Informasi Presensi & Gaji Guru" / "© 2025 YPP Iqomatur Risalah".
- Warna hijau: sampel tengah ikon di gambar RGB(13,110,92) = #0D6E5C;
  kode memakai gradien #0d7354 → #0a5f45 — dekat, dalam toleransi.

Gambar 2 — 2FA (`image-3bf02143.png`, 277×504):
- Judul "Verifikasi Dua Langkah", teks "Masukkan 6 digit kode dari aplikasi
  autentikator atau email Anda (nwindasari33@gmail.com)".
- 6 kotak kode, kotak pertama fokus berbingkai hijau; kode sudah ada
  auto-advance, backspace mundur, panah kiri/kanan, dan tempel (paste) 6 digit.
- Baris "Tidak menerima kode? Kirim Ulang Kode", tombol
  "Verifikasi & Masuk →", link "← Kembali ke Masuk Akun".
- Footer perisai "Sesi terenkripsi · Zona waktu WIB (Asia/Jakarta)".

## Yang BELUM cocok / masih mock — jangan dilaporkan sebagai selesai

1. **Email di layar 2FA masih hardcode** — `page.tsx` menulis literal
   `nwindasari33@gmail.com` di deskripsi OTP. Kalau guru lain yang login,
   layar akan menampilkan email Nur. Wajib jadi dinamis (email akun yang
   sedang login) sebelum dipakai guru lain.
2. **"Lupa Kata Sandi?" mati** — `href="#"`, tidak ke mana-mana.
3. **"Kirim Ulang Kode" mati** — tombol tanpa handler `onClick`.
4. **"Verifikasi & Masuk" belum memverifikasi apa pun** — submit hanya
   `preventDefault`. Sama untuk tombol "Masuk": langsung pindah ke layar OTP
   tanpa cek kredensial apa pun. Ini wajar untuk Tahap 1 (user minta
   "halaman login sama persis seperti di gambar"), tapi JANGAN dikira auth
   sudah jalan — belum ada backend login/2FA di V2.
5. Belum ada project Vercel baru, belum ada URL live untuk diverifikasi
   sebagai pengunjung (aturan Presensi: klaim live wajib cek URL publik).

## Saran langkah berikut (untuk agen side chat V2)

1. Deploy ke project Vercel BARU (jangan pakai project V1
   `absensi-guru-normabs-projects`), lalu verifikasi URL live-nya.
2. Putuskan bersama user: 3 kontrol mati di atas dibiarkan sebagai mock
   Tahap 1, atau langsung dihidupkan di tahap berikut — dan email 2FA
   dijadikan dinamis sebelum ada guru kedua yang mencoba login.
