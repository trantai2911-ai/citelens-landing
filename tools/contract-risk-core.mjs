/**
 * 12-rule client-side SaaS & AI Contract Red-Flag Scanner core.
 * Educational diagnostic tool only (not legal advice).
 */

export const RED_FLAG_RULES = [
  {
    id: 'ai-training-grab',
    title: 'Broad AI Model Training Rights on Your Data',
    severity: 'high',
    penalty: 14,
    pattern: /(train(ing)?\s+(our|any|foundation)?\s*(ai|ml|models?|algorithms)|improve\s+our\s+models?\s+using\s+(your|customer)\s+(data|inputs?|content)|royalty[- ]free.{0,40}(use|reproduce|train).{0,40}customer\s+data)/i,
    remediation: 'Add explicit zero-training warranty and commercial zero-retention upstream LLM commitments (Template 02: AI Wrapper Addendum).',
  },
  {
    id: 'unlimited-liability',
    title: 'Uncapped or Missing Limitation of Liability',
    severity: 'high',
    penalty: 14,
    pattern: /(unlimited\s+liability|no\s+cap\s+on\s+liability|liable\s+for\s+all\s+direct\s+and\s+indirect\s+damages|waives?\s+any\s+limitation\s+of\s+liability)/i,
    remediation: 'Cap aggregate vendor/customer liability at trailing 12-month fees paid and exclude consequential damages (Template 01: SaaS MSA).',
  },
  {
    id: 'broad-ip-grab',
    title: 'Overbroad Ownership / Perpetual License to Customer Work',
    severity: 'high',
    penalty: 12,
    pattern: /(irrevocable,?\s+perpetual,?\s+worldwide.{0,60}(customer\s+(data|content|output)|deliverables)|vendor\s+retains\s+ownership\s+of\s+all\s+outputs)/i,
    remediation: 'Specify clear Customer ownership of Inputs/Outputs and retain only vendor Background IP (Templates 02, 04, 09).',
  },
  {
    id: 'silent-auto-renewal',
    title: 'Restrictive Auto-Renewal Lock-In (>30-Day Window)',
    severity: 'medium',
    penalty: 9,
    pattern: /(auto(?:matically)?\s+renew.{0,60}(60|90)\s+days?\s+(prior|before)|non-cancelable\s+auto[- ]?renewal|silent(?:ly)?\s+renew)/i,
    remediation: 'State transparent billing interval and a simple 3-business-day self-serve cancellation window (Templates 01 & 06).',
  },
  {
    id: 'unilateral-changes',
    title: 'Unilateral Terms or Price Changes Without Notice',
    severity: 'medium',
    penalty: 9,
    pattern: /(modify\s+(these\s+terms|pricing)\s+at\s+any\s+time\s+without\s+notice|effective\s+immediately\s+upon\s+posting\s+without\s+notice)/i,
    remediation: 'Commit to at least 30 days email notice before material Terms or renewal pricing increases take effect (Template 01).',
  },
  {
    id: 'uncapped-indemnity',
    title: 'One-Sided Uncapped Indemnification Clause',
    severity: 'high',
    penalty: 11,
    pattern: /(indemnify\s+and\s+hold\s+harmless.{0,60}(any\s+and\s+all\s+claims|from\s+any\s+claim\s+whatsoever)|solely\s+responsible\s+for\s+defending\s+provider\s+against\s+all)/i,
    remediation: 'Narrow indemnity to specific third-party IP infringement or gross misconduct within the mutual liability cap (Templates 01 & 02).',
  },
  {
    id: 'no-refund-trap',
    title: 'Strict Zero-Refund / Anti-Chargeback Ambiguity',
    severity: 'medium',
    penalty: 7,
    pattern: /(all\s+sales\s+are\s+strictly\s+final\s+even\s+if\s+defective|no\s+refunds?\s+under\s+any\s+circumstances)/i,
    remediation: 'Include clear pre-checkout disclosure, 14-day defective-service exception, and Merchant-of-Record chargeback log protocol (Template 06).',
  },
  {
    id: 'perpetual-nda',
    title: 'Indefinite Non-Trade-Secret Confidentiality Burden',
    severity: 'low',
    penalty: 5,
    pattern: /(confidentiality\s+obligations?\s+shall\s+(survive|remain)\s+in\s+perpetuity|perpetual\s+confidentiality\s+for\s+all\s+information)/i,
    remediation: 'Set a clear 2–3 year survival period for ordinary commercial information while protecting true trade secrets cleanly (Template 07).',
  },
  {
    id: 'no-dpa-export',
    title: 'No Data Export or Post-Termination Deletion Commitment',
    severity: 'medium',
    penalty: 8,
    pattern: /(may\s+retain\s+customer\s+data\s+indefinitely|no\s+obligation\s+to\s+(return|export|delete)\s+customer\s+data)/i,
    remediation: 'Guarantee a 30-day post-termination data export window and permanent deletion schedule (Templates 01 & 03: GDPR DPA).',
  },
  {
    id: 'termination-lockout',
    title: 'No Cure Period or Customer Termination Right for Breach',
    severity: 'medium',
    penalty: 6,
    pattern: /(customer\s+may\s+not\s+terminate\s+prior\s+to\s+expiration|terminate\s+without\s+refund\s+for\s+convenience\s+at\s+provider)/i,
    remediation: 'Allow 15-day material-breach cure termination for both parties and pro-rata fairness for provider convenience termination (Template 01).',
  },
  {
    id: 'broad-noncompete',
    title: 'Overbroad Contractor Non-Compete / Background IP Capture',
    severity: 'medium',
    penalty: 8,
    pattern: /(shall\s+not\s+work\s+in\s+any\s+competing\s+industry\s+for\s+(3|5)\s+years|assigns?\s+all\s+prior\s+and\s+unrelated\s+inventions)/i,
    remediation: 'Limit IP assignment strictly to paid SOW Deliverables while carving out contractor/agency Background IP (Templates 04 & 09).',
  },
  {
    id: 'hidden-arbitration',
    title: 'Unilateral Surprise Venue or Waiver of Statutory Rights',
    severity: 'low',
    penalty: 5,
    pattern: /(exclusive\s+venue\s+selected\s+solely\s+at\s+provider.{0,30}discretion|waive\s+all\s+rights\s+to\s+challenge)/i,
    remediation: 'Specify neutral governing law and explicit mutually agreed jurisdiction up front (Templates 01–10).',
  },
];

