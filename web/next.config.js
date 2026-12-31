/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    // "View All" used to point here; keep old links and bookmarks working
    return [{ source: '/updates/daily', destination: '/archive', permanent: true }];
  },
}

module.exports = nextConfig

