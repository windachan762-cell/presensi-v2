/* Webhook Bot Telegram Presensi — dikunci secret_token yang
   dipasang saat token disimpan di menu Admin → Telegram.
   Update tanpa secret yang cocok ditolak 401; isi update tidak
   pernah dipercaya sebagai identitas admin (ID penekan diperiksa
   terhadap daftar admin bot maks 5 di telegram-server). */

import { NextResponse } from "next/server";
import {
  buatKlienTurso,
  pastikanSkema,
  tursoTerkonfigurasi,
} from "../../../../lib/turso-server";
import {
  rahasiaWebhookTelegram,
  secretWebhookCocok,
  tanganiUpdateTelegram,
} from "../../../../lib/telegram-server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!tursoTerkonfigurasi()) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  try {
    const db = buatKlienTurso();
    await pastikanSkema(db);
    const secret = await rahasiaWebhookTelegram(db);
    const masuk = req.headers.get("x-telegram-bot-api-secret-token");
    if (!secretWebhookCocok(secret, masuk)) {
      return NextResponse.json(
        { ok: false, pesan: "Secret webhook tidak sah." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    const update = (await req.json().catch(() => null)) as Parameters<
      typeof tanganiUpdateTelegram
    >[1] | null;
    if (update && typeof update === "object") {
      await tanganiUpdateTelegram(db, update);
    }
    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // Telegram mengulang webhook non-200; kegagalan sesaat lebih
    // baik dijawab 200 agar tidak membanjiri antrean ulang Telegram
    // (antrean kirim kita sendiri yang mengulang sisi keluar).
    return NextResponse.json({ ok: true });
  }
}

export async function GET() {
  return NextResponse.json(
    { ok: false, pesan: "Webhook Telegram hanya menerima POST dari Telegram." },
    { status: 405, headers: { "Cache-Control": "no-store" } },
  );
}
