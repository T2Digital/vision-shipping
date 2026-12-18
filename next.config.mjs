/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    // TypeScript is validated via standalone `tsc --noEmit` to avoid duplicate worker memory on tight Windows pagefiles
    ignoreBuildErrors: true,
  },
  experimental: {
    serverComponentsExternalPackages: ['@whiskeysockets/baileys', 'pino', 'qrcode'],
    cpus: 1,
    workerThreads: false,
  },
  webpack: (config, { isServer, dev }) => {
    if (dev) {
      // Avoid multi-hundred-MB Gunzip ArrayBuffer allocations on low-pagefile Windows dev hosts
      config.cache = false;
    }
    if (isServer) {
      config.externals = [...(config.externals || []), '@whiskeysockets/baileys', 'pino'];
    }
    return config;
  },
};

export default nextConfig;
