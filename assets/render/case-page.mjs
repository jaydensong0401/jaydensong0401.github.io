// Case page renderer: content JSON → full HTML page.
// Pure functions, no Node or browser APIs, so the build script (tools/site/build.mjs)
// and a future admin preview can share it. Spec: preview/design-spec/ · Plan: docs/plan.md
// Template (G1, 2026-12-01): 0 요약 · 1 배경 · 2 판단 기준 · 3 역할(내가 정한 것 / AI가 한 것)
//   · 4 내가 내린 결정 · 5 문제와 해결(5칸) · 6 화면 · 7 결과 · 8 회고와 내 말
//
// Inline text syntax inside any string field:
//   [[REF|text]]  placeholder still waiting for an input (REF = docs/input-form.md item, or 확인)
//   *text*        emphasis (accent color)
// mode "preview" shows placeholders; mode "publish" collects them in ctx.missing so the build fails.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

export function inline(s, ctx) {
  let out = esc(s);
  out = out.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_, ref, text) => {
    ctx.missing.push(`${ref}: ${text}`);
    return `<span class="ph" data-in="${ref}">${text}</span>`;
  });
  return out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

const url = (href, ctx) => (/^(https?:|mailto:|#)/.test(href) ? href : ctx.root + href);
const ext = (href) => (/^https?:/.test(href) ? ' rel="noopener noreferrer" target="_blank"' : '');

function sectionHead(sec, ctx) {
  const note = sec.note ? `<p>${inline(sec.note, ctx)}</p>` : '';
  return `<div class="section-heading"><span class="micro">${esc(sec.num)} / ${esc(sec.label)}</span><div><h2 id="${esc(sec.id)}-title">${inline(sec.heading, ctx)}</h2>${note}</div></div>`;
}

function flow(steps, ctx) {
  const items = steps.map((s, i) => `<div class="flow-item"><span>${String(i + 1).padStart(2, '0')}</span><h3>${inline(s.title, ctx)}</h3><p>${inline(s.text, ctx)}</p></div>`).join('');
  return `<div class="flow" style="--steps:${steps.length}">${items}</div>`;
}

const caption = (text, ctx) => (text ? `<p class="caption">${inline(text, ctx)}</p>` : '');

// Table: first cell of each row is a row header; columns label the cells on mobile.
function table(columns, rows, ctx) {
  const head = columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('');
  const body = rows.map((r) => `<tr><th scope="row">${inline(r[0], ctx)}</th>${r.slice(1).map((cell, i) => `<td data-label="${esc(columns[i + 1])}">${inline(cell, ctx)}</td>`).join('')}</tr>`).join('');
  return `<table class="data-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

// Folded detail: any of intro / paragraphs / grid / steps / table / after.
function folds(list, ctx) {
  return (list || []).map((f) => {
    const parts = [
      f.intro ? `<p>${inline(f.intro, ctx)}</p>` : '',
      (f.paragraphs || []).map((p) => `<p>${inline(p, ctx)}</p>`).join(''),
      f.grid ? `<div class="fold-grid">${f.grid.map(([t, d]) => `<div><b>${inline(t, ctx)}</b>${inline(d, ctx)}</div>`).join('')}</div>` : '',
      f.steps ? `<ol>${f.steps.map((s) => `<li>${inline(s, ctx)}</li>`).join('')}</ol>` : '',
      f.table ? table(f.table.columns, f.table.rows, ctx) : '',
      f.after ? `<p>${inline(f.after, ctx)}</p>` : '',
    ].join('');
    return `<details class="fold"><summary>${inline(f.summary, ctx)}</summary><div class="fold-body">${parts}</div></details>`;
  }).join('');
}

const renderers = {
  background(sec, ctx) {
    const paras = sec.paragraphs.map((p) => `<p>${inline(p, ctx)}</p>`).join('');
    return `<div class="body-col prose">${paras}</div>${sec.flow ? `<div class="body-col">${flow(sec.flow, ctx)}</div>` : ''}`;
  },
  criteria(sec, ctx) {
    return `<div class="body-col goals">${sec.items.map((g) => `<div class="insight"><h3>${inline(g.title, ctx)}</h3><p>${inline(g.text, ctx)}</p></div>`).join('')}</div>`;
  },
  role(sec, ctx) {
    return `<div class="body-col">${table(sec.columns, sec.rows, ctx)}${caption(sec.source, ctx)}</div>`;
  },
  decisions(sec, ctx) {
    return `<div class="body-col">${table(sec.columns, sec.rows, ctx)}${caption(sec.source, ctx)}${folds(sec.folds, ctx)}</div>`;
  },
  problems(sec, ctx) {
    const labels = [['situation', '상황'], ['cause', '원인'], ['criteria', '내가 정한 기준'], ['change', sec.changeLabel || 'AI가 바꾼 것'], ['result', '결과']];
    const items = sec.items.map((p, i) => {
      const tag = p.tag ? (ctx.missing.push(`문제 ${i + 1} 표시: ${p.tag}`), `<span class="tag-candidate">${esc(p.tag)}</span>`) : '';
      const when = p.when ? ` · ${esc(p.when)}` : '';
      const rows = labels.filter(([k]) => p[k]).map(([k, l]) => `<dt>${esc(l)}</dt><dd>${inline(p[k], ctx)}</dd>`).join('');
      return `<article class="problem"><div class="problem-top"><span class="micro">문제 ${i + 1}${when}</span>${tag}<h3>${inline(p.title, ctx)}</h3></div><dl>${rows}</dl></article>`;
    }).join('');
    return `<div class="body-col"><div class="problems">${items}</div>${caption(sec.source, ctx)}${folds(sec.folds, ctx)}</div>`;
  },
  screens(sec, ctx) {
    const figs = sec.images.map((im) => {
      const media = im.src
        ? `<div class="image-frame"><img src="${esc(url(im.src, ctx))}" alt="${esc(im.alt)}" loading="lazy"></div>`
        : `<div class="frame-ph">${inline(im.placeholder || '화면 자리', ctx)}</div>`;
      return `<figure>${media}<figcaption class="caption"><b>${inline(im.title, ctx)}</b> — ${inline(im.caption, ctx)}</figcaption></figure>`;
    }).join('');
    const flowBlock = sec.flow ? `<h3 style="margin-top:40px;font-size:18px">${inline(sec.flowTitle, ctx)}</h3><div style="margin-top:16px">${flow(sec.flow, ctx)}</div>` : '';
    return `<div class="body-col"><div class="gallery">${figs}</div>${flowBlock}${folds(sec.folds, ctx)}</div>`;
  },
  results(sec, ctx) {
    const stats = sec.stats.map(([v, l]) => `<div class="stat"><strong>${inline(v, ctx)}</strong><span>${inline(l, ctx)}</span></div>`).join('');
    const quote = sec.quote ? `<p class="callout"><strong>${inline(sec.quote.label, ctx)}</strong>${inline(sec.quote.text, ctx)}</p>` : '';
    return `<div class="body-col"><div class="stats">${stats}</div>${quote}${folds(sec.folds, ctx)}</div>`;
  },
  jobs(sec, ctx) {
    // Career projects: same card as a problem, rows = one line / what I did / link.
    const items = sec.projects.map((p) => {
      const did = p.items ? `<dt>한 일</dt><dd><ul>${p.items.map((x) => `<li>${inline(x, ctx)}</li>`).join('')}</ul></dd>` : '';
      const line = p.line ? `<dt>한 줄</dt><dd>${inline(p.line, ctx)}</dd>` : '';
      const link = p.link ? `<dt>연결</dt><dd><a class="link" href="${esc(url(p.link.href, ctx))}">${inline(p.link.text, ctx)}</a></dd>` : '';
      return `<article class="problem job"><div class="problem-top"><span class="micro">${esc(p.when)}</span><h3>${inline(p.title, ctx)}</h3></div><dl>${line}${did}${link}</dl></article>`;
    }).join('');
    return `<div class="body-col"><div class="problems">${items}</div>${caption(sec.source, ctx)}${folds(sec.folds, ctx)}</div>`;
  },
  retro(sec, ctx) {
    // Quotes are the planner's actual words only (G4). Drafts written by the AI are not quoted.
    const quotes = sec.quotes ? `<div class="quotes">${sec.quotes.map((q) => `<blockquote class="quote"><p>${inline(q.text, ctx)}</p><cite>${inline(q.cite, ctx)}</cite></blockquote>`).join('')}</div>` : '';
    const rows = `<div class="retro">${sec.rows.map(([k, v]) => `<div><b>${inline(k, ctx)}</b><span>${inline(v, ctx)}</span></div>`).join('')}</div>`;
    return `<div class="body-col">${quotes}${rows}</div>`;
  },
};

function summary(page, ctx) {
  const s = page.summary;
  const [line1, line2] = s.title;
  const actions = s.actions.map((a) => `<a class="button${a.primary ? ' primary' : ''}" href="${esc(url(a.href, ctx))}"${ext(a.href)}>${inline(a.text, ctx)}</a>`).join('');
  const hero = s.hero.panel
    ? `<figure class="hero-media hero-panel"><b>${inline(s.hero.panel.title, ctx)}</b><ul>${s.hero.panel.items.map((x) => `<li>${inline(x, ctx)}</li>`).join('')}</ul></figure>`
    : s.hero.src
    ? `<figure class="hero-media${s.hero.cropTop ? ' crop-top' : ''}"><img src="${esc(url(s.hero.src, ctx))}" alt="${esc(s.hero.alt)}"></figure>`
    : `<figure class="hero-media"><div class="frame-ph">${inline(s.hero.placeholder, ctx)}</div></figure>`;
  const facts = s.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v, ctx)}</dd></div>`).join('');
  const list = (arr) => `<ul>${arr.map((x) => `<li>${inline(x, ctx)}</li>`).join('')}</ul>`;
  return `<section class="wrap case-hero" aria-labelledby="title">
  <div class="case-hero-grid">
    <div>
      <div class="source-brand"><img src="${esc(url(page.brand.logo, ctx))}" alt="${esc(page.brand.logoAlt)}"><small>${inline(page.brand.note, ctx)}</small></div>
      <span class="label">${inline(s.label, ctx)}</span>
      <h1 id="title">${inline(line1, ctx)}<br><em>${inline(line2, ctx)}</em></h1>
      <p class="lead">${inline(s.lead, ctx)}</p>
      <div class="actions">${actions}</div>
    </div>
    ${hero}
  </div>
  <dl class="case-meta">${facts}</dl>
  <div class="summary-boxes">
    <div class="sum-box"><h2>${esc(s.didTitle || '내가 한 일')}</h2>${list(s.did)}</div>
    <div class="sum-box"><h2>${esc(s.resultsTitle || '결과')}</h2>${list(s.results)}</div>
  </div>
</section>`;
}

export function renderCasePage(site, page, opts = {}) {
  const ctx = { root: opts.root ?? '../', mode: opts.mode ?? 'preview', missing: [] };
  const nav = site.nav.filter((n) => !n.hidden).map((n) => `<a href="${esc(url(n.href, ctx))}"${n.key === page.navKey ? ' aria-current="page"' : ''}>${esc(n.text)}</a>`).join('');
  const toc = page.toc.map(([id, text]) => `<a href="#${esc(id)}">${esc(text)}</a>`).join('');
  const sections = page.sections.map((sec, i) => {
    const render = renderers[sec.type];
    if (!render) throw new Error(`Unknown section type "${sec.type}" in ${page.id}`);
    const tone = i % 2 === 1 ? ' white' : '';
    return `<section class="section${tone}" id="${esc(sec.id)}" aria-labelledby="${esc(sec.id)}-title"><div class="wrap">${sectionHead(sec, ctx)}${render(sec, ctx)}</div></section>`;
  }).join('\n');
  const others = page.others.map((o) => `<a class="case-chip" href="${esc(url(o.href, ctx))}"${ext(o.href)}>${esc(o.text)}</a>`).join('');
  const footerLeft = esc(site.footer.left.replace('{updated}', page.updated));

  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="tools/site/build.mjs">
${opts.noindex ? '<meta name="robots" content="noindex,nofollow">\n' : ''}<title>${esc(page.meta.title)}</title>
<meta name="description" content="${esc(page.meta.description)}">
<meta name="theme-color" content="${esc(page.meta.themeColor)}">
${page.meta.ogImage ? `<meta property="og:title" content="${esc(page.meta.title)}">
<meta property="og:description" content="${esc(page.meta.description)}">
<meta property="og:image" content="https://jaydensong0401.github.io/${esc(page.meta.ogImage)}">
` : ''}<link rel="icon" href="${esc(url(page.brand.favicon, ctx))}">
<link rel="stylesheet" href="${ctx.root}assets/fonts/pretendard/pretendard.css">
<link rel="stylesheet" href="${ctx.root}assets/common.css">
${opts.extraHead || ''}</head>
<body data-accent="${esc(page.accent)}">
<a class="skip" href="#main">본문으로 이동</a>
${opts.topBar || ''}
<header class="header"><div class="wrap header-inner">
  <a class="brand" href="${ctx.root}"><span class="brand-mark">${esc(site.mark)}</span>${esc(site.name)}<small>${esc(site.tagline)}</small></a>
  <nav class="nav" aria-label="주 메뉴">${nav}</nav>
</div></header>
<nav class="case-nav" aria-label="사례 안 이동"><div class="wrap">
  <span class="crumbs"><a href="${ctx.root}">포트폴리오</a> / ${esc(page.name)}</span>
  <span class="toc">${toc}</span>${page.legacy ? `
  <a class="case-alt" href="${esc(url(page.legacy, ctx))}">이전 양식 보기</a>` : ''}
</div></nav>
<main id="main">
${summary(page, ctx)}
${sections}
<section class="wrap all-cases" aria-labelledby="more"><h2 id="more">${esc(page.othersTitle || '다른 사례도 살펴보세요.')}</h2><div>${others}</div></section>
</main>
<footer class="footer"><div class="wrap"><span>${footerLeft}</span><span>${esc(site.footer.right)}</span></div></footer>
</body>
</html>
`;
  return { html, missing: ctx.missing };
}
