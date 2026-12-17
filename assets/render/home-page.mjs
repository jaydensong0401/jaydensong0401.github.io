// Home page renderer: same header, footer and type scale as the case pages.
// Layout = 추천안 from preview/home-designs/ (2026-12-03), with the user's 12-03 edits:
//   hero with the MJ Dashboard photo pair (no number strip) → 일하는 방식 →
//   case groups in the user's priority order (content/home.json groups) → 문서.
// Group styles: "main" = full cards with role/result rows, "compact" = smaller cards with one fact row,
// "band" = the game area on a deep green band (same color family as the site accent).
import { esc, inline } from './case-page.mjs';

const url = (href, ctx) => (/^(https?:|mailto:|#)/.test(href) ? href : ctx.root + href);
const ext = (href) => (/^https?:/.test(href) ? ' rel="noopener noreferrer" target="_blank"' : '');
const buttons = (links, ctx) => links.map((l, i) => `<a class="button${i === 0 ? ' primary' : ''}" href="${esc(url(l.href, ctx))}"${ext(l.href)}>${esc(l.text)}${l.note ? ` <small>${esc(l.note)}</small>` : ''}</a>`).join('');
const icon = (src, ctx) => (src ? `<img src="${esc(url(src, ctx))}" alt="" aria-hidden="true">` : '');

// Section heading: label on the first line, heading under it, both left-aligned (12-03 edit 3).
const head = (sec, id, ctx) => `<div class="home-head"><span class="micro">${esc(sec.label)}</span><h2 id="${id}">${inline(sec.heading, ctx)}</h2>${sec.note ? `<p>${inline(sec.note, ctx)}</p>` : ''}</div>`;

function card(c, ctx) {
  const meta = c.meta?.length
    ? `<dl class="hc-meta">${c.meta.map(([k, v]) => `<div${k === '결과' ? ' class="is-result"' : ''}><dt>${esc(k)}</dt><dd>${inline(v, ctx)}</dd></div>`).join('')}</dl>`
    : '';
  return `<article class="hc" data-accent-card="${esc(c.accent)}">
  <a class="hc-media m-${esc(c.accent)}" href="${esc(url(c.href, ctx))}" aria-label="${esc(c.name)} 사례 보기"><img src="${esc(url(c.image, ctx))}" alt="${esc(c.imageAlt)}" loading="lazy">${c.badge ? `<span class="hc-badge">${esc(c.badge)}</span>` : ''}</a>
  <div class="hc-body">
    <span class="label hc-tag">${esc(c.tag)}</span>
    <h3>${icon(c.icon, ctx)}${esc(c.name)}</h3>
    <p class="hc-line">${inline(c.line, ctx)}</p>
    ${meta}
    <div class="actions">${buttons(c.links, ctx)}</div>${c.legacy ? `
    <a class="hc-old" href="${esc(url(c.legacy, ctx))}">이전 양식 보기</a>` : ''}
  </div>
</article>`;
}

const SECTION_CLASS = { main: 'section', compact: 'section white', band: 'section home-band' };
const group = (g, ctx) => `<section class="${SECTION_CLASS[g.style]}" id="${esc(g.id)}" aria-labelledby="${esc(g.id)}-title"><div class="wrap">
  ${head(g, `${esc(g.id)}-title`, ctx)}
  <div class="hc-grid is-${esc(g.style)}" style="--n:${g.cards.length}">${g.cards.map((c) => card(c, ctx)).join('\n')}</div>
</div></section>`;

const DOC_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 1.75h5.5L12.25 4.5v9.75H4z"/><path d="M9.25 1.75V4.75h3M6 8h4.5M6 10.75h4.5"/></svg>';
const docPanel = (p, ctx) => `<section class="doc-panel${p.wide ? ' is-wide' : ''}" aria-label="${esc(p.title)}">
    <h3>${esc(p.title)}</h3>${p.note ? `<p>${esc(p.note)}</p>` : ''}
    <ul class="doc-list">${p.links.map((d) => `<li><a class="doc-link" href="${esc(url(d.href, ctx))}"${ext(d.href)}><span class="doc-icon" aria-hidden="true">${DOC_SVG}</span><span class="doc-text">${esc(d.text)}</span></a></li>`).join('')}</ul>
  </section>`;
const docs = (d, ctx) => {
  const narrow = d.panels.filter((p) => !p.wide);
  const wide = d.panels.filter((p) => p.wide);
  return `<section class="section" id="docs" aria-labelledby="docs-title"><div class="wrap">
  ${head(d, 'docs-title', ctx)}
  <div class="docs-grid">
    <div class="docs-col">${narrow.map((p) => docPanel(p, ctx)).join('')}</div>
    ${wide.map((p) => docPanel(p, ctx)).join('')}
  </div>
</div></section>`;
};

// Optional career band (home.career): the resume's employers and highlights on the home page,
// with a link to the full resume. Only drawn when home.career exists (12-07 merge mockup B).
const career = (c, ctx) => `<section class="section white home-career" id="${esc(c.id || 'career')}" aria-labelledby="career-title"><div class="wrap">
  ${head(c, 'career-title', ctx)}
  <div class="career-grid">
    <ol class="career-line">${c.employers.map((e) => `<li><span class="micro">${esc(e.when)}</span><div><h3>${inline(e.name, ctx)}${e.role ? ` <small>${inline(e.role, ctx)}</small>` : ''}</h3><p>${inline(e.overview, ctx)}</p></div></li>`).join('')}</ol>
    <div class="career-side">
      <h3>${esc(c.highlightsTitle || '주요 성과')}</h3>
      <ul>${c.highlights.map((x) => `<li>${inline(x, ctx)}</li>`).join('')}</ul>
      <div class="actions">${buttons(c.actions, ctx)}</div>
    </div>
  </div>
</div></section>`;

export function renderHomePage(site, home, opts = {}) {
  const ctx = { root: opts.root ?? '', missing: [] };
  const nav = site.nav.filter((n) => !n.hidden).map((n) => `<a href="${esc(n.key === 'builds' ? '#work' : url(n.href, ctx))}">${esc(n.text)}</a>`).join('');
  const h = home.hero;
  const s = h.shot;
  const facts = h.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v, ctx)}</dd></div>`).join('');
  const ways = home.ways.items.map((w) => `<article class="insight"><h3><span class="micro">${esc(w.num)}</span> ${esc(w.title)}</h3><p>${inline(w.text, ctx)}</p><p class="caption">근거: ${inline(w.proof, ctx)}</p></article>`).join('');
  const [work, ...rest] = home.groups;
  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="tools/site/build.mjs">
${opts.noindex ? '<meta name="robots" content="noindex,nofollow">\n' : ''}<title>${esc(home.meta.title)}</title>
<meta name="description" content="${esc(home.meta.description)}">
<meta name="theme-color" content="${esc(home.meta.themeColor)}">
<link rel="canonical" href="https://jaydensong0401.github.io/">
<meta property="og:title" content="${esc(home.meta.title)}">
<meta property="og:description" content="${esc(home.meta.description)}">
<meta property="og:image" content="https://jaydensong0401.github.io/${esc(home.meta.ogImage)}">
<link rel="icon" href="${ctx.root}assets/favicon.svg">
<link rel="stylesheet" href="${ctx.root}assets/fonts/pretendard/pretendard.css">
<link rel="stylesheet" href="${ctx.root}assets/common.css">
${opts.extraHead || ''}</head>
<body data-accent="${esc(home.accent)}">
<a class="skip" href="#main">본문으로 이동</a>
${opts.topBar || ''}
<header class="header"><div class="wrap header-inner">
  <a class="brand" href="${ctx.root || './'}"><span class="brand-mark">${esc(site.mark)}</span>${esc(site.name)}<small>${esc(site.tagline)}</small></a>
  <nav class="nav" aria-label="주 메뉴">${nav}</nav>
</div></header>
<main id="main">
<section class="home-hero"><div class="wrap home-hero-grid">
  <div class="hero-top">
    <span class="label">${esc(h.label)}</span>
    <h1>${esc(h.title[0])}<br><em>${esc(h.title[1])}</em></h1>
    <p class="lead">${inline(h.lead, ctx)}</p>
  </div>
  <figure class="shot-pair">
    <div class="shot-browser"><span class="shot-bar" aria-hidden="true"><i></i><i></i><i></i></span><img src="${esc(url(s.desk, ctx))}" alt="${esc(s.deskAlt)}" width="${s.deskSize[0]}" height="${s.deskSize[1]}" fetchpriority="high"></div>
    <div class="shot-phone"><img src="${esc(url(s.mob, ctx))}" alt="${esc(s.mobAlt)}" width="${s.mobSize[0]}" height="${s.mobSize[1]}"></div>
    <figcaption><a href="${esc(url(s.captionLink.href, ctx))}">${esc(s.captionLink.text)}</a> ${esc(s.caption)}</figcaption>
  </figure>
  <div class="hero-bottom">
    <dl class="case-meta home-facts">${facts}</dl>
    <div class="actions">${buttons(h.actions, ctx)}</div>
  </div>
</div></section>
<section class="section white" id="ways" aria-labelledby="ways-title"><div class="wrap">
  ${head(home.ways, 'ways-title', ctx)}
  <div class="goals">${ways}</div>
</div></section>
<span id="ax"></span><span id="service"></span>
${group(work, ctx)}
<span id="more-work"></span><span id="approach"></span>
${rest.map((g) => group(g, ctx)).join('\n')}
${home.career ? `${career(home.career, ctx)}\n` : ''}${docs(home.docs, ctx)}
</main>
<footer class="footer"><div class="wrap"><span>${esc(site.footer.left.replace('{updated}', home.updated))}</span><span><a href="https://github.com/jaydensong0401" rel="noopener noreferrer" target="_blank">GitHub ↗</a></span></div></footer>
</body>
</html>
`;
  return { html, missing: ctx.missing };
}
