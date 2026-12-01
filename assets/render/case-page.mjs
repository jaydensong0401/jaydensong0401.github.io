// Case page renderer: content JSON → full HTML page.
// Pure functions, no Node or browser APIs, so the build script (tools/site/build.mjs)
// and a future admin preview can share it. Spec: preview/design-spec/ · Plan: docs/plan.md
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

function sourceNote(text, ctx) {
  return text ? `<p class="caption">${inline(text, ctx)}</p>` : '';
}

const renderers = {
  background(sec, ctx) {
    const paras = sec.paragraphs.map((p) => `<p>${inline(p, ctx)}</p>`).join('');
    return `<div class="body-col prose">${paras}</div>${sec.flow ? `<div class="body-col">${flow(sec.flow, ctx)}</div>` : ''}`;
  },
  goals(sec, ctx) {
    return `<div class="body-col goals">${sec.items.map((g) => `<div class="insight"><h3>${inline(g.title, ctx)}</h3><p>${inline(g.text, ctx)}</p></div>`).join('')}</div>`;
  },
  role(sec, ctx) {
    const [c1, c2, c3] = sec.columns;
    const rows = sec.rows.map((r) => `<tr><th scope="row">${inline(r[0], ctx)}</th><td data-label="${esc(c2)}">${inline(r[1], ctx)}</td><td data-label="${esc(c3)}">${inline(r[2], ctx)}</td></tr>`).join('');
    return `<div class="body-col"><table class="role-table"><thead><tr><th scope="col">${esc(c1)}</th><th scope="col">${esc(c2)}</th><th scope="col">${esc(c3)}</th></tr></thead><tbody>${rows}</tbody></table>${sourceNote(sec.source, ctx)}</div>`;
  },
  build(sec, ctx) {
    const cards = sec.cards.map((c) => `<div class="scope"><h3>${inline(c.title, ctx)}</h3><dl>${c.items.map(([k, v]) => `<dt>${inline(k, ctx)}</dt><dd>${inline(v, ctx)}</dd>`).join('')}</dl></div>`).join('');
    return `<div class="body-col"><div class="scope-grid">${cards}</div>${sourceNote(sec.source, ctx)}</div>`;
  },
  problems(sec, ctx) {
    const labels = [['situation', '상황'], ['cause', '원인'], ['decision', '선택과 이유'], ['result', '결과']];
    const items = sec.items.map((p, i) => {
      const tag = p.tag ? (ctx.missing.push(`문제 ${i + 1} 표시: ${p.tag}`), `<span class="tag-candidate">${esc(p.tag)}</span>`) : '';
      const when = p.when ? ` · ${esc(p.when)}` : '';
      const rows = labels.filter(([k]) => p[k]).map(([k, l]) => `<dt>${l}</dt><dd>${inline(p[k], ctx)}</dd>`).join('');
      return `<article class="problem"><div class="problem-top"><span class="micro">문제 ${i + 1}${when}</span>${tag}<h3>${inline(p.title, ctx)}</h3></div><dl>${rows}</dl></article>`;
    }).join('');
    return `<div class="body-col problems">${items}</div>`;
  },
  screens(sec, ctx) {
    const figs = sec.images.map((im) => {
      const media = im.src
        ? `<div class="image-frame"><img src="${esc(url(im.src, ctx))}" alt="${esc(im.alt)}" loading="lazy"></div>`
        : `<div class="frame-ph">${inline(im.placeholder || '화면 자리', ctx)}</div>`;
      return `<figure>${media}<figcaption class="caption"><b>${inline(im.title, ctx)}</b> — ${inline(im.caption, ctx)}</figcaption></figure>`;
    }).join('');
    const flowBlock = sec.flow ? `<h3 style="margin-top:40px;font-size:18px">${inline(sec.flowTitle, ctx)}</h3><div style="margin-top:16px">${flow(sec.flow, ctx)}</div>` : '';
    const folds = (sec.folds || []).map((f) => {
      const intro = f.intro ? `<p>${inline(f.intro, ctx)}</p>` : '';
      const grid = f.grid ? `<div class="fold-grid">${f.grid.map(([t, d]) => `<div><b>${inline(t, ctx)}</b>${inline(d, ctx)}</div>`).join('')}</div>` : '';
      const steps = f.steps ? `<ol>${f.steps.map((s) => `<li>${inline(s, ctx)}</li>`).join('')}</ol>` : '';
      const after = f.after ? `<p>${inline(f.after, ctx)}</p>` : '';
      return `<details class="fold"><summary>${inline(f.summary, ctx)}</summary><div class="fold-body">${intro}${grid}${steps}${after}</div></details>`;
    }).join('');
    return `<div class="body-col"><div class="gallery">${figs}</div>${flowBlock}${folds}</div>`;
  },
  results(sec, ctx) {
    const stats = sec.stats.map(([v, l]) => `<div class="stat"><strong>${inline(v, ctx)}</strong><span>${inline(l, ctx)}</span></div>`).join('');
    const quote = sec.quote ? `<p class="callout"><strong>${inline(sec.quote.label, ctx)}</strong>${inline(sec.quote.text, ctx)}</p>` : '';
    return `<div class="body-col"><div class="stats">${stats}</div>${quote}</div>`;
  },
  retro(sec, ctx) {
    return `<div class="body-col retro">${sec.rows.map(([k, v]) => `<div><b>${inline(k, ctx)}</b><span>${inline(v, ctx)}</span></div>`).join('')}</div>`;
  },
};

