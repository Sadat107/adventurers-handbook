import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Adventurer's HandBook",
    short_name: 'HandBook',
    description:
      "Your personal skill-building companion for Calligraphy, Culinary Arts, Qur'anic Arabic, Workout & Inspiration.",
    start_url: '/',
    display: 'standalone',
    background_color: '#09090B',
    theme_color: '#061612',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