export function analyzeContractText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) {
    return {
      wordCount: 0,
      score: 0,
      grade: 'N/A',
      findings: [],
      missingSafeguards: [],
      summary: 'Paste any SaaS Terms of Service, AI Wrapper policy, MSA, or Contractor agreement to scan for common legal & commercial red flags.',
    };
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const findings = [];
  let penaltyTotal = 0;

  for (const rule of RED_FLAG_RULES) {
    const match = text.match(rule.pattern);
    if (match) {
      findings.push({
        id: rule.id,
        title: rule.title,
        severity: rule.severity,
        penalty: rule.penalty,
        excerpt: match[0],
        remediation: rule.remediation,
      });
      penaltyTotal += rule.penalty;
    }
  }

  const missingSafeguards = [];
  if (!/(limitation\s+of\s+liability|liability\s+cap|aggregate\s+liability)/i.test(text)) {
    missingSafeguards.push('No explicit Limitation of Liability cap clause detected.');
    penaltyTotal += 6;
  }
  if (!/(governing\s+law|jurisdiction|venue)/i.test(text)) {
    missingSafeguards.push('No Governing Law / Jurisdiction clause detected.');
    penaltyTotal += 4;
  }
  if (!/(not\s+(constitute\s+)?legal\s+advice|probabilistic|human\s+(verification|review)|no\s+professional\s+advice)/i.test(text) && /\b(ai|llm|model|generated\s+output)\b/i.test(text)) {
    missingSafeguards.push('AI terms mentioned without probabilistic-output / human-verification disclaimer.');
    penaltyTotal += 6;
  }

  const score = Math.max(0, Math.min(100, 100 - penaltyTotal));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : 'HIGH RISK';

  return {
    wordCount,
    score,
    grade,
    findings,
    missingSafeguards,
    summary: findings.length === 0 && missingSafeguards.length === 0
      ? 'Zero automated red flags matched across our 12 founder contract rules.'
      : `Detected ${findings.length} red-flag pattern(s) and ${missingSafeguards.length} missing safeguard(s).`,
  };
}
