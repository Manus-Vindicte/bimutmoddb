/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "moddbcdn.vintagestory.at" },
      { protocol: "https", hostname: "mods.vintagestory.at" },
    ],
  },
};

export default nextConfig;
