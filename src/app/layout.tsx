import type { Metadata, Viewport } from 'next';
import { Inter, Scheherazade_New } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/components/ui/Toast';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { LanguageProvider } from '@/context/LanguageContext';
import { PwaInstallProvider } from '@/context/PwaInstallContext';
import { cn } from '@/lib/utils';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const scheherazade = Scheherazade_New({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-arabic-scheherazade',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Adventurer's HandBook",
  description:
    'Your personal skill-building companion for Calligraphy, Culinary Arts, Qur\'anic Arabic, Workout & Inspiration.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '32x32' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: "Adventurer's HandBook",
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FAF9F6',
};

const themeInitScript = `
(function() {
  try {
    var key = 'adventurers-handbook-theme';
    var saved = localStorage.getItem(key) || 'off-white';
    if (saved === 'carbon-gray') {
      saved = 'carbon-black';
      localStorage.setItem(key, saved);
    }
    var map = {
      'off-white': {
        '--color-bg': '#FAF9F6',
        '--color-surface': '#FFFFFF',
        '--color-primary': '#6366F1',
        '--color-primary-hover': '#4F46E5',
        '--color-text': '#1F2937',
        '--color-text-muted': '#6B7280',
        '--color-border': '#E5E7EB',
        '--color-accent': '#F59E0B',
        '--theme-color': '#FAF9F6'
      },
      'sky-blue': {
        '--color-bg': '#EBF6FF',
        '--color-surface': '#F7FBFF',
        '--color-primary': '#0EA5E9',
        '--color-primary-hover': '#0284C7',
        '--color-text': '#0F2942',
        '--color-text-muted': '#4B6A88',
        '--color-border': '#BAE6FD',
        '--color-accent': '#06B6D4',
        '--theme-color': '#EBF6FF'
      },
      'calm-pink': {
        '--color-bg': '#FDF2F5',
        '--color-surface': '#FFF9FA',
        '--color-primary': '#EC4899',
        '--color-primary-hover': '#DB2777',
        '--color-text': '#3D1F2B',
        '--color-text-muted': '#9D6B7E',
        '--color-border': '#FBD0DC',
        '--color-accent': '#F43F5E',
        '--theme-color': '#FDF2F5'
      },
      'dark-blue': {
        '--color-bg': '#0B192C',
        '--color-surface': '#132743',
        '--color-primary': '#60A5FA',
        '--color-primary-hover': '#93C5FD',
        '--color-text': '#E6F1FF',
        '--color-text-muted': '#94A3B8',
        '--color-border': '#1E3A5F',
        '--color-accent': '#38BDF8',
        '--theme-color': '#0B192C'
      },
      'carbon-black': {
        '--color-bg': '#0A0A0C',
        '--color-surface': '#121216',
        '--color-primary': '#C41624',
        '--color-primary-hover': '#DC1E2E',
        '--color-text': '#F4F4F6',
        '--color-text-muted': '#A1A1AA',
        '--color-border': '#22222A',
        '--color-accent': '#8B6CE8',
        '--theme-color': '#0A0A0C',
        '--bg-primary': '#0A0A0C',
        '--bg-card': '#121216',
        '--bg-secondary': '#1C1528',
        '--bg-secondary-hover': '#261D36',
        '--surface-accent': '#1C1528',
        '--border-color': '#22222A',
        '--accent-primary': '#C41624',
        '--accent-secondary': '#8B6CE8',
        '--accent-secondary-text': '#C4B5FD',
        '--primary': '#C41624'
      },
      'dark-smaragdine': {
        '--color-bg': '#061612',
        '--color-surface': '#0C241E',
        '--color-primary': '#10B981',
        '--color-primary-hover': '#34D399',
        '--color-text': '#ECFDF5',
        '--color-text-muted': '#86C8B4',
        '--color-border': '#164237',
        '--color-accent': '#34D399',
        '--theme-color': '#061612'
      }
    };
    if (!map[saved]) saved = 'off-white';
    var vars = map[saved];
    var root = document.documentElement;
    root.setAttribute('data-theme', saved);
    for (var prop in vars) {
      if (prop !== '--theme-color') {
        root.style.setProperty(prop, vars[prop]);
      }
    }
    if (saved === 'dark-blue' || saved === 'carbon-black' || saved === 'dark-smaragdine') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', vars['--theme-color']);

    var sizeMap = { small: 90, default: 100, large: 110, xlarge: 120 };
    var rawSize = localStorage.getItem('ah_font_size') || localStorage.getItem('adventurers-handbook-font-size');
    var parsedSize = sizeMap[rawSize] || parseInt(rawSize || '100', 10);
    if (!parsedSize || parsedSize < 70 || parsedSize > 160) parsedSize = 100;
    var savedFontUrl = localStorage.getItem('ah_font_url') || localStorage.getItem('adventurers-handbook-font-url');
    if (savedFontUrl) {
      var fontLink = document.createElement('link');
      fontLink.rel = 'stylesheet';
      fontLink.href = savedFontUrl;
      fontLink.setAttribute('data-handbook-custom-font', 'true');
      document.head.appendChild(fontLink);
    }
    var savedFontFamily = localStorage.getItem('ah_font_family') || localStorage.getItem('adventurers-handbook-font-family') || "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    var styleEl = document.getElementById('ah-user-font');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'ah-user-font';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = 'html{font-size:' + parsedSize + '%;}body,button,input,select,textarea{font-family:' + savedFontFamily + ' !important;}';
  } catch (e) {}
})();
`;

const swRegisterScript = `
(function() {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    var host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      navigator.serviceWorker.getRegistrations().then(function(regs) {
        regs.forEach(function(reg) { reg.unregister().catch(function() {}); });
      }).catch(function() {});
      if (typeof caches !== 'undefined') {
        caches.keys().then(function(names) {
          names.forEach(function(name) { caches.delete(name).catch(function() {}); });
        }).catch(function() {});
      }
    } else {
      window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js').catch(function() {});
      });
    }
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(inter.variable, scheherazade.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased bg-bg text-text min-h-screen">
        <PwaInstallProvider>
          <LanguageProvider>
            <ToastProvider>
              <ThemeProvider>{children}</ThemeProvider>
            </ToastProvider>
          </LanguageProvider>
        </PwaInstallProvider>
        <script dangerouslySetInnerHTML={{ __html: swRegisterScript }} />
      </body>
    </html>
  );
}
