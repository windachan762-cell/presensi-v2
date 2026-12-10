# GAP ANALYSIS — Presensi V2 vs Repo Acuan `aplikasi-presensi-sekolah`

- **Tanggal analisis:** 8 Desember 2026
- **Repo acuan:** https://github.com/windachan762-cell/aplikasi-presensi-sekolah (clone lokal: `~/workspace/repo-presensi-acuan`) — isinya adalah **backup lengkap aplikasi produksi V1**: web Next.js + Turso (libSQL) + Vercel Blob di `web/`, proyek APK Android di `apk/`, panduan PDF di `panduan/`.
- **Pembanding:** Presensi V2 di `~/workspace/presensi-v2` — tahap **frontend saja** (data contoh + localStorage, tanpa backend/database/auth asli).
- **Permintaan user:** fitur & alur V2 harus **sama persis** dengan repo acuan; yang boleh berbeda hanya UI/UX.
- **Cara baca status:** `SAMA` = fitur & alur setara (perbedaan hanya tampilan/implementasi contoh) · `BEDA` = fitur ada di V2 tetapi alur/aturan menyimpang dari repo · `BELUM ADA` = ada di repo, tidak ada di V2 · `V2 SAJA` = ada di V2, **tidak ada di repo** (kandidat dihapus/diganti, atau dipertahankan sebagai tambahan atas keputusan user).

---

## A. Inventaris Fitur Repo Acuan

### A.1 Model data (Turso, `web/turso/schema.sql` + migrasi runtime)

- **users** — akun login + profil guru menyatu: `email` (unik, boleh NULL sampai akun dibuat), `password_hash` (bcrypt), `full_name`, `role` ∈ `admin|guru|admin_guru`, `teacher_id` (menunjuk barisnya sendiri untuk guru), `position_allowance` (tunjangan jabatan Rp per guru), `totp_secret`, `totp_enabled`, `is_active`, `is_owner` (pemilik sistem), `ttd_path` (TTD digital di Blob privat).
- **teaching_assignments** — mapel ajar per guru: `jenjang` ∈ SMP/SMA, `subject`, `is_active`.
- **teacher_positions + positions** — katalog jabatan + penugasan jabatan per guru (nama teks).
- **attendance** — presensi: `date`, `start_time`, `end_time` (wajib `end > start`), `jp` 1–8, `material`, `room`, `photo_url` (pathname Blob privat; NULL = foto terhapus otomatis >60 hari), `submitted_at` otomatis, `status` ∈ `menunggu|acc|tolak`, `reviewed_by/at`, `review_note`, `alasan_tolak`; selesai sesi: `selesai_jenis` (`manual|dini`; `otomatis` dihitung malas), `selesai_at`, `jp_aktual`, `alasan_dini`, `menit_awal`, `toleransi_menit`; piket: `jenis` ∈ `mengajar|piket`, `guru_diganti_id`, `alasan_piket`.
- **adjustments + adjustment_kinds** — penyesuaian honor per guru: tanggal efektif menentukan keanggotaan periode gajian; ember agregasi `kind` ∈ `bonus|potongan`; snapshot `kind_id/kind_name/direction` dari katalog jenis; 3 jenis bawaan terkunci (Bonus +, Potongan −, Tunjangan Jabatan +).
- **password_change_requests** — pengajuan ganti sandi: hash sandi baru disimpan ter-hash lalu di-NULL-kan setelah diputuskan; `via` ∈ `akun|lupa_sandi`; `status` ∈ `pending|approved|rejected`; `decided_by/at`, `admin_note`.
- **sessions** — refresh token ter-hash (SHA-256) per perangkat; hash token sebelumnya + masa tenggang rotasi 30 detik; `remember` (1 = cookie persisten 30 hari geser; 0 = session cookie); `revoke_reason` ∈ `other-device|logout|password-change|email-change`.
- **login_history** — satu baris per login berhasil: IP, user agent, label/nama/jenis perangkat, browser, OS, `session_id`; retensi 60 hari.
- **holidays** — periode libur: `tanggal_mulai`, `tanggal_selesai` (inklusif), `keterangan` wajib.
- **settings** (key-value) — `tarif_jp` (bawaan kode 10.000; **produksi terverifikasi Rp100.000**), `menit_per_jp` (bawaan 45, sah 1–240), `toleransi_selesai_menit` (bawaan 10, sah 0–240), `mode_gajian` (`bulanan|dua_mingguan`), `gajian_siklus_mulai` (jangkar), `judul_rekap`, `nama_yayasan`, `kota_ttd`, `jabatan_ttd`, `nama_ttd`, `logo_path`, `last_backup_at`, `rekap_cal:YYYY-MM` (kalender rekap per bulan).
- **Tabel khusus di luar settings** (karena GET settings terbuka untuk semua user login): `firebase_config` (Service Account FCM), `cron_otomatis_config` (kunci cron eksternal), `jadwal_pdf` (metadata PDF jadwal; berkas di Blob privat `jadwal/<id>.pdf`), `notif_settings` (saklar notifikasi), registri token FCM per user.
- **Seed:** 17 guru + 33 mapel ajar persis berkas DH sekolah (`INSERT OR IGNORE`, aman diulang).

### A.2 Auth & sesi

1. **Login satu pintu** (email + sandi bcrypt), tanpa pilih peran; peran/akses terdeteksi otomatis. Email kosong/sandi salah/user tanpa hash/nonaktif → 401 seragam.
2. **2FA TOTP sungguhan** (aplikasi authenticator): hanya untuk akun yang mengaktifkannya. Bila aktif: login mengembalikan `needTotp` + `pendingToken` (JWT purpose `totp-pending`, TTL 5 menit, membawa pilihan remember); kode diverifikasi di `/api/auth/verify-totp`. Toleransi jendela ±1 langkah 30 detik. Bila 2FA belum aktif: sesi langsung dibuat.
3. **Enrollment 2FA mandiri**: setup (secret + QR digambar lokal dari otpauth URL, tanpa layanan QR eksternal) → confirm kode pertama → `totp_enabled=1`. **Nonaktifkan 2FA wajib sandi akun + kode TOTP aktif**; sukses mencabut semua sesi lain.
4. **"Ingat perangkat ini"** (bawaan tercentang): refresh cookie persisten **30 hari, digeser maju tiap aplikasi dibuka**; tanpa centang = session cookie (berakhir saat browser/APK ditutup). Access token JWT 15 menit.
5. **Satu sesi aktif per akun**: login di perangkat lain mencabut sesi lama (`revoke_reason='other-device'`); perangkat lama menerima pesan jelas "Sesi berakhir karena akun masuk di perangkat lain" (juga notice `?alasan=perangkat-lain` di halaman login).
6. **Resume otomatis** (`ResumeGate` + refresh saat halaman login dibuka): sesi hidup → langsung ke dasbor (admin → `/admin`, guru → `/guru`, dual-role menghormati mode tersimpan).
7. **Lupa sandi = pengajuan, bukan reset langsung**: form publik (nama, email, sandi baru min 8, **tanpa konfirmasi sandi, tanpa OTP email**) → antrean ACC admin yang sama dengan pengajuan dari dalam akun (`via` dibedakan). Satu pengajuan `pending` per email (duplikat 409). Sandi lama tetap berlaku sampai di-ACC; saat ACC: hash diterapkan + **semua sesi guru dibatalkan**.
8. **Ganti sandi guru hanya lewat pengajuan + ACC admin** (tidak ada ganti langsung). Guru melihat tabel "Pengajuan saya" (status Menunggu ACC / Di-ACC — sandi baru aktif / Ditolak + catatan admin). Ganti sandi **langsung** hanya ada untuk admin (Pengaturan admin: sandi kini + baru ≥8 + ≠ lama; sesi lain dicabut).
9. **Riwayat login saya**: dicatat per login berhasil; tampil maks 5 entri dari API (UI menulis 10 — ketidakkonsistenan kecil di repo) di **Beranda** (guru & admin, kartu paling bawah); berisi perangkat, browser, OS, IP, waktu WIB, penanda "Sesi ini"; retensi 60 hari (pembersihan malas + cron harian). **Tidak ada riwayat login global semua akun** (sudah dihapus dari repo; endpoint global 404).
10. **Middleware** menjaga `/admin/**` (butuh akses admin) dan `/guru/**` (butuh tertaut data guru) dari klaim akses efektif di JWT.

### A.3 Peran & akses efektif

- Role tersimpan `admin|guru|admin_guru`, tetapi **akses efektif terdeteksi otomatis**: `isAdmin` dari role; `canTeach` bila `teacher_id` menunjuk baris guru yang benar-benar ada. Label: **Admin + Mengajar / Admin / Guru / Tanpa akses**.
- Akun dual-role punya **saklar mode Admin ⇄ Guru** (tersimpan `localStorage["presensi-mode"]`; berpindah mode me-refresh sesi dulu karena klaim JWT bisa basi).
- Baris data guru = baris `users` yang `teacher_id = id`-nya sendiri (konvensi dipakai rekap, direktori riwayat, statistik).

### A.4 Aturan pemilik (owner) — `lib/owner-server.ts`

