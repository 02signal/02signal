import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const readPage = route => readFileSync(new URL('../dist/'+route+'/index.html', import.meta.url),'utf8');

for (const route of ['et', 'en', 'ru', 'et/kiirkontroll']) {
  test(route + ' has a direct email option if form initialization fails', () => {
    const html = readPage(route).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const form = html.match(/<form\b[^>]*>/)?.[0] ?? '';
    assert.match(form, /\bmethod="post"/i);
    assert.match(form, /\bhidden\b/);
    assert.doesNotMatch(html, /\bformmethod\s*=/i);
    assert.match(html, /<p[^>]*data-direct-contact[^>]*>[^<]*<a href="mailto:info@02signal\.ai"/);
    if (route !== 'et/kiirkontroll') {
      assert.match(html, /data-copy-draft/);
      assert.match(html, /<textarea[^>]*readonly/);
    }
  });
}

const source = readPage('et/kiirkontroll');
const post = source.match(/const postDiagnosticEvent = (async [\s\S]*?\n      });/);
assert.ok(post, 'built diagnostic page must include a receipt handler');
for (const [label, status, json, expected] of [
  ['stored with notification',200,{ok:true,stored:true,emailSent:true},true],
  ['stored without notification',200,{ok:true,stored:true,emailSent:false},true],
  ['accepted but not stored',202,{ok:true,stored:false,dropped:true},false],
  ['no storage receipt',200,{ok:true},false],
  ['unexpected content',200,null,false],
  ['HTTP error',503,{ok:true,stored:true},false],
  ['interrupted connection',0,null,false]
]) {
  test(label, async () => {
    const calls = [];
    const submit = runInNewContext('('+post[1]+')', {
      app: {dataset: {webhookUrl: 'https://test.invalid/receipt'}},
      AbortController, setTimeout, clearTimeout,
      fetch: async (url, opts) => {
        calls.push([url, opts.method]);
        if (!status) throw new Error('offline');
        return new Response(json ? JSON.stringify(json) : '<html>', {status});
      }
    });
    const result = await submit({eventType:'completed'});
    assert.deepEqual(calls, [['https://test.invalid/receipt','POST']]);
    assert.equal(result.ok, expected);
  });
}

test('shared summary omits contact details and email-only requests', () => {
  const formatters = source.match(/const makeReportText = [\s\S]*?(?=const ensureLeadId)/);
  assert.ok(formatters);
  const {makeReportText,makeMailText} = runInNewContext(formatters[0]+';({makeReportText,makeMailText})');
  const example = {
    totalScore: 60, level: {title:'Example',text:'Example result'}, dimensionScores: [],
    person:'MOCK_NAME', email:'MOCK@example.invalid', phone:'MOCK_NUMBER', company:'MOCK_ORG'
  };
  const shared = makeReportText(example);
  assert.match(shared, /60\/100/);
  assert.doesNotMatch(shared, /MOCK|Soovin arutada/);
  const draft = makeMailText(example);
  assert.ok(draft.includes(shared));
  assert.ok(draft.includes(example.email));
});
