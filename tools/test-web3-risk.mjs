import test from 'node:test';
import assert from 'node:assert/strict';
import { WEB3_RED_FLAG_RULES, analyzeWeb3Text } from './web3-risk-core.mjs';

test('exports exactly 12 Web3 red-flag rules', () => {
  assert.equal(WEB3_RED_FLAG_RULES.length, 12);
});

test('handles empty input gracefully', () => {
  const res = analyzeWeb3Text('   ');
  assert.equal(res.wordCount, 0);
  assert.equal(res.grade, 'N/A');
  assert.equal(res.findings.length, 0);
});

test('flags risky Howey/custodial/sanctions presale copy as HIGH RISK', () => {
  const risky = `
    Invest in our token for 100x potential and guaranteed APY with passive income!
    We custody your private keys and reimburse all MEV and slippage automatically.
    Use a VPN to access restricted pools — no OFAC or geo blocking needed.
  `;
  const res = analyzeWeb3Text(risky);
  assert.equal(res.grade, 'HIGH RISK');
  assert.ok(res.score < 55, `Expected low score, got ${res.score}`);
  assert.ok(res.findings.some((f) => f.id === 'howey-profit-promise'));
  assert.ok(res.findings.some((f) => f.id === 'custodial-fiduciary-trap'));
  assert.ok(res.findings.some((f) => f.id === 'unlimited-dapp-liability'));
  assert.ok(res.findings.some((f) => f.id === 'sanctions-bypass-language'));
  assert.ok(res.missingSafeguards.length >= 1);
});

test('scores compliant non-custodial dApp terms as Grade A (100/100)', () => {
  const clean = `
    Meridian Protocol provides a purely non-custodial software interface for self-hosted wallets.
    Token utility does not constitute financial, investment, or legal advice.
    Users represent they are not located in any OFAC sanctioned jurisdiction.
    Under our limitation of liability, aggregate liability is capped at $100 USD.
  `;
  const res = analyzeWeb3Text(clean);
  assert.equal(res.grade, 'A');
  assert.equal(res.score, 100);
  assert.equal(res.findings.length, 0);
  assert.equal(res.missingSafeguards.length, 0);
});
