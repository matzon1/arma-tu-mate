import path from "node:path";
import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

/** Todo sale del propio sitio. Los `blob:` son texturas que three.js saca de los modelos. */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // Next escribe scripts en la página, y las páginas ya vienen armadas: no pueden llevar un nonce.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = [
  // En desarrollo, React necesita `eval`, que esta política no deja.
  ...(isProduction ? [{ key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY }] : []),
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/** Los archivos de la escena no llevan versión en el nombre: con una hora no quedan viejos tras publicar. */
const SCENE_FILES = "/:folder(env|luz|models|music|packs|sounds|textures)/:path*";
const SCENE_CACHE = { key: "Cache-Control", value: "public, max-age=3600" };

const nextConfig: NextConfig = {
  // Deja en `.next/standalone` un servidor con lo justo para correr. Es lo que va a la imagen de Docker.
  output: "standalone",
  outputFileTracingRoot: path.resolve(__dirname),
  // La base de desarrollo no viaja con el servidor.
  outputFileTracingExcludes: { "/**": ["./datos/**"] },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      ...(isProduction ? [{ source: SCENE_FILES, headers: [SCENE_CACHE] }] : []),
    ];
  },
  // El tereré ya trae su yerba: no hay estante donde elegirla.
  async redirects() {
    return ["", "/terere-paraguayo"].map((rest) => ({
      source: `/:lang(es|en)/yerbas/terere${rest}`,
      destination: "/:lang/mates/terere",
      permanent: false,
    }));
  },
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
