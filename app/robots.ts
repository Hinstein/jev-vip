import type { MetadataRoute } from 'next';

function siteOrigin(): string {
  const configured = process.env.BASE_URL?.trim();
  if (!configured) return 'https://jevhub.store';
  try {
    return new URL(configured).origin;
  } catch {
    return 'https://jevhub.store';
  }
}

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/en', '/zh-CN', '/docs/'],
        disallow: ['/api/', '/dl/', '/*/dashboard', '/*/redeem', '/dashboard', '/redeem'],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
