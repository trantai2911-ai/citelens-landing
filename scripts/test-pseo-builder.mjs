import assert from 'node:assert/strict';
import {
  DOMAINS,
  slugifyDomain,
  escapeHtml,
  evaluateSignals,
  renderBrandPageHtml,
  renderIndexHtml,
  renderSitemapXml
} from './build-pseo-index.mjs';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log('Running Top 50 pSEO Index Builder Tests...');

test('DOMAINS contains exactly 50 unique domains', () => {
  assert.equal(DOMAINS.length, 50);
  assert.equal(new Set(DOMAINS).size, 50);
});

test('slugifyDomain normalizes dots and subdomains safely', () => {
  assert.equal(slugifyDomain('stripe.com'), 'stripe-com');
  assert.equal(slugifyDomain('www.linear.app'), 'linear-app');
});

test('escapeHtml neutralizes HTML injection characters', () => {
  assert.equal(escapeHtml('<script>"a"&b</script>'), '&lt;script&gt;&quot;a&quot;&amp;b&lt;/script&gt;');
});

test('evaluateSignals awards 100/100 for fully compliant signals', () => {
  const body = Array(260).fill('enterprise').join(' ');
  const res = evaluateSignals({
    domain: 'stripe.com',
    httpStatus: 200,
    html: `<html><head><link rel="canonical" href="https://stripe.com/"><script type="application/ld+json">{}</script></head><body>${body}</body></html>`,
    robotsTxt: 'User-agent: *\nAllow: /',
    llmsStatus: 200,
    llmsBody: '# Stripe\n\n> Docs index\n\n- [API](https://stripe.com/docs)',
    auditedAt: '2026-11-29'
  });
  assert.equal(res.score, 100);
  assert.equal(res.grade, 'A+');
  assert.equal(res.llmsState, 'valid');
  assert.equal(res.allowedBots, 10);
});

test('evaluateSignals catches HTML Soft-404 on /llms.txt', () => {
  const res = evaluateSignals({
    domain: 'spa.example',
    httpStatus: 200,
    html: '<html><body><div id="root"></div></body></html>',
    robotsTxt: 'User-agent: GPTBot\nDisallow: /',
    llmsStatus: 200,
    llmsBody: '<!doctype html><html><body><div id="root"></div></body></html>',
    auditedAt: '2026-11-29'
  });
  assert.equal(res.llmsState, 'soft404_html');
  assert.equal(res.allowedBots, 9);
});

test('renderBrandPageHtml generates valid canonical, FAQ JSON-LD and sibling links', () => {
  const sample = evaluateSignals({ domain: 'stripe.com', httpStatus: 200, html: '<html/>', robotsTxt: '', llmsStatus: 404, llmsBody: '', auditedAt: '2026-11-29' });
  const next = evaluateSignals({ domain: 'vercel.com', httpStatus: 200, html: '<html/>', robotsTxt: '', llmsStatus: 200, llmsBody: '# Vercel docs summary text over thirty chars', auditedAt: '2026-11-29' });
  const html = renderBrandPageHtml(sample, null, next);
  assert.ok(html.includes('https://trantai2911-ai.github.io/citelens-landing/index/stripe-com.html'));
  assert.ok(html.includes('application/ld+json'));
  assert.ok(html.includes('vercel-com.html'));
});

test('renderIndexHtml renders Dataset JSON-LD and leaderboard rows', () => {
  const sample = evaluateSignals({ domain: 'stripe.com', httpStatus: 200, html: '<html/>', robotsTxt: '', llmsStatus: 200, llmsBody: '# Stripe llms.txt documentation entry for benchmark', auditedAt: '2026-11-29' });
  const html = renderIndexHtml([sample]);
  assert.ok(html.includes('"@type":"Dataset"'));
  assert.ok(html.includes('./stripe-com.html'));
});

test('renderSitemapXml outputs valid XML containing core, tools, packs, and brand pages', () => {
  const sample = evaluateSignals({ domain: 'stripe.com', httpStatus: 200, html: '', robotsTxt: '', llmsStatus: 404, llmsBody: '', auditedAt: '2026-11-29' });
  const xml = renderSitemapXml([sample], '2026-11-29');
  assert.ok(xml.startsWith('<?xml version="1.0"'));
  assert.ok(xml.includes('/index/stripe-com.html</loc>'));
  assert.ok(xml.includes('/n8n-pack/</loc>'));
  assert.ok(xml.includes('/compliance-kit/</loc>'));
});

console.log(`\nALL ${passed} PSEO TESTS PASSED!`);
