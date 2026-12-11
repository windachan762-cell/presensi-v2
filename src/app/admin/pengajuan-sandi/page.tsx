"use client";
import { namaTampil } from "../../../lib/nama-gelar";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "../admin.css";
import "../lain.css";
import "./pengajuan-sandi.css";
import AdminNav from "../../../components/AdminNav";
import NotifBell from "../../../components/NotifBell";
import ModeSwitch from "../../../components/ModeSwitch";
import { kirimNotif, tandaiSelesaiEntitas } from "../../../lib/notifikasi";
import { mintaPopupHasil } from "../../../lib/popup-hasil";
import {
  bangunAntrean,
  bacaRiwayatKeamanan,
  putuskanPengajuan,
  type ItemAntrean,
  type KeputusanSandi,
} from "../../../lib/keamanan";

/* ---------- Ikon ---------- */

function ArrowLeftIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12H4.5" />
      <path d="m10.5 6-6 6 6 6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11.5" height="11.5" rx="2" />
      <path d="M5.5 15h-1A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v1" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/* ---------- Tipe ---------- */

/** Satu keputusan yang baru dibuat SELAMA kunjungan halaman ini.
    Sandi sementara hanya hidup di ingatan halaman (state) — tidak
    disimpan ke localStorage/DB sebagai teks biasa. */
interface EntriDiproses {
  id: string;
  nama: string;
  email: string;
  jenis: ItemAntrean["jenis"];
  keputusan: KeputusanSandi;
  sandiSementara?: string;
}

/* ---------- Panel sandi (dipakai di modal hasil & daftar diproses) ---------- */

function PanelSandi({
  entri,
  tersalinId,
  gagalId,
  onSalin,
}: {
  entri: EntriDiproses;
  tersalinId: string | null;
  gagalId: string | null;
  onSalin: (entri: EntriDiproses) => void;
}) {
  if (!entri.sandiSementara) return null;
  const tersalin = tersalinId === entri.id;
  return (
    <>
      <div className="ps-sandi-label">Kata sandi sementara baru untuk {entri.nama}</div>
      <div
        className="ps-sandi-kotak"
        title="Ketuk untuk memilih teks sandi"
        onClick={(e) => {
          const rentang = document.createRange();
          rentang.selectNodeContents(e.currentTarget);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(rentang);
        }}
      >
        {entri.sandiSementara}
      </div>
      <button
        type="button"
        className="a-btn a-btn-hijau ps-btn-salin"
        onClick={() => onSalin(entri)}
      >
        {tersalin ? <CheckIcon /> : <CopyIcon />}
        {tersalin ? "Tersalin ✓" : "Salin Sandi"}
      </button>
      {gagalId === entri.id && (
        <p className="ps-salin-gagal" role="alert">
          Penyalinan otomatis gagal — ketuk sandi di atas untuk memilih
          teksnya, lalu salin secara manual.
        </p>
      )}
      <p className="l-catatan">
        Salin dan berikan sandi ini kepada guru yang bersangkutan. Demi
        keamanan, sandi ini tidak ditampilkan lagi sesudah Anda
        meninggalkan halaman ini — guru juga menerima pemberitahuan berisi
        sandi ini dan wajib menggantinya sesudah masuk.
      </p>
    </>
  );
}

/* ---------- Halaman ---------- */