- Tepat **satu pemilik** (`users.is_owner=1`): Nur Windasari (`nwindasari33@gmail.com`). `ensureOwner()` berjalan tiap dipanggil: backfill ke admin ber-email pemilik; bila tidak ada, ke **admin tertua** — kepemilikan pulih sendiri setelah restore backup lama.
- **Hanya pemilik** yang boleh: membuat akun berperan admin, promosi/demosi peran admin (POST/PATCH `/api/profiles`).
- **Akun pemilik beku bagi admin lain**: peran, tautan guru, status aktif, nama, email, sandi tidak bisa diubah admin lain; akun pemilik tidak bisa dihapus/dinonaktifkan admin lain.
- **Ganti nama/email akun pemilik — termasuk oleh pemilik sendiri — wajib kata sandi pemilik saat itu** (`owner_password`). Admin mana pun yang mengubah **email akunnya sendiri** wajib konfirmasi sandi sendiri; sesudahnya sesi perangkat lain akun itu dicabut (`revoke_reason='email-change'`).
- **Tidak ada admin (termasuk pemilik) yang bisa mencabut peran admin / menonaktifkan / menghapus akunnya sendiri.**
- **Pengajuan ganti sandi yang menyasar akun pemilik hanya boleh diputuskan pemilik** (menutup jalur ambil-alih via lupa sandi).
- Semua penolakan untuk admin lain memakai pesan netral **"Anda tidak memiliki izin untuk tindakan ini."** — UI pemilik **identik** dengan admin lain; tidak ada lencana/teks kepemilikan yang terlihat non-pemilik (aturan diam-diam).

### A.5 Alur guru

**Beranda guru** (`/guru`): LiburBanner (bila libur aktif) → kartu sambutan (nama + baris "Jabatan: …" dari jabatan akun) + tombol Presensi Mengajar / Presensi Piket / Slip Gaji Saya (tombol presensi `disabled` selama libur) → jalan pintas 7 → **kartu Sesi Berlangsung** (per sesi hari ini yang belum selesai efektif: mapel, jam, JP, ruang, pill Berlangsung, chip sisa waktu yang berdetak 30 detik tanpa polling, chip materi/piket, tombol Selesai/Tidak Selesai) → **StatTiles honor periode gajian berjalan dari server** (Sesi Hari Ini; JP Disetujui Periode/Bulan Ini; JP Piket bila >0; Estimasi Honor; label mengikuti mode gajian; periode belum mulai → notice + angka periode pertama) → kartu Cara Presensi 5 langkah → **kartu Riwayat Login Saya (paling bawah)**. Pemuatan per bagian terpisah (satu bagian gagal tidak mengosongkan Beranda).

**Presensi Mengajar** (`/guru/absen`): saklar ModePresensi (Mengajar|Piket) → BannerSesiAktif (bila ada sesi belum selesai) → selama libur form **digantikan** LiburBanner → form:
- Kelas & mapel: select dari **teaching_assignments milik sendiri** (`{jenjang} — {subject}`), pilihan pertama otomatis.
- Ruang/kelas (teks bebas opsional) dan Materi (teks bebas opsional) — **dua field terpisah**.
- Pukul mulai & selesai: **TimeSelect** kustom (selalu 24 jam format titik "20.00", langkah 5 menit, nilai bukan kelipatan 5 disisipkan persis). Jam mulai **mengikuti jam WIB berjalan** sampai guru mengubahnya sendiri; jam selesai **selalu dihitung ulang = mulai + JP × menit_per_jp** setiap JP/mulai berubah (edit manual selesai dihormati sampai JP/mulai berubah lagi).
- Jumlah JP: stepper **mulai 1, min 1, maks 8** (tidak diturunkan dari durasi).
- Tanggal mengajar: input tanggal, bawaan **hari ini WIB**.
- **Foto bukti WAJIB, kamera saja**: satu input `capture="environment"`, **tidak ada jalur galeri**. Waktu ambil dari **EXIF DateTimeOriginal** (fallback jam sekarang, WIB); foto **dikompresi maks ±1280px JPEG**; nama berkas dibakukan **`Bukti Presensi {Nama Guru} {tanggal} {jam ambil}.jpg`**.
- Validasi klien berurutan: sesi aktif → foto kosong → `selesai ≤ mulai`. Tombol kirim nonaktif selama kompresi/sesi aktif.
- **Penjaga server (POST /api/attendance) berurutan**: libur aktif → **403** berisi keterangan admin; **satu sesi aktif** → **409** (sesi `status≠tolak` + belum ditandai selesai + akhir terencana belum lewat; sesi lewat jamnya = efektif otomatis → tidak memblokir; sesi ditolak tidak memblokir); foto bukan gambar/ kosong → 400; tanggal/jam tidak sah → 400; JP bukan integer 1–8 → 400; assignment harus milik pemanggil → 422. Nama berkas disanitasi ulang di server. Status awal selalu **`menunggu`**; sukses memicu **push ke semua admin** (kegagalan push tidak menggagalkan kirim).

**Presensi Piket** (`/guru/piket`): form presensi yang sama dengan tambahan: **cari guru yang digantikan** (ketik nama/mapel; direktori guru aktif lain dari `/api/teachers`) → mapel **mengikuti guru yang diganti** (jalur jatuh: guru diganti belum punya mapel → pakai mapel pengganti sendiri + penjelasan tertulis; tetap tidak ada → boleh kirim tanpa mapel) → **alasan menggantikan WAJIB, maks 500 karakter** (ada penghitung). Server: menggantikan diri sendiri → 422; guru tidak ditemukan → 422; assignment harus milik guru diganti **atau** pengganti (mapel guru ketiga → 422). Honor piket tercatat di baris terpisah "Honor Guru Piket". **Repo tidak mengenal konsep klaim sesi jadwal piket** — anti-dobelnya adalah penjaga satu sesi aktif milik pengganti.

**Selesai Sesi** (dari Beranda/Riwayat/detail): dua tombol eksplisit —
- **Selesai** (mode `normal` → `manual`), dan **Tidak Selesai** (mode `dini`, **alasan wajib maks 300 karakter**, label hasil **"JP Tidak Selesai"**).
- Keduanya membuka sheet konfirmasi berisi **pratinjau hitungan pintar** yang diperbarui tiap 20 detik.
- **Hitungan pintar (`hitungJpSelesai`, satu-satunya sumber di `lib/selesai.ts`)**: JP dibayar dari **durasi nyata** (jam mulai tercatat → jam tombol ditekan, jam server WIB): JP tuntas = floor(durasi ÷ menit_per_jp); sisa menuju JP penuh terakhir **≤ toleransi efektif** (`min(toleransi setting, menit_per_jp − 1)`; bawaan toleransi 10 menit) → dihitung penuh; **hanya JP yang belum tuntas yang hangus**; selesai di/setelah akhir terencana → JP penuh. Hasil **dibekukan** ke baris (`jp_aktual`, `menit_awal`, `toleransi_menit`, `selesai_at`) — perubahan setting belakangan tidak menulis ulang sejarah. `jp_aktual` dari klien diabaikan. Sudah ditandai → 409 (update bersyarat `selesai_jenis IS NULL`).
- **Selesai otomatis**: sesi tak ditandai yang akhir terencananya lewat berstatus efektif `otomatis` (dihitung malas di setiap pembacaan; JP penuh) — dan **cron eksternal per menit** menuliskannya permanen (`selesai_at` = akhir terencana persis) + mengirim **pengingat push ±10 menit sebelum sesi berakhir** (sekali per sesi).
- **Keterangan Gaji** per sesi (di riwayat guru, verifikasi admin, riwayat admin, slip): "Dihitung {jpEfektif} JP dari {jpRencana} JP × Rp{tarif} = Rp{total}" + baris pengurangan dari fakta beku; tidak tampil selama sesi masih berlangsung.

**Riwayat guru** (`/guru/riwayat`): semua sesi milik sendiri (server menyaring; LIMIT 500) sebagai daftar baris → detail satu halaman (deep-link `?sesi=<id>`). Baris: thumbnail foto (ketuk → lightbox, tidak membuka detail), judul mapel, jam, JP efektif, jam presensi WIB, tanggal menonjol, pill status verifikasi + lencana Piket + status selesai (Berlangsung/Selesai/Selesai Otomatis/JP Tidak Selesai). Detail: foto besar, InfoCard (Mengajar — bila dini: "Dijalankan X JP dari Y JP", Presensi, Tanggal, Ruang, Materi), PiketInfo (menggantikan siapa + alasan), Keterangan Gaji, AlasanTolak ("Ditolak tanpa alasan tertulis." bila kosong), tombol Selesai/Tidak Selesai bila masih berlangsung. Foto hilang → placeholder jujur ("Foto terhapus otomatis (lebih dari 60 hari)"). **Lightbox foto: tanpa zoom/pinch** (tutup via ×/latar/Escape).

**Honor guru** (`/guru/honor`): rincian 1 periode gajian milik sendiri. Konteks periode dari **penyelesai terpusat server** (`/api/periode`: mode, jangkar, periode aktif, periode pertama, daftar) — klien **dilarang membentuk kunci periode sendiri** (pernah menyebabkan 400 di mode 2 Minggu). Pemilih periode: bulanan = select; 2 Minggu = sheet berkelompok **Tahun → Bulan mulai**, daftar **hanya dari periode pertama s.d. periode berjalan** + chip status Arsip/Sedang Berjalan/Akan Datang. Isi: Honor Mengajar (JP × tarif), **Honor Guru Piket (selalu tampil walau 0 JP)**, Jumlah JP Di-ACC, Tunjangan Jabatan, Bonus, Potongan, Total diterima; Bonus/Potongan bisa diketuk → sheet rincian **per entri penyesuaian**. Hanya sesi `acc` yang dihitung. Tombol ke Slip Gaji PDF mode periode.

