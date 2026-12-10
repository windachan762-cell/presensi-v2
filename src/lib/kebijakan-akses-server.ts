/* KEBIJAKAN AKSES DOMAIN — murni, hanya dipakai gateway server.
 *
 * Arsitektur sinkronisasi aplikasi ini: klien memegang cermin
 * localStorage satu domain utuh dan mendorong SELURUH isi domain
 * setiap menulis (fire-and-forget). Karena itu penegakan wewenang
 * sesi guru tidak bisa sekadar "tolak bila payload memuat item
 * orang lain" — cermin guru yang sah memang memuat item guru lain
 * hasil tarikan. Kebijakan di sini menggabungkan (merge) tulisan
 * guru ke isi server dengan aturan:
 *   - item guru lain di server TIDAK PERNAH berubah/terhapus oleh
 *     tulisan guru (kiriman yang mengubahnya dinetralkan ke versi
 *     server, penghapusan diabaikan);
 *   - item milik sendiri hanya boleh berubah lewat transisi yang
 *     memang alur guru (mulai/selesaikan sesi sendiri, ajukan izin,
 *     banding sesi sendiri, tandai notifikasi dibaca, klaim piket);
 *   - field keputusan Admin Sekolah (status verifikasi sesi, status
 *     izin, alasan tolak) selalu versi server yang menang;
 *   - item baru beridentitas orang lain / notifikasi palsu dibuang
 *     dari hasil gabungan (tidak pernah tersimpan).
 * Admin/pemilik tidak melewati modul ini: tulisan mereka tetap
 * ganti-utuh seperti sebelumnya.
 */

export type ItemDomain = Record<string, unknown>;

export interface IdentitasAkses {
  /** Email sesi + email wajah pasangannya (satu orang). */
  emails: string[];
  /** Nama resmi yang dikenal milik akun ini (dataset + akun). */
  nama: string[];
  /** Slug nama milik akun ini — kunci sesi/izin/penyesuaian. */
  slug: string[];
  /** Id record dataset guru milik akun ini (+ guruId akun). */
  ids: string[];
}

export type HasilGabung =
  | { ok: true; items: ItemDomain[] }
  | { ok: false; status: number; pesan: string };

