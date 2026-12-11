"use client";

/* Menu Admin → Telegram: token bot, admin bot maks 5 cukup ID
   Telegram, grup forum + topik per jenis ber-switch, pengaturan
   kirim, pesan uji, status sambungan + antrean + audit keputusan.
   Token tidak pernah kembali ke peramban (tampil tersamar). */

import { useCallback, useEffect, useState } from "react";
import { headerOtorisasi } from "../../../../lib/auth-klien";
import { mintaPopupHasil } from "../../../../lib/popup-hasil";
import {
  DAFTAR_KELOMPOK_RIWAYAT,
  DAFTAR_TOPIK_TELEGRAM,
  MAKS_ADMIN_BOT,
  konfigTelegramBawaan,
  type JenisTopikTelegram,
  type KonfigTelegram,
} from "../../../../lib/telegram-inti";
import { GAYA_JUDUL } from "../bagian-bersama";
import "../../../../components/preferensi-notifikasi.css";

interface StatusTelegramKlien {
  terhubung: boolean;
  botUsername: string;
  botNama: string;
  tokenTersamar: string;
  konfig: KonfigTelegram;
  antreanMenunggu: number;
  antreanGagal: number;
  auditTerakhir: {
    aksi: string;
    oleh: string;
    via: string;
    pada: string;
    kelompok: string;
    ringkas: string;
  }[];
  topikTerdeteksi: { threadId: number; nama: string }[];
}

function Saklar({
  label,
  sub,
  aktif,
  onUbah,
}: {
  label: string;
  sub: string;
  aktif: boolean;
  onUbah: (v: boolean) => void;
}) {
  return (
    <div className="pn-baris">
      <div className="pn-teks">
        <span className="pn-label">{label}</span>
        <span className="pn-sub">{sub}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={aktif}
        aria-label={label}
        className={"pn-saklar" + (aktif ? " pn-nyala" : "")}
        onClick={() => onUbah(!aktif)}
      >
        <span className="pn-kenop" />
      </button>
    </div>
  );
}

