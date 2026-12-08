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
};
export default nextConfig;
