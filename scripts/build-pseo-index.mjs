import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DOMAINS = [
  'stripe.com', 'vercel.com', 'supabase.com', 'linear.app', 'notion.so',
  'figma.com', 'shopify.com', 'cloudflare.com', 'github.com', 'gitlab.com',
  'datadoghq.com', 'sentry.io', 'posthog.com', 'resend.com', 'cal.com',
  'dub.co', 'plausible.io', 'tally.so', 'framer.com', 'webflow.com',
  'ghost.org', 'beehiiv.com', 'buttondown.com', 'basecamp.com', 'helpscout.com',
  'crisp.chat', 'paddle.com', 'betterstack.com', 'cronitor.io', 'checklyhq.com',
  'simpleanalytics.com', 'backlinko.com', 'moz.com', 'typeform.com', 'brevo.com',
  'gumroad.com', 'airtable.com', 'miro.com', 'loom.com', 'zapier.com',
  'make.com', 'n8n.io', 'anthropic.com', 'openai.com', 'perplexity.ai',
  'cursor.com', 'huggingface.co', 'render.com', 'fly.io', 'railway.com'
];

export const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-Web',
  'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'Meta-ExternalAgent', 'CCBot'
];

const SITE_BASE = 'https://trantai2911-ai.github.io/citelens-landing';
const EXT_URL = 'https://chromewebstore.google.com/detail/digdkkppehcbcbcoegephkocijhmmdlc';
const KIT_URL = 'https://buy.polar.sh/polar_cl_tLJ5BNViYs8YKAfuud7l7m6UnMbJ9jZ6mLk6t2wGXD2';
const UA = 'CiteLens-GEO-Index/1.0 (+https://trantai2911-ai.github.io/citelens-landing/)';

export function slugifyDomain(domain) {
  return String(domain || '').toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function parseRobotsTxt(rawText) {
  const groups = [];
  let current = { agents: [], rules: [] };
  let seenRule = false;
  for (const rawLine of String(rawText || '').split(/\r?\n/)) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === 'user-agent') {
      if (seenRule) {
        groups.push(current);
        current = { agents: [], rules: [] };
        seenRule = false;
      }
      if (val) current.agents.push(val.toLowerCase());
    } else if (key === 'allow' || key === 'disallow') {
      seenRule = true;
      current.rules.push({ type: key, pattern: val });
    }
  }
  if (current.agents.length || current.rules.length) groups.push(current);
  return groups;
}

function robotsPatternToRegex(pattern) {
  let endAnchor = false;
  let clean = String(pattern || '');
  if (clean.endsWith('$')) {
    endAnchor = true;
    clean = clean.slice(0, -1);
  }
  const escaped = clean.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp('^' + escaped + (endAnchor ? '$' : ''));
}

export function isBotAllowed(groups, botName, targetPath = '/') {
  const bot = String(botName || '').toLowerCase();
  const specific = groups.filter((g) => g.agents.includes(bot));
  const applicable = specific.length ? specific : groups.filter((g) => g.agents.includes('*'));
  if (!applicable.length) return { allowed: true, matchedRule: 'default allow' };

  let best = null;
  for (const group of applicable) {
    for (const rule of group.rules) {
      if (rule.type === 'disallow' && rule.pattern === '') continue;
      if (!rule.pattern) continue;
      if (robotsPatternToRegex(rule.pattern).test(targetPath)) {
        const len = rule.pattern.length;
        if (!best || len > best.len || (len === best.len && rule.type === 'allow')) {
          best = { type: rule.type, pattern: rule.pattern, len };
        }
      }
    }
  }
  if (!best) return { allowed: true, matchedRule: 'default allow' };
  return { allowed: best.type === 'allow', matchedRule: `${best.type}:${best.pattern}` };
}