function summary(page, ctx) {
  const s = page.summary;
  const [line1, line2] = s.title;
  const actions = s.actions.map((a) => `<a class="button${a.primary ? ' primary' : ''}" href="${esc(url(a.href, ctx))}"${ext(a.href)}>${inline(a.text, ctx)}</a>`).join('');
  const hero = s.hero.src
    ? `<figure class="hero-media"><img src="${esc(url(s.hero.src, ctx))}" alt="${esc(s.hero.alt)}"></figure>`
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
    <div class="sum-box"><h2>내가 한 일</h2>${list(s.did)}</div>
    <div class="sum-box"><h2>결과</h2>${list(s.results)}</div>
  </div>
</section>`;
}

export function renderCasePage(site, page, opts = {}) {
  const ctx = { root: opts.root ?? '../', mode: opts.mode ?? 'preview', missing: [] };
  const nav = site.nav.map((n) => `<a href="${esc(url(n.href, ctx))}"${n.key === page.navKey ? ' aria-current="page"' : ''}>${esc(n.text)}</a>`).join('');
  const toc = page.toc.map(([id, text]) => `<a href="#${esc(id)}">${esc(text)}</a>`).join('');
  const sections = page.sections.map((sec, i) => {
    const body = renderers[sec.type](sec, ctx);
    const tone = i % 2 === 1 ? ' white' : '';
    return `<section class="section${tone}" id="${esc(sec.id)}" aria-labelledby="${esc(sec.id)}-title"><div class="wrap">${sectionHead(sec, ctx)}${body}</div></section>`;
  }).join('\n');
  const others = page.others.map((o) => `<a class="case-chip" href="${esc(url(o.href, ctx))}"${ext(o.href)}>${esc(o.text)}</a>`).join('');
  const footerLeft = esc(site.footer.left.replace('{updated}', page.updated));

  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${opts.noindex ? '<meta name="robots" content="noindex,nofollow">\n' : ''}<title>${esc(page.meta.title)}</title>
<meta name="description" content="${esc(page.meta.description)}">
<meta name="theme-color" content="${esc(page.meta.themeColor)}">
<link rel="icon" href="${esc(url(page.brand.favicon, ctx))}">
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
  <span class="toc">${toc}</span>
</div></nav>
<main id="main">
${summary(page, ctx)}
${sections}
<section class="wrap all-cases" aria-labelledby="more"><h2 id="more">다른 사례도 살펴보세요.</h2><div>${others}</div></section>
</main>
<footer class="footer"><div class="wrap"><span>${footerLeft}</span><span>${esc(site.footer.right)}</span></div></footer>
</body>
</html>
`;
  return { html, missing: ctx.missing };
}