**Slip Gaji PDF** (`/guru/slip` + `/api/guru/slip/pdf`): slip resmi **PDF asli dari server (pdfkit)** — pembangun data & PDF **sama persis** dengan slip admin; server memaksa cakupan ke guru pemanggil. Mode: **Harian** (tanggal) | **Periode Gajian** | (di admin juga Bulanan). Pratinjau = modal pdf.js layar penuh (pas lebar, zoom tombol ×1,25 rentang 0,5–3×, pinch dengan render ulang di skala final, geser). Isi slip: kepala surat + logo; baris per sesi Di-ACC (tanggal, mapel, jam, JP, keterangan selesai); ringkasan **Honor Mengajar** dan **Honor Guru Piket** terpisah (baris piket tetap tampil walau 0); Tunjangan Jabatan penuh per periode (hanya mode periode/bulanan); penyesuaian **dirinci per entri**; total + **Terbilang** bahasa Indonesia; dua blok tanda tangan bergambar **TTD digital** (penerima = guru; penanda tangan = pemegang jabatan "Kepala Sekolah", fallback settings `nama_ttd/jabatan_ttd/kota_ttd`). **V2 melampaui repo (2026-12-11, desain disetujui user)**: kop nama sekolah dari pengaturan, nomor slip deterministik, kotak hero total bersih + stempel status cair/metode pembayaran, kelompok A. Penerimaan (mengajar per jenjang SMP/SMA + piket selalu tampil + tunjangan/bonus berkategori) / B. Potongan + subtotal + Total Bersih (A−B), rincian sesi berkelompok per hari dengan subtotal harian, kotak "Belum termasuk slip ini" (menunggu/ditolak/JP hangus), kode verifikasi dari isi slip, cek silang angka sebelum terbit (slip tidak konsisten ditolak), halaman Honor selaras + tombol Bagikan PDF.

**Jadwal guru** (`/guru/jadwal`): **daftar PDF jadwal yang diunggah admin** (judul, nama berkas, ukuran, tanggal unggah WIB) — ketuk membuka penampil PDF asli (pdf.js) dari route file terautentikasi; pathname penyimpanan tidak pernah terekspos. Kosong → "Belum ada jadwal pelajaran yang diunggah admin."

**Pengaturan guru** (`/guru/pengaturan`) — 3 kartu saja:
1. **Ajukan penggantian kata sandi** (sandi baru min 8 + catatan opsional; petunjuk 3 langkah; bila ada pengajuan pending, form diganti notice; tabel Pengajuan saya).
2. **2FA** (komponen TotpSetup, §A.2).
3. **TTD Digital** (komponen TtdSetup): tanda tangan **digambar di canvas** (dua lapis: panduan garis putus-putus tidak ikut tersimpan; goresan pointer; tepi transparan dipangkas → PNG ≤500 KB, magic-byte & dimensi divalidasi server); pratinjau + Ganti/Hapus (modal konfirmasi); TTD tercetak otomatis di slip; belum punya = kolom kosong untuk tanda tangan basah.
- Perubahan data diri/mapel **tidak** diajukan dari pengaturan guru — diubah langsung oleh admin di Data Guru. Tidak ada menu kontak/foto profil/bantuan di repo.

**Notifikasi guru**: token FCM didaftarkan dari APK lewat jembatan `window.PresensiNative.getToken()` / event `presensi-token` (`PushBridge`, tanpa UI); browser biasa tidak melakukan apa-apa.

### A.6 Alur admin

Navigasi: sidebar 15 menu; tab bar bawah 5 (Verifikasi · Rekap · Beranda tengah · Data Guru · Pengaturan).

1. **Beranda admin** (`/admin`): 3 statistik dari `/api/admin/overview` (presensi menunggu verifikasi; guru aktif; pengajuan sandi menunggu ACC) → kartu Antrean Verifikasi (bila >0) → kartu Menu Mengajar + ringkasan mengajar pribadi (khusus dual-role) → **Jalan Pintas 11 tautan** → kartu **Riwayat Login Saya** (personal, paling bawah).
2. **Verifikasi** (`/admin/verifikasi`): antrean semua presensi `menunggu` lintas guru: thumbnail foto (route terautentikasi; placeholder bila terhapus), nama, mapel, jam, **JP efektif**, chip Menunggu/Piket/status selesai. Ketuk → detail (foto besar/lightbox, InfoCard, PiketInfo, **Keterangan Gaji**, alasan tolak lama). **ACC / Tolak** via PATCH: Tolak membuka modal — **4 chip alasan cepat** ("Foto bukti tidak jelas", "Tanggal/jam tidak sesuai", "Bukan foto kegiatan mengajar", "Duplikat presensi") + teks bebas **opsional maks 500** → tersimpan sebagai `alasan_tolak`, tampil ke guru; ACC meng-NULL-kan alasan tolak. Keputusan memicu push ke guru (ACC memuat JP efektif × tarif; Tolak memuat alasan). Ditolak tidak masuk honor/rekap. **Tidak ada tombol "Batalkan keputusan"** di repo — keputusan final dari halaman ini.
3. **Riwayat Presensi Semua Guru** (`/admin/riwayat`): 2 langkah — direktori guru (cari nama/mapel, jumlah sesi, praseleksi `?guru=`) → per guru: ringkasan **seumur hidup** (total sesi, total JP Di-ACC, estimasi gaji = JP × tarif) + saringan bulan/tahun untuk daftar + **pagination server 25/halaman**; ketuk sesi → detail yang sama dengan Verifikasi.
4. **Rekap & Export** (`/admin/rekap`): tabel **persis format Daftar Hadir (DH) yayasan**: per guru → per mapel → JP per tanggal + total JP + honor; hanya `acc`; JP efektif; **JP piket masuk ke guru pengganti**. Dua tampilan: **Periode** (mode gajian aktif) dan **Bulanan** (selalu ada di kedua mode); pemilih berkelompok Tahun→Bulan/blok + chip status; pilihan terakhir tersimpan & divalidasi ulang. Statistik atas (jumlah guru, total JP, total honor). Kolom Bonus/Potongan per guru bisa diketuk → rincian per entri. Penanda jumlah sesi "JP tidak selesai" per guru. **Pengaturan Kalender Rekap per bulan**: jumlah hari/kolom + daftar tanggal diblok merah (bawaan: hari kalender asli + Minggu merah) + simpan dengan verifikasi baca-ulang + kembalikan ke bawaan. **Kartu Logo Sekolah ada di halaman ini** (unggah/ganti/hapus logo). Tombol **Download file rekap** mengikuti tampilan yang terbuka.
5. **Ekspor Excel** (`/api/export` + ExcelJS): nama `DH_YYYY-MM.xlsx` / `DH_<dari>_<sampai>.xlsx`; satu sheet "Sheet1"; judul 2 baris dari settings; kepala tabel hijau; baris nomor kolom kuning; Minggu merah; kolom No, Nama, Kelas, Bid. Study, tanggal-tanggal (bulanan: jumlah hari kalender rekap; 2 Minggu: 14 kolom blok nomor tanggal asli), Jumlah JP, tarif, Jumlah Honor, Tunjangan, Bonus, Potongan, Total; baris JUMLAH TOTAL; blok tanda tangan. **Semua nilai ditulis sebagai angka hasil hitung, BUKAN rumus Excel** (ExcelJS tidak menyimpan hasil rumus; penampil Android akan menampilkan "-").
6. **Honor & Penyesuaian** (`/admin/honor`): (a) **Pengaturan tarif & JP**: `tarif_jp`, `menit_per_jp`, `toleransi_selesai_menit` (simpan per kunci, divalidasi rentang di server). (b) **Penyesuaian per guru**: pilih periode & guru & tanggal efektif → **kartu berulang** Bonus (+)/Pengurangan Gaji (−), tiap kartu Alasan dari **katalog jenis atau "Lainnya"** (alasan bebas wajib) + Nominal; **simpan batch atomik** (satu kartu gagal = seluruh batch ditolak); daftar entri periode + hapus per entri. Pada mode 2 Minggu, tanggal efektif sebelum jangkar ditolak. (c) **Kelola Jenis Penyesuaian**: tambah nama + arah (Penambah/Pengurang), jumlah pemakai, hapus diguard (bawaan terkunci 403, terpakai 409).
7. **Slip Gaji Guru (admin)** (`/admin/slip`): pilih guru dari direktori + mode **Harian | Periode Gajian | Bulanan**; pratinjau PDF asli dalam modal + Unduh PDF; praseleksi via query dari Data Guru/Honor/Rekap. Mode tak dikenal ditolak 400.
8. **Data Guru & Mapel** (`/admin/guru`): daftar baris guru (nama + lencana peran/Nonaktif/2FA + **lencana jabatan**, baris mapel per jenjang, "Buka ›"), cari nama/mapel, filter Aktif/Nonaktif/Semua, pagination kotak. **Tambah Guru**: nama, email akun, sandi awal (opsional — tanpa sandi = data guru tanpa akun login; form min 8), peran akun, tunjangan (Rp), tautan data guru. **Halaman edit penuh**: (a) Ubah Data & Akun Login (nama, email, sandi awal/reset, peran, tunjangan, tautan, saklar aktif; perubahan akun sensitif memunculkan modal konfirmasi sandi — aturan pemilik §A.4); (b) **Kelola Mapel per guru**: pilih **jenjang dulu**, lalu mapel dari **dropdown katalog** (bukan ketik bebas); duplikat 409; (c) **Kelola Jabatan per guru** dari katalog jabatan; (d) **Zona Berbahaya**: Nonaktifkan/Aktifkan; Hapus — **guru dengan riwayat presensi >0 tidak bisa dihapus permanen (409), hanya dinonaktifkan**; data guru yang masih jadi tautan akun lain ditolak 409.
9. **Setting Mapel** (`/admin/mapel`): katalog data induk per jenjang (akordeon SMP|SMA eksklusif, cari, tambah di dalam seksi, "dipakai N guru", hapus diguard modal + server 409, duplikat per jenjang case-insensitive 409).
10. **Setting Jabatan** (`/admin/jabatan`): pola sama tanpa jenjang. Jabatan dipakai untuk lencana guru dan penanda tangan slip ("Kepala Sekolah"). Tunjangan mengikuti `position_allowance` **per guru**, bukan per jabatan.
11. **Jadwal Pelajaran (admin)** (`/admin/jadwal`, duplikat sebagai kartu Setting Jadwal di Pengaturan): unggah **judul wajib (maks 200) + PDF maks 15 MB**; berkas diunggah **langsung dari browser ke Blob** lewat token (tidak lewat body server); metadata didaftarkan (server memvalidasi `blob_path` berawalan `jadwal/` + berakhiran `.pdf`); daftar semua jadwal (judul, nama berkas, ukuran, tanggal) + pratinjau + hapus (modal); **yang tampil ke guru = daftar, "aktif" = baris terbaru**; unggah memicu push `jadwal_baru` ke semua guru.
12. **Libur** (`/admin/libur`): tambah rentang (mulai, selesai ≥ mulai, **keterangan wajib maks 500**); daftar + status terhitung WIB (Berlangsung/Akan Datang/Selesai); hapus per periode (modal). Efek: presensi baru ditolak server 403; sesi berjalan tetap bisa diselesaikan; banner di sisi guru.
13. **Akun & Keamanan** (`/admin/keamanan`): antrean **pengajuan ganti sandi** (nama, email, waktu WIB, asal "dari halaman lupa sandi"/"dari akun guru") → **ACC — aktifkan sandi baru** / **Tolak** (catatan opsional); tabel **Riwayat keputusan**; kartu 2FA akun saya. (ACC sandi hanya di sini, walau hitungan antreannya tampil di Beranda admin.)
14. **Notifikasi** (`/admin/notifikasi`): **koneksi Firebase** — tempel Service Account JSON (tersimpan di tabel khusus; yang tampil hanya metadata tersamar: project_id, client_email, waktu simpan; private key tidak pernah ditampilkan) + hapus koneksi; **saklar induk "Semua Notifikasi" + saklar per jenis** (5 jenis, bawaan aktif); **Kirim Notifikasi Khusus** (judul ≤80, isi ≤300; penerima: Semua Perangkat [topik FCM] / Semua Guru / Semua Pengguna / Satu Guru Tertentu dari dropdown berisi jumlah perangkat per guru; modal konfirmasi; hasil jujur terkirim/gagal/tanpa perangkat); **Kirim Uji** ke perangkat admin sendiri (mengabaikan saklar); ringkasan jumlah perangkat terdaftar.
    - **5 jenis notifikasi otomatis**: `presensi_menunggu` → Admin; `presensi_acc` → guru pemilik presensi; `presensi_tolak` → guru pemilik presensi; `jadwal_baru` → semua guru; `pengingat_sesi` → guru pemilik sesi. FCM HTTP v1 diimplementasikan manual (JWT RS256 Service Account → OAuth2 → `fcm.googleapis.com/v1/.../messages:send` per token); token `UNREGISTERED` dibersihkan otomatis; `kirimPush` tidak pernah melempar (kegagalan push tidak menggagalkan aksi bisnis).