export function evaluateSignals({ domain, httpStatus, html, robotsTxt, llmsStatus, llmsBody, auditedAt }) {
  const groups = parseRobotsTxt(robotsTxt || '');
  const botMatrix = {};
  let allowedBots = 0;
  for (const bot of AI_BOTS) {
    const verdict = isBotAllowed(groups, bot, '/');
    botMatrix[bot] = verdict.allowed;
    if (verdict.allowed) allowedBots += 1;
  }

  const llmsTrimmed = String(llmsBody || '').trim();
  const llmsLower = llmsTrimmed.toLowerCase();
  const llmsIsHtml =
    llmsLower.startsWith('<!doctype') ||
    llmsLower.startsWith('<html') ||
    llmsLower.includes('<div id="root"') ||
    llmsLower.includes('<div id="__next"') ||
    /<script[\s>]/i.test(llmsTrimmed);

  let llmsState = 'missing';
  if (llmsStatus >= 200 && llmsStatus < 400 && llmsTrimmed.length > 0) {
    llmsState = llmsIsHtml ? 'soft404_html' : llmsTrimmed.length >= 30 ? 'valid' : 'empty';
  } else if (llmsStatus === 0 || llmsStatus === 403 || llmsStatus === 429) {
    llmsState = llmsStatus === 0 ? 'timeout' : `http_${llmsStatus}`;
  }

  const htmlSrc = String(html || '');
  const stripped = htmlSrc
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const rawWords = stripped ? stripped.split(' ').length : 0;
  const hasJsonLd = /<script[^>]*type=["']application\/ld\+json["'][^>]*>/i.test(htmlSrc);
  const hasCanonical = /<link[^>]*rel=["']canonical["'][^>]*>/i.test(htmlSrc);
  const jsTrapRisk = rawWords < 80 ? 'HIGH' : rawWords < 250 ? 'MEDIUM' : 'LOW';

  let score = 0;
  if (httpStatus >= 200 && httpStatus < 400) score += 15;
  score += Math.round((allowedBots / AI_BOTS.length) * 35);
  if (llmsState === 'valid') score += 25;
  if (jsTrapRisk === 'LOW') score += 10;
  else if (jsTrapRisk === 'MEDIUM') score += 5;
  if (hasJsonLd) score += 10;
  if (hasCanonical) score += 5;

  score = Math.max(0, Math.min(100, score));
  const grade = score >= 95 ? 'A+' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : 'F';

  return {
    domain,
    slug: slugifyDomain(domain),
    url: `https://${domain}/`,
    auditedAt: auditedAt || new Date().toISOString().slice(0, 10),
    httpStatus,
    score,
    grade,
    allowedBots,
    totalBots: AI_BOTS.length,
    botMatrix,
    llmsState,
    llmsChars: llmsState === 'valid' ? llmsTrimmed.length : 0,
    rawWords,
    jsTrapRisk,
    hasJsonLd,
    hasCanonical
  };
}

async function fetchText(url, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: ctrl.signal });
    const text = await res.text();
    return { status: res.status, text };
  } catch {
    return { status: 0, text: '' };
  } finally {
    clearTimeout(timer);
  }
}

async function auditDomain(domain) {
  const origin = `https://${domain}`;
  const [hp, robots, llms] = await Promise.all([
    fetchText(`${origin}/`),
    fetchText(`${origin}/robots.txt`),
    fetchText(`${origin}/llms.txt`)
  ]);
  return evaluateSignals({
    domain,
    httpStatus: hp.status,
    html: hp.text,
    robotsTxt: robots.text,
    llmsStatus: llms.status,
    llmsBody: llms.text,
    auditedAt: new Date().toISOString().slice(0, 10)
  });
}