export function KartuTelegram() {
  const [status, setStatus] = useState<StatusTelegramKlien | null>(null);
  const [konfig, setKonfig] = useState<KonfigTelegram>(konfigTelegramBawaan());
  const [token, setToken] = useState("");
  const [idBaru, setIdBaru] = useState("");
  const [namaBaru, setNamaBaru] = useState("");
  const [sibuk, setSibuk] = useState("");
  const [galat, setGalat] = useState("");

  const terapkan = useCallback((data: StatusTelegramKlien) => {
    setStatus(data);
    setKonfig(data.konfig);
  }, []);

  const muat = useCallback(async () => {
    try {
      const r = await fetch("/api/db/telegram", {
        cache: "no-store",
        headers: { ...headerOtorisasi() },
      });
      const data = (await r.json()) as StatusTelegramKlien & { ok?: boolean; pesan?: string };
      if (!r.ok || !data.ok) throw new Error(data.pesan ?? "Status Telegram gagal dibaca.");
      terapkan(data);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Status Telegram gagal dibaca.");
    }
  }, [terapkan]);

  useEffect(() => {
    void muat();
  }, [muat]);

  async function panggil(
    kunciSibuk: string,
    url: string,
    init: RequestInit,
    judulSukses: string,
  ): Promise<boolean> {
    setSibuk(kunciSibuk);
    setGalat("");
    try {
      const r = await fetch(url, {
        ...init,
        headers: { "content-type": "application/json", ...headerOtorisasi() },
      });
      const data = (await r.json()) as StatusTelegramKlien & {
        ok?: boolean;
        pesan?: string;
        sapaan?: Record<string, boolean>;
      };
      if (!r.ok || !data.ok) {
        throw new Error(data.pesan ?? "Permintaan ke server gagal.");
      }
      if (data.konfig) terapkan(data);
      mintaPopupHasil({
        sukses: true,
        judul: judulSukses,
        pesan: data.pesan,
      });
      return true;
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "Permintaan gagal.";
      setGalat(pesan);
      mintaPopupHasil({ sukses: false, judul: "Telegram Gagal", pesan });
      return false;
    } finally {
      setSibuk("");
    }
  }

  async function simpanToken() {
    if (!token.trim()) {
      setGalat("Tempel token bot dari BotFather dulu.");
      return;
    }
    const ok = await panggil(
      "token",
      "/api/db/telegram/token",
      {
        method: "POST",
        body: JSON.stringify({ token: token.trim(), asalWeb: window.location.origin }),
      },
      "Bot Telegram Terhubung",
    );
    if (ok) setToken("");
  }

  async function simpanKonfig(berikutnya: KonfigTelegram, judul = "Pengaturan Telegram Tersimpan") {
    setKonfig(berikutnya);
    const ok = await panggil(
      "konfig",
      "/api/db/telegram/konfig",
      { method: "POST", body: JSON.stringify({ konfig: berikutnya }) },
      judul,
    );
    if (!ok) void muat();
    return ok;
  }

  async function tambahAdmin() {
    const id = idBaru.trim();
    if (!/^\d+$/.test(id)) {
      setGalat("ID Telegram harus berupa angka. Chat @userinfobot lalu tekan /start untuk melihat ID.");
      mintaPopupHasil({
        sukses: false,
        judul: "ID Telegram Tidak Sah",
        pesan: "ID Telegram harus berupa angka, bukan username. Chat @userinfobot lalu tekan /start untuk melihat ID.",
      });
      return;
    }
    if (konfig.admins.length >= MAKS_ADMIN_BOT) {
      setGalat(`Admin bot maksimal ${MAKS_ADMIN_BOT} orang.`);
      return;
    }
    if (konfig.admins.some((a) => a.id === Number(id))) {
      setGalat(`ID Telegram ${id} sudah terdaftar.`);
      return;
    }
    const ok = await simpanKonfig(
      {
        ...konfig,
        admins: [...konfig.admins, { id: Number(id), nama: namaBaru.trim() }],
      },
      "Admin Bot Ditambahkan",
    );
    if (ok) {
      setIdBaru("");
      setNamaBaru("");
    }
  }

  const terhubung = status?.terhubung ?? false;

  return (
    <section className="a-card">
      <h2 style={GAYA_JUDUL}>Telegram</h2>
      <p className="l-catatan">
        {terhubung
          ? `Terhubung · @${status?.botUsername || "bot"}${konfig.grupNama ? ` · grup “${konfig.grupNama}”` : " · grup belum tertaut"} · antrean menunggu ${status?.antreanMenunggu ?? 0}${(status?.antreanGagal ?? 0) > 0 ? ` · gagal ${status?.antreanGagal}` : ""}`
          : "Belum terhubung. Supaya ACC tidak telat: buat bot di @BotFather, tempel tokennya di sini, buat grup forum khusus Admin Sekolah, jadikan bot admin grup, lalu daftarkan ID Telegram tiap admin (maksimal 5)."}
      </p>

      <h3 className="l-subjudul">1 · Token Bot</h3>
      <p className="l-catatan">
        Dari BotFather (/newbot). Tersimpan di server dan tidak pernah tampil
        utuh lagi sesudah disimpan
        {terhubung ? ` (tersimpan: ${status?.tokenTersamar})` : ""}. Mengganti
        token tidak menghapus admin dan topik yang sudah diatur. Token jangan
        dikirim ke siapa pun, termasuk ke chat.
      </p>
      <label className="a-label" htmlFor="tg-token">
        Token Bot
      </label>
      <input
        id="tg-token"
        type="password"
        className="a-input"
        placeholder={terhubung ? "Tempel token baru untuk mengganti" : "Contoh: 123456789:AA…"}
        value={token}
        onChange={(e) => setToken(e.target.value)}
        autoComplete="off"
      />
      <div className="l-aksi-row">
        <button
          type="button"
          className="a-btn a-btn-hijau"
          disabled={sibuk === "token"}
          onClick={() => void simpanToken()}
        >
          {sibuk === "token" ? "Menguji…" : terhubung ? "Ganti Token" : "Simpan & Uji Token"}
        </button>
        {terhubung && (
          <button
            type="button"
            className="a-btn a-btn-outline"
            disabled={sibuk === "hapus"}
            onClick={() =>
              void panggil("hapus", "/api/db/telegram", { method: "DELETE" }, "Bot Telegram Diputuskan")
            }
          >
            Putuskan Bot
          </button>
        )}
      </div>

      <h3 className="l-subjudul">
        2 · Admin Bot ({konfig.admins.length} dari {MAKS_ADMIN_BOT})
      </h3>
      <p className="l-catatan">
        Cukup tambahkan ID Telegram-nya. Hanya ID yang terdaftar di sini yang
        tombol Setujui/Tolak-nya bekerja; anggota grup lain hanya bisa membaca.
      </p>
      {konfig.admins.map((a) => (
        <div className="pn-baris" key={a.id}>
          <div className="pn-teks">
            <span className="pn-label">{a.nama || "Admin Sekolah"}</span>
            <span className="pn-sub">ID {a.id} · Terdaftar</span>
          </div>
          <button
            type="button"
            className="a-btn a-btn-outline"
            disabled={sibuk === "konfig"}
            onClick={() =>
              void simpanKonfig(
                { ...konfig, admins: konfig.admins.filter((x) => x.id !== a.id) },
                "Admin Bot Dihapus",
              )
            }
          >
            Hapus
          </button>
        </div>
      ))}
      {konfig.admins.length < MAKS_ADMIN_BOT && (
        <p className="l-catatan">
          {MAKS_ADMIN_BOT - konfig.admins.length} slot tersisa dari maksimal{" "}
          {MAKS_ADMIN_BOT}.
        </p>
      )}
      <label className="a-label" htmlFor="tg-id-baru">
        ID Telegram (angka)
      </label>
      <input
        id="tg-id-baru"
        type="text"
        inputMode="numeric"
        className="a-input"
        placeholder="Contoh: 123456789"
        value={idBaru}
        onChange={(e) => setIdBaru(e.target.value)}
      />
      <label className="a-label" htmlFor="tg-nama-baru">
        Nama panggilan (boleh kosong)
      </label>
      <input
        id="tg-nama-baru"
        type="text"
        className="a-input"
        placeholder="Contoh: Nur Windasari"
        value={namaBaru}
        onChange={(e) => setNamaBaru(e.target.value)}
      />
      <div className="l-aksi-row">
        <button
          type="button"
          className="a-btn a-btn-hijau"
          disabled={sibuk === "konfig" || konfig.admins.length >= MAKS_ADMIN_BOT}
          onClick={() => void tambahAdmin()}
        >
          Tambah Admin Bot
        </button>
      </div>
      <p className="l-catatan">
        Belum tahu ID-nya? Chat @userinfobot di Telegram lalu tekan /start —
        ID tampil di balasan pertama. Sesudah ditambah, bot mengirim pesan
        sapaan uji bila admin baru sudah pernah memulai chat dengan bot;
        Telegram tidak mengizinkan bot memulai chat ke orang yang belum
        pernah menekan /start ke bot.
      </p>

      <h3 className="l-subjudul">3 · Grup &amp; Topik</h3>
      <p className="l-catatan">
        Buat grup forum khusus Admin Sekolah, aktifkan mode Topik (Topics),
        masukkan bot dan jadikan admin grup, lalu ketik <strong>/tautkan</strong>{" "}
        di grup itu. Sesudahnya di tiap topik ketik{" "}
        <strong>/topik mengajar</strong>, <strong>/topik piket</strong>,{" "}
        <strong>/topik izin</strong>, <strong>/topik alpa</strong> (dan
        banding/sandi/ringkasan bila dipakai) — ID topik terisi otomatis, atau
        isi manual di bawah. Satu topik khusus satu jenis notifikasi; switch
        mati menghentikan jenis itu ke Telegram (notifikasi aplikasi tetap
        jalan, dan saklar global Notifikasi tetap menang).
      </p>
      <label className="a-label" htmlFor="tg-grup">
        ID Grup (terisi otomatis lewat /tautkan)
      </label>
      <input
        id="tg-grup"
        type="text"
        className="a-input"
        placeholder="Contoh: -1001234567890"
        value={konfig.grupId}
        onChange={(e) => setKonfig({ ...konfig, grupId: e.target.value.trim() })}
      />
      {status && status.topikTerdeteksi.length > 0 && (
        <p className="l-catatan">
          Topik terdeteksi di grup:{" "}
          {status.topikTerdeteksi
            .map((t) => `${t.nama || "Topik"} (#${t.threadId})`)
            .join(" · ")}
        </p>
      )}
      {DAFTAR_TOPIK_TELEGRAM.map((t) => {
        const topik = konfig.topik[t.kunci];
        return (
          <div key={t.kunci}>
            <Saklar
              label={t.label}
              sub={`${t.sub}${topik.threadId ? ` · topik #${topik.threadId}` : " · ID topik belum diisi"}`}
              aktif={topik.aktif}
              onUbah={(v) =>
                void simpanKonfig({
                  ...konfig,
                  topik: {
                    ...konfig.topik,
                    [t.kunci]: { ...topik, aktif: v },
                  },
                })
              }
            />
            <label className="a-label" htmlFor={`tg-topik-${t.kunci}`}>
              ID Topik {t.label}
            </label>
            <input
              id={`tg-topik-${t.kunci}`}
              type="text"
              inputMode="numeric"
              className="a-input"
              placeholder="Contoh: 12"
              value={topik.threadId ?? ""}
              onChange={(e) => {
                const angka = e.target.value.replace(/[^\d]/g, "");
                setKonfig({
                  ...konfig,
                  topik: {
                    ...konfig.topik,
                    [t.kunci]: {
                      ...topik,
                      threadId: angka ? Number(angka) : null,
                    },
                  },
                });
              }}
            />
          </div>
        );
      })}
      <div className="l-aksi-row">
        <button
          type="button"
          className="a-btn a-btn-outline"
          disabled={sibuk === "konfig"}
          onClick={() => void simpanKonfig(konfig, "Grup & Topik Tersimpan")}
        >
          Simpan Grup &amp; Topik
        </button>
        <button
          type="button"
          className="a-btn a-btn-hijau"
          disabled={sibuk === "uji" || !terhubung}
          onClick={() =>
            void panggil("uji", "/api/db/telegram/uji", { method: "POST", body: "{}" }, "Pesan Uji Telegram")
          }
        >
          {sibuk === "uji" ? "Mengirim…" : "Kirim Pesan Uji ke Semua Topik + General"}
        </button>
      </div>

      <h3 className="l-subjudul">4 · General — Riwayat Admin</h3>
      <p className="l-catatan">
        Topik <strong>General</strong> adalah topik bawaan grup forum dan
        tidak memakai ID topik. Semua aksi Admin Sekolah tercatat di sana:
        keputusan ACC/tolak, cairkan honor (nominal per guru tampil), data
        guru/mapel/jabatan/jadwal/libur, pengaturan, keamanan (login, 2FA,
        backup, reset), dan pengumuman. Sandi, token, dan kode tidak pernah
        dicatat; aktivitas guru biasa dan sekadar membuka halaman juga
        tidak. Aksi sejenis beruntun digabung satu pesan ringkasan dalam
        jendela 2 menit. Switch kelompok yang mati menghentikan kiriman ke
        General, tetapi audit di aplikasi tetap tercatat.{" "}
        <strong>
          Grup ini wajib khusus Admin Sekolah karena nominal honor tampil di
          General.
        </strong>
      </p>
      {konfig.generalStatus === "tertutup" ? (
        <div className="a-error l-jarak-atas" role="alert">
          [!] Topik General terdeteksi disembunyikan/ditutup di grup —
          Riwayat Admin tidak terkirim. Buka lagi General di pengaturan grup
          Telegram, lalu tekan Kirim Pesan Uji.
        </div>
      ) : (
        <p className="l-catatan">
          {konfig.grupId
            ? "Status General: siap menerima riwayat (tanpa ID topik)."
            : "Status General: menunggu grup tertaut lewat /tautkan di grup forum."}
        </p>
      )}
      {DAFTAR_KELOMPOK_RIWAYAT.map((k) => (
        <Saklar
          key={k.kunci}
          label={`Riwayat ${k.label}`}
          sub={k.sub}
          aktif={konfig.riwayat[k.kunci]}
          onUbah={(v) =>
            void simpanKonfig({
              ...konfig,
              riwayat: { ...konfig.riwayat, [k.kunci]: v },
            })
          }
        />
      ))}

      <h3 className="l-subjudul">5 · Pengaturan Kirim</h3>
      <Saklar
        label="Foto bukti ikut dikirim"
        sub="Foto presensi guru tampil di pesan topik Mengajar/Piket"
        aktif={konfig.kirimFoto}
        onUbah={(v) => void simpanKonfig({ ...konfig, kirimFoto: v })}
      />
      <Saklar
        label="Tautan lokasi (maps)"
        sub="Lokasi presensi + tombol Lihat di Maps"
        aktif={konfig.kirimMaps}
        onUbah={(v) => void simpanKonfig({ ...konfig, kirimMaps: v })}
      />
      <label className="a-label" htmlFor="tg-ambang-alpa">
        Ambang guru alpa (menit sesudah jam mulai)
      </label>
      <input
        id="tg-ambang-alpa"
        type="number"
        min={0}
        max={240}
        className="a-input"
        value={konfig.ambangAlpaMenit}
        onChange={(e) =>
          setKonfig({ ...konfig, ambangAlpaMenit: Number(e.target.value) || 0 })
        }
      />
      <label className="a-label" htmlFor="tg-pengingat">
        Pengingat antrean ACC (jam)
      </label>
      <input
        id="tg-pengingat"
        type="number"
        min={1}
        max={72}
        className="a-input"
        value={konfig.pengingatAntreanJam}
        onChange={(e) =>
          setKonfig({ ...konfig, pengingatAntreanJam: Number(e.target.value) || 6 })
        }
      />
      <div className="l-aksi-row">
        <button
          type="button"
          className="a-btn a-btn-hijau"
          disabled={sibuk === "konfig"}
          onClick={() => void simpanKonfig(konfig, "Pengaturan Kirim Tersimpan")}
        >
          Simpan Pengaturan Kirim
        </button>
      </div>

      {galat && (
        <div className="a-error l-jarak-atas" role="alert">
          {galat}
        </div>
      )}

      {status && status.auditTerakhir.length > 0 && (
        <>
          <h3 className="l-subjudul">Riwayat Admin Terakhir</h3>
          <p className="l-catatan">
            Catatan yang sama dengan yang dikirim ke topik General.
          </p>
          {status.auditTerakhir.map((a, i) => (
            <div className="pn-baris" key={i}>
              <div className="pn-teks">
                <span className="pn-label">
                  {a.ringkas ||
                    (a.aksi === "acc"
                      ? "Disetujui"
                      : a.aksi === "tolak"
                        ? "Ditolak"
                        : a.aksi)}
                </span>
                <span className="pn-sub">
                  {a.oleh} · via {a.via} · {a.pada}
                  {a.kelompok ? ` · ${a.kelompok}` : ""}
                </span>
              </div>
            </div>
          ))}
        </>
      )}
      <p className="l-catatan">
        Pesan yang gagal terkirim masuk antrean dan dikirim ulang otomatis
        tiap menit oleh cron yang sudah berjalan; jumlahnya terlihat di
        status sambungan di atas, tidak hilang diam-diam.
      </p>
    </section>
  );
}
