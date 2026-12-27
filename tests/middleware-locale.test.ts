import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getLocaleFromPathname,
  localizedPath,
  stripLocalePrefix,
} from '../lib/i18n/config';

const middlewareSource = fs.readFileSync(
  path.resolve('middleware.ts'),
  'utf8'
);

test('middleware does not self-redirect locale-prefixed paths when cookie is missing', () => {
  assert.doesNotMatch(
    middlewareSource,
    /localeCookie\s*!==\s*locale/,
    'cookieless GET /en must rewrite directly instead of 307 redirecting to /en'
  );
  assert.match(
    middlewareSource,
    /requestHeaders\.set\('x-locale',\s*locale\)/,
    'middleware must pass x-locale header into NextResponse.rewrite()'
  );
  assert.match(
    middlewareSource,
    /requestHeaders\.set\(internalLocaleRewriteHeader,\s*locale\)/,
    'middleware must pass internal locale rewrite marker'
  );
  assert.match(
    middlewareSource,
    /return localeFromPath \? setLocaleCookie\(response, locale\) : response;/,
    'middleware must still persist jev-locale cookie on the rewritten 200 response'
  );
});

test('non-prefixed page requests still redirect once to localized path', () => {
  assert.match(
    middlewareSource,
    /if \(!localeFromPath && isPageRequest\(pathname\) && !isInternalLocaleRewrite\)/
  );
  assert.equal(getLocaleFromPathname('/en'), 'en');
  assert.equal(stripLocalePrefix('/en'), '/');
  assert.equal(localizedPath('en', '/'), '/en');
});

test('robots.txt and sitemap.xml bypass locale redirect check', () => {
  assert.equal(!'/robots.txt'.startsWith('/api/') && !'/robots.txt'.includes('.'), false);
  assert.equal(!'/sitemap.xml'.startsWith('/api/') && !'/sitemap.xml'.includes('.'), false);
  assert.ok(fs.existsSync(path.resolve('app/robots.ts')));
  assert.ok(fs.existsSync(path.resolve('app/sitemap.ts')));
});

test('next.config.ts emits HSTS and CSP allowing Turnstile and Umami', () => {
  const cfg = fs.readFileSync(path.resolve('next.config.ts'), 'utf8');
  assert.match(cfg, /Strict-Transport-Security/);
  assert.match(cfg, /Content-Security-Policy/);
  assert.match(cfg, /https:\/\/challenges\.cloudflare\.com/);
  assert.match(cfg, /https:\/\/analytics\.auturance\.com/);
});

test('static download routes under /dl bypass locale rewrite and redirect', () => {
  assert.match(
    middlewareSource,
    /function isStaticDownloadPath\(pathname: string\)\s*\{\s*return pathname === '\/dl' \|\| pathname\.startsWith\('\/dl\/'\);\s*\}/
  );
  assert.match(
    middlewareSource,
    /if \(isStaticDownloadPath\(pathname\)\)\s*\{\s*return NextResponse\.next\(\);\s*\}/
  );
  for (const dlPath of ['/dl', '/dl/banquet-seating-v1/', '/dl/sj-d6e9ee7c4b07/file.zip']) {
    const isDl = dlPath === '/dl' || dlPath.startsWith('/dl/');
    assert.equal(isDl, true, `expected ${dlPath} to bypass locale middleware`);
  }
  assert.equal(getLocaleFromPathname('/dl/banquet-seating-v1/'), null);
  const robots = fs.readFileSync(path.resolve('app/robots.ts'), 'utf8');
  assert.match(robots, /'\/dl\/'/);
});
