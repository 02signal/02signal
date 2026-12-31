import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SHARE_CARDS } from '../src/data/shareCards.mjs';

const DIST = new URL('../dist/', import.meta.url);
const site = 'https://02signal.ai';
const locales = { et: 'et_EE', en: 'en_GB', ru: 'ru_EE' };
const home = { et: '/et/', en: '/en/', ru: '/ru/' };
const audit = { et: '/et/protsessiaudit/', en: '/en/process-audit/', ru: '/ru/audit-processov/' };
const paths = Object.keys(SHARE_CARDS).sort();
const shareFile = path => 'og/' + (path.slice(1, -1).replaceAll('/', '-')) + '.png';
const read = file => readFileSync(new URL(file, DIST), 'utf8');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

test('each page has its own canonical URL, Open Graph and Twitter card', () => {
  const urls = [...read('sitemap-0.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(urls.sort(), paths.map(path => site + path));
  for (const path of paths) {
    const head = read(path.slice(1) + 'index.html').split('</head>')[0];
    const url = site + path;
    const image = site + '/' + shareFile(path);
    const { title, description } = SHARE_CARDS[path];
    const lang = path.split('/')[1];
    assert.ok(head.includes(`<html lang="${lang}"`), path);
    assert.deepEqual([...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m => m[1]), [url], path);

    const meta = key => {
      const attr = key.startsWith('og:') ? 'property' : 'name';
      const hits = [...head.matchAll(new RegExp(`<meta ${attr}="${key}" content="([^"]+)"`, 'g'))];
      assert.equal(hits.length, 1, `${path} ${key}`);
      return decode(hits[0][1]);
    };
    assert.equal(meta('robots'), 'index,follow,max-image-preview:large');
    assert.equal(meta('og:url'), url);
    assert.equal(meta('og:locale'), locales[lang]);
    assert.equal(meta('og:site_name'), '02Signal');
    assert.equal(meta('og:type'), 'website');
    assert.equal(meta('og:image:secure_url'), image);
    assert.equal(meta('og:image:type'), 'image/png');
    assert.equal(meta('og:image:width'), '1200');
    assert.equal(meta('og:image:height'), '630');
    assert.equal(meta('twitter:card'), 'summary_large_image');
    for (const platform of ['og', 'twitter']) {
      assert.equal(meta(platform + ':title'), title);
      assert.equal(meta(platform + ':description'), description);
      assert.equal(meta(platform + ':image'), image);
      const alt = title + (/[.!?]$/.test(title) ? ' ' : '. ') + description;
      assert.equal(meta(platform + ':image:alt'), alt, path);
    }
  }
});

test('root is an exact alias of /et/ and error pages are not search results', () => {
  assert.equal(read('index.html'), read('et/index.html'));
  const head = read('404.html').split('</head>')[0];
  assert.match(head, /<meta name="robots" content="noindex/);
  assert.doesNotMatch(head, /rel="canonical"|hreflang=|property="og:|name="twitter:/);
});

test('only translated groups link to their language variants', () => {
  for (const path of paths) {
    const head = read(path.slice(1) + 'index.html').split('</head>')[0];
    const group = [home, audit].find(items => Object.values(items).includes(path));
    const links = [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
    const expected = group ? { ...group, 'x-default': group.et } : {};
    assert.deepEqual(links.map(m => [m[1], m[2]]), Object.entries(expected).map(([lang, route]) => [lang, site + route]), path);
    const others = [...head.matchAll(/<meta property="og:locale:alternate" content="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(others, group ? Object.keys(group).filter(lang => group[lang] !== path).map(lang => locales[lang]) : [], path);
  }
});

test('each share image exists, is unique and is a 1200x630 PNG', () => {
  const seen = new Set();
  // Keep image URLs from previously shared links working.
  assert.ok(existsSync(new URL('images/hero-process-audit.png', DIST)));
  for (const file of paths.map(shareFile)) {
    const b = readFileSync(new URL(file, DIST));
    assert.equal(b.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
    assert.equal(b.subarray(12, 16).toString(), 'IHDR', file);
    assert.equal(b.readUInt32BE(16), 1200, file);
    assert.equal(b.readUInt32BE(20), 630, file);
    assert.equal(b.subarray(-8, -4).toString(), 'IEND', file);
    const hash = createHash('sha256').update(b).digest('hex');
    assert.ok(!seen.has(hash), `Duplicate share image: ${file}`);
    seen.add(hash);
  }
});
