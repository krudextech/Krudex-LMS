import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