/** Slug guru dari nama — sama dengan slugGuru() lib/jadwal-guru. */
export function slugAkses(nama: string): string {
  const tanpaGelarDepan = nama.replace(/^(ustadzah|ustadz|ust\.?)\s+/i, "");
  const inti = tanpaGelarDepan.split(",")[0] ?? tanpaGelarDepan;
  return inti
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function teks(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function emailNorm(v: unknown): string {
  return teks(v).trim().toLowerCase();
}

function samaDalam(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

function slugMilik(idn: IdentitasAkses, nama: unknown): boolean {
  const slug = slugAkses(teks(nama));
  return slug !== "" && idn.slug.includes(slug);
}

function sesiMilik(idn: IdentitasAkses, it: ItemDomain): boolean {
  if (slugMilik(idn, it.guruNama)) return true;
  const guruId = teks(it.guruId);
  return guruId !== "" && (idn.ids.includes(guruId) || idn.slug.includes(guruId));
}

function izinMilik(idn: IdentitasAkses, it: ItemDomain): boolean {
  return slugMilik(idn, it.guru);
}

function targetNotif(it: ItemDomain): { tipe: string; peran: string; nama: string } {
  const t = (it.target ?? {}) as ItemDomain;
  return { tipe: teks(t.tipe), peran: teks(t.peran), nama: teks(t.nama) };
}

/** Notifikasi yang memang ditujukan ke guru ini (peran guru / nama sendiri). */
function notifUntukSaya(idn: IdentitasAkses, it: ItemDomain): boolean {
  const t = targetNotif(it);
  if (t.tipe === "peran") return t.peran === "guru";
  if (t.tipe === "nama") return slugMilik(idn, t.nama);
  return false;
}

/* ---------- Validasi hasil beku JP kiriman guru ---------- */

/** hasilBeku sah: JP dibayar dalam batas rencana, hangus konsisten. */
function hasilBekuSah(it: ItemDomain): boolean {
  const hb = it.hasilBeku;
  if (hb === null || hb === undefined) return true;
  if (!hb || typeof hb !== "object" || Array.isArray(hb)) return false;
  const h = hb as ItemDomain;
  const jpRencana = it.jpRencana;
  if (typeof jpRencana !== "number" || !Number.isFinite(jpRencana)) return false;
  const dibayar = h.jpDibayar;
  const hangus = h.jpHangus;
  if (typeof dibayar !== "number" || !Number.isFinite(dibayar)) return false;
  if (dibayar < 0 || dibayar > jpRencana) return false;
  if (typeof hangus === "number" && Math.abs(hangus - (jpRencana - dibayar)) > 0.001) {
    return false;
  }
  const tarif = h.tarifJp;
  if (tarif !== undefined && tarif !== null) {
    if (typeof tarif !== "number" || !Number.isFinite(tarif) || tarif <= 0 || tarif > 1_000_000) {
      return false;
    }
  }
  return true;
}

const FIELD_SESI_TERKUNCI = [
  "guruNama",
  "guruId",
  "jenis",
  "mapel",
  "jenjang",
  "kelas",
  "ruang",
  "materi",
  "tanggal",
  "jamMulai",
  "jamSelesai",
  "jpRencana",
  "menitPerJp",
  "menggantikan",
  "alasanPiket",
  "piketInfo",
  "dibuatPada",
  "diajukanPada",
  "statusVerifikasi",
  "alasanTolak",
] as const;

const TRANSISI_SESI: Record<string, string[]> = {
  berlangsung: ["berlangsung", "selesai", "tidak-selesai", "selesai-otomatis"],
  selesai: ["selesai"],
  "tidak-selesai": ["tidak-selesai"],
  "selesai-otomatis": ["selesai-otomatis"],
};

function gabungSesi(
  lama: ItemDomain[],
  masuk: ItemDomain[],
  idn: IdentitasAkses,
  tarifJpServer?: number,
): ItemDomain[] {
  const bekukanTarif = (it: ItemDomain) => {
    const hb = it.hasilBeku;
    if (hb && typeof hb === "object" && !Array.isArray(hb)) {
      const salin = { ...(hb as ItemDomain) };
      // Tarif TIDAK pernah dipercaya dari kiriman guru: pakai tarif
      // setelan server saat sesi diterima, atau buang agar hitungan
      // memakai tarif berjalan.
      if (tarifJpServer && tarifJpServer > 0) salin.tarifJp = tarifJpServer;
      else delete salin.tarifJp;
      it.hasilBeku = salin;
    }
  };
  const masukMap = new Map(masuk.map((it) => [teks(it.id), it]));
  const hasil: ItemDomain[] = [];
  const idLama = new Set<string>();

  for (const l of lama) {
    const id = teks(l.id);
    idLama.add(id);
    const inc = masukMap.get(id);
    // Penghapusan sesi oleh guru tidak pernah berlaku (tidak ada alur
    // hapus sesi di sisi guru); item server dipertahankan.
    if (!inc || !sesiMilik(idn, l)) {
      hasil.push(l);
      continue;
    }
    // Sesi sendiri: field terkunci + keputusan verifikasi versi
    // server menang; yang boleh berubah hanya penyelesaian sesi,
    // hasil beku pada transisi itu, foto, dan lokasi.
    const gabung: ItemDomain = { ...inc };
    for (const f of FIELD_SESI_TERKUNCI) {
      if (f in l) gabung[f] = l[f];
      else delete gabung[f];
    }
    const sudahDiputuskan =
      l.statusVerifikasi === "acc" || l.statusVerifikasi === "tolak";
    const statusLama = teks(l.statusSesi) || "selesai";
    const statusBaru = teks(inc.statusSesi) || statusLama;
    const transisiSah =
      !sudahDiputuskan &&
      (TRANSISI_SESI[statusLama] ?? [statusLama]).includes(statusBaru);
    if (!transisiSah) {
      if ("statusSesi" in l) gabung.statusSesi = l.statusSesi;
      else delete gabung.statusSesi;
      if ("hasilBeku" in l) gabung.hasilBeku = l.hasilBeku;
      else delete gabung.hasilBeku;
      if ("alasanTidakSelesai" in l) gabung.alasanTidakSelesai = l.alasanTidakSelesai;
      else delete gabung.alasanTidakSelesai;
    } else if (hasilBekuSah(gabung)) {
      bekukanTarif(gabung);
    }
    if (transisiSah && !hasilBekuSah(gabung)) {
      // Hasil beku di luar batas rencana: pertahankan versi server.
      if ("hasilBeku" in l) gabung.hasilBeku = l.hasilBeku;
      else delete gabung.hasilBeku;
    }
    hasil.push(gabung);
  }

  for (const inc of masuk) {
    const id = teks(inc.id);
    if (idLama.has(id)) continue;
    // Sesi baru: hanya atas nama sendiri, selalu menunggu verifikasi.
    if (!sesiMilik(idn, inc)) continue;
    const jp = inc.jpRencana;
    if (typeof jp !== "number" || !Number.isFinite(jp) || jp <= 0 || jp > 16) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(teks(inc.tanggal))) continue;
    // Tanggal sesi baru hanya hari ini/kemarin WIB (sinkron tertunda
    // semalam masih lolos; sesi karangan tanggal lampau/masa depan tidak).
    const hariIniWib = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
    const kemarinWib = new Date(Date.now() + 7 * 3600_000 - 86400_000).toISOString().slice(0, 10);
    if (teks(inc.tanggal) !== hariIniWib && teks(inc.tanggal) !== kemarinWib) continue;
    const baru: ItemDomain = { ...inc, statusVerifikasi: "menunggu" };
    delete baru.alasanTolak;
    if (!hasilBekuSah(baru)) delete baru.hasilBeku;
    else bekukanTarif(baru);
    hasil.push(baru);
  }
  return hasil;
}

function gabungIzin(
  lama: ItemDomain[],
  masuk: ItemDomain[],
  idn: IdentitasAkses,
): ItemDomain[] {
  const masukMap = new Map(masuk.map((it) => [teks(it.id), it]));
  const hasil: ItemDomain[] = [];
  const idLama = new Set<string>();
  for (const l of lama) {
    const id = teks(l.id);
    idLama.add(id);
    const inc = masukMap.get(id);
    if (!inc) {
      // Batalkan pengajuan sendiri yang masih Menunggu boleh;
      // pengajuan yang sudah diputuskan / milik orang lain tetap.
      if (izinMilik(idn, l) && teks(l.status) === "Menunggu") continue;
      hasil.push(l);
      continue;
    }
    // Isi pengajuan tidak bisa diubah guru sesudah diajukan dan
    // status keputusan selalu versi server.
    hasil.push(l);
  }
  for (const inc of masuk) {
    if (idLama.has(teks(inc.id))) continue;
    if (!izinMilik(idn, inc)) continue;
    hasil.push({ ...inc, status: "Menunggu" });
  }
  return hasil;
}

function gabungBanding(
  lama: ItemDomain[],
  masuk: ItemDomain[],
  idn: IdentitasAkses,
  sesiServer: ItemDomain[],
): ItemDomain[] {
  const sesiMilikIds = new Set(
    sesiServer.filter((s) => sesiMilik(idn, s)).map((s) => teks(s.id)),
  );
  const masukMap = new Map(masuk.map((it) => [teks(it.id), it]));
  const hasil: ItemDomain[] = [];
  const idLama = new Set<string>();
  const bersih = (it: ItemDomain): ItemDomain => ({
    id: teks(it.id),
    alasan: teks(it.alasan).slice(0, 2000),
    fotoNama:
      typeof it.fotoNama === "string" ? it.fotoNama.slice(0, 300) : null,
  });
  for (const l of lama) {
    const id = teks(l.id);
    idLama.add(id);
    const inc = masukMap.get(id);
    if (inc && sesiMilikIds.has(id)) {
      // Field keputusan server (status/cap waktu) tidak boleh terbuang
      // oleh dorongan guru.
      hasil.push({
        ...l,
        ...bersih(inc),
        ...(teks(l.status) ? { status: l.status } : {}),
        ...(teks(l.diajukanPada) ? { diajukanPada: l.diajukanPada } : {}),
        ...(teks(l.selesaiPada) ? { selesaiPada: l.selesaiPada } : {}),
      });
    }
    else hasil.push(l);
  }
  for (const inc of masuk) {
    const id = teks(inc.id);
    if (idLama.has(id)) continue;
    // Banding hanya untuk sesi milik sendiri yang ada di server.
    if (!sesiMilikIds.has(id)) continue;
    hasil.push(bersih(inc));
  }
  return hasil;
}

function gabungNotifikasi(
  lama: ItemDomain[],
  masuk: ItemDomain[],
  idn: IdentitasAkses,
): ItemDomain[] {
  const masukMap = new Map(masuk.map((it) => [teks(it.id), it]));
  const hasil: ItemDomain[] = [];
  const idLama = new Set<string>();
  for (const l of lama) {
    const id = teks(l.id);
    idLama.add(id);
    const inc = masukMap.get(id);
    if (!inc) {
      hasil.push(l);
      continue;
    }
    // Satu-satunya perubahan sah guru: menambah email sendiri ke
    // dibacaOleh notifikasi yang ditujukan kepadanya.
    if (!notifUntukSaya(idn, l)) {
      hasil.push(l);
      continue;
    }
    const dibacaLama = Array.isArray(l.dibacaOleh) ? l.dibacaOleh : [];
    const dibacaMasuk = Array.isArray(inc.dibacaOleh) ? inc.dibacaOleh : [];
    const tambahan = dibacaMasuk.filter(
      (e): e is string =>
        typeof e === "string" && idn.emails.includes(e.trim().toLowerCase()),
    );
    hasil.push({
      ...l,
      dibacaOleh: Array.from(new Set([...dibacaLama, ...tambahan])),
    });
  }
  let baruDiterima = 0;
  for (const inc of masuk) {
    if (idLama.has(teks(inc.id))) continue;
    if (baruDiterima >= 5) continue;
    const t = targetNotif(inc);
    const jenis = teks(inc.jenis);
    // Alur sah guru: beri tahu Admin Sekolah atas semua yang butuh
    // persetujuan/info admin (presensi/piket, izin + pembatalannya,
    // banding, pengajuan ubah sandi, perubahan data) dan notifikasi
    // sandi ke diri sendiri. Selain itu palsu — guru tidak bisa
    // membuat notifikasi ke guru lain/semua orang.
    const JENIS_KE_ADMIN = ["presensi", "izin", "banding", "sandi", "data"];
    const keAdmin =
      t.tipe === "peran" && t.peran === "admin" && JENIS_KE_ADMIN.includes(jenis);
    const keDiri =
      t.tipe === "nama" && slugMilik(idn, t.nama) && jenis === "sandi";
    if (!keAdmin && !keDiri) continue;
    // Anti-duplikat antrean yang sama di sisi server juga.
    const kunciEntitas = teks(inc.kunciEntitas).slice(0, 200);
    if (
      kunciEntitas &&
      hasil.some(
        (h) => teks(h.kunciEntitas) === kunciEntitas && !teks(h.selesaiPada),
      )
    ) {
      continue;
    }
    const tautanMentah = teks(inc.tautan);
    hasil.unshift({
      id: teks(inc.id),
      target: t,
      jenis,
      judul: teks(inc.judul).slice(0, 200),
      isi: teks(inc.isi).slice(0, 1000),
      // Waktu selalu server: `pada` karangan masa depan tidak bisa
      // mengusir notifikasi sah dari kotak 200.
      pada: new Date().toISOString(),
      dibacaOleh: [],
      // Saluran & kategori diturunkan server, bukan klaim klien.
      saluran: keAdmin ? "admin" : "guru",
      kategori:
        jenis === "presensi"
          ? "presensi"
          : jenis === "izin"
            ? "izin"
            : jenis === "banding"
              ? "banding"
              : "sandi-data",
      // Tautan hanya jalur internal halaman yang dikenal.
      tautan:
        /^\/(admin\/(verifikasi|pengajuan|pengajuan-sandi|data)|riwayat|izin|honor|jadwal|pengaturan)$/.test(
          tautanMentah,
        )
          ? tautanMentah
          : undefined,
      kunciEntitas: kunciEntitas || undefined,
      // Penting hanya untuk notifikasi keamanan ke diri sendiri.
      penting: keDiri && inc.penting === true ? true : undefined,
    });
    baruDiterima++;
  }
  // Kotak masuk dibatasi: simpan 200 terbaru menurut waktu kirim.
  return hasil
    .slice()
    .sort((a, b) => teks(b.pada).localeCompare(teks(a.pada)))
    .slice(0, 200);
}

function gabungPengajuanSandi(
  lama: ItemDomain[],
  masuk: ItemDomain[],
  idn: IdentitasAkses,
): HasilGabung {
  const milikSaya = (it: ItemDomain) => idn.emails.includes(emailNorm(it.email));
  const masukSaya = masuk.filter(milikSaya);
  if (masuk.length > 0 && masukSaya.length === 0) {
    return {
      ok: false,
      status: 403,
      pesan: "Anda hanya dapat mengajukan ubah kata sandi untuk akun Anda sendiri.",
    };
  }
  if (masukSaya.length === 0) {
    // Dorongan kosong tidak menghapus pengajuan siapa pun.
    return { ok: true, items: lama };
  }
  const inc = masukSaya[0];
  const status = teks(inc.status);
  if (status !== "" && status !== "Menunggu") {
    return {
      ok: false,
      status: 403,
      pesan: "Keputusan pengajuan kata sandi hanya dapat diambil oleh Admin Sekolah.",
    };
  }
  if (!teks(inc.sandiBaru)) {
    return { ok: false, status: 400, pesan: "Kata sandi baru usulan wajib diisi." };
  }
  // Antrean per akun: pengajuan guru lain tetap utuh; pengajuan
  // sendiri yang lama diganti yang baru.
  return {
    ok: true,
    items: [
      ...lama.filter((it) => !milikSaya(it)),
      {
        id: teks(inc.id) || `sandi-${emailNorm(inc.email)}`,
        diajukanPada: teks(inc.diajukanPada) || new Date().toISOString(),
        email: emailNorm(inc.email),
        nama: teks(inc.nama).slice(0, 200),
        sandiBaru: teks(inc.sandiBaru),
        status: "Menunggu",
      },
    ],
  };
}

function gabungPiketKlaim(
  lama: ItemDomain[],
  masuk: ItemDomain[],
  idn: IdentitasAkses,
  izinServer: ItemDomain[],
): ItemDomain[] {
  const idMasuk = new Set(masuk.map((it) => teks(it.id)));
  // Klaim izin yang boleh dilepas guru: klaim dari pengajuan izin
  // MILIKNYA sendiri (kunci "izin:<sesiId>:<mulai>").
  const klaimIzinSaya = new Set<string>();
  for (const it of izinServer) {
    if (!izinMilik(idn, it) || !Array.isArray(it.sesiIds)) continue;
    for (const sesiId of it.sesiIds) {
      klaimIzinSaya.add(`izin:${teks(sesiId)}:${teks(it.mulai)}`);
    }
  }
  const bolehLepas = (id: string): boolean => klaimIzinSaya.has(id);
  const hasil: ItemDomain[] = [];
  const terlihat = new Set<string>();
  for (const l of lama) {
    const id = teks(l.id);
    if (!idMasuk.has(id) && bolehLepas(id)) continue;
    hasil.push({ id });
    terlihat.add(id);
  }
  for (const inc of masuk) {
    const id = teks(inc.id);
    if (!id || id.length > 200 || terlihat.has(id)) continue;
    hasil.push({ id });
    terlihat.add(id);
  }
  return hasil;
}

export const DOMAIN_GABUNG_GURU = new Set([
  "sesi",
  "izin",
  "banding",
  "notifikasi",
  "pengajuan-sandi",
  "piket-klaim",
]);

/** Gabungkan tulisan sesi guru ke isi server satu domain. */
export function gabungDomainGuru(
  domain: string,
  lama: ItemDomain[],
  masuk: ItemDomain[],
  idn: IdentitasAkses,
  tambahan: { sesi?: ItemDomain[]; izin?: ItemDomain[]; tarifJp?: number } = {},
): HasilGabung {
  switch (domain) {
    case "sesi":
      return { ok: true, items: gabungSesi(lama, masuk, idn, tambahan.tarifJp) };
    case "izin":
      return { ok: true, items: gabungIzin(lama, masuk, idn) };
    case "banding":
      return {
        ok: true,
        items: gabungBanding(lama, masuk, idn, tambahan.sesi ?? []),
      };
    case "notifikasi":
      return { ok: true, items: gabungNotifikasi(lama, masuk, idn) };
    case "pengajuan-sandi":
      return gabungPengajuanSandi(lama, masuk, idn);
    case "piket-klaim":
      return {
        ok: true,
        items: gabungPiketKlaim(lama, masuk, idn, tambahan.izin ?? []),
      };
    default:
      return {
        ok: false,
        status: 403,
        pesan: "Anda tidak memiliki izin untuk tindakan ini.",
      };
  }
}

/* ---------- Penyaringan bacaan untuk sesi guru ---------- */

export function saringDomainGuru(
  domain: string,
  items: ItemDomain[],
  idn: IdentitasAkses,
  tambahan: { sesi?: ItemDomain[]; jabatanKepalaIds?: string[] } = {},
): ItemDomain[] {
  switch (domain) {
    case "guru":
    case "guru-edit":
      return items.map((it) => {
        if (idn.emails.includes(emailNorm(it.email))) return it;
        const o = { ...it };
        delete o.sandiAwal;
        delete o.email;
        delete o.nip;
        delete o.tunjanganJabatan;
        delete o.peranAkun;
        return o;
      });
    case "sesi":
      return items.filter((it) => sesiMilik(idn, it));
    case "izin":
      return items
        .filter((it) => izinMilik(idn, it) || teks(it.status) === "Di-ACC")
        .map((it) => {
          if (izinMilik(idn, it)) return it;
          // Izin Di-ACC guru lain dibutuhkan alur piket; alasan dan
          // bukti pribadinya tidak ikut dibagikan.
          const o = { ...it };
          delete o.alasan;
          delete o.buktiNama;
          return o;
        });
    case "banding": {
      const sesiMilikIds = new Set(
        (tambahan.sesi ?? [])
          .filter((s) => sesiMilik(idn, s))
          .map((s) => teks(s.id)),
      );
      return items.filter((it) => sesiMilikIds.has(teks(it.id)));
    }
    case "notifikasi":
      return items
        .filter((it) => notifUntukSaya(idn, it))
        .map((it) => ({
          ...it,
          dibacaOleh: (Array.isArray(it.dibacaOleh) ? it.dibacaOleh : []).filter(
            (e): e is string =>
              typeof e === "string" && idn.emails.includes(e.trim().toLowerCase()),
          ),
        }));
    case "pengajuan-sandi":
      return items
        .filter((it) => idn.emails.includes(emailNorm(it.email)))
        .map((it) => {
          const o = { ...it };
          delete o.sandiBaru;
          return o;
        });
    case "kontak":
    case "riwayat-login":
      return items.filter((it) => idn.emails.includes(teks(it.id).toLowerCase()));
    case "penyesuaian":
      return items.filter((it) => idn.slug.includes(teks(it.guruId)));
    case "gaji-cair": {
      const kunciSaya = new Set([...idn.ids, ...idn.slug]);
      const saringPeta = (v: unknown): ItemDomain => {
        if (!v || typeof v !== "object" || Array.isArray(v)) return {};
        const hasil: ItemDomain = {};
        for (const [k, nilai] of Object.entries(v as ItemDomain)) {
          if (kunciSaya.has(k)) hasil[k] = nilai;
        }
        return hasil;
      };
      return items.map((it) => {
        const o: ItemDomain = {
          ...it,
          daftar: (Array.isArray(it.daftar) ? it.daftar : []).filter(
            (x): x is string => typeof x === "string" && kunciSaya.has(x),
          ),
        };
        if ("nominal" in it) o.nominal = saringPeta(it.nominal);
        if ("waktu" in it) o.waktu = saringPeta(it.waktu);
        return o;
      });
    }
    case "jabatan-guru": {
      const kepala = new Set(tambahan.jabatanKepalaIds ?? []);
      return items.filter(
        (it) =>
          idn.slug.includes(teks(it.id)) ||
          idn.ids.includes(teks(it.id)) ||
          kepala.has(teks(it.jabatanId)),
      );
    }
    default:
      return items;
  }
}

/** true bila dua item identik (dipakai uji & penolakan perubahan asing). */
export function itemIdentik(a: ItemDomain, b: ItemDomain): boolean {
  return samaDalam(a, b);
}
