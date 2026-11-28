import type { MetadataRoute } from 'next';

// Installable, online-only for v1 (no offline service worker).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'OMWANDI Timekeeper',
    short_name: 'Timekeeper',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#1d4ed8',
    icons: [{ src: '/icons/Logo.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
