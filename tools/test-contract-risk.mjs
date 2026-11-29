import assert from 'node:assert/strict';
import { analyzeContractText } from './contract-risk-core.mjs';

console.log('Running SaaS Contract Risk Checker Tests...');

const empty = analyzeContractText('   ');
assert.equal(empty.wordCount, 0);
assert.equal(empty.grade, 'N/A');

const risky = analyzeContractText(`
  By using our AI wrapper tool, you grant us an irrevocable, perpetual, worldwide license to train foundation AI models using your customer data.
  Pricing may change: we modify pricing at any time without notice. All sales are strictly final even if defective.
  Customer accepts unlimited liability and agrees to indemnify and hold harmless provider from any and all claims whatsoever.
  Subscriptions auto renew 60 days prior and customer may not terminate prior to expiration.
`);

assert.ok(risky.findings.length >= 5, `Expected >=5 red flags, got ${risky.findings.length}`);
assert.ok(risky.score < 55, `Expected HIGH RISK score <55, got ${risky.score}`);
assert.equal(risky.grade, 'HIGH RISK');

const clean = analyzeContractText(`
  This SaaS MSA is governed by the laws of Singapore with venue in Singapore courts.
  Customer owns its inputs and outputs. Our AI outputs are probabilistic and require human verification.
  Provider aggregate liability under limitation of liability is capped at trailing 12-month fees paid.
  Subscriptions renew unless canceled 3 business days before renewal.
`);

assert.equal(clean.findings.length, 0, `Expected 0 findings on clean text, got ${clean.findings.length}`);
assert.equal(clean.missingSafeguards.length, 0);
assert.equal(clean.score, 100);
assert.equal(clean.grade, 'A');

console.log('ALL CONTRACT RISK TESTS PASSED! (3/3 scenarios verified)');
