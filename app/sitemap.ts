import type { MetadataRoute } from 'next';
import { locales } from '@/lib/i18n/config';

const PUBLIC_PATHS = ['', '/pricing', '/sign-in', '/sign-up'] as const;

function siteOrigin(): string {
  const configured = process.env.BASE_URL?.trim();
  if (!configured) return 'https://jevhub.store';
  try {
    return new URL(configured).origin;
  } catch {
    return 'https://jevhub.store';
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of locales) {
    for (const path of PUBLIC_PATHS) {
      entries.push({
        url: `${origin}/${locale}${path}`,
        changeFrequency: path === '' || path === '/pricing' ? 'weekly' : 'monthly',
        priority: path === '' ? 1.0 : path === '/pricing' ? 0.8 : 0.4,
      });
    }
  }
  return entries;
}