export default function PengajuanSandiAdminPage() {
  const router = useRouter();
  const [antrean, setAntrean] = useState<ItemAntrean[]>([]);
  const [diproses, setDiproses] = useState<EntriDiproses[]>([]);
  const [diprosesHariIni, setDiprosesHariIni] = useState(0);
  const [muat, setMuat] = useState(true);

  // Modal hasil ACC (hanya bila sandi sementara diterbitkan).
  const [hasilAcc, setHasilAcc] = useState<EntriDiproses | null>(null);
  // Modal konfirmasi tolak.
  const [calonTolak, setCalonTolak] = useState<ItemAntrean | null>(null);
  // Umpan balik salin, per entri.
  const [tersalinId, setTersalinId] = useState<string | null>(null);
  const [gagalId, setGagalId] = useState<string | null>(null);

  function segarkanHitunganHariIni() {
    const hariIni = new Date().toDateString();
    const jumlah = bacaRiwayatKeamanan().filter(
      (r) => new Date(r.pada).toDateString() === hariIni,
    ).length;
    setDiprosesHariIni(jumlah);
  }

  useEffect(() => {
    setAntrean(bangunAntrean());
    segarkanHitunganHariIni();
    setMuat(false);
  }, []);

  /* Modal: tutup dengan Escape. */
  useEffect(() => {
    if (!hasilAcc && !calonTolak) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHasilAcc(null);
        setCalonTolak(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasilAcc, calonTolak]);

  async function salinSandi(entri: EntriDiproses) {
    const sandi = entri.sandiSementara;
    if (!sandi) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(sandi);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok) {
      // Jalan cadangan: textarea sementara + execCommand("copy").
      try {
        const ta = document.createElement("textarea");
        ta.value = sandi;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setGagalId(null);
      setTersalinId(entri.id);
      window.setTimeout(() => setTersalinId(null), 2400);
    } else {
      setGagalId(entri.id);
    }
  }

  async function putuskan(item: ItemAntrean, keputusan: KeputusanSandi) {
    const hasil = await putuskanPengajuan(item, keputusan);
    if (hasil.gagal) {
      // Penerapan sandi di server gagal — keputusan tidak dicatat,
      // item tetap di antrean, sebabnya ditampilkan apa adanya.
      mintaPopupHasil({
        sukses: false,
        judul: "Keputusan Gagal Diterapkan",
        pesan: hasil.gagal,
      });
      return;
    }
    tandaiSelesaiEntitas(`pengajuan-sandi:${item.email.trim().toLowerCase()}`);
    tandaiSelesaiEntitas(`lupa-sandi:${item.email.trim().toLowerCase()}`);
    if (keputusan === "Di-ACC" && hasil.sandiSementara) {
      // Sandi sementara diterbitkan (ACC lupa/reset): sampaikan ke guru
      // lewat notifikasi — perilaku sama seperti halaman keamanan lama.
      kirimNotif(
        { tipe: "nama", nama: item.nama !== "—" ? item.nama : item.email },
        "sandi",
        "Kata sandi sementara diterbitkan",
        `Pengajuan ${item.jenis === "Lupa" ? "lupa kata sandi" : "reset kata sandi"} Anda telah di-ACC Admin Sekolah. Kata sandi sementara Anda: ${hasil.sandiSementara} — segera ganti setelah masuk.`,
        { tautan: "/pengaturan", penting: true, peristiwa: "keamanan-akun" }
      );
    }
    const entri: EntriDiproses = {
      id: `${item.kunci}:${Date.now()}`,
      nama: item.nama,
      email: item.email,
      jenis: item.jenis,
      keputusan,
      sandiSementara: hasil.sandiSementara,
    };
    setDiproses((lama) => [entri, ...lama]);
    setAntrean((lama) => lama.filter((i) => i.kunci !== item.kunci));
    segarkanHitunganHariIni();
    if (keputusan === "Di-ACC" && hasil.sandiSementara) {
      // Hasil ACC + sandi sementara ditampilkan modal hasil khusus
      // halaman ini (sandi besar + tombol salin) — popup global
      // tidak ditumpuk di atasnya.
      setHasilAcc(entri);
    } else {
      mintaPopupHasil({
        sukses: true,
        judul:
          keputusan === "Di-ACC"
            ? "Pengajuan Di-ACC"
            : "Pengajuan Ditolak",
        pesan: `Pengajuan ${item.jenis.toLowerCase()} kata sandi dari ${item.nama} (${item.email}) ${keputusan === "Di-ACC" ? "telah disetujui" : "telah ditolak"}.`,
      });
    }
  }

  return (
    <>
      <div className="a-shell">
        <header className="l-subheader">
          <button
            type="button"
            className="l-back-btn"
            aria-label="Kembali"
            onClick={() => router.push("/admin/pengaturan")}
          >
            <ArrowLeftIcon />
          </button>
          <div>
            <h1>Pengajuan Kata Sandi</h1>
            <div className="l-sub">Reset, lupa &amp; ubah kata sandi guru</div>
          </div>
          <div className="ms-wadah">
            <ModeSwitch />
            <NotifBell />
          </div>
        </header>

        <div className="ps-ringkasan">
          <section className="a-card ps-ringkasan-kartu">
            <p className="ps-ringkasan-angka">{muat ? "…" : antrean.length}</p>
            <p className="ps-ringkasan-label">Menunggu keputusan</p>
          </section>
          <section className="a-card ps-ringkasan-kartu">
            <p className="ps-ringkasan-angka">{muat ? "…" : diprosesHariIni}</p>
            <p className="ps-ringkasan-label">Sudah diproses hari ini</p>
          </section>
        </div>

        {diproses.length > 0 && (
          <>
            <div className="a-judul-seksi">
              <span>Baru Saja Diproses</span>
              <span className="a-kanan">selama kunjungan ini</span>
            </div>
            <div className="l-tumpuk">
              {diproses.map((entri) => (
                <section
                  className={
                    "a-card " +
                    (entri.keputusan === "Di-ACC"
                      ? "ps-hasil-acc"
                      : "ps-hasil-tolak")
                  }
                  key={entri.id}
                >
                  <div className="l-pengajuan-kepala">
                    <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                      <div className="l-pengajuan-judul">{namaTampil(entri.nama)}</div>
                      <div className="l-pengajuan-guru">{entri.email}</div>
                    </div>
                    <span
                      className={
                        "a-pill " +
                        (entri.keputusan === "Di-ACC"
                          ? "a-pill-mint"
                          : "a-pill-pink")
                      }
                    >
                      {entri.keputusan}
                    </span>
                  </div>
                  {entri.keputusan === "Di-ACC" &&
                    (entri.sandiSementara ? (
                      <PanelSandi
                        entri={entri}
                        tersalinId={tersalinId}
                        gagalId={gagalId}
                        onSalin={salinSandi}
                      />
                    ) : (
                      <p className="l-catatan">
                        Pengajuan ubah kata sandi disetujui — kata sandi baru
                        pilihan guru berlaku saat masuk berikutnya. Tidak ada
                        sandi sementara yang diterbitkan.
                      </p>
                    ))}
                </section>
              ))}
            </div>
          </>
        )}

        <div className="a-judul-seksi">
          <span>Antrean Menunggu</span>
          <span className="a-kanan">{antrean.length} menunggu</span>
        </div>

        <div className="l-tumpuk">
          {!muat && antrean.length === 0 && (
            <p className="a-kosong">
              Tidak ada pengajuan kata sandi yang menunggu. Pengajuan baru
              dari guru akan muncul di sini.
            </p>
          )}
          {antrean.map((item) => (
            <section className="a-card" key={item.kunci}>
              <div className="l-pengajuan-kepala">
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <div className="l-pengajuan-judul">{namaTampil(item.nama)}</div>
                  <div className="l-pengajuan-guru">{item.email}</div>
                  <div className="l-pengajuan-meta">{item.waktu}</div>
                </div>
                <span
                  className={
                    "a-pill ps-jenis-pill " +
                    (item.jenis === "Reset"
                      ? "a-pill-peach"
                      : item.jenis === "Ubah"
                        ? "a-pill-mint"
                        : "a-pill-pink")
                  }
                >
                  {item.jenis === "Reset"
                    ? "Reset Kata Sandi"
                    : item.jenis === "Ubah"
                      ? "Ubah Kata Sandi"
                      : "Lupa Kata Sandi"}
                </span>
              </div>
              <div className="l-aksi-row">
                <button
                  type="button"
                  className="a-btn a-btn-hijau"
                  onClick={() => void putuskan(item, "Di-ACC")}
                >
                  <CheckIcon />
                  ACC
                </button>
                <button
                  type="button"
                  className="a-btn a-btn-outline-merah"
                  onClick={() => setCalonTolak(item)}
                >
                  <CrossIcon />
                  Tolak
                </button>
              </div>
            </section>
          ))}
        </div>
      </div>

      <AdminNav aktif="pengaturan" />

      {hasilAcc && (
        <div className="a-modal-latar" onClick={() => setHasilAcc(null)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Kata sandi sementara diterbitkan"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="a-modal-x"
              aria-label="Tutup"
              onClick={() => setHasilAcc(null)}
            >
              <CloseIcon />
            </button>
            <h2>Pengajuan Di-ACC</h2>
            <p className="a-modal-sub">
              {hasilAcc.jenis === "Lupa"
                ? "Lupa kata sandi"
                : "Reset kata sandi"}{" "}
              untuk {hasilAcc.nama} ({hasilAcc.email}) telah disetujui dan
              kata sandi sementara baru diterbitkan.
            </p>
            <PanelSandi
              entri={hasilAcc}
              tersalinId={tersalinId}
              gagalId={gagalId}
              onSalin={salinSandi}
            />
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setHasilAcc(null)}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {calonTolak && (
        <div className="a-modal-latar" onClick={() => setCalonTolak(null)}>
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi tolak pengajuan"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="a-modal-x"
              aria-label="Tutup"
              onClick={() => setCalonTolak(null)}
            >
              <CloseIcon />
            </button>
            <h2>Tolak pengajuan ini?</h2>
            <p className="a-modal-sub">
              Pengajuan{" "}
              {calonTolak.jenis === "Reset"
                ? "reset kata sandi"
                : calonTolak.jenis === "Ubah"
                  ? "ubah kata sandi"
                  : "lupa kata sandi"}{" "}
              dari {calonTolak.nama} ({calonTolak.email}) akan ditolak.
              Kata sandi guru tidak berubah.
            </p>
            <div className="a-modal-aksi">
              <button
                type="button"
                className="a-btn a-btn-merah a-btn-penuh"
                onClick={() => {
                  const item = calonTolak;
                  setCalonTolak(null);
                  void putuskan(item, "Ditolak");
                }}
              >
                Ya, Tolak
              </button>
              <button
                type="button"
                className="a-btn a-btn-abu a-btn-penuh"
                onClick={() => setCalonTolak(null)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