15. **Backup & Data** (`/admin/backup`): **Info Database** (statistik: guru total/aktif, akun ber-email, mapel, penugasan, jabatan, presensi per status, pengajuan pending, penyesuaian, waktu backup terakhir) → **Backup Database**: satu JSON `{app:"presensi-gaji-guru", kind:"backup", schema_version:1, exported_at, tables:{…}}` berisi **9 tabel** (users, holidays, subjects, positions, teaching_assignments, teacher_positions, attendance, adjustments, password_change_requests) + settings sebagai objek; **tidak memuat** foto/blob, sessions, firebase_config, cron_otomatis_config, login_history, TTD — dan **memuat hash sandi & rahasia TOTP** (berkas rahasia) → **Restore**: ringkasan lokal berkas → wajib **kata sandi admin sendiri + checkbox** → server memvalidasi dari nol, membuat **backup pengaman otomatis** (diunduh klien), menerapkan dalam **satu transaksi**, lalu **semua sesi dicabut** → **Zona Berbahaya**: *Hapus Semua Data Presensi* (frasa ketik persis `HAPUS PRESENSI`) dan *Reset Total* (frasa persis `RESET TOTAL`), masing-masing + sandi sendiri + checkbox. Reset Total menghapus presensi, penyesuaian, pengajuan, libur, penugasan, katalog mapel & jabatan, dan **semua users selain yang dipertahankan** (admin pelaku **dan akun pemilik**); akun yang dipertahankan di-`teacher_id = NULL`-kan; **settings dipertahankan apa adanya**; semua sesi dicabut.
16. **Pengaturan admin** (`/admin/pengaturan`): kartu Ganti Kata Sandi Saya (langsung, §A.2.8), 2FA akun saya, TTD Digital akun saya, **Mode Gajian** (Per Bulan | Per 2 Minggu + jangkar "Periode gajian pertama dimulai"; penjelasan blok 14 hari dihitung dari jangkar, tidak ada periode tersimpan), ringkasan Notifikasi & Firebase, **Cron Eksternal — Selesai Otomatis** (buat kunci/acak ulang/saklar aktif; URL siap tempel; pantau terakhir jalan & jumlah; kunci disimpan di tabel khusus, tidak pernah lewat `/api/settings`), Setting Jadwal. **Tidak ada editor** untuk pengaturan dokumen (`judul_rekap`, `nama_yayasan`, `kota_ttd`, `jabatan_ttd`, `nama_ttd`) — nilainya bawaan kode di repo (celah di repo juga).

### A.7 Sistem, cron, APK

- **Cron bawaan Vercel** (harian 09.15 WIB, `CRON_SECRET`): hapus **berkas foto** presensi yang tanggal mengajarnya >60 hari (data presensi tetap, `photo_url` di-NULL-kan) + hapus `login_history` >60 hari.
- **Cron eksternal per menit** (cron-job.org, kunci per aplikasi): tulis selesai `otomatis` + pengingat sesi (§A.5).
- **Foto bukti privat**: disimpan di Vercel Blob privat, disajikan hanya lewat route terautentikasi `/api/foto/[id]`; pathname tidak pernah terekspos ke klien.
- **APK Android** (`apk/`): pembungkus WebView (package `id.yppiqomatur.absensi`) + FCM (PresensiMessagingService, token store, subscribe topik `semua-perangkat`), kamera langsung untuk foto bukti, pull-to-refresh; versi terakhir v1.8. Keystore rilis ada di repo, sandinya disimpan pemilik di luar repo.
- **Panduan penggunaan** resmi (PDF) untuk admin & guru di `panduan/`.

---

## B. Tabel Perbandingan Repo vs V2

### B.1 Auth & sesi

| # | Fitur / alur | Repo acuan | Presensi V2 saat ini | Status |
|---|---|---|---|---|
| 1 | Login email + sandi, peran terdeteksi otomatis | Satu form; admin→`/admin`, guru→`/guru`, dual-role sesuai mode | 3 akun dummy klien; guru→`/beranda`, admin/pemilik→`/admin` | SAMA (alur; V2 masih dummy klien) |
| 2 | Login dengan NIP | Tidak ada — email saja | NIP atau email diterima untuk guru dummy | **V2 SAJA** |
| 3 | 2FA TOTP authenticator (QR + secret, enrollment mandiri) | Ya; kode berubah tiap 30 detik; jendela ±1 langkah | Kode tetap `123456` untuk semua akun; tidak ada enrollment/QR | BEDA |
| 4 | 2FA hanya bila user mengaktifkannya | Ya — belum aktif = login langsung bersesi | OTP selalu diminta untuk semua akun dummy | BEDA |
| 5 | Layar kode 2FA | 1 kolom tunggal 6 digit | 6 kotak OTP terpisah | SAMA (beda UI saja — diperbolehkan) |
| 6 | "Ingat perangkat ini" 30 hari geser | Ya, bawaan tercentang; tanpa centang = session cookie | Tidak ada; sesi hanya penanda localStorage | BELUM ADA |
| 7 | Satu sesi per akun (login perangkat lain mencabut + pesan) | Ya | Tidak ada | BELUM ADA |
| 8 | Resume otomatis saat aplikasi dibuka | Ya (ResumeGate + refresh) | Tidak ada; selalu mulai dari form login | BELUM ADA |
| 9 | Lupa kata sandi → pengajuan antrean ACC | Form publik nama+email+sandi baru; 1 pending per email | Tautan "Lupa Kata Sandi?" statis/mati | BELUM ADA |
| 10 | Ganti sandi guru via pengajuan + ACC + tabel pengajuan saya | Ya, dari Pengaturan guru; status + catatan admin terlihat | Ada pengajuan dari `/pengaturan/ubah-sandi` (meter kekuatan, status lokal sederhana); tanpa tabel riwayat pengajuan, tanpa jalur lupa sandi | BEDA |
| 11 | Nonaktifkan 2FA wajib sandi + kode TOTP | Ya; sesi lain dicabut | Modal sandi dummy saja | BEDA |
| 12 | Kode cadangan 2FA (8 kode) | Tidak ada | Ada halaman kode cadangan (contoh + buat ulang) | **V2 SAJA** |
| 13 | Riwayat login saya (perangkat/IP/browser, 60 hari) | Ya, kartu paling bawah Beranda | Tidak ada | BELUM ADA |
| 14 | Keluar akun dengan modal konfirmasi + layar "Sedang keluar…" | Ya | Keluar langsung ke `/` | BEDA |

