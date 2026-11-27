export type FontSizeId = 'small' | 'default' | 'large' | 'xlarge';

export interface FontSizeOption {
  id: FontSizeId;
  label: string;
  percent: string;
  percentNumber: number;
  cssValue: string;
}

export interface BuiltInFontOption {
  id: string;
  name: string;
  description: string;
  fontFamily: string;
}

export interface DownloadedWebFont {
  name: string;
  url: string;
  fontFamily: string;
}

export const FONT_SIZE_OPTIONS: FontSizeOption[] = [
  { id: 'small', label: 'Small', percent: '90%', percentNumber: 90, cssValue: '90%' },
  { id: 'default', label: 'Default', percent: '100%', percentNumber: 100, cssValue: '100%' },
  { id: 'large', label: 'Large', percent: '110%', percentNumber: 110, cssValue: '110%' },
  { id: 'xlarge', label: 'Extra Large', percent: '120%', percentNumber: 120, cssValue: '120%' },
];

export const BUILT_IN_FONTS: BuiltInFontOption[] = [
  {
    id: 'system-sans',
    name: 'System Sans',
    description: 'Clean default UI sans-serif',
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  {
    id: 'classic-serif',
    name: 'Classic Serif',
    description: 'Timeless literary print serif',
    fontFamily: "'Times New Roman', Georgia, serif",
  },
  {
    id: 'editorial-georgia',
    name: 'Editorial Georgia',
    description: 'Warm long-form reading serif',
    fontFamily: 'Georgia, Palatino, serif',
  },
  {
    id: 'monospace',
    name: 'Monospace',
    description: 'Structured technical monospace',
    fontFamily: "Consolas, 'Courier New', monospace",
  },
  {
    id: 'humanist',
    name: 'Humanist',
    description: 'Friendly open-counter sans',
    fontFamily: "'Trebuchet MS', Verdana, sans-serif",
  },
  {
    id: 'script',
    name: 'Script',
    description: 'Expressive handwritten script',
    fontFamily: "'Segoe Script', 'Brush Script MT', cursive",
  },
];

export const FONT_STORAGE_KEYS = {
  size: 'ah_font_size',
  family: 'ah_font_family',
  label: 'ah_font_label',
  url: 'ah_font_url',
  downloadedList: 'ah_downloaded_fonts',
  legacySize: 'adventurers-handbook-font-size',
  legacyFamily: 'adventurers-handbook-font-family',
  legacyLabel: 'adventurers-handbook-font-label',
  legacyUrl: 'adventurers-handbook-font-url',
};

export const DEFAULT_FONT_SIZE_ID: FontSizeId = 'default';
export const DEFAULT_FONT_SIZE_PERCENT = 100;
export const USER_FONT_STYLE_ID = 'ah-user-font';

export function getFontSizeOption(id: string | null | undefined): FontSizeOption {
  return FONT_SIZE_OPTIONS.find(opt => opt.id === id) ?? FONT_SIZE_OPTIONS[1];
}

export function normalizeFontSizePercent(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 70 && raw <= 160) {
    return raw;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim().toLowerCase();
    const byId = FONT_SIZE_OPTIONS.find(opt => opt.id === trimmed);
    if (byId) return byId.percentNumber;
    const numeric = Number.parseInt(trimmed.replace('%', ''), 10);
    if (Number.isFinite(numeric) && numeric >= 70 && numeric <= 160) {
      return numeric;
    }
  }
  return DEFAULT_FONT_SIZE_PERCENT;
}

export function resolveLanguageFontStack(fontFamily: string, lang?: string): string {
  const base = fontFamily?.trim() || BUILT_IN_FONTS[0].fontFamily;
  if (lang === 'bn') {
    return base.includes('Noto Sans Bengali') ? base : `${base}, 'Noto Sans Bengali'`;
  }
  if (lang === 'ar' || lang === 'ur') {
    return base.includes('Noto Sans Arabic') ? base : `${base}, 'Noto Sans Arabic'`;
  }
  return base;
}

/**
 * Parses either a Google Fonts family name (e.g. "Poppins", "Merriweather")
 * or a stylesheet URL (e.g. "https://fonts.googleapis.com/css2?family=Lora:wght@400;700&display=swap").
 */
export function parseFontInput(rawInput: string): DownloadedWebFont | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

      const familyParam = parsed.searchParams.get('family');
      let familyName = 'Custom Web Font';
      if (familyParam) {
        familyName = familyParam.split(':')[0].replace(/\+/g, ' ').trim() || familyName;
      } else {
        const lastSegment = parsed.pathname.split('/').filter(Boolean).pop();
        if (lastSegment) {
          familyName = lastSegment.replace(/\.css$/i, '').replace(/[-_]+/g, ' ').trim();
        }
      }

      const safeName = familyName.replace(/['"]/g, '');
      return {
        name: safeName,
        url: parsed.toString(),
        fontFamily: `'${safeName}', system-ui, sans-serif`,
      };
    } catch {
      return null;
    }
  }

  const cleanName = trimmed.replace(/['"]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleanName) return null;

  const encodedFamily = encodeURIComponent(cleanName).replace(/%20/g, '+');
  const url = `https://fonts.googleapis.com/css2?family=${encodedFamily}:ital,wght@0,400;0,600;0,700;1,400&display=swap`;
  return {
    name: cleanName,
    url,
    fontFamily: `'${cleanName}', system-ui, sans-serif`,
  };
}

export function injectWebFontStylesheet(
  url: string,
  callbacks?: { onLoad?: () => void; onError?: () => void },
): void {
  if (typeof document === 'undefined' || !url) return;
  const existing = document.querySelector<HTMLLinkElement>('link[data-handbook-custom-font="true"]');
  if (existing && existing.href === url && existing.dataset.status === 'loaded') {
    callbacks?.onLoad?.();
    return;
  }
  if (existing) {
    existing.remove();
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.setAttribute('data-handbook-custom-font', 'true');
  link.onload = () => {
    link.dataset.status = 'loaded';
    callbacks?.onLoad?.();
  };
  link.onerror = () => {
    link.dataset.status = 'error';
    link.remove();
    callbacks?.onError?.();
  };
  link.href = url;
  document.head.appendChild(link);
}

export function removeWebFontStylesheet(): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('link[data-handbook-custom-font="true"]').forEach(el => el.remove());
}

/**
 * Injects a Google Fonts stylesheet, waits for it to load, and preloads faces via document.fonts.load().
 */
export async function loadWebFontStylesheet(webFont: DownloadedWebFont): Promise<void> {
  if (typeof document === 'undefined') return;

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`Timed out loading stylesheet for "${webFont.name}".`));
      }
    }, 10000);

    injectWebFontStylesheet(webFont.url, {
      onLoad: () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeoutId);
          resolve();
        }
      },
      onError: () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeoutId);
          reject(new Error(`Could not load stylesheet for "${webFont.name}".`));
        }
      },
    });
  });

  if (typeof document.fonts !== 'undefined') {
    await document.fonts.load(`16px "${webFont.name}"`).catch(() => []);
  }
}