export function renderBrandPageHtml(item, prevItem, nextItem) {
  const canonical = `${SITE_BASE}/index/${item.slug}.html`;
  const title = `Does ${item.domain} Have llms.txt? AI Search & GEO Score (${item.score}/100)`;
  const desc = `Live automated GEO audit of ${item.domain}: score ${item.score}/100 (Grade ${item.grade}), ${item.allowedBots}/${item.totalBots} AI crawlers allowed, /llms.txt status: ${item.llmsState}, updated ${item.auditedAt}.`;
  const botRows = AI_BOTS.map((b) => {
    const ok = item.botMatrix[b];
    const pill = ok ? '<span class="pill-pass">ALLOWED</span>' : '<span class="pill-block">BLOCKED</span>';
    return `<tr><td><strong>${escapeHtml(b)}</strong></td><td>${pill}</td></tr>`;
  }).join('');

  const llmsAnswer = item.llmsState === 'valid'
    ? `Yes, ${item.domain} publishes a valid /llms.txt file (${item.llmsChars.toLocaleString()} characters).`
    : `As of ${item.auditedAt}, ${item.domain}/llms.txt returned status "${item.llmsState}".`;

  const faqSchema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Does ${item.domain} have an llms.txt file?`,
        acceptedAnswer: { '@type': 'Answer', text: llmsAnswer }
      },
      {
        '@type': 'Question',
        name: `What is ${item.domain}'s AI Search readiness score?`,
        acceptedAnswer: { '@type': 'Answer', text: `${item.domain} scored ${item.score}/100 (Grade ${item.grade}) with ${item.allowedBots}/${item.totalBots} AI bots allowed on ${item.auditedAt}.` }
      }
    ]
  });

  const navSibling = [
    prevItem ? `<a href="./${prevItem.slug}.html" class="btn btn-secondary btn-sm">&larr; ${escapeHtml(prevItem.domain)}</a>` : '',
    `<a href="./index.html" class="btn btn-ghost btn-sm">All 50 SaaS Scores</a>`,
    nextItem ? `<a href="./${nextItem.slug}.html" class="btn btn-secondary btn-sm">${escapeHtml(nextItem.domain)} &rarr;</a>` : ''
  ].filter(Boolean).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
  <link rel="canonical" href="${canonical}">
  <link rel="icon" type="image/png" sizes="32x32" href="../favicon-32x32.png">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${SITE_BASE}/agency-kit-cover.png">
  <link rel="stylesheet" href="../style.css">
  <link rel="stylesheet" href="../tools/tools.css">
  <script type="application/ld+json">${faqSchema}</script>
</head>
<body>
  <header class="nav">
    <div class="container nav-inner">
      <a href="../index.html" class="brand"><img src="../favicon-32x32.png" alt="CiteLens" width="28" height="28"><span>CiteLens</span></a>
      <nav class="nav-links">
        <a href="./index.html">Top 50 AI Index</a>
        <a href="../tools/">Free Tools (6)</a>
        <a href="${EXT_URL}" target="_blank" rel="noopener">Chrome Extension</a>
        <a href="../n8n-pack/">n8n Pack ($29)</a>
      </nav>
      <a href="${KIT_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Agency Kit — $29</a>
    </div>
  </header>

  <main>
    <section class="tools-hero" style="padding:44px 0 28px;">
      <div class="container">
        <span class="eyebrow">Automated Weekly Snapshot · Audited ${escapeHtml(item.auditedAt)}</span>
        <h1>${escapeHtml(item.domain)} AI Search &amp; <code>/llms.txt</code> Audit</h1>
        <p>${escapeHtml(desc)}</p>
        <div class="tool-actions" style="justify-content:center;">
          <a href="${EXT_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Install Free CiteLens Chrome Extension</a>
          <a href="../tools/llms-txt-validator.html" class="btn btn-secondary btn-sm">Test Your Own /llms.txt</a>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:10px;">
      <div class="container">
        <div class="tool-workspace">
          <div class="tool-pane">
            <h2>Summary Scorecard</h2>
            <div class="status-banner ${item.score >= 85 ? 'status-ok' : item.score >= 65 ? 'status-warn' : 'status-err'}">
              Overall GEO Score: ${item.score} / 100 (Grade ${escapeHtml(item.grade)})
            </div>
            <table class="bot-table">
              <tbody>
                <tr><td><strong>Target URL</strong></td><td><code>${escapeHtml(item.url)}</code></td></tr>
                <tr><td><strong>Homepage HTTP Status</strong></td><td>${item.httpStatus}</td></tr>
                <tr><td><strong>/llms.txt Status</strong></td><td><code>${escapeHtml(item.llmsState)}</code>${item.llmsChars ? ` (${item.llmsChars.toLocaleString()} chars)` : ''}</td></tr>
                <tr><td><strong>AI Crawlers Allowed</strong></td><td>${item.allowedBots} / ${item.totalBots}</td></tr>
                <tr><td><strong>Raw HTML Word Count</strong></td><td>${item.rawWords.toLocaleString()} words (JS Trap: ${escapeHtml(item.jsTrapRisk)})</td></tr>
                <tr><td><strong>JSON-LD Structured Data</strong></td><td>${item.hasJsonLd ? 'Present' : 'Missing'}</td></tr>
                <tr><td><strong>Canonical Tag</strong></td><td>${item.hasCanonical ? 'Present' : 'Missing'}</td></tr>
              </tbody>
            </table>
          </div>

          <div class="tool-pane">
            <h2>10 AI Crawler <code>robots.txt</code> Rules</h2>
            <table class="bot-table">
              <thead><tr><th>Bot User-Agent</th><th>Status</th></tr></thead>
              <tbody>${botRows}</tbody>
            </table>
          </div>
        </div>

        <div class="cta-box">
          <div>
            <h3>Audit Your Own Site or 500+ Client URLs in Seconds</h3>
            <p>Install the free <strong>CiteLens Chrome Extension</strong> on Chrome Web Store or get the <strong>CiteLens GEO Agency Kit ($29)</strong> with Bulk CLI + 10 Industry Packs + White-Label Client PDFs.</p>
          </div>
          <div class="tool-actions" style="margin-top:0;">
            <a href="${EXT_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Install Extension (Free)</a>
            <a href="${KIT_URL}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Agency Kit ($29)</a>
          </div>
        </div>

        <div class="tool-actions" style="justify-content:space-between;margin-top:24px;">
          ${navSibling}
        </div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <p>&copy; 2026 CiteLens GEO Studio · Weekly Automated Index</p>
      <div class="footer-links"><a href="./index.html">Top 50 Index</a><a href="../tools/">Free Tools</a><a href="../privacy.html">Privacy</a></div>
    </div>
  </footer>
