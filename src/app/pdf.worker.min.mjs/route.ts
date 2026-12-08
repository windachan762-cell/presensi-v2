/**
 * Route penyaji worker pdf.js di "/pdf.worker.min.mjs".
 *
 * Berkas worker juga tersalin di public/pdf.worker.min.mjs untuk
 * pengembangan lokal; di production Vercel berkas statis sebesar itu
 * tidak ikut dalam daftar berkas deployment (batasan ukuran unggah
 * per berkas), jadi URL yang sama disajikan route ini dari paket
 * pdfjs-dist yang tertelusur (outputFileTracingIncludes di
 * next.config.mjs). Isi yang disajikan byte-for-byte sama.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-static";

export async function GET() {
  const berkas = path.join(
    process.cwd(),
    "node_modules",
    "pdfjs-dist",
    "build",
    "pdf.worker.min.mjs"
  );
  const isi = await readFile(berkas);
  return new Response(new Uint8Array(isi), {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
