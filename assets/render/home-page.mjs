// Home page renderer: same header, footer and type scale as the case pages.
// Featured cards = cases already in the common format; "more" = everything else.
import { esc, inline } from './case-page.mjs';

const url = (href, ctx) => (/^(https?:|mailto:|#)/.test(href) ? href : ctx.root + href);
const ext = (href) => (/^https?:/.test(href) ? ' rel="noopener noreferrer" target="_blank"' : '');

function card(c, ctx) {
  return `<article class="home-card" data-accent-card="${esc(c.accent)}">
  <a class="home-card-media" href="${esc(url(c.href, ctx))}" aria-label="${esc(c.name)} 사례 보기"><img src="${esc(url(c.image, ctx))}" alt="${esc(c.imageAlt)}" loading="lazy"></a>
  <div class="home-card-body">
    <span class="label">${esc(c.label)}</span>
    <h3><img src="${esc(url(c.icon, ctx))}" alt="" aria-hidden="true">${esc(c.name)}</h3>
    <p class="home-card-line">${inline(c.line, ctx)}</p>
    <dl class="home-card-meta">${c.meta.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v, ctx)}</dd></div>`).join('')}</dl>
    <div class="actions">${c.links.map((l, i) => `<a class="button${i === 0 ? ' primary' : ''}" href="${esc(url(l.href, ctx))}"${ext(l.href)}>${esc(l.text)}</a>`).join('')}</div>
  </div>
</article>`;
}

function moreItem(m, ctx) {
  const links = m.links.map((l) => `<li><a href="${esc(url(l.href, ctx))}"${ext(l.href)}>${esc(l.text)}</a>${l.note ? ` <small>${esc(l.note)}</small>` : ''}</li>`).join('');
  return `<article class="more-item">
  <h3>${m.icon ? `<img src="${esc(url(m.icon, ctx))}" alt="" aria-hidden="true">` : ''}${esc(m.name)}</h3>
  <p>${inline(m.line, ctx)}</p>
  <ul class="more-links">${links}</ul>
</article>`;
}

export function renderHomePage(site, home, opts = {}) {
  const ctx = { root: opts.root ?? '', missing: [] };
  const nav = site.nav.filter((n) => !n.hidden).map((n) => `<a href="${esc(n.key === 'builds' ? '#work' : url(n.href, ctx))}">${esc(n.text)}</a>`).join('');
  const h = home.hero;
  const facts = h.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v, ctx)}</dd></div>`).join('');
  const ways = home.ways.items.map((w) => `<article class="insight"><h3><span class="micro">${esc(w.num)}</span> ${esc(w.title)}</h3><p>${inline(w.text, ctx)}</p><p class="caption">근거: ${inline(w.proof, ctx)}</p></article>`).join('');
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
<section class="home-hero"><div class="wrap">
  <span class="label">${esc(h.label)}</span>
  <h1>${esc(h.title[0])}<br><em>${esc(h.title[1])}</em></h1>
  <p class="lead">${inline(h.lead, ctx)}</p>
  <dl class="case-meta home-facts">${facts}</dl>
  <div class="actions">${h.actions.map((a, i) => `<a class="button${i === 0 ? ' primary' : ''}" href="${esc(url(a.href, ctx))}">${esc(a.text)}</a>`).join('')}</div>
</div></section>
<section class="section white" id="ways" aria-labelledby="ways-title"><div class="wrap">
  <div class="section-heading"><span class="micro">${esc(home.ways.label)}</span><div><h2 id="ways-title">${inline(home.ways.heading, ctx)}</h2></div></div>
  <div class="body-col goals">${ways}</div>
</div></section>
<span id="ax"></span><span id="service"></span>
<section class="section" id="work" aria-labelledby="work-title"><div class="wrap">
  <div class="section-heading"><span class="micro">${esc(home.featured.label)}</span><div><h2 id="work-title">${inline(home.featured.heading, ctx)}</h2><p>${inline(home.featured.note, ctx)}</p></div></div>
  <div class="home-grid">${home.featured.cards.map((c) => card(c, ctx)).join('\n')}</div>
</div></section>
<span id="games"></span><span id="approach"></span>
<section class="section white" id="more-work" aria-labelledby="more-title"><div class="wrap">
  <div class="section-heading"><span class="micro">${esc(home.more.label)}</span><div><h2 id="more-title">${inline(home.more.heading, ctx)}</h2><p>${inline(home.more.note, ctx)}</p></div></div>
  <div class="more-grid">${home.more.items.map((m) => moreItem(m, ctx)).join('\n')}</div>
</div></section>
</main>
<footer class="footer"><div class="wrap"><span>${esc(site.footer.left.replace('{updated}', home.updated))}</span><span><a href="https://github.com/jaydensong0401" rel="noopener noreferrer" target="_blank">GitHub ↗</a></span></div></footer>
</body>
</html>
`;
  return { html, missing: ctx.missing };
}