### B.2 Peran & pemilik

| # | Fitur / alur | Repo acuan | Presensi V2 saat ini | Status |
|---|---|---|---|---|
| 15 | Akses efektif otomatis (admin tertaut guru = Admin + Mengajar) | Ya; role `admin_guru`; saklar mode Admin⇄Guru | Peran kaku per akun dummy (guru/pemilik/admin); admin tidak bisa mengajar; tidak ada saklar mode | BEDA |
| 16 | Hanya pemilik menambah/mengurangi admin | Ya (membuat akun admin, promosi, demosi) | Ya di `/admin/kelola-admin` (tambah/cabut; diam-diam) | SAMA |
| 17 | Pemilik tidak bisa mencabut/menonaktifkan dirinya | Ya | Ya (baris pemilik & baris sendiri tanpa tombol) | SAMA |
| 18 | Akun pemilik beku bagi admin lain (nama/email/sandi/peran/tautan/aktif/hapus) | Ya, 403 netral | Tidak ada — edit guru V2 tidak mengenal perlindungan akun pemilik | BEDA |
| 19 | Ganti nama/email pemilik wajib sandi pemilik; ganti email sendiri wajib sandi sendiri | Ya | Tidak ada | BELUM ADA |
| 20 | Pengajuan sandi menyasar pemilik hanya diputuskan pemilik | Ya | Tidak ada | BELUM ADA |
| 21 | Backfill pemilik otomatis setelah restore (email → admin tertua) | Ya | Tidak ada (konsep backend) | BELUM ADA |

### B.3 Guru — Beranda & presensi

| # | Fitur / alur | Repo acuan | Presensi V2 saat ini | Status |
|---|---|---|---|---|
| 22 | Beranda: sambutan + jabatan akun | Nama + "Jabatan: …" dinamis | Nama + pil mapel statis "Matematika · SMP/SMA" | BEDA |
| 23 | Beranda: kartu Sesi Berlangsung interaktif (sisa waktu berdetak, tombol Selesai/Tidak Selesai) | Ya | Kartu sesi statis dekoratif; tombol "Presensi Sekarang" menuju form | BELUM ADA |
| 24 | Beranda: statistik honor periode gajian berjalan (mode-aware, dari resolver) | Ya | Angka contoh tetap "36 JP / 18 sesi / Rp 1.080.000" | BEDA |
| 25 | Beranda: banner libur + tombol presensi nonaktif | Ya | Banner hanya di form presensi/piket; tombol Beranda tetap aktif | BEDA |
| 26 | Form presensi: mapel dari assignments milik sendiri | Ya (`{jenjang} — {subject}`) | Pilihan tetap 3 kelas contoh (7A/8A/9B) | BEDA |
| 27 | Field Ruang & Materi terpisah (opsional) | Ya | Tidak ada ruang; materi menyatu di "Catatan (Opsional)" | BEDA |
| 28 | Jam mulai/selesai: TimeSelect titik 24 jam; mulai mengikuti WIB; selesai = mulai + JP × menit/JP | Ya | **Tidak ada field jam sama sekali**; hanya kotak info statis "Area Sekolah / 09.05 WIB" | BEDA (besar) |
| 29 | Tanggal mengajar dapat dipilih (bawaan hari ini WIB) | Ya | Tidak ada field tanggal | BELUM ADA |
| 30 | JP stepper 1–8 | Ya (mulai 1) | Stepper min 1, tanpa batas maks 8 | BEDA |
| 31 | Foto bukti wajib | Ya | Foto sudah terisi gambar contoh; bisa diganti | BEDA |
| 32 | Foto kamera SAJA (tanpa galeri) | Ya (`capture="environment"`) | Pemilih berkas biasa (galeri bisa) | BEDA |
| 33 | Kompresi foto ±1280px + nama berkas baku dari EXIF | Ya | Tidak ada | BELUM ADA |
| 34 | Penjaga satu sesi aktif (banner + tolak 409) | Ya | Tidak ada | BELUM ADA |
| 35 | Presensi ditolak saat libur (keterangan admin tampil) | Ya (403 server + banner) | Ya — spanduk + tombol kirim mati dari data libur lokal | SAMA (alur; penegakan V2 di klien) |
| 36 | Selesai Sesi — tombol "Selesai" (manual) | Ya | Tidak ada konsep sesi berjalan/selesai | BELUM ADA |
| 37 | "Tidak Selesai" (dini) + alasan wajib ≤300 + label "JP Tidak Selesai" | Ya | Tidak ada | BELUM ADA |
| 38 | Selesai otomatis saat jam berakhir (lazy + cron per menit) | Ya | Tidak ada | BELUM ADA |
| 39 | Hitungan pintar JP (durasi nyata, toleransi bawaan 10 mnt, hasil dibekukan) | Ya | Tidak ada — JP selalu penuh dari stepper | BELUM ADA |
| 40 | Keterangan Gaji per sesi (riwayat/verifikasi/slip) | Ya | Tidak ada | BELUM ADA |
| 41 | Pengingat push ±10 menit sebelum sesi berakhir | Ya (via cron) | Tidak ada | BELUM ADA |

### B.4 Guru — piket, riwayat, honor, slip, jadwal, pengaturan

| # | Fitur / alur | Repo acuan | Presensi V2 saat ini | Status |
|---|---|---|---|---|
| 42 | Piket: cari guru diganti (nama/mapel), mapel mengikuti guru itu, fallback mapel sendiri + penjelasan | Ya | Dropdown 3 guru tetap; memilih **sesi jadwal** dari daftar statis per guru/tanggal | BEDA (konsep berbeda) |
| 43 | Piket: alasan wajib (maks 500 + penghitung) | Ya | Alasan wajib (tanpa batas/penghitung) | SAMA (alur; tambah batas 500) |
| 44 | Anti-dobel piket | Penjaga satu sesi aktif milik pengganti | Klaim sesi per perangkat (localStorage); sesi terklaim guru lain nonaktif | BEDA (mekanisme V2 tidak ada di repo) |
| 45 | Riwayat: semua sesi sendiri, daftar→detail, deep-link `?sesi=` | Ya (LIMIT 500, tanpa filter status) | 3 kartu contoh 1 bulan + filter pil status + ringkasan bulanan | BEDA |
| 46 | Detail sesi lengkap (ruang, materi, jam presensi, PiketInfo, Keterangan Gaji, alasan tolak) | Ya | 3 halaman detail contoh (Di-ACC/Piket/Ditolak) tanpa ruang/materi/keterangan gaji | BEDA |
| 47 | Foto bukti di detail bisa dibuka (lightbox tanpa zoom) | Ya (klik thumbnail juga) | Popup foto pinch 1–3× saja (sesuai keputusan user) | SAMA (alur; zoom beda UI) |
| 48 | Banding atas presensi ditolak | Tidak ada — ditolak final | Ada form banding lokal di `/detail-ditolak` | **V2 SAJA** |
| 49 | Pengajuan izin/absen (mode Beberapa Hari / Mapel-JP, kategori, bukti ≤5 MB) | **Tidak ada fitur izin di repo** | Ada `/izin` lengkap + integrasi ke piket & riwayat | **V2 SAJA** |
| 50 | Honor: pemilih periode resolver (Tahun→Bulan/blok, chip status, daftar terbatas) | Ya | 2 pil periode contoh tetap | BEDA |
| 51 | Honor: baris Mengajar & Piket terpisah, piket selalu tampil; rincian bonus/potongan per entri | Ya; hanya sesi `acc`; tarif dari settings | Komponen contoh desain (Gaji Pokok, Tunjangan, Honor 18 JP × Rp30.000, Piket) dihitung dari data contoh; tanpa rincian per entri | BEDA |
| 52 | Slip Gaji PDF asli (pdfkit; pratinjau pdf.js; mode Harian/Periode/Bulanan; Terbilang; TTD dua pihak) | Ya | Tombol "Unduh Slip (PDF)" statis/mati | BELUM ADA |
| 53 | Jadwal guru: daftar PDF admin + penampil PDF asli | Ya | Pemilih hari + 3 sesi contoh Senin + 1 kartu PDF berbadan kosong (nama berkas dari admin lokal) | BEDA |
| 54 | Pengaturan guru = 3 kartu (pengajuan sandi, 2FA, TTD) | Ya | 4 menu (Informasi, Keamanan 2FA, Notifikasi statis, Bantuan) + ubah sandi & kode cadangan sebagai subhalaman | BEDA |
| 55 | TTD Digital guru (gambar canvas → tercetak di slip) | Ya | Tidak ada | BELUM ADA |
| 56 | Informasi pribadi read-only + "Ajukan Perubahan Data" | Tidak ada pengajuan perubahan data; admin yang mengubah | Ada halaman informasi + tombol ajukan (statis) | **V2 SAJA** |
| 57 | Ubah kontak WA/alamat sendiri | Tidak ada field kontak di profil repo | Ada, tersimpan lokal | **V2 SAJA** |
| 58 | Ganti foto profil sendiri | Tidak ada foto profil di repo | Ada (canvas 256px → localStorage) | **V2 SAJA** |
| 59 | Halaman Bantuan & FAQ | Tidak ada (Petunjuk bernomor di tiap halaman) | Ada halaman bantuan (cari + akordeon) | **V2 SAJA** |
| 60 | Notifikasi push FCM ke guru (ACC/tolak/jadwal/pengingat) | Ya, token via jembatan APK | Tidak ada | BELUM ADA |

