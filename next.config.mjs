/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "moddbcdn.vintagestory.at" },
      { protocol: "https", hostname: "mods.vintagestory.at" },
    ],
  },
  outputFileTracingIncludes: {
    "/*": ["./.next/server/app/**/page_client-reference-manifest.js"],
  },
};

export default nextConfig;
