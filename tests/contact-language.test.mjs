import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../dist/' + path + 'index.html', import.meta.url), 'utf8');
const copy = {
  et: ['Privaatsus', 'Soovin toetuste ja rahastusvõimaluste teateid', 'jah', 'ei'],
  en: ['Privacy notice (in Estonian)', 'Email updates about grants and funding opportunities', 'yes', 'no'],
  ru: ['Политика конфиденциальности (на эстонском)', 'Хочу получать по электронной почте информацию о грантах и возможностях финансирования', 'да', 'нет']
};

for (const path of ['', 'et/', 'en/', 'ru/', 'et/protsessiaudit/', 'en/process-audit/', 'ru/audit-processov/']) {
  const page = read(path);
  const lang = path.split('/')[0] || 'et';
  const [notice, label, yes, no] = copy[lang];

  test('/' + path + ' names the privacy language and keeps the enquiry open', () => {
    assert.ok(page.includes('<html lang="' + lang + '"'));
    assert.match(read('et/privaatsus/'), /<html lang="et"/);
    const form = page.match(/<form [^>]*data-lead-form[^>]*>.*?<\/form>/s)[0];
    const footer = page.match(/<footer\b.*?<\/footer>/s)[0];
    for (const section of [form, footer]) {
      const [, link, text] = section.match(/(<a [^>]*href="\/et\/privaatsus\/"[^>]*>)\s*([^<]+)<\/a>/);
      assert.equal(text, notice);
      assert.match(link, /hreflang="et"/);
      assert.match(link, /target="_blank"/);
      assert.match(link, /rel="noopener noreferrer"/);
    }
    assert.match(form, /name="contactConsent" required/);
    assert.doesNotMatch(form.match(/<input [^>]*name="fundingUpdates"[^>]*>/)[0], /checked|required/);
  });

  test('/' + path + ' writes both optional funding choices in the visitor’s language', () => {
    const tag = page.match(/<form [^>]*data-lead-form[^>]*>/)[0];
    const dataset = Object.fromEntries([...tag.matchAll(/data-([a-z-]+)="([^"]*)"/g)]
      .map(([, key, value]) => [key.replace(/-([a-z])/g, (_, c) => c.toUpperCase()), value]));
    const script = [...page.matchAll(/<script[^>]*>(.*?)<\/script>/gs)].map(m => m[1])
      .find(s => s.includes('[data-lead-form]') && s.includes('fundingUpdates'));
    for (const checked of [false, true]) {
      let submit;
      class HTMLFormElement {
        dataset = dataset;
        addEventListener(name, fn) { if (name === 'submit') submit = fn; }
      }
      const form = new HTMLFormElement();
      const document = { querySelectorAll: selector => selector === '[data-lead-form]' ? [form] : [] };
      const window = { location: {} };
      class FormData {
        get(key) { return key === 'fundingUpdates' ? (checked ? 'on' : null) : 'TEST'; }
      }
      runInNewContext(script, { document, window, HTMLFormElement, FormData });
      submit({ currentTarget: form, preventDefault() {} });
      const draft = new URL(window.location.href);
      assert.equal(draft.protocol, 'mailto:');
      assert.equal(draft.searchParams.get('subject'), dataset.mailSubject);
      const body = draft.searchParams.get('body');
      assert.equal(body.split('\n')[7], label + ': ' + (checked ? yes : no));
      if (lang !== 'et') assert.doesNotMatch(body, /Soovin toetuste|: (jah|ei)\b/);
    }
  });
}
