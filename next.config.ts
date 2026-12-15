import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dynamic rendering is required: every dashboard page reads live session
  // and account state on the server, and the admin console is stateful.
  cacheComponents: false,
  reactStrictMode: true,
  poweredByHeader: false,
  // Tailwind CSS v4 runs through the Turbopack loader. Without this rule the
  // @theme tokens and @utility rules in globals.css are never compiled.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "date-fns"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "*.supabase.in" },
    ],
  },
};

export default nextConfig;
