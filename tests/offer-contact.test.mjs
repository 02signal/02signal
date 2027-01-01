import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../dist/' + path + 'index.html', import.meta.url), 'utf8');
for (const path of ['', 'et/', 'en/', 'ru/']) {
  const page = read(path);
  const offers = [...page.matchAll(/<article class="offer">([\s\S]*?)<\/article>/g)].map(m => m[1]);
  const needs = [...page.match(/<select id="need"[^>]*>(.*?)<\/select>/s)[1].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
  const anchors = [...page.matchAll(/<span [^>]*id="([^"]+)" data-offer="([^"]+)"/g)].map(([, id, offer]) => ({ id, dataset: { offer } }));
  const vat = path === 'en/' ? 'VAT' : path === 'ru/' ? 'KM (НДС)' : 'KM';

  test('/' + path + ' matches each paid enquiry to its offer and keeps build pricing separate', () => {
    assert.equal(offers.length, 4);
    assert.equal(anchors.length, 2);
    for (const [index, id, amount] of [[1, 'contact-advice', '490'], [2, 'contact-plan', '1 900-3 900']]) {
      const offer = offers[index];
      const topic = offer.match(/<h3>(.+?)<\/h3>/)[1];
      assert.ok(offer.includes(amount + ' € + ' + vat));
      assert.ok(offer.includes('href="#' + id + '"'));
      assert.equal(anchors.find(a => a.id === id).dataset.offer, topic);
      assert.ok(needs.includes(topic));
    }
    assert.ok(offers[3].includes('3 900 € + ' + vat));
    assert.ok(offers[3].includes('href="/et/elluviimine/"'));
    if (path === 'en/') assert.ok(offers[3].includes('in Estonian'));
    if (path === 'ru/') assert.ok(offers[3].includes('на эстонском'));
    const build = read('et/elluviimine/');
    assert.equal(build.split('mailto:info@02signal.ai?subject=02Signal%20AI%20abivahendi%20ehitus').length, 3);
    assert.ok(build.includes('alates 3 900 € + KM'));
    const plan = anchors.find(a => a.id === 'contact-plan').dataset.offer;
    assert.ok(page.includes('1 900 € + ' + vat + '</strong><span>' + plan + '</span>'));
    if (path === '' || path === 'et/') assert.match(page, /class="choice-item" href="#contact-advice"/);
  });

  test('/' + path + ' deep links and history respect an explicit choice', () => {
    const script = [...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(t => t.includes('[data-topic-email]'));
    const callbacks = {};
    const listen = (event, fn) => { callbacks[event] = fn; };
    const field = { value: needs[0], options: needs.map(value => ({ value })), addEventListener: listen };
    const form = { querySelector: () => field, dataset: { mailSubject: 'Request' }, dispatchEvent() {} };
    const email = { href: 'mailto:info@02signal.ai' };
    const label = { textContent: 'Next step' };
    const location = { hash: '#contact-plan' };
    const document = {
      querySelector: selector => ({ '#contact [data-lead-form]': form, '#contact [data-topic]': label, '#contact [data-topic-email]': email })[selector],
      querySelectorAll: () => anchors
    };
    runInNewContext(script, { document, location, window: { addEventListener: listen }, Event });
    const check = value => {
      assert.equal(field.value, value);
      assert.equal(label.textContent, value);
      assert.equal(new URL(email.href).searchParams.get('subject'), 'Request · ' + value);
      assert.equal(form.dataset.mailSubject, 'Request · ' + value);
    };
    check(needs[2]);
    location.hash = '#contact-advice';
    callbacks.hashchange();
    check(needs[1]);
    field.value = needs[0];
    callbacks.change();
    location.hash = '#contact-plan';
    callbacks.hashchange();
    check(needs[0]);
    location.hash = '#contact-advice-other';
    callbacks.pageshow();
    check(needs[0]);
  });
}