</body>
</html>
`;
}

export function renderIndexHtml(items) {
  const validCount = items.filter((i) => i.llmsState === 'valid').length;
  const avgScore = items.length ? Math.round(items.reduce((s, i) => s + i.score, 0) / items.length) : 0;
  const updated = items[0]?.auditedAt || new Date().toISOString().slice(0, 10);

  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'Top 50 SaaS & AI Websites GEO & llms.txt Readiness Index',
    url: `${SITE_BASE}/index/`,
    description: `Weekly automated benchmark auditing ${items.length} leading SaaS and AI platforms for ChatGPT Search, Perplexity, Claude crawler rules and /llms.txt compliance.`,
    dateModified: updated,
    creator: { '@type': 'Organization', name: 'CiteLens GEO Studio', url: `${SITE_BASE}/` }
  });

  const rowsHtml = items.map((it, idx) => {
    const llmsPill = it.llmsState === 'valid'
      ? `<span class="pill-pass">valid (${it.llmsChars})</span>`
      : `<span class="pill-block">${escapeHtml(it.llmsState)}</span>`;
    return `<tr data-llms="${escapeHtml(it.llmsState)}" data-blocked="${it.allowedBots < it.totalBots ? '1' : '0'}" data-domain="${escapeHtml(it.domain)}">
      <td>${idx + 1}</td>
      <td><a href="./${it.slug}.html" style="color:var(--accent);font-weight:700;text-decoration:none;">${escapeHtml(it.domain)}</a></td>
      <td><strong>${it.score}/100</strong> (${escapeHtml(it.grade)})</td>
      <td>${it.allowedBots}/${it.totalBots}</td>
      <td>${llmsPill}</td>
      <td>${it.hasJsonLd ? 'Yes' : 'No'}</td>
      <td>${it.rawWords.toLocaleString()}w</td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Top 50 SaaS AI Search &amp; /llms.txt Readiness Index (${updated.slice(0, 4)}) — CiteLens</title>
  <meta name="description" content="Live weekly benchmark tracking 50 leading SaaS and AI sites for /llms.txt adoption (${validCount}/50 valid), 10 AI crawler robots.txt access, and JSON-LD (avg ${avgScore}/100).">
  <link rel="canonical" href="${SITE_BASE}/index/">
  <link rel="icon" type="image/png" sizes="32x32" href="../favicon-32x32.png">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Top 50 SaaS AI Search &amp; /llms.txt Readiness Index — CiteLens">
  <meta property="og:description" content="Weekly automated leaderboard checking 50 top SaaS/AI sites for /llms.txt and ChatGPT/Claude/Perplexity bot access.">
  <meta property="og:url" content="${SITE_BASE}/index/">
  <meta property="og:image" content="${SITE_BASE}/agency-kit-cover.png">
  <link rel="stylesheet" href="../style.css">
  <link rel="stylesheet" href="../tools/tools.css">
  <script type="application/ld+json">${schema}</script>