### B.5 Admin

| # | Fitur / alur | Repo acuan | Presensi V2 saat ini | Status |
|---|---|---|---|---|
| 61 | Beranda admin: statistik antrean verifikasi, guru aktif, pengajuan sandi pending; Jalan Pintas 11 | Ya | Statistik desain (24 hadir / menunggu terhitung lokal / 2 izin-piket), Menu Cepat 4, Perlu Tindakan 3 | BEDA |
| 62 | Verifikasi: antrean lintas guru + foto + JP efektif + detail + Keterangan Gaji | Ya | 5 item contoh statis; tanpa foto/detail sesi/keterangan gaji | BEDA |
| 63 | Tolak dengan 4 chip alasan + teks opsional ≤500; ACC membersihkan alasan | Ya (3 chip di V2, teks tanpa batas eksplisit) | Chip 3 ("Foto bukti kurang jelas", dll.) | BEDA (ringan) |
| 64 | Keputusan verifikasi final (tanpa undo) | Ya | Ada "Sudah Diproses" + tombol **Batalkan** (undo) | BEDA (V2 menambah undo) |
| 65 | Riwayat presensi semua guru (direktori → per guru seumur hidup, pagination 25) | Ya | Tidak ada halaman riwayat admin | BELUM ADA |
| 66 | Rekap format DH (guru→mapel→JP per tanggal; tampilan Periode & Bulanan) | Ya | Daftar ringkas per guru (JP, %, sesi) 2 periode contoh | BEDA (besar) |
| 67 | Ekspor Excel DH persis (angka hasil hitung, blok TTD) | Ya | Ekspor CSV sederhana dari data contoh | BELUM ADA |
| 68 | Pengaturan kalender rekap per bulan (hari + tanggal merah) | Ya | Tidak ada | BELUM ADA |
| 69 | Pengaturan tarif_jp, menit_per_jp, toleransi_selesai | Ya (di Honor & Penyesuaian) | Tidak ada pengaturan tarif/menit/toleransi | BELUM ADA |
| 70 | Penyesuaian honor per guru (kartu bonus/pengurangan berulang, alasan katalog/Lainnya, tanggal efektif, batch atomik, hapus entri) | Ya | Tidak ada — halaman gaji V2 memakai dataset bersih tetap | BELUM ADA |
| 71 | Katalog jenis penyesuaian (CRUD + guard bawaan/terpakai) | Ya | Tidak ada | BELUM ADA |
| 72 | Slip Gaji admin (pilih guru, 3 mode, pratinjau + unduh PDF) | Ya | Modal ringkasan slip teks di halaman gaji | BELUM ADA |
| 73 | Pencairan gaji ("Cairkan", status Sudah Cair) | **Tidak ada di repo** — slip hanya dokumen | Ada di `/admin/gaji` (per guru & semua, modal konfirmasi) | **V2 SAJA** |
| 74 | Data guru: cari + filter Aktif/Nonaktif/Semua + pagination + lencana peran/2FA/jabatan | Ya | 6 guru contoh; cari + filter jenjang; tanpa pagination/status aktif/lencana 2FA | BEDA |
| 75 | Tambah/edit guru penuh (email, sandi awal, peran, tunjangan, tautan guru, saklar aktif) | Ya | Form nama/email/NIP/mapel-teks/jenjang saja | BEDA |
| 76 | Kelola mapel per guru dari dropdown katalog (jenjang dulu, anti-duplikat) | Ya | Mapel teks bebas di form guru; katalog terpisah | BEDA |
| 77 | Kelola jabatan per guru + katalog Setting Jabatan | Ya | Tidak ada konsep jabatan sama sekali | BELUM ADA |
| 78 | Zona Berbahaya guru (nonaktifkan; hapus diguard riwayat) | Ya | Tidak ada | BELUM ADA |
| 79 | Setting Mapel katalog (dipakai N guru, guard hapus, anti-duplikat) | Ya | Ada di `/admin/data` (Kelola Mapel) dengan guard serupa | SAMA |
| 80 | Jadwal admin: banyak PDF (judul wajib, maks 15 MB, daftar + pratinjau + hapus; terbaru tampil ke guru) | Ya | Satu berkas aktif + riwayat arsip; maks 10 MB; metadata lokal | BEDA |
| 81 | Libur: CRUD rentang + keterangan wajib + status terhitung | Ya (keterangan maks 500) | Ya, setara | SAMA |
| 82 | Keamanan: antrean pengajuan sandi (akun + lupa sandi) ACC/Tolak + riwayat keputusan | Ya, satu halaman Keamanan | Terpecah: reset sandi di `/admin/data` (ACC saja), ubah sandi di `/admin/pengajuan`; tanpa Tolak & riwayat keputusan | BEDA |
| 83 | Notifikasi admin: Firebase Service Account, saklar per jenis + induk, kirim khusus bertarget, kirim uji | Ya (FCM penuh) | Form kirim notifikasi sederhana, sukses lokal; tanpa Firebase/saklar/uji | BEDA (besar) |
| 84 | Backup & Data: statistik Info Database | Ya | Tidak ada | BELUM ADA |
| 85 | Backup JSON lengkap (9 tabel + settings) | Ya | Backup hanya kunci localStorage `presensi-v2:*` | BEDA |
| 86 | Restore aman (ringkasan + sandi admin + backup pengaman + sesi dicabut) | Ya | Pulihkan berkas JSON lokal tanpa sandi/pengaman | BEDA |
| 87 | Hapus Semua Presensi vs Reset Total (frasa ketik + sandi + checkbox; cakupan berbeda) | Ya | "Reset Data Contoh" menghapus kunci lokal saja | BEDA |
| 88 | Pengaturan admin: ganti sandi admin langsung | Ya | Tidak ada | BELUM ADA |
| 89 | Pengaturan admin: TTD digital admin | Ya | Tidak ada | BELUM ADA |
| 90 | Mode Gajian + jangkar dipakai konsisten oleh honor/slip/rekap (resolver terpusat) | Ya | Saklar + jangkar tersimpan lokal; hanya label halaman gaji yang membaca; honor guru & rekap tidak mengikuti | BEDA |
| 91 | Cron Eksternal selesai-otomatis (kunci, URL, pantau) | Ya, di Pengaturan | Tidak ada | BELUM ADA |
| 92 | Logo sekolah global (endpoint publik, validasi magic bytes ≤2 MB; editor di Rekap) | Ya | Ganti logo lokal di Pengaturan admin (canvas), tidak global | BEDA |
| 93 | Pengaturan dokumen rekap/TTD (judul, yayasan, kota, jabatan, nama) | Ada sebagai settings, **tanpa editor UI** (bawaan kode) | Tidak ada | BELUM ADA (kedua sisi tanpa editor) |

### B.6 Sistem

| # | Fitur / alur | Repo acuan | Presensi V2 saat ini | Status |
|---|---|---|---|---|
| 94 | Backend & database (Turso) + Blob privat + auth bcrypt/TOTP/JWT | Ya | Tidak ada — semua contoh + localStorage | BELUM ADA (fondasi tahap backend) |
| 95 | Foto bukti privat via route terautentikasi; placeholder foto terhapus | Ya | Foto contoh publik di folder `public/` | BELUM ADA |
| 96 | Cron harian hapus foto >60 hari + login_history >60 hari | Ya | Tidak ada | BELUM ADA |
| 97 | APK Android (WebView + FCM + kamera langsung) | Ya (v1.8) | Tidak ada APK untuk V2 | BELUM ADA |
| 98 | Seed data awal 17 guru + 33 mapel | Ya | Dataset contoh kecil & tidak konsisten antarhalaman (6 guru admin, 3 guru piket, nama contoh berbeda-beda) | BEDA |
| 99 | Impor Jadwal Massal via Excel di Atur Jadwal, **per jenjang lewat tab SMP/SMA** (template .xlsx per jenjang berisi sheet Jadwal/Petunjuk/Contoh, unggah ≤2 MB per tab, mode Tambah/Ganti Semua per jenjang, parse + validasi per baris — guru harus ada di Data Guru, anti-bentrok 3 lapis termasuk peninjauan tab sebelah & anti-duplikat, JP turunan otomatis — peninjauan kartu berstatus Valid/Peringatan/Galat/Dilewati dengan centang per baris, baris jenjang lain dilewati sehingga berkas gabungan lama tetap bisa diunggah di kedua tab, simpan atomik ke sumber tunggal jadwal-guru, lalu notifikasi per jenjang "Jadwal SMP/SMA Diperbarui" ke semua guru) | **Tidak ada** — repo hanya mengenal unggah PDF jadwal & Setting Jadwal manual | Ada di V2 (ditambahkan 2026-12-09, dirombak per jenjang 2026-12-11 atas permintaan user; seluruhnya klien: ExcelJS + localStorage) | **V2 SAJA** |

