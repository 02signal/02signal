import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../dist' + path + 'index.html', import.meta.url), 'utf8');
const site = 'https://02signal.ai';
const pages = [
  ['et', '/et/protsessiaudit/', 'AI stardiplaan', 'Kas kaup jõuab reedeks?', 'Päring ei kohusta teid ostma.'],
  ['en', '/en/process-audit/', 'AI start plan', 'Will my order arrive by Friday?', 'An enquiry does not place an order.'],
  ['ru', '/ru/audit-processov/', 'AI-стартовый план', 'Заказ доставят к пятнице?', 'Запрос не обязывает вас делать заказ.']
];
const needs = html => [...html.match(/<select id="need"[^>]*>(.*?)<\/select>/s)[1].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);

for (const [lang, path, plan, question, enquiry] of pages) {
  test(lang + ' process review has its own example, matching offer and editable enquiry', () => {
    const home = read('/' + lang + '/');
    const page = read(path);
    const main = page.match(/<main\b[^>]*>([\s\S]+?)<\/main>/)[1];
    assert.notEqual(page.match(/<title>(.+?)<\/title>/)[1], home.match(/<title>(.+?)<\/title>/)[1]);
    assert.ok(main.includes(question) && !home.includes(question));
    assert.ok(main.includes(enquiry));
    for (const id of ['example', 'audit', 'formats', 'contact']) {
      assert.ok(main.includes('id="' + id + '"') && page.includes('href="#' + id + '"'), id);
    }
    const nav = page.match(/<div class="lang-switch"[\s\S]+?<\/div>/)[0];
    for (const [, target] of pages) assert.ok(nav.includes('href="' + target + '"'));
    const schema = JSON.parse(page.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph'];
    const service = schema.find(x => x['@type'] === 'Service');
    assert.equal(service.url, site + path);
    assert.equal(service.name, plan);
    assert.ok(main.includes(plan) && main.includes(service.description) && main.includes(service.serviceType));
    const price = '1 900-3 900 € + ' + (lang === 'en' ? 'VAT' : 'KM');
    assert.ok(home.includes(price) && main.includes(price));
    assert.equal(service.offers.name, plan);
    assert.deepEqual(service.offers.priceSpecification, {
      '@type': 'PriceSpecification', minPrice: 1900, maxPrice: 3900, priceCurrency: 'EUR', valueAddedTaxIncluded: false
    });
    assert.equal(schema.find(x => x['@type'] === 'BreadcrumbList').itemListElement.at(-1).item, site + path);
    assert.equal(needs(page)[0], plan);
    assert.deepEqual(needs(page).sort(), needs(home).sort());
    assert.match(main, /name="contactConsent" required/);
    assert.match(main, /name="fundingUpdates">/);
    assert.ok(main.includes('href="/et/privaatsus/"'));
  });
}