</head>
<body>
  <header class="nav">
    <div class="container nav-inner">
      <a href="../index.html" class="brand"><img src="../favicon-32x32.png" alt="CiteLens" width="28" height="28"><span>CiteLens</span></a>
      <nav class="nav-links">
        <a href="./index.html" style="color:var(--accent);">Top 50 AI Index</a>
        <a href="../tools/">Free Tools (6)</a>
        <a href="../n8n-pack/">n8n Pack ($29)</a>
        <a href="../compliance-kit/">Compliance Kit ($19)</a>
      </nav>
      <a href="${EXT_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Install Free Extension</a>
    </div>
  </header>

  <main>
    <section class="tools-hero">
      <div class="container">
        <span class="eyebrow">Auto-Updated Weekly via GitHub Actions · Last Run: ${escapeHtml(updated)}</span>
        <h1>Top 50 SaaS AI Search &amp; <code>/llms.txt</code> Index</h1>
        <p>Live automated telemetry across 50 prominent SaaS &amp; AI websites. Currently <strong>${validCount} / ${items.length}</strong> serve a valid <code>/llms.txt</code>, with an average GEO score of <strong>${avgScore}/100</strong>.</p>
        <div class="tool-actions" style="justify-content:center;">
          <a href="${EXT_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Audit Your Site (Chrome Extension)</a>
          <a href="${KIT_URL}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Download Bulk CLI Agency Kit ($29)</a>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:10px;">
      <div class="container">
        <div class="tool-pane">
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <input id="filterInput" type="search" placeholder="Search domain (e.g. stripe.com, cursor.com)..." style="max-width:300px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:8px 11px;">
            <div class="tool-actions" style="margin-top:0;">
              <button type="button" class="btn btn-primary btn-sm f-btn" data-filter="all">All (${items.length})</button>
              <button type="button" class="btn btn-secondary btn-sm f-btn" data-filter="valid">Valid /llms.txt (${validCount})</button>
              <button type="button" class="btn btn-secondary btn-sm f-btn" data-filter="missing">Missing /llms.txt</button>
              <button type="button" class="btn btn-secondary btn-sm f-btn" data-filter="blocked">Blocked AI Bots</button>
            </div>
          </div>
          <div style="overflow-x:auto;">
            <table class="bot-table">
              <thead>
                <tr><th>#</th><th>Domain</th><th>GEO Score</th><th>AI Bots</th><th>/llms.txt</th><th>JSON-LD</th><th>HTML Words</th></tr>
              </thead>
              <tbody id="indexBody">${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <p>&copy; 2026 CiteLens GEO Studio · Powered by open-source <a href="https://github.com/trantai2911-ai/ai-search-readiness-action" target="_blank" rel="noopener" style="color:var(--accent);">ai-search-readiness-action</a>.</p>
      <div class="footer-links"><a href="../tools/">Free Tools</a><a href="../index.html">Home</a><a href="../sitemap.xml">Sitemap</a></div>
    </div>
  </footer>

  <script>
    (function () {
      let mode = 'all';
      const searchEl = document.getElementById('filterInput');
      const rows = Array.from(document.querySelectorAll('#indexBody tr'));
      function apply() {
        const q = (searchEl.value || '').trim().toLowerCase();
        rows.forEach(function (tr) {
          const dom = tr.getAttribute('data-domain');
          const llms = tr.getAttribute('data-llms');
          const blocked = tr.getAttribute('data-blocked') === '1';
          const okSearch = !q || dom.indexOf(q) !== -1;
          const okMode = mode === 'all' || (mode === 'valid' && llms === 'valid') || (mode === 'missing' && llms !== 'valid') || (mode === 'blocked' && blocked);
          tr.style.display = (okSearch && okMode) ? '' : 'none';
        });
      }
      searchEl.addEventListener('input', apply);
      document.querySelectorAll('.f-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          mode = btn.getAttribute('data-filter');
          document.querySelectorAll('.f-btn').forEach(function (b) { b.className = 'btn btn-secondary btn-sm f-btn'; });
          btn.className = 'btn btn-primary btn-sm f-btn';
          apply();
        });
      });
    })();
  </script>