### B.7 Ringkasan hitungan

Dari **99 butir** perbandingan di atas (butir #99 ditambahkan 2026-12-09):

- **SAMA: 9** butir (#1, #5, #16, #17, #35, #43, #47, #79, #81)
- **BEDA: 41** butir
- **BELUM ADA di V2: 39** butir
- **V2 SAJA (tidak ada di repo): 10** butir penuh (#2 login NIP, #12 kode cadangan, #48 banding, #49 pengajuan izin, #56 ajukan perubahan data, #57 kontak sendiri, #58 foto profil, #59 halaman bantuan, #73 pencairan gaji, #99 impor jadwal Excel) — ditambah 2 mekanisme tambahan yang menempel pada butir BEDA: anti-klaim sesi piket (#44) dan undo keputusan verifikasi (#64).

---

## C. Daftar Pekerjaan Penyesuaian (terurut prioritas)

Penanda: **[FE]** bisa disamakan sekarang di tahap frontend (data contoh/localStorage) · **[BE]** hakikatnya butuh backend (server/DB/Blob/FCM/cron) · **[FE+BE]** tampilan & alur bisa dibangun di FE sekarang, kebenaran aturannya baru final dengan backend.

### C.0 Keputusan yang harus diambil dulu (menyangkut fitur V2 SAJA)

Repo **tidak punya** fitur berikut yang sekarang ada di V2. Karena perintah user adalah "fitur & alur sama persis, hanya UI/UX beda", fitur ini secara bawaan **dihapus/diganti** mengikuti repo — kecuali user memutuskan mempertahankannya sebagai tambahan:

1. **Pengajuan Izin/Absen (#49)** — fitur besar V2 (halaman `/izin`, integrasi piket & riwayat, antrean di `/admin/pengajuan`). Repo: guru berhalangan ditangani lewat presensi piket oleh pengganti; tidak ada pengajuan izin. **Gap terpenting untuk diputuskan.**
2. **Pencairan gaji "Cairkan" (#73)** — repo tidak mengenal status cair; admin hanya membuat slip. Halaman `/admin/gaji` V2 perlu diubah menjadi **Honor & Penyesuaian + Slip Gaji** ala repo, atau pencairan dipertahankan sebagai tambahan.
3. **Banding presensi ditolak (#48)** — repo: ditolak final.
4. **Undo keputusan verifikasi (#64)** — repo: ACC/Tolak final dari halaman verifikasi.
5. **Login NIP (#2)** — repo: email saja.
6. **Kode cadangan 2FA (#12), kontak sendiri (#57), foto profil (#58), ajukan perubahan data (#56), halaman bantuan (#59), klaim sesi piket (#44)** — tambahan kecil V2; repo menggantinya dengan: tanpa kode cadangan, data diubah admin, tanpa foto profil, Petunjuk di tiap halaman, anti-dobel = satu sesi aktif.

### C.1 Prioritas 1 — Inti presensi (modul guru: Beranda, Presensi, Piket, Riwayat)

| Pekerjaan | Butir | Penanda |
|---|---|---|
| Bangun konsep **Sesi Berlangsung**: setelah kirim presensi, sesi tampil di Beranda & form dengan sisa waktu berdetak, pill Berlangsung, dan penjaga **satu sesi aktif** (form terkunci + banner "Selesaikan dulu sesi itu" sampai sesi selesai) | #23, #34 | [FE+BE] (FE: state lokal; BE: penegakan 409 + jam server) |
| Tambah **Selesai Sesi**: tombol **Selesai** & **Tidak Selesai** (alasan wajib ≤300) dengan sheet konfirmasi berisi **pratinjau hitungan pintar** | #36, #37 | [FE+BE] |
| Terapkan **hitungan pintar JP**: durasi nyata, `menit_per_jp` (bawaan 45), toleransi (bawaan 10, efektif = min(toleransi, menit/JP−1)), hanya JP belum tuntas yang hangus, hasil dibekukan; **selesai otomatis** saat jam berakhir (JP penuh) | #38, #39 | [FE+BE] (rumus murni bisa persis di FE; pembekuan & jam server = BE) |
| Tambah **Keterangan Gaji** per sesi di detail riwayat & verifikasi | #40 | [FE] (dari fakta beku sesi) |
| Form presensi dibuat lengkap: **field jam mulai/selesai TimeSelect titik 24 jam** (mulai mengikuti WIB, selesai = mulai + JP × menit/JP), **field tanggal** (bawaan hari ini WIB), **field Ruang & Materi terpisah**, JP stepper **1–8** | #27, #28, #29, #30 | [FE] |
| Mapel form = **assignments milik guru** (`{jenjang} — {subject}`), bukan pilihan kelas tetap | #26 | [FE+BE] |
| Foto bukti: **kamera saja** (`capture`), **kompresi ±1280px**, **nama berkas baku dari waktu EXIF**, pratinjau + Ganti Foto; foto tidak lagi terisi contoh | #31, #32, #33 | [FE] (penyimpanan privat = BE) |
| Piket diselaraskan ke repo: **cari guru diganti** (nama/mapel), mapel mengikuti guru diganti + fallback mapel sendiri dengan penjelasan, alasan wajib **maks 500 + penghitung**, jam/JP/foto identik form mengajar; hapus konsep pilih-sesi-jadwal & klaim (atau putuskan mempertahankannya, §C.0.6) | #42, #43, #44 | [FE+BE] |
| Riwayat guru: daftar semua sesi (bukan 3 kartu contoh 1 bulan), baris→detail satu pola, status selesai (Berlangsung/Selesai/Selesai Otomatis/JP Tidak Selesai), detail lengkap (ruang, materi, jam presensi, PiketInfo, alasan tolak "Ditolak tanpa alasan tertulis.") | #45, #46 | [FE+BE] |
| Beranda guru: statistik honor **periode berjalan mengikuti mode gajian** (bukan angka tetap), baris **Jabatan**, banner libur menonaktifkan tombol presensi di Beranda | #22, #24, #25 | [FE+BE] |

### C.2 Prioritas 2 — Periode gajian & honor (modul bersama guru+admin)

| Pekerjaan | Butir | Penanda |
|---|---|---|
| Bangun **penyelesai periode terpusat** ala `lib/periode.ts` repo: mode Bulanan & 2 Minggu dari jangkar; domain mulai di jangkar (tanggal sebelum jangkar tak berperiode); daftar periode terbatas (bulanan: −11 s.d. +1 bulan; 2 Minggu: periode pertama s.d. berjalan); status Arsip/Sedang Berjalan/Akan Datang; label & kunci stabil | #50, #90 | [FE] (logika murni, bisa disalin persis) |
| Semua pemakai periode (Honor guru, Slip, Rekap admin, penyesuaian) memakai penyelesai yang sama; tidak ada lagi periode contoh tetap | #50, #90 | [FE] |
| Pemilih periode: bulanan = select; 2 Minggu = sheet **Tahun → Bulan mulai** + chip status | #50 | [FE] |
| Honor guru: baris Mengajar & Piket terpisah (piket selalu tampil), hanya sesi Di-ACC, tarif dari pengaturan, **rincian Bonus/Potongan per entri** (sheet) | #51 | [FE+BE] |
| Admin **Honor & Penyesuaian** (halaman baru menggantikan konsep "Kelola Gaji/Cairkan"): pengaturan **tarif_jp, menit_per_jp, toleransi_selesai_menit** | #69 | [FE+BE] |
| **Penyesuaian per guru**: kartu Bonus/Pengurangan berulang, alasan dari katalog atau "Lainnya" (wajib), tanggal efektif, simpan batch atomik, daftar + hapus entri | #70 | [FE+BE] |
| **Katalog jenis penyesuaian**: CRUD + guard (bawaan terkunci, terpakai tak bisa dihapus, duplikat ditolak) | #71 | [FE+BE] |

### C.3 Prioritas 3 — Slip & rekap/ekspor (modul admin + guru)

| Pekerjaan | Butir | Penanda |
|---|---|---|
| **Slip Gaji PDF asli** (guru & admin; mode Harian/Periode/Bulanan; pratinjau pdf.js zoom/pinch; Terbilang; rincian per sesi & per penyesuaian; baris Honor Piket selalu tampil) | #52, #72 | [BE] (pdfkit server; FE hanya pemilih & pratinjau) |
| TTD digital guru & admin (prasyarat tanda tangan slip) — lihat C.5 | #55, #89 | [FE+BE] |
| Rekap admin dibuat **format DH**: per guru → per mapel → JP per tanggal; tampilan **Periode & Bulanan**; JP piket masuk ke pengganti; penanda sesi JP tidak selesai; Bonus/Potongan per guru bisa diketuk → rincian | #66 | [FE+BE] |
| **Ekspor Excel DH persis** (Sheet1, judul dari settings, angka hasil hitung bukan rumus, blok tanda tangan, nama berkas `DH_…`) menggantikan ekspor CSV | #67 | [BE] (ExcelJS server; FE tombol unduh) |
| **Pengaturan kalender rekap** per bulan (jumlah hari + tanggal merah, bawaan kalender asli + Minggu merah, simpan + verifikasi baca-ulang) | #68 | [FE+BE] |
| Editor pengaturan dokumen (judul rekap, nama yayasan, kota/jabatan/nama TTD) — repo pun belum punya editor; nilai bawaan kode bisa diadopsi apa adanya | #93 | [FE+BE] (opsional; bukan penyimpangan V2) |

### C.4 Prioritas 4 — Verifikasi & riwayat admin

| Pekerjaan | Butir | Penanda |
|---|---|---|
| Verifikasi: antrean lintas guru dari data presensi nyata (bukan 5 contoh), thumbnail foto, JP efektif, ketuk → **detail sesi penuh** (foto besar, InfoCard, PiketInfo, Keterangan Gaji) | #62 | [FE+BE] |
| Modal Tolak: **4 chip** ala repo + teks opsional **maks 500**; ACC membersihkan alasan tolak; keputusan memicu notifikasi ke guru | #63 | [FE] (chip/batas) + [BE] (push) |
| Putuskan undo verifikasi (§C.0.4): repo final — hapus tombol Batalkan, atau pertahankan sebagai tambahan | #64 | [FE] |
| Halaman **Riwayat Presensi Semua Guru** (direktori cari → per guru seumur hidup, ringkasan JP & estimasi gaji, saringan bulan/tahun, pagination 25) | #65 | [FE+BE] |
| Beranda admin diselaraskan: statistik = antrean verifikasi + guru aktif + pengajuan sandi pending; Jalan Pintas lengkap; kartu Menu Mengajar untuk admin yang tertaut guru | #61 | [FE+BE] |

### C.5 Prioritas 5 — Data guru, mapel, jabatan (modul admin)

| Pekerjaan | Butir | Penanda |
|---|---|---|
| Data guru: filter **Aktif/Nonaktif/Semua**, pagination kotak, lencana peran/Nonaktif/2FA/**jabatan** | #74 | [FE+BE] |
| Tambah/edit guru penuh: **email + sandi awal (min 8, opsional), peran akun, tunjangan jabatan per guru (Rp), tautan data guru, saklar aktif** | #75 | [FE+BE] |
| **Kelola Mapel per guru** dari dropdown katalog (pilih jenjang dulu; anti-duplikat) menggantikan mapel teks bebas | #76 | [FE+BE] |
| **Setting Jabatan** (katalog) + **Kelola Jabatan per guru**; jabatan tampil sebagai pil/lencana; penanda tangan slip = pemegang "Kepala Sekolah" | #77 | [FE+BE] |
| **Zona Berbahaya** per guru: Nonaktifkan/Aktifkan; Hapus diguard riwayat (ada riwayat → hanya nonaktif) | #78 | [FE+BE] |
| Perlindungan akun pemilik pada edit guru (beku bagi admin lain, pesan netral) — lihat C.7 | #18 | [FE+BE] |

### C.6 Prioritas 6 — Jadwal, libur, keamanan, pengaturan guru

| Pekerjaan | Butir | Penanda |
|---|---|---|
| Jadwal admin: **banyak berkas** dengan **judul wajib**, maks **15 MB**, daftar + pratinjau PDF asli + hapus; guru melihat **daftar** (bukan 1 berkas aktif + pemilih hari statis) | #80, #53 | [FE+BE] (unggah langsung ke Blob = BE) |
| Jadwal guru: ganti pemilih hari + sesi contoh dengan **daftar PDF admin**; sesi mengajar per hari tidak ada di repo (jadwal guru repo = PDF saja) | #53 | [FE+BE] |
| Libur: keterangan **maks 500** (V2 sudah setara selain batas ini) | #81 | [FE] |
| **Akun & Keamanan admin** disatukan ala repo: antrean pengajuan sandi dari akun **dan** lupa sandi, ACC/**Tolak**, **riwayat keputusan**, 2FA akun saya; pindahkan dari pecahan Data/Pengajuan V2 | #82 | [FE+BE] |
| Pengaturan guru dirampingkan ke pola repo: 3 kartu (pengajuan sandi + tabel pengajuan saya, 2FA, **TTD Digital**); subhalaman V2 (kontak/foto profil/kode cadangan/bantuan/informasi-ajukan) mengikuti keputusan §C.0 | #54, #55 | [FE+BE] |
| **TTD Digital**: papan gambar canvas (panduan tidak ikut tersimpan, pangkas tepi, PNG), pratinjau, Ganti/Hapus dengan modal; tampil otomatis di slip | #55, #89 | [FE+BE] |

### C.7 Prioritas 7 — Auth, sesi & pemilik (fondasi backend)

| Pekerjaan | Butir | Penanda |
|---|---|---|
| **Backend auth asli**: bcrypt, sesi JWT access 15 menit + refresh ter-hash, menggantikan 3 akun dummy klien | #94, #1 | [BE] |
| **TOTP sungguhan**: enrollment QR + secret per akun, verifikasi saat login hanya bila aktif, nonaktifkan wajib sandi + kode | #3, #4, #11 | [BE] (UI FE bisa disiapkan) |
| **Ingat perangkat 30 hari geser**, session cookie bila tidak dicentang, **satu sesi per akun** + pesan "masuk di perangkat lain", **resume otomatis** | #6, #7, #8 | [BE] |
| **Lupa sandi** publik → antrean ACC yang sama; 1 pending per email; ACC mencabut semua sesi guru | #9 | [FE+BE] |
| **Riwayat login saya** di Beranda guru & admin (perangkat/browser/IP, retensi 60 hari) | #13 | [BE] |
| **Akses efektif**: role `admin_guru`, admin tertaut guru bisa mengajar, **saklar mode Admin⇄Guru**, label Admin + Mengajar | #15 | [BE] (UI saklar FE) |
| Pemilik lengkap: perlindungan akun pemilik di semua jalur edit, konfirmasi sandi untuk nama/email pemilik & email sendiri, pengajuan sandi pemilik hanya diputuskan pemilik, backfill pemilik | #18, #19, #20, #21 | [BE] (sebagian UI FE: sembunyikan diam-diam) |
| Modal keluar akun + layar "Sedang keluar…" | #14 | [FE] |

### C.8 Prioritas 8 — Notifikasi, backup, sistem

| Pekerjaan | Butir | Penanda |
|---|---|---|
| **Notifikasi FCM penuh**: simpan Service Account (metadata tersamar), saklar induk + per 5 jenis, kirim khusus bertarget (perangkat topik/guru/semua/satu guru), kirim uji, hitung perangkat; pemicu otomatis presensi_menunggu/acc/tolak/jadwal_baru/pengingat_sesi | #83, #60, #41 | [BE] (FCM + registri token + jembatan APK) |
| Form "Kirim Notifikasi" sederhana V2 diganti panel di atas | #83 | [FE+BE] |
| Backup & Data: **Info Database** (statistik), backup JSON **9 tabel + settings**, restore dengan ringkasan + **sandi admin + backup pengaman**, **Hapus Semua Presensi vs Reset Total** (frasa ketik + sandi + checkbox; reset mempertahankan pelaku + pemilik, settings utuh) | #84, #85, #86, #87 | [BE] |
| Pengaturan admin ditambah: **ganti sandi admin langsung**, **TTD admin**, **Cron Eksternal** (kunci/URL/pantau), Mode Gajian tetap di sini | #88, #89, #91 | [FE+BE] |
| Logo sekolah **global** (dipakai login & shell; validasi berkas asli; editor mengikuti repo di halaman Rekap — atau dipindah ke Pengaturan sebagai beda UI) | #92 | [FE+BE] |
| Penyimpanan **foto bukti privat** + route penyajian terautentikasi + placeholder foto terhapus; **cron hapus foto >60 hari** | #95, #96 | [BE] |
| **APK V2** (WebView + FCM + kamera) bila V2 menggantikan V1 | #97 | [BE] (proyek Android terpisah) |
| Samakan **dataset contoh** antarhalaman selama tahap FE (satu set guru/mapel yang konsisten) agar pengujian alur tidak tertukar nama | #98 | [FE] |

---

## D. Catatan penting

1. **Tarif JP**: bawaan kode repo `tarif_jp = 10.000`, tetapi nilai **produksi terverifikasi Rp100.000/JP** — bila V2 mengadopsi settings repo, jangan menyalin angka bawaan kode mentah-mentah.
2. **Istilah**: repo memakai label status `Menunggu / Di-ACC / Ditolak`, `JP Tidak Selesai`, dan penyebutan peran mengikuti akses efektif; V2 wajib tetap memakai **"Admin Sekolah"** (bukan "Tata Usaha") sesuai aturan user, termasuk bila menyalin teks repo.
3. Beberapa ketidakkonsistenan kecil **di repo sendiri** (bukan untuk disalin): UI Beranda menulis "10 login terakhir" padahal API membatasi 5; halaman Jadwal terduplikasi sebagai kartu di Pengaturan; kartu Logo berada di Rekap; ACC sandi hanya di Keamanan walau hitungannya di Beranda.
4. Analisis ini **read-only**: tidak ada berkas proyek V2 yang diubah selain laporan ini; repo acuan hanya di-clone & dibaca.
