const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: [
      'pdf-parse',
      'tesseract.js',
      'pdfjs-dist',
      '@napi-rs/canvas',
      '@prisma/client',
      'bcryptjs',
      'nodemailer',
    ],
    // pdfjs-dist and tesseract.js both load worker scripts from paths the
    // Vercel file tracer can't follow, so the files they need were missing
    // from the deployed bundle (OCR worked locally but failed on Vercel).
    // Including each whole package folder covers everything they reach.
    outputFileTracingIncludes: {
      '/api/**/*': [
        './node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs',
        './node_modules/tesseract.js/**',
        './node_modules/tesseract.js-core/**',
        './node_modules/bmp-js/**',
        './node_modules/idb-keyval/**',
        './node_modules/is-electron/**',
        './node_modules/is-url/**',
        './node_modules/node-fetch/**',
        './node_modules/regenerator-runtime/**',
        './node_modules/wasm-feature-detect/**',
        './node_modules/zlibjs/**',
        './node_modules/whatwg-url/**',
        './node_modules/tr46/**',
        './node_modules/webidl-conversions/**',
      ],
    },
  },
}

export default nextConfig
