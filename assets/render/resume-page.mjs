// Resume page renderer (/resume/): same header, footer and type scale as the case pages.
// Content: content/pages/resume.json. Its "content" key comes from the local career editor export
// (python tools/site/resume-import.py); everything else is page settings kept in this repository.
//
// Projects that have a case page link to it with an absolute address (https://jaydensong0401.github.io/…)
// so the link keeps working in a saved PDF too.
//   cases[id].kind "case"    → same project: the whole item opens the case page
//   cases[id].kind "related" → a case that grew out of this work: only the small link opens it
//   cases[id].sync true       → the item is drawn from the portfolio itself (home card + case page JSON,
//                               loaded by tools/site/build.mjs into page.portfolio), in the portfolio's format:
//                               tag · name · one line · 역할 / 팀 / 내가 정한 것 / 결과. The editor's text is not used.
//   add[]                     → projects that are only in the portfolio, inserted into a resume section
import { esc, inline } from './case-page.mjs';

const url = (href, ctx) => (/^(https?:|mailto:|#)/.test(href) ? href : ctx.root + href);
const ext = (href) => (/^https?:/.test(href) ? ' rel="noopener noreferrer" target="_blank"' : '');
const two = (n) => String(n).padStart(2, '0');
const list = (arr, cls, ctx) => (arr?.length ? `<ul class="${cls}">${arr.map((x) => `<li>${inline(x, ctx)}</li>`).join('')}</ul>` : '');

function caseLink(c, ctx, labels) {
  const href = ctx.base + c.href;
  const shown = href.replace(/^https?:\/\//, '');
  const icon = c.icon ? `<img src="${esc(url(c.icon, ctx))}" alt="" width="18" height="18">` : '';
  const words = c.kind === 'related'
    ? `<span>${esc(labels.related)} <b>${esc(c.text)}</b></span>`
    : `<span><b>${esc(c.text)}</b> ${esc(labels.caseVerb)}</span>`;
  // A "case" item is already one big link (the title), so this copy is skipped by keyboard and screen readers.
  const hide = c.kind === 'related' ? '' : ' tabindex="-1" aria-hidden="true"';
  return `<a class="rs-case${c.kind === 'related' ? ' is-related' : ''}" data-accent-card="${esc(c.accent)}" href="${esc(href)}"${hide}>${icon}${words}<span class="rs-arrow" aria-hidden="true">→</span><span class="rs-url">${esc(shown)}</span></a>`;
}

// Portfolio format: the same facts the case page shows, so the resume and the portfolio cannot drift apart.
// A case page with no date or status keeps the editor's own "when" (e.g. "2026", "개인 프로젝트").
// A case page that states no role (GLGYM: role still unconfirmed) shows its 구분 instead, never a guessed role.
const PERIOD_KEYS = ['기간', '기획·검증', '작업 기록', '제출'];
function portfolioItem(p, i, ctx, page, c, src) {
  const { card, page: cp } = src;
  const s = cp.summary;
  const fact = (k) => s.facts.find(([key]) => key === k)?.[1];
  const period = s.facts.find(([key]) => PERIOD_KEYS.includes(key));
  const side = period
    ? `<span class="rs-when">${inline(period[1], ctx)}</span>${period[0] !== '기간' ? `<span class="rs-when-note">${esc(period[0])}</span>` : ''}`
    : `<span class="rs-when">${inline(fact('상태') || p.when || '', ctx)}</span>`;
  const role = fact('내 역할') ? ['역할', fact('내 역할')] : ['구분', fact('구분')];
  const rows = [
    role,
    ['팀', fact('팀')],
    [s.didTitle || '내가 한 일', s.did],
    [s.resultsTitle || '결과', s.results, 'is-result'],
  ].filter(([, v]) => v && v.length)
    .map(([k, v, cls]) => `<dt>${esc(k)}</dt><dd>${Array.isArray(v) ? list(v, cls || '', ctx) : inline(v, ctx)}</dd>`).join('');
  const name = card?.name || c.text;
  const icon = c.icon ? `<img class="rs-icon" src="${esc(url(c.icon, ctx))}" alt="" width="24" height="24">` : '';
  return `<article class="rs-item is-linked is-portfolio" id="${esc(p.id)}" data-accent-card="${esc(c.accent)}">
  <div class="rs-side"><span class="rs-num">${two(i + 1)}</span>${side}</div>
  <div class="rs-main">
    <div class="rs-top">${card?.tag ? `<span class="label">${esc(card.tag)}</span>` : ''}<span class="rs-cat">${inline(s.label, ctx)}</span></div>
    <h3>${icon}<a class="rs-title" href="${esc(ctx.base + c.href)}">${esc(name)}<span class="sr-only"> · ${esc(page.labels.caseVerb)}</span></a></h3>
    ${card?.line ? `<p class="rs-line">${inline(card.line, ctx)}</p>` : ''}
    <dl class="rs-rows">${rows}</dl>
    ${caseLink(c, ctx, page.labels)}
  </div>
</article>`;
}

function item(p, i, ctx, page) {
  const c = page.cases?.[p.id];
  const src = c?.sync && page.portfolio?.[p.id];
  if (src) return portfolioItem(p, i, ctx, page, c, src);
  const linked = c && c.kind !== 'related';
  const title = linked
    ? `<a class="rs-title" href="${esc(ctx.base + c.href)}">${inline(p.title, ctx)}<span class="sr-only"> · ${esc(c.text)} ${esc(page.labels.caseVerb)}</span></a>`
    : inline(p.title, ctx);
  const roles = p.roles?.length ? `<ul class="rs-roles" aria-label="역할">${p.roles.map((r) => `<li>${inline(r, ctx)}</li>`).join('')}</ul>` : '';
  return `<article class="rs-item${linked ? ' is-linked' : ''}" id="${esc(p.id)}">
  <div class="rs-side"><span class="rs-num">${two(i + 1)}</span><span class="rs-when">${inline(p.when, ctx)}</span></div>
  <div class="rs-main">
    ${p.category ? `<span class="rs-cat">${esc(p.category)}</span>` : ''}
    <h3>${title}</h3>
    ${p.client ? `<p class="rs-client">${inline(p.client, ctx)}</p>` : ''}
    ${roles}
    ${list(p.items, 'rs-points', ctx)}
    ${c ? caseLink(c, ctx, page.labels) : ''}
  </div>
</article>`;
}

const items = (arr, ctx, page) => `<div class="rs-list">${arr.map((p, i) => item(p, i, ctx, page)).join('\n')}</div>`;

const renderers = {
  ways(sec, ctx) {
    return `<div class="goals">${sec.items.map((w) => `<div class="insight"><h3>${inline(w.title, ctx)}</h3><p>${inline(w.text, ctx)}</p></div>`).join('')}</div>`;
  },
  projects(sec, ctx, page) {
    const award = sec.award ? `<p class="callout rs-award"><strong>✦ ${inline(sec.award.title, ctx)}</strong>${inline(sec.award.text, ctx)}</p>` : '';
    return `${award}${items(sec.projects, ctx, page)}`;
  },
  career(sec, ctx, page) {
    return sec.employers.map((e) => `<div class="rs-employer">
  <div class="rs-employer-head">
    <span class="rs-when">${inline(e.when, ctx)}</span>
    <div>
      <h3>${inline(e.name, ctx)}${e.role ? ` <small>${inline(e.role, ctx)}</small>` : ''}</h3>
      ${e.overview ? `<p>${inline(e.overview, ctx)}</p>` : ''}
      ${list(e.items, 'rs-points', ctx)}
    </div>
  </div>
  ${items(e.projects, ctx, page)}
</div>`).join('\n');
  },
  operations(sec, ctx) {
    return `<div class="rs-ops">${sec.items.map((o) => `<article class="rs-op"><span class="label">${inline(o.cadence, ctx)}</span><h3>${inline(o.title, ctx)}</h3><p>${inline(o.text, ctx)}</p></article>`).join('')}</div>`;
  },
  education(sec, ctx) {
    const rows = sec.items.map((e) => `<article class="rs-item"><div class="rs-side"><span class="rs-when">${inline(e.when, ctx)}</span></div><div class="rs-main"><h3>${inline(e.title, ctx)}</h3><p class="rs-client">${inline(e.text, ctx)}</p></div></article>`).join('');
    const tools = sec.toolkit?.length ? `<div class="rs-toolkit">${sec.toolkit.map(([t, d]) => `<div><h3>${inline(t, ctx)}</h3><p>${inline(d, ctx)}</p></div>`).join('')}</div>` : '';
    const q = sec.qualifications?.text ? `<p class="rs-qual"><b>${inline(sec.qualifications.title, ctx)}</b>${inline(sec.qualifications.text, ctx)}</p>` : '';
    return `<div class="rs-list">${rows}</div>${tools}${q}`;
  },
};

function hero(page, content, ctx) {
  const pr = content.profile;
  const L = page.labels;
  const [line1, ...rest] = pr.title;
  const skills = pr.expertise.map((s, i) => `<li><span class="rs-num">${two(i + 1)}</span><div><h3>${inline(s.title, ctx)}</h3><p>${inline(s.text, ctx)}</p></div></li>`).join('');
  // facts: [label, text] or [label, text, href]. {email} / {material} come from the editor export.
  const fill = (s) => String(s ?? '').replace('{email}', pr.email || '').replace('{material}', pr.material || '');
  const facts = page.facts
    .filter(([, v, href]) => fill(v) && (href === undefined || fill(href)))
    .map(([k, v, href]) => {
      const text = inline(fill(v), ctx);
      const value = href ? `<a href="${esc(url(fill(href), ctx))}"${ext(fill(href))}>${text}</a>` : text;
      return `<div><dt>${esc(k)}</dt><dd>${value}</dd></div>`;
    }).join('');
  const actions = [
    `<button class="button primary" type="button" onclick="window.print()">${esc(L.print)}</button>`,
    pr.email ? `<a class="button" href="mailto:${esc(pr.email)}">${esc(L.email)}</a>` : '',
  ].join('');
  return `<section class="wrap case-hero rs-hero" aria-labelledby="title">
  <div class="case-hero-grid">
    <div>
      <p class="rs-person">${esc(pr.name)}</p>
      <span class="label">${inline(pr.role, ctx)}</span>
      <h1 id="title">${inline(line1, ctx)}<br><em>${inline(rest.join(' '), ctx)}</em></h1>
      <p class="lead">${inline(pr.lead, ctx)}</p>
      <div class="actions">${actions}</div>
    </div>
    <aside class="hero-panel rs-skills" aria-labelledby="skills-title">
      <b id="skills-title">${esc(L.expertise)}</b>
      <ol>${skills}</ol>
      ${pr.domains?.length ? `<p class="rs-domains">${pr.domains.map(esc).join('<span aria-hidden="true"> / </span>')}</p>` : ''}
    </aside>
  </div>
  <dl class="case-meta rs-facts" id="contact">${facts}</dl>
  <div class="sum-box rs-highlights"><h2>${esc(L.highlights)}</h2>${list(content.highlights, '', ctx)}</div>
</section>`;
}

// The editor content with this repository's settings applied. Also used by the home page's career band.
//   fixes[]       → [from, to]: text replaced wherever it appears (e.g. a number the portfolio states differently)
//   override[id]  → fields that replace an editor project's own (title, client, roles, items, …)
//   add[]         → projects that exist only in the portfolio go into their section; the "N개" note follows the count
// All three live outside "content", so re-importing the editor export does not undo them.
export function resumeContent(page) {
  const fix = (v) => (typeof v === 'string' ? (page.fixes || []).reduce((s, [a, b]) => s.split(a).join(b), v)
    : Array.isArray(v) ? v.map(fix)
      : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v);
  const content = page.fixes?.length ? fix(page.content) : structuredClone(page.content);
  for (const s of content.sections) {
    for (const p of [...(s.projects || []), ...(s.employers || []).flatMap((e) => e.projects)]) {
      if (page.override?.[p.id]) Object.assign(p, page.override[p.id]);
    }
  }
  for (const a of page.add || []) {
    const sec = content.sections.find((x) => x.id === a.section);
    if (!sec?.projects || sec.projects.some((x) => x.id === a.id)) continue;
    const before = sec.projects.length;
    const at = a.after ? sec.projects.findIndex((x) => x.id === a.after) + 1 : 0;
    sec.projects.splice(at > 0 ? at : (a.after ? before : 0), 0, { id: a.id });
    if (sec.note) sec.note = sec.note.replace(new RegExp(`${before}(?=개)`), String(sec.projects.length));
  }
  return content;
}

// The home page's career band (content/home.json "career" with from: "resume"): employers and the first
// highlights straight from the resume, so the home summary cannot drift from it. cfg.emphasis is the part
// of the career note shown in the accent colour; "{email}" in an action becomes the resume's email.
export function careerBand(cfg, page) {
  const c = resumeContent(page);
  const sec = c.sections.find((s) => s.type === 'career');
  const pr = c.profile;
  const heading = cfg.emphasis && sec.note.endsWith(cfg.emphasis)
    ? `${sec.note.slice(0, -cfg.emphasis.length)}*${cfg.emphasis}.*` : sec.note;
  return {
    id: cfg.id, label: cfg.label, heading,
    note: `${pr.role} · ${sec.employers.map((e) => e.name).join(' · ')}`,
    employers: sec.employers.map(({ when, name, role, overview }) => ({ when, name, role, overview })),
    highlights: c.highlights.slice(0, cfg.highlights ?? 4),
    actions: cfg.actions.map((a) => ({ ...a, href: a.href.replace('{email}', pr.email) })),
  };
}

export function renderResumePage(site, page, opts = {}) {
  const ctx = { root: opts.root ?? '../', base: site.url, mode: opts.mode ?? 'preview', missing: [] };
  const nav = site.nav.filter((n) => !n.hidden).map((n) => `<a href="${esc(url(n.href, ctx))}"${n.key === page.navKey ? ' aria-current="page"' : ''}>${esc(n.text)}</a>`).join('');
  const toc = page.toc.map(([id, text]) => `<a href="#${esc(id)}">${esc(text)}</a>`).join('');
  const names = Object.fromEntries(page.toc);
  const content = resumeContent(page);
  // Optional sections kept in this repository, not in the editor export (e.g. page.ways from /work/).
  if (page.ways) content.sections.unshift({ id: page.ways.id || 'strengths', type: 'ways', ...page.ways });
  const sections = content.sections.map((sec, i) => {
    const render = renderers[sec.type];
    if (!render) throw new Error(`Unknown resume section type "${sec.type}"`);
    const head = `<div class="section-heading"><span class="micro">${two(i + 1)} / ${esc(names[sec.id] || sec.eyebrow)}</span><div><h2 id="${esc(sec.id)}-title">${inline(sec.heading, ctx)}</h2>${sec.note ? `<p>${inline(sec.note, ctx)}</p>` : ''}</div></div>`;
    return `<section class="section rs-section${i % 2 === 1 ? ' white' : ''}" id="${esc(sec.id)}" aria-labelledby="${esc(sec.id)}-title"><div class="wrap">${head}<div class="body-col">${render(sec, ctx, page)}</div></div></section>`;
  }).join('\n');
  const others = page.others.map((o) => `<a class="case-chip" href="${esc(url(o.href, ctx))}">${esc(o.text)}</a>`).join('');
  const pr = content.profile;

  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="tools/site/build.mjs">
${opts.noindex ? '<meta name="robots" content="noindex,nofollow">\n' : ''}<title>${esc(page.meta.title)}</title>
<meta name="description" content="${esc(page.meta.description)}">
<meta name="theme-color" content="${esc(page.meta.themeColor)}">
${page.meta.canonical && !opts.noindex ? `<link rel="canonical" href="${esc(page.meta.canonical)}">\n` : ''}<link rel="icon" href="${esc(url(page.brand.favicon, ctx))}">
<link rel="stylesheet" href="${ctx.root}assets/fonts/pretendard/pretendard.css">
<link rel="stylesheet" href="${ctx.root}assets/common.css">
${opts.extraHead || ''}</head>
<body data-accent="${esc(page.accent)}" class="resume">
<a class="skip" href="#main">본문으로 이동</a>
${opts.topBar || ''}
<header class="header"><div class="wrap header-inner">
  <a class="brand" href="${ctx.root}"><span class="brand-mark">${esc(site.mark)}</span>${esc(site.name)}<small>${esc(site.tagline)}</small></a>
  <nav class="nav" aria-label="주 메뉴">${nav}</nav>
</div></header>
<nav class="case-nav" aria-label="이력서 안 이동"><div class="wrap">
  <span class="crumbs">${(page.crumbs || [['포트폴리오', '']]).map(([t, h]) => `<a href="${esc(ctx.root + h)}">${esc(t)}</a> / `).join('')}${esc(page.name)}</span>
  <span class="toc">${toc}</span>
</div></nav>
<main id="main">
${hero(page, content, ctx)}
${sections}
<section class="wrap all-cases" aria-labelledby="more"><h2 id="more">${esc(page.othersTitle)}</h2><div>${others}</div></section>
</main>
<footer class="footer"><div class="wrap"><span>${esc((page.footerLeft || site.footer.left).replace('{updated}', page.updated))}</span><span class="rs-footer-contact">${esc(pr.name)} · ${esc(pr.email)} · ${esc(ctx.base.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span></div></footer>
</body>
</html>
`;
  return { html, missing: ctx.missing };
}
