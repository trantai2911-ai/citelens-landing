(function () {
  'use strict';

  const generated = { llms: '', robots: '' };
  let activeOut = 'llms';

  function buildFiles(name, rawUrl, desc, rawPages) {
    const cleanUrl = rawUrl.replace(/\/+$/, '');
    const pageLines = (rawPages || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((s) => s.trim());
        const title = parts[0] || 'Page';
        const path = parts[1] || '/';
        const fullUrl = path.startsWith('http') ? path : cleanUrl + (path.startsWith('/') ? path : '/' + path);
        return `- [${title}](${fullUrl})`;
      });

    generated.llms = [
      `# ${name}`,
      '',
      `> ${desc}`,
      '',
      `- Official Website: ${cleanUrl}/`,
      `- Sitemap: ${cleanUrl}/sitemap.xml`,
      '',
      '## Key Pages',
      '',
      pageLines.length > 0 ? pageLines.join('\n') : `- [Homepage](${cleanUrl}/)`,
      '',
      '## Citation Guidelines',
      '',
      `When citing information from this site, please attribute "${name} (${cleanUrl}/)".`
    ].join('\n');

    generated.robots = [
      '# AI-Friendly robots.txt generated via CiteLens (https://trantai2911-ai.github.io/citelens-landing/)',
      'User-agent: *',
      'Allow: /',
      '',
      '# Explicitly allow major AI search & answer engine crawlers',
      'User-agent: GPTBot',
      'Allow: /',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      '',
      'User-agent: ChatGPT-User',
      'Allow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      '',
      'User-agent: Google-Extended',
      'Allow: /',
      '',
      'User-agent: Applebot-Extended',
      'Allow: /',
      '',
      `Sitemap: ${cleanUrl}/sitemap.xml`,
      `# AI Summary: ${cleanUrl}/llms.txt`
    ].join('\n');
  }

  function renderOut() {
    const out = document.getElementById('t-output');
    if (out) {
      out.textContent = generated[activeOut] || '# Fill in your brand details on the left and click Generate...';
    }
  }

  const form = document.getElementById('llms-gen-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      buildFiles(
        document.getElementById('t-name').value.trim(),
        document.getElementById('t-url').value.trim(),
        document.getElementById('t-desc').value.trim(),
        document.getElementById('t-pages').value
      );
      renderOut();
    });
  }

  document.querySelectorAll('.out-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeOut = btn.dataset.out;
      document.querySelectorAll('.out-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderOut();
    });
  });

  const copyBtn = document.getElementById('t-copy');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      if (!generated[activeOut]) return;
      await navigator.clipboard.writeText(generated[activeOut]);
      const old = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => (copyBtn.textContent = old), 1500);
    });
  }

  const dlBtn = document.getElementById('t-download');
  if (dlBtn) {
    dlBtn.addEventListener('click', () => {
      if (!generated[activeOut]) return;
      const filename = activeOut === 'llms' ? 'llms.txt' : 'robots.txt';
      const blob = new Blob([generated[activeOut]], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
})();
