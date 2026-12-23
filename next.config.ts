import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabase.replace(/^http/, "ws");

// 'unsafe-inline' scripts: the pre-paint theme script and Next's inline bootstrap; nonces would force dynamic rendering.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`,
  `media-src 'self' blob: ${supabase}`,
  "font-src 'self'",
  `connect-src 'self' ${supabase} ${supabaseWs}`,
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // Dev server needs eval and its own websocket for hot reload, so the CSP is production-only.
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
];

// Learner code runs in workers under /runner. A worker takes its policy from its own response, so these scripts get the
// eval they need while pages keep the strict policy. No outside connections: code cannot send anything off the site.
const runnerCsp = "default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src 'self'";
const jsRunnerCsp = "default-src 'none'; script-src 'self' 'unsafe-eval'; connect-src 'none'";

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Later entries win for the same header.
      { source: "/runner/:path*", headers: [{ key: "Content-Security-Policy", value: runnerCsp }] },
      { source: "/runner/js-worker.js", headers: [{ key: "Content-Security-Policy", value: jsRunnerCsp }] },
    ];
  },
  cacheComponents: true,
  // Real HTTP redirects for index routes (a redirect() inside a streamed layout becomes a meta refresh).
  async redirects() {
    return [{ source: "/admin", destination: "/admin/users", permanent: false }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
