import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../dist/' + path + '/index.html', import.meta.url), 'utf8');

test('ru readers see the target language before every quick check link', () => {
  assert.match(read('et/kiirkontroll'), /<html\b[^>]*lang="et"/);
  for (const page of ['ru', 'ru/audit-processov']) {
    const html = read(page);
    const links = [...html.matchAll(/<a\b[^>]*href="\/et\/kiirkontroll\/"[^>]*>([^<]*)<\/a>/g)];
    assert.equal(links.length, 3, page + ' navigation, hero and price card');
    for (const [, label] of links) assert.match(label, /на эстонском/i, page + ' ' + label);
    assert.match(html, /href="#contact"/);
    assert.match(html, /id="contact"/);
  }
});
