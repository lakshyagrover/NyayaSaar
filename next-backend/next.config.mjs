const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: [
      'pdf-parse',
      'tesseract.js',
      'pdfjs-dist',
      '@napi-rs/canvas',
      '@prisma/client',
      'bcryptjs',
    ],
  },
}

export default nextConfig