</body>
</html>
`;
}

export function renderSitemapXml(items, lastmod) {
  const dt = lastmod || new Date().toISOString().slice(0, 10);
  const staticPages = [
    { loc: `${SITE_BASE}/`, prio: '1.0' },
    { loc: `${SITE_BASE}/index/`, prio: '0.95' },
    { loc: `${SITE_BASE}/tools/`, prio: '0.9' },
    { loc: `${SITE_BASE}/tools/robots-ai-tester.html`, prio: '0.85' },
    { loc: `${SITE_BASE}/tools/llms-txt-validator.html`, prio: '0.85' },
    { loc: `${SITE_BASE}/tools/jsonld-schema-generator.html`, prio: '0.85' },
    { loc: `${SITE_BASE}/tools/markdown-obsidian-converter.html`, prio: '0.85' },
    { loc: `${SITE_BASE}/tools/opengraph-meta-previewer.html`, prio: '0.85' },
    { loc: `${SITE_BASE}/tools/n8n-webhook-json-validator.html`, prio: '0.85' },
    { loc: `${SITE_BASE}/tools/saas-contract-risk-checker.html`, prio: '0.85' },
    { loc: `${SITE_BASE}/tools/web3-token-risk-checker.html`, prio: '0.85' },
    { loc: `${SITE_BASE}/web3-legal-vault/`, prio: '0.9' },
    { loc: `${SITE_BASE}/legal-vault/`, prio: '0.9' },
    { loc: `${SITE_BASE}/n8n-pack/`, prio: '0.9' },
    { loc: `${SITE_BASE}/compliance-kit/`, prio: '0.9' },
    { loc: `${SITE_BASE}/talkdown/`, prio: '0.8' },
    { loc: `${SITE_BASE}/talkdown/privacy.html`, prio: '0.4' },
    { loc: `${SITE_BASE}/privacy.html`, prio: '0.4' },
    { loc: `${SITE_BASE}/terms.html`, prio: '0.4' }
  ];
  const entries = staticPages.map((p) => `  <url>\n    <loc>${p.loc}</loc>\n    <lastmod>${dt}</lastmod>\n    <priority>${p.prio}</priority>\n  </url>`);
  for (const it of items) {
    entries.push(`  <url>\n    <loc>${SITE_BASE}/index/${it.slug}.html</loc>\n    <lastmod>${dt}</lastmod>\n    <priority>0.7</priority>\n  </url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
}

async function runBatch(domains, concurrency = 8) {
  const out = new Array(domains.length);
  let cursor = 0;
  async function worker() {
    while (cursor < domains.length) {
      const idx = cursor++;
      const d = domains[idx];
      const res = await auditDomain(d);
      out[idx] = res;
      console.log(`[${idx + 1}/${domains.length}] ${d} -> ${res.score}/100 (${res.grade}) | bots=${res.allowedBots}/10 | llms=${res.llmsState}`);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return out.sort((a, b) => b.score - a.score || a.domain.localeCompare(b.domain));
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const idxDir = path.join(root, 'index');
  fs.mkdirSync(idxDir, { recursive: true });

  console.log(`Auditing ${DOMAINS.length} domains...`);
  const items = await runBatch(DOMAINS, 8);
  const dt = new Date().toISOString().slice(0, 10);

  fs.writeFileSync(path.join(idxDir, 'data.json'), JSON.stringify({ updatedAt: dt, count: items.length, items }, null, 2), 'utf-8');
  fs.writeFileSync(path.join(idxDir, 'index.html'), renderIndexHtml(items), 'utf-8');
  for (let i = 0; i < items.length; i++) {
    const html = renderBrandPageHtml(items[i], items[i - 1] || null, items[i + 1] || null);
    fs.writeFileSync(path.join(idxDir, `${items[i].slug}.html`), html, 'utf-8');
  }
  fs.writeFileSync(path.join(root, 'sitemap.xml'), renderSitemapXml(items, dt), 'utf-8');
  console.log(`Generated Top 50 pSEO Index (${items.length} brand pages + index.html + data.json + sitemap.xml).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
