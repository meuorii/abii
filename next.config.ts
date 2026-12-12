import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The native extraction worker runs outside Next's module graph.
  outputFileTracingIncludes: {
    "/api/subjects/*/topics/*/import": [
      "./lib/smart-import/extraction/*.mjs",
      "./node_modules/{saxes,xmlchars,yauzl,pend}/**/*",
      "./node_modules/pdfjs-dist/package.json",
      "./node_modules/pdfjs-dist/legacy/build/{pdf,pdf.worker}.mjs",
      "./node_modules/@napi-rs/canvas*/**/*",
    ],
  },
  images: {
    qualities: [75, 95],
  },
};

export default nextConfig;
