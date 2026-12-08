# FORMAT-DH.md — Spesifikasi Persis Format Excel Rekap (DH) Web Presensi Sebelumnya

Sumber kebenaran (repo acuan `~/workspace/repo-presensi-acuan`):

- Pembangun workbook: `web/src/lib/rekapExcel.ts` → `buildRekapWorkbook()` (memakai **ExcelJS**).
- Route unduhan/pemanggil: `web/src/app/api/export/route.ts` (`GET /api/export`).
- Pemanggil UI: `web/src/app/admin/rekap/page.tsx` (tampilan `periode` | `bulanan`; URL unduh mengikuti tampilan yang terbuka).
- Nilai bawaan pengaturan dokumen: `web/src/lib/types.ts` → `DEFAULT_SETTINGS` (tipe `AppSettings`).
- Pembantu tanggal: `web/src/lib/format.ts` → `daysInMonth()`, `sundayDates()`.

Dokumen ini cukup rinci untuk membangun ulang formatnya persis. Semua gaya ditulis ExcelJS; **tidak ada rumus Excel di berkas hasil** (lihat §6).

---

## 1. Struktur umum lembar

- Nama sheet: **`Sheet1`** (satu-satunya sheet).
- Font untuk SEMUA sel (judul, kepala, data, total, TTD): **`Bahnschrift SemiBold Condensed`**.
- Page setup: `orientation: "landscape"`, `paperSize: 9` (A4), `fitToPage: true`. (Tidak ada fitToWidth/fitToHeight eksplisit.)
- Warna (ditulis sebagai fill pattern solid, alpha selalu FF):
  - Hijau kepala tabel: `70AD47` (theme accent6 file contoh DH).
  - Kuning baris nomor kolom: `FFFF00`.
  - Merah kolom tanggal merah: `FF0000`.
  - Abu baris JUMLAH TOTAL: `D9D9D9` (theme accent3 tint 0,6 ≈ #DBDBDB).
- Border standar: **thin di keempat sisi** (`{left,right,top,bottom: {style:"thin"}}`), disebut `borderAll` di bawah.

## 2. Peta kolom

Indeks kolom bergantung pada jumlah kolom tanggal `ndays` (1–31, di-clamp `min(31, max(1, daysCount))`):

| Kolom | Indeks | Isi |
|---|---|---|
| No | 1 (A) | nomor urut guru |
| Nama | 2 (B) | nama guru |
| Kelas | 3 (C) | **jenjang** (SMP/SMA) — bukan nama kelas |
| Bid. Study | 4 (D) | nama mapel |
| Tanggal | 5 .. 4+ndays | JP per tanggal |
| Jumlah JP | `colJP = 5 + ndays` | total JP baris mapel |
| Tunjangan Jabatan | `colTunj = colJP + 1` | tunjangan per guru (merge) |
| Jumlah Honor | `colHonor = colJP + 2` | honor per baris mapel |
| Total | `colTotal = colJP + 3` = `LAST` | total per guru (merge) |
| (spacer) | `LAST + 1` | kosong, hanya lebar diatur |

Pada `ndays = 31` (bulan penuh): Jumlah JP = AJ, Tunjangan = AK, Jumlah Honor = AL, Total = AM — persis file contoh `DH_NOV-DES.xlsx`.

### Lebar kolom (persis, satuan lebar Excel)

Diatur per kolom 1..LAST+1 dengan urutan pemeriksaan berikut (peran khusus menang lebih dulu):

- Kolom 1 (No): **4.86**
- Kolom 2 (Nama): **43.71**
- Kolom 3 (Kelas): **8**
- Kolom 4 (Bid. Study): **19.86**
- Kolom Jumlah JP: **10.86**
- Kolom Tunjangan: **19.43**
- Kolom Jumlah Honor: **14.14**
- Kolom Total: **26.29**
- Kolom LAST+1 (spacer): **2**
- Kolom 10 (J): **5.14** (pengecualian persis file contoh; pada tata letak 31 hari kolom J adalah kolom tanggal ke-6)
- Kolom tanggal lain & sisanya: **4.14**

## 3. Baris judul (baris 1–3)

- Baris 1: merge `A1:LAST1`, isi = `settings.judul_rekap`. Font 14, **bold**. Alignment: center horizontal, middle vertikal. Tinggi baris **18**.
- Baris 2: merge `A2:LAST2`, isi = `settings.nama_yayasan`. Font 14, **bold**, center/middle. Tinggi baris **18**.
- Baris 3: pada format DH asli **kosong**. Bila pemanggil memberi `periodeLabel`, baris 3 di-merge `A3:LAST3` dan diisi teks persis **`Periode: <label>`** (mis. `Periode: Desember 2026` atau `Periode: 8 – 21 Des 2026`), font 12, **bold**, center/middle, tinggi baris **16**. Route ekspor repo SELALU memberi label periode, jadi berkas unduhan repo selalu memuat baris 3 ini.

## 4. Kepala tabel (baris 4–5)

- Seluruh sel baris 4 dan sel kepala baris 5: fill **hijau 70AD47**, font ukuran **11** (tidak bold), border `borderAll`.
- Merge vertikal baris 4–5 untuk kolom: No, Nama, Kelas, Bid. Study, Jumlah JP, Tunjangan, Jumlah Honor, Total. Teks kepala (persis, huruf besar sebagaimana tertulis):
  - `No.` · `NAMA GURU` · `KELAS` · `BID. STUDY` · `Jumlah JP` · `Tunjangan Jabatan` · `Jumlah Honor` · `Total`
  - Alignment kepala: center, middle, **wrapText: true**.
- Kolom tanggal: baris 4 merge horizontal dari kolom 5 sampai kolom 4+ndays, isi **`Tanggal`**, alignment center/middle (tanpa wrap eksplisit pada sel "Tanggal" itu sendiri).
- Baris 5 di bawah "Tanggal": nomor tanggal. Isi = `dayNumbers[d-1]` bila disediakan, selain itu `d` (1..ndays). Font 11, center/middle, border `borderAll`, fill hijau. Pada mode Bulanan nomor = tanggal kalender 1..ndays; pada mode 2 Minggu nomor = nomor tanggal kalender sebenarnya di dalam blok (bisa mengulang saat blok menyeberang bulan).

## 5. Baris nomor kolom (baris 6)

- Baris 6: setiap kolom 1..LAST diisi **angka nomor kolomnya sendiri** (1, 2, 3, …, LAST).
- Fill **kuning FFFF00**, font 11, alignment center/middle, border `borderAll`.

## 6. Baris data (mulai baris 7)

Pengelompokan: satu guru = satu blok berisi N baris mapel (baris mapel = pasangan assignment jenjang+mapel milik guru itu, DITAMBAH mapel guru lain yang ia ajar sebagai piket pada periode itu — JP piket masuk ke guru PENGGANTI). Urutan guru mengikuti urutan pemanggil (repo: users terurut nama); nomor urut guru mulai 1.

Per baris mapel:

- Kolom Kelas (3): nilai = **jenjang** assignment (`SMP`/`SMA`). Font 11, border `borderAll`, alignment vertikal middle saja (horizontal bawaan/kiri).
- Kolom Bid. Study (4): nilai = nama mapel (atau kosong/null bila tak ada). Gaya sama seperti Kelas.
- Kolom tanggal (5..4+ndays): nilai = JP efektif pada tanggal itu; **sel hanya diisi bila nilainya ≠ 0** (nol → sel dikosongkan). Font 11, alignment center/middle, border `borderAll`. Bila posisi tanggal itu termasuk tanggal merah (lihat §9), sel diberi fill **merah FF0000** — berlaku juga pada sel yang nilainya kosong.
- Kolom Jumlah JP: **nilai hasil hitung** = jumlah SELURUH `perDay` baris itu (termasuk JP pada tanggal di luar jumlah kolom yang tampil — totalnya tetap terhitung walau selnya tidak tampil). Format angka: **`0`**. Font 11, center/middle, border `borderAll`.
- Kolom Jumlah Honor: **nilai hasil hitung** = Jumlah JP baris × `settings.tarif_jp`. Format angka akuntansi `ACCT` (persis):
  `_(* #,##0.00_);_(* (#,##0.00);_(* "-"??_);_(@_)`
  Font 11, center/middle, border `borderAll`.
- Kolom Tunjangan & Total: pada SETIAP baris mapel selnya diberi format angka `ACCT` + border `borderAll` (nilainya hanya ditulis di baris pertama blok guru, lalu di-merge vertikal — lihat di bawah).

Per blok guru (setelah semua baris mapelnya ditulis):

- Merge vertikal dari baris pertama s.d. terakhir blok untuk kolom: **No (1), Nama (2), Tunjangan (colTunj), Total (colTotal)**. Merge hanya dilakukan bila blok > 1 baris; bila 1 baris tidak ada merge (nilai langsung di selnya).
- Sel No (baris pertama blok): nomor urut guru; alignment center/middle; border `borderAll`.
- Sel Nama: nama guru lengkap; font 11 **bold**; alignment center, middle, **wrapText: true**; border `borderAll`.
- Sel Tunjangan (baris pertama blok): nilai = tunjangan jabatan guru; **hanya ditulis bila ≠ 0** (0 → kosong). Format `ACCT`, alignment center/middle.
- Sel Total (baris pertama blok): nilai = (jumlah honor semua baris mapel guru) + tunjangan + **bonus** − **potongan**. Bonus/potongan TIDAK punya kolom sendiri — hanya terlipat ke Total. Format `ACCT`, alignment center/middle.

**Nilai, bukan rumus (WAJIB):** Jumlah JP, Jumlah Honor, Total, dan JUMLAH TOTAL semuanya ditulis sebagai angka hasil hitungan aplikasi. Alasan tercatat di kode repo (bug 2026-12-07): berkas dari ExcelJS tidak menyimpan hasil rumus dan penampil spreadsheet Android tidak menghitung ulang rumus, sehingga kolom honor/total tampil "-" bila memakai rumus.

## 7. Baris JUMLAH TOTAL

- Tepat satu baris setelah baris data terakhir.
- Merge horizontal kolom 1..LAST−1, isi **`JUMLAH TOTAL`**, font **14 bold**, alignment center/middle.
- Sel kolom Total (LAST): nilai = jumlah Total semua guru. Format angka akuntansi-total (persis):
  `_-* #,##0.00_-;-* #,##0.00_-;_-* "-"??_-;_-@_-`
  Font **14 bold**, center/middle.
- **Seluruh** sel baris ini (1..LAST): fill **abu D9D9D9** + border `borderAll`.

## 8. Blok tanda tangan

Satu blok saja, di kolom **Jumlah Honor (colHonor)**, dihitung relatif terhadap baris JUMLAH TOTAL (`totalRow`):

| Baris | Isi | Gaya |
|---|---|---|
| totalRow + 3 | `<kota_ttd> <tanggal> <Nama Bulan> <tahun>` — tanggal tanda tangan (bawaan: hari ini, dibaca pada zona **Asia/Jakarta**) | font 11 |
| totalRow + 4 | `Mengetahui` | font 11 |
| totalRow + 5 | `settings.jabatan_ttd` | font 11 |
| totalRow + 6, +7 | kosong (ruang tanda tangan) | — |
| totalRow + 8 | `settings.nama_ttd` | font 11, **bold, underline single** |

Contoh baris pertama dengan nilai bawaan: `Grujugan 8 Desember 2026` (TANPA koma sesudah kota; nama bulan dari daftar bulan Indonesia: Januari…Desember).

## 9. Tanggal merah & jumlah kolom tanggal (dari pemanggil)

Route ekspor menentukan `daysCount`, `redDates`, `dayNumbers` mengikuti tampilan Rekap:

- **Tampilan Bulanan** (atau mode gajian Bulanan): memakai pengaturan kalender rekap bulan itu (`loadRecapCal`): `daysCount` = jumlah hari yang diatur admin (bawaan: hari kalender asli bulan itu, `daysInMonth`), `redDates` = daftar tanggal merah yang diatur (bawaan: semua tanggal **hari Minggu** bulan itu, `sundayDates`), `dayNumbers` tidak dipakai (nomor 1..daysCount).
- **Tampilan Periode, mode 2 Minggu**: `daysCount` = panjang blok (14), `redDates` = **posisi kolom 1-based** di dalam blok yang jatuh pada hari Minggu, `dayNumbers` = nomor tanggal kalender sebenarnya tiap kolom blok.

## 10. Nama berkas unduhan (dari route)

- Tampilan Bulanan: **`DH_<YYYY-MM>.xlsx`** (dari awal periode, mis. `DH_2026-12.xlsx`).
- Tampilan Periode: **`DH_<tanggal-dari>_<tanggal-sampai>.xlsx`** dengan tanggal dalam format `yyyy-mm-dd` dan tanggal sampai = akhir inklusif periode (mis. `DH_2026-12-07_2026-12-20.xlsx`).
- Header respons: Content-Type `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Cache-Control: no-store, no-cache, must-revalidate, max-age=0` + `Pragma: no-cache` + `Expires: 0` (anti-cache wajib agar WebView tidak menyajikan berkas lama).

## 11. Nilai bawaan pengaturan dokumen (DEFAULT_SETTINGS, `web/src/lib/types.ts`)

Nilai kode persis (yang tersimpan di settings produksi dapat menimpanya; tarif produksi terverifikasi Rp100.000 berbeda dari bawaan kode):

| Kunci | Nilai bawaan persis |
|---|---|
| `judul_rekap` | `DAFTAR HADIR DAN KESEJAHATERAAN GURU` |
| `nama_yayasan` | `YAYASAN PESANTERN IQOMATUR RISALAH DARINGAN` (ejaan "PESANTERN" persis dari kode — jangan dikoreksi) |
| `kota_ttd` | `Grujugan` |
| `jabatan_ttd` | `Pengasuh YPP IQOMATUR RISALAH` |
| `nama_ttd` | `K. BAIHAQI ZAINI` |
| `tarif_jp` | `10000` (bawaan kode; produksi terverifikasi 100000) |

## 12. Perbedaan ekspor V2 sekarang terhadap spesifikasi ini

Ekspor V2 saat ini: `src/app/admin/rekap/page.tsx` (`eksporExcel()`, SheetJS `xlsx` community, `aoa_to_sheet`) + konstanta di `src/app/admin/rekap/lib.ts` (`PENGATURAN_DOKUMEN`). Strukturnya sudah meniru (judul, kepala 2 baris, nomor kolom, merge per guru, nilai hasil hitung, JUMLAH TOTAL, blok TTD), tetapi:

1. **Tanpa gaya sama sekali (perbedaan terbesar).** SheetJS edisi komunitas tidak menulis style: tidak ada font `Bahnschrift SemiBold Condensed`, tidak ada fill hijau `70AD47` / kuning `FFFF00` / merah `FF0000` / abu `D9D9D9`, tidak ada border thin, tidak ada format angka akuntansi (`ACCT` / `ACCT_TOTAL` / `0`), tidak ada bold/underline, tidak ada alignment/wrap yang tersimpan. Berkas V2 tampil polos.
2. **Nama berkas beda pola.** V2: `DH_<label periode yang dibersihkan>.xlsx` (mis. `DH_7_-_20_Des_2026.xlsx`). Repo: `DH_2026-12.xlsx` (bulanan) / `DH_2026-12-07_2026-12-20.xlsx` (periode).
3. **Blok tanda tangan beda isi & posisi.** V2 menambahkan blok KEDUA di kolom Nama (kolom 2): `Dibuat oleh,` / `Admin Sekolah` / nama admin (dari `presensi-v2:ttd-admin-nama`) — repo hanya punya SATU blok di kolom Jumlah Honor. V2 juga menyelesaikan nama penanda tangan dari pemegang jabatan di data guru, repo memakai `nama_ttd` tetap dari settings.
4. **Nilai dokumen V2 beda dari bawaan repo.** V2 (`PENGATURAN_DOKUMEN`): `kotaTtd: "Bondowoso"` (repo: `Grujugan`) dan `jabatanTtd: "Kepala Sekolah"` (repo: `Pengasuh YPP IQOMATUR RISALAH`). Judul & nama yayasan V2 sudah sama persis dengan repo.
5. **Format baris kota–tanggal beda.** V2: `Bondowoso, 8 Desember 2026` (dengan koma). Repo: `Grujugan 8 Desember 2026` (tanpa koma).
6. **Lebar kolom dibulatkan & tak lengkap.** V2 memakai bilangan bulat pendekatan (5 / 44 / 8 / 20 / 11 / 19 / 15 / 26 / tanggal 4.5) vs desimal persis repo (4.86 / 43.71 / 8 / 19.86 / 10.86 / 19.43 / 14.14 / 26.29 / tanggal 4.14); V2 tidak punya pengecualian kolom J = 5.14 dan memberi kolom spacer (LAST+1) lebar 4.5, repo 2.
7. **Tinggi baris tidak diatur.** Repo: judul 18, baris periode 16. V2 tidak menulis tinggi baris apa pun.
8. **Page setup kurang.** Repo: landscape + kertas A4 (paperSize 9) + fitToPage. V2 hanya menyetel `fitToPage` (tanpa orientasi/ukuran kertas).
9. **Tanggal merah tidak terbawa ke berkas.** Kalender rekap V2 tahu tanggal merah untuk tampilan web, tetapi ekspornya tidak (dan tidak bisa, karena SheetJS komunitas) mewarnai sel tanggal merah `FF0000`.
10. Yang SUDAH sama: nama sheet `Sheet1`; urutan & teks judul/kepala/nomor kolom; merge kepala vertikal & merge per guru (No/Nama/Tunjangan/Total); Jumlah JP & honor ditulis sebagai nilai hasil hitung (bukan rumus); posisi relatif blok TTD (+3/+4/+5/+8 dari baris total) untuk blok utamanya.
