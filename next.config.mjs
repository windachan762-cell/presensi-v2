/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Worker pdf.js disajikan oleh route /pdf.worker.min.mjs dari paket
    // pdfjs-dist — pastikan berkasnya ikut tertelusur ke bundel fungsi.
    outputFileTracingIncludes: {
      "/pdf.worker.min.mjs": [
        "./node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
      ],
    },
  },
  /* Header keamanan untuk SEMUA respons (audit R14).
     frame-ancestors 'self' + X-Frame-Options SAMEORIGIN hanya
     mengatur siapa yang boleh MEMBINGKAI aplikasi ini — sematan
     peta (Google/OSM) dan foto yang dimuat aplikasi sebagai iframe/
     img TIDAK terpengaruh. Permissions-Policy mengizinkan kamera &
     geolokasi hanya untuk origin sendiri karena presensi memang
     membutuhkannya; mikrofon dimatikan. */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), geolocation=(self), microphone=()",
          },
        ],
      },
    ];
  },
};
export default nextConfig;
