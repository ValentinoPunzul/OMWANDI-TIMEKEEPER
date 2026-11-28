/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // firebase-admin must stay a Node require, never bundled.
    serverComponentsExternalPackages: ['firebase-admin'],
  },
};

module.exports = nextConfig;
