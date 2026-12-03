// Home page design drafts (2026-12-03, docs/plan.md 대화 24)
//   node tools/site/home-designs.mjs → preview/home-designs/ (비교) + a/ b/ c/ r/ (시안 A·B·C·추천안)
// Text comes only from content/site.json + content/home.json (작업 규칙 6: 시안에 없는 문장을 새로 넣지 않음).
// The number tiles quote phrases that already exist in content/home.json; the build fails if one is missing.
// Hero photo = MJ Dashboard public sample screens (virtual data), as requested.
// Styles: assets/common.css (unchanged) + preview/home-designs/designs.css (drafts only).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, inline } from '../../assets/render/case-page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJSON = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'));
const site = await readJSON('content/site.json');
// Drafts were made from content/home.json as of 2026-12-03 (commit 8e41706); the 추천안 now lives in content/home.json
// with a new structure, so the drafts read this frozen copy and stay reproducible.
const home = await readJSON('preview/home-designs/source-home.json');
const OUT = 'preview/home-designs';

const url = (href, ctx) => (/^(https?:|mailto:|#)/.test(href) ? href : ctx.root + href);
const ext = (href) => (/^https?:/.test(href) ? ' rel="noopener noreferrer" target="_blank"' : '');
const buttons = (links, ctx) => links.map((l, i) => `<a class="button${i === 0 ? ' primary' : ''}" href="${esc(url(l.href, ctx))}"${ext(l.href)}>${esc(l.text)}</a>`).join('');

// ---------- Facts quoted in number tiles (must exist in content/home.json) ----------
const KPIS = [
  { value: '85문항', label: '답변 검증 통과', who: 'Wiki-ChatBot', href: 'wiki-chatbot/', src: '답변 검증 85문항 통과' },
  { value: '6명', label: '사내에서 사용', who: 'Wiki-ChatBot', href: 'wiki-chatbot/', src: '사내 6명 사용' },
  { value: '실패 0건', label: '멈춘 자동 갱신 복구 · 17통·11대화', who: 'Mailwork', href: 'mailwork/', src: '멈춘 자동 갱신 복구: 17통·11대화, 실패 0건' },
  { value: '12 → 27건', label: '사용처 정확 일치 (37건 중)', who: '차곡 가계부', href: 'chagog/', src: '사용처 정확 일치 12 → 27건 / 37' },
];
const KPI_617 = { value: '617건', label: '정책 데이터 수정 승인', who: 'Wiki-ChatBot', href: 'wiki-chatbot/', src: '정책 데이터 수정 617건을 승인' };
const homeText = JSON.stringify(home);
for (const k of [...KPIS, KPI_617]) {
  if (!homeText.includes(k.src)) {
    console.error(`Number tile "${k.value}" quotes "${k.src}", which is not in content/home.json. Update the tile or the content first.`);
    process.exit(1);
  }
}

// ---------- MJ Dashboard photos (public sample, virtual data: README "공개 자료의 범위") ----------
const MJ = {
  desk: 'mj-dashboard/assets/home-desktop.jpg',
  deskAlt: 'MJ Dashboard PC 홈 화면: 오늘 확인할 것, 다가오는 일정, 뉴스 (가상 데이터)',
  mob: 'mj-dashboard/assets/home-mobile.jpg',
  mobAlt: 'MJ Dashboard 모바일 홈 화면: 확인 필요·주의·정상 상태와 확인할 것 (가상 데이터)',
  href: 'mj-dashboard/',
};
const mjCaption = (ctx) => `<a href="${url(MJ.href, ctx)}">MJ Dashboard</a> 공개 샘플 화면 · PC·모바일 · 가상 데이터`;
const shotPair = (ctx) => `<figure class="shot-pair">
    <div class="shot-browser"><span class="shot-bar" aria-hidden="true"><i></i><i></i><i></i></span><img src="${url(MJ.desk, ctx)}" alt="${esc(MJ.deskAlt)}" width="2880" height="2000" fetchpriority="high"></div>
    <div class="shot-phone"><img src="${url(MJ.mob, ctx)}" alt="${esc(MJ.mobAlt)}" width="780" height="1688"></div>
    <figcaption>${mjCaption(ctx)}</figcaption>
  </figure>`;

// ---------- Shared pieces ----------
const h = home.hero;
const heroTitle = `<h1>${esc(h.title[0])}<br><em>${esc(h.title[1])}</em></h1>`;
const facts = (ctx, cls = 'case-meta home-facts') => `<dl class="${cls}">${h.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v, ctx)}</dd></div>`).join('')}</dl>`;
const meta = (c, ctx, cls) => `<dl class="${cls}">${c.meta.map(([k, v]) => `<div${k === '결과' ? ' class="is-result"' : ''}><dt>${esc(k)}</dt><dd>${inline(v, ctx)}</dd></div>`).join('')}</dl>`;
const media = (c, ctx, lazy = true) => `<a class="dz-media m-${esc(c.accent)}" href="${esc(url(c.href, ctx))}" aria-label="${esc(c.name)} 사례 보기"><img src="${esc(url(c.image, ctx))}" alt="${esc(c.imageAlt)}"${lazy ? ' loading="lazy"' : ''}></a>`;
const icon = (src, ctx) => (src ? `<img src="${esc(url(src, ctx))}" alt="" aria-hidden="true">` : '');

function card(c, ctx, extra = '') {
  return `<article class="dz-card${extra}" data-accent-card="${esc(c.accent)}">
  ${media(c, ctx)}
  <div class="dz-body">
    <span class="label">${esc(c.label)}</span>
    <h3>${icon(c.icon, ctx)}${esc(c.name)}</h3>
    <p class="dz-line">${inline(c.line, ctx)}</p>
    ${meta(c, ctx, 'dz-meta')}
    <div class="actions">${buttons(c.links, ctx)}</div>
  </div>
</article>`;
}

// ---------- "그 외": projects with thumbnails, documents in their own area (docs/plan.md 대화 25) ----------
// Everything comes from content/home.json more.items. Interview notes, planning documents and the screen
// archive move to the documents area. The two demo links in "공통 양식 사례의 추가 자료" are already on the
// featured cards, so they are not repeated (the build stops if one is not).
// Thumbnails are light crops of each case's existing public images (preview/home-designs/thumbs/, made from
// assets/visitor-dashboard.jpg, mj-dashboard/assets/home-desktop.jpg, assets/glgym/member-pc.jpg and the two
// game covers). Badges follow README ("게임 커버·콘셉트 이미지와 실제 플레이 화면은 각각 표시").
const THUMBS = {
  '방문자 출입 관리': { image: `${OUT}/thumbs/visitor-dashboard.webp`, alt: '방문자 출입 관리의 방문자 목록 화면 (가상 방문 기록)', badge: '가상 데이터', crop: 'screen' },
  'MJ Dashboard': { image: `${OUT}/thumbs/mj-dashboard.webp`, alt: 'MJ Dashboard PC 홈의 확인할 것, 다가오는 일정, 뉴스 (가상 데이터)', badge: '가상 데이터', crop: 'screen' },
  GLGYM: { image: `${OUT}/thumbs/glgym-member.webp`, alt: 'GLGYM PC 회원 화면의 주간 달력과 현재 수업 (원본 UI · 가상 데이터)', badge: '가상 데이터', crop: 'screen' },
  'LAST TRACK : PROTOCOL': { image: `${OUT}/thumbs/last-track-cover.webp`, alt: 'LAST TRACK : PROTOCOL 공식 대표 비주얼. 적색과 녹색 조명의 열차 복도', badge: '대표 비주얼', crop: 'cover' },
  'What the Hatch?!': { image: `${OUT}/thumbs/what-the-hatch-cover.webp`, alt: '깨진 알 속 생명체와 냉장고에서 우주로 이어지는 길을 표현한 What the Hatch 게임 커버', badge: '게임 커버', crop: 'cover' },
};
// Groups follow the site's categories (README: AX·AI / 서비스·운영 / 게임).
const PROJECT_GROUPS = [['서비스·운영', ['방문자 출입 관리', 'MJ Dashboard', 'GLGYM']], ['게임', ['LAST TRACK : PROTOCOL', 'What the Hatch?!']]];

const moreByName = Object.fromEntries(home.more.items.map((m) => [m.name, m]));
const isDoc = (l) => /^면접 노트|기획 포트폴리오 전문|기획서|^화면 모음$/.test(l.text);
const featuredHrefs = new Set(home.featured.cards.flatMap((c) => c.links.map((l) => l.href)));
const fail = (msg) => { console.error(msg); process.exit(1); };
for (const [, names] of PROJECT_GROUPS) for (const n of names) if (!moreByName[n]) fail(`"${n}" is not in content/home.json more.items.`);
for (const m of home.more.items) {
  if (THUMBS[m.name]) continue;
  for (const l of m.links) if (!isDoc(l) && !featuredHrefs.has(l.href)) fail(`"${l.text}" would disappear from the home page: not a document and not on a featured card.`);
}
const moreHeading = home.more.heading.replace(/와 자료$/, '');
const moreNote = home.more.note.split('. ').find((x) => x.includes('이전 양식'));
if (moreHeading === home.more.heading || !moreNote) fail('content/home.json more.heading / more.note changed: update the "그 외" split.');

const docLinks = home.more.items.flatMap((m) => m.links.filter(isDoc).map((l) => ({ ...l, from: m.name })));
const featuredOrder = home.featured.cards.map((c) => c.name);
const projectOrder = PROJECT_GROUPS.flatMap(([, n]) => n);
const DOCS = {
  plan: docLinks.filter((l) => /기획/.test(l.text)).map((l) => ({ text: THUMBS[l.from] ? `${l.from} ${l.text}` : l.text, href: l.href })),
  screens: docLinks.filter((l) => l.text === '화면 모음').map((l) => ({ text: l.text, href: l.href })),
  interview: docLinks.filter((l) => l.text.startsWith('면접 노트'))
    .map((l) => ({ text: l.text === '면접 노트' ? l.from : l.text === '면접 노트 모음' ? '전체 모음' : l.text.replace(/^면접 노트: /, ''), href: l.href }))
    .sort((x, y) => {
      const rank = (d) => (d.text === '전체 모음' ? 99 : featuredOrder.includes(d.text) ? featuredOrder.indexOf(d.text) : 10 + projectOrder.indexOf(d.text));
      return rank(x) - rank(y);
    }),
};
const DOC_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 1.75h5.5L12.25 4.5v9.75H4z"/><path d="M9.25 1.75V4.75h3M6 8h4.5M6 10.75h4.5"/></svg>';

function pjCard(name, ctx, pair) {
  const m = moreByName[name];
  const t = THUMBS[name];
  const links = m.links.filter((l) => !isDoc(l));
  return `<article class="pj-card${pair ? ' is-pair' : ''}">
  <a class="pj-media pj-${t.crop}" href="${esc(url(links[0].href, ctx))}" aria-label="${esc(name)} 사례 보기"><img src="${esc(url(t.image, ctx))}" alt="${esc(t.alt)}" loading="lazy"><span class="pj-badge">${esc(t.badge)}</span></a>
  <h3>${icon(m.icon, ctx)}${esc(name)}</h3>
  <p class="pj-line">${inline(m.line, ctx)}</p>
  <div class="pj-actions">${links.map((l, i) => `<a class="button${i === 0 ? ' primary' : ''}" href="${esc(url(l.href, ctx))}"${ext(l.href)}>${esc(l.text)}${l.note ? ` <small>${esc(l.note)}</small>` : ''}</a>`).join('')}</div>
</article>`;
}
const moreSection = (ctx, cls = 'section white') => `<section class="${cls}" id="more-work" aria-labelledby="more-title"><div class="wrap">
  <div class="section-heading"><span class="micro">${esc(home.more.label)}</span><div><h2 id="more-title">${esc(moreHeading)}</h2><p>${esc(moreNote)}</p></div></div>
  ${PROJECT_GROUPS.map(([g, names]) => `<div class="pj-group"><p class="pj-group-label">${esc(g)}</p><div class="pj-grid" style="--n:${names.length}">${names.map((n) => pjCard(n, ctx, names.length === 2)).join('\n')}</div></div>`).join('\n  ')}
</div></section>`;

const docPanel = (title, note, list, ctx, wide = false) => `<section class="doc-panel${wide ? ' is-wide' : ''}" aria-label="${esc(title)}">
    <h3>${esc(title)}</h3>${note ? `<p>${esc(note)}</p>` : ''}
    <ul class="doc-list">${list.map((d) => `<li><a class="doc-link" href="${esc(url(d.href, ctx))}"${ext(d.href)}><span class="doc-icon" aria-hidden="true">${DOC_SVG}</span><span class="doc-text">${esc(d.text)}</span></a></li>`).join('')}</ul>
  </section>`;
// Panel notes quote README's page table (/interview/<project>/, /screens/).
const docsSection = (ctx, cls = 'section') => `<section class="${cls}" id="docs" aria-labelledby="docs-title"><div class="wrap">
  <div class="section-heading"><span class="micro">문서</span><div><h2 id="docs-title">기획 문서 · 면접 노트 · 화면 모음</h2></div></div>
  <div class="docs-grid">
    <div class="docs-col">${docPanel('기획 문서', '', DOCS.plan, ctx)}${docPanel('화면 모음', '프로젝트별 화면·자료 전체 모음', DOCS.screens, ctx)}</div>
    ${docPanel('면접 노트', '프로젝트별 1분 소개 · 3분 설명 · 예상 질문과 답변', DOCS.interview, ctx, true)}
  </div>
</div></section>`;

const kpi = (k, ctx, cls) => `<div class="${cls}"><b>${esc(k.value)}</b><span>${esc(k.label)}</span><a href="${esc(url(k.href, ctx))}">${esc(k.who)}</a></div>`;
const sectionHead = (sec, id, ctx, withNote = true) => `<div class="section-heading"><span class="micro">${esc(sec.label)}</span><div><h2 id="${id}">${inline(sec.heading, ctx)}</h2>${withNote && sec.note ? `<p>${inline(sec.note, ctx)}</p>` : ''}</div></div>`;
const waysInsight = (ctx) => home.ways.items.map((w) => `<article class="insight"><h3><span class="micro">${esc(w.num)}</span> ${esc(w.title)}</h3><p>${inline(w.text, ctx)}</p><p class="caption">근거: ${inline(w.proof, ctx)}</p></article>`).join('');
const heroTop = (ctx) => `<div class="hero-top"><span class="label">${esc(h.label)}</span>${heroTitle}<p class="lead">${inline(h.lead, ctx)}</p></div>`;
const heroBottom = (ctx) => `<div class="hero-bottom">${facts(ctx)}<div class="actions">${buttons(h.actions, ctx)}</div></div>`;

// ---------- Draft bodies ----------
const waysPlain = (ctx) => `<section class="section white" id="ways" aria-labelledby="ways-title"><div class="wrap">
  ${sectionHead(home.ways, 'ways-title', ctx)}
  <div class="body-col goals">${waysInsight(ctx)}</div>
</div></section>`;
const casesGrid = (ctx) => `<section class="section" id="work" aria-labelledby="work-title"><div class="wrap">
  ${sectionHead(home.featured, 'work-title', ctx)}
  <div class="dz-cards">${home.featured.cards.map((c) => card(c, ctx)).join('\n')}</div>
</div></section>`;

const BODIES = {
  // A · 제품 화면형: current frame, product photo on the right of the first screen, 3 cases in one row.
  a: (ctx) => `<section class="split-hero"><div class="wrap split-grid">
  ${heroTop(ctx)}
  ${shotPair(ctx)}
  ${heroBottom(ctx)}
</div></section>
${waysPlain(ctx)}
${casesGrid(ctx)}
${moreSection(ctx)}
${docsSection(ctx)}`,

  // B · 문서형: large type, photo plates under the intro, cases and the rest as numbered rows.
  b: (ctx) => `<section class="b-hero"><div class="wrap">
  <span class="label">${esc(h.label)}</span>
  ${heroTitle}
  <div class="b-intro">
    <p class="lead">${inline(h.lead, ctx)}</p>
    <div>${facts(ctx, 'b-facts')}<div class="actions">${buttons(h.actions, ctx)}</div></div>
  </div>
  <figure class="b-plates">
    <div class="plate plate-desk"><img src="${url(MJ.desk, ctx)}" alt="${esc(MJ.deskAlt)}" width="2880" height="2000"></div>
    <div class="plate plate-mob"><img src="${url(MJ.mob, ctx)}" alt="${esc(MJ.mobAlt)}" width="780" height="1688"></div>
    <figcaption>${mjCaption(ctx)}</figcaption>
  </figure>
</div></section>
<section class="section white" id="ways" aria-labelledby="ways-title"><div class="wrap">
  ${sectionHead(home.ways, 'ways-title', ctx)}
  <div class="b-ways">${home.ways.items.map((w) => `<article class="b-way"><span class="n">${esc(w.num)}</span><h3>${esc(w.title)}</h3><div><p>${inline(w.text, ctx)}</p><p class="caption">근거: ${inline(w.proof, ctx)}</p></div></article>`).join('')}</div>
</div></section>
<section class="section" id="work" aria-labelledby="work-title"><div class="wrap">
  ${sectionHead(home.featured, 'work-title', ctx)}
  <div class="b-cases">${home.featured.cards.map((c, i) => `<article class="b-case" data-accent-card="${esc(c.accent)}">
    <div class="b-case-text">
      <span class="b-num">${String(i + 1).padStart(2, '0')}</span>
      <span class="label">${esc(c.label)}</span>
      <h3>${icon(c.icon, ctx)}${esc(c.name)}</h3>
      <p class="b-line">${inline(c.line, ctx)}</p>
      ${meta(c, ctx, 'b-meta')}
      <div class="actions">${buttons(c.links, ctx)}</div>
    </div>
    ${media(c, ctx)}
  </article>`).join('\n')}</div>
</div></section>
${moreSection(ctx)}
${docsSection(ctx)}`,

  // C · 대시보드형: dark hero panel, number tiles, bento tiles for cases, ways and the rest.
  c: (ctx) => `<section class="c-hero"><div class="wrap">
  <div class="c-panel split-grid">
    ${heroTop(ctx)}
    ${shotPair(ctx)}
    ${heroBottom(ctx)}
  </div>
  <div class="c-kpis">${[KPIS[0], KPIS[1], KPI_617, KPIS[2], KPIS[3]].map((k) => kpi(k, ctx, 'c-kpi')).join('')}</div>
</div></section>
<section class="section c-sec" id="ways" aria-labelledby="ways-title"><div class="wrap">
  ${sectionHead(home.ways, 'ways-title', ctx)}
  <div class="c-ways">${home.ways.items.map((w) => `<article class="c-way"><span class="n">${esc(w.num)}</span><h3>${esc(w.title)}</h3><p>${inline(w.text, ctx)}</p><p class="caption">근거: ${inline(w.proof, ctx)}</p></article>`).join('')}</div>
</div></section>
<section class="section c-sec" id="work" aria-labelledby="work-title"><div class="wrap">
  ${sectionHead(home.featured, 'work-title', ctx)}
  <div class="c-bento">${home.featured.cards.map((c, i) => card(c, ctx, i === 0 ? ' c-big' : ' c-wide')).join('\n')}</div>
</div></section>
${moreSection(ctx, 'section c-sec')}
${docsSection(ctx, 'section c-sec')}`,

  // R · 추천안: A + a light number strip under the first screen (from C). Same section order as now.
  r: (ctx) => `<section class="split-hero"><div class="wrap">
  <div class="split-grid">
    ${heroTop(ctx)}
    ${shotPair(ctx)}
    ${heroBottom(ctx)}
  </div>
  <div class="kpi-strip" aria-label="사례별 결과">${KPIS.map((k) => kpi(k, ctx, 'kpi')).join('')}</div>
</div></section>
${waysPlain(ctx)}
${casesGrid(ctx)}
${moreSection(ctx)}
${docsSection(ctx)}`,
};

const DRAFTS = [
  { id: 'a', name: '시안 A', title: '제품 화면형' },
  { id: 'b', name: '시안 B', title: '문서형' },
  { id: 'c', name: '시안 C', title: '대시보드형' },
  { id: 'r', name: '추천안', title: 'A + 결과 숫자 띠' },
];

function draftNav(current, rootToDesigns) {
  const items = [{ id: '', label: '비교·추천 이유' }, ...DRAFTS.map((d) => ({ id: d.id, label: `${d.name} ${d.title}` }))];
  return `<nav class="draft-nav" aria-label="시안 이동">${items.map((it) => `<a href="${rootToDesigns}${it.id ? `${it.id}/` : ''}"${it.id === current ? ' aria-current="page"' : ''}>${esc(it.label)}</a>`).join('')}</nav>`;
}

function page({ ctx, title, bodyClass, accent, topBar, main }) {
  const nav = site.nav.filter((n) => !n.hidden).map((n) => `<a href="${esc(n.key === 'builds' ? (bodyClass.includes('dz-compare') ? url('index.html#work', ctx) : '#work') : url(n.href, ctx))}">${esc(n.text)}</a>`).join('');
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="tools/site/home-designs.mjs">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)}</title>
<meta name="theme-color" content="${esc(home.meta.themeColor)}">
<link rel="icon" href="${ctx.root}assets/favicon.svg">
<link rel="stylesheet" href="${ctx.root}assets/fonts/pretendard/pretendard.css">
<link rel="stylesheet" href="${ctx.root}assets/common.css">
<link rel="stylesheet" href="${ctx.root}preview/preview.css">
<link rel="stylesheet" href="${ctx.root}${OUT}/designs.css">
<script>if (self !== top) document.documentElement.classList.add('in-frame');</script>
</head>
<body data-accent="${esc(accent)}" class="dz ${bodyClass}">
<a class="skip" href="#main">본문으로 이동</a>
${topBar}
<header class="header"><div class="wrap header-inner">
  <a class="brand" href="${ctx.root}"><span class="brand-mark">${esc(site.mark)}</span>${esc(site.name)}<small>${esc(site.tagline)}</small></a>
  <nav class="nav" aria-label="주 메뉴">${nav}</nav>
</div></header>
<main id="main">
${main}
</main>
<footer class="footer"><div class="wrap"><span>${esc(site.footer.left.replace('{updated}', home.updated))}</span><span><a href="https://github.com/jaydensong0401" rel="noopener noreferrer" target="_blank">GitHub ↗</a></span></div></footer>
</body>
</html>
`;
}

// ---------- Comparison page ----------
// Measured with Playwright (Pretendard loaded, preview bar hidden): PC 1440×900, mobile 390×844.
// Re-measure after layout changes and update these numbers (docs/plan.md 대화 24).
const MEASURE = {
  now: { pcImg: 1303, moImg: 1733, pcH: 3971, moH: 5459, num: '사례 카드 안 · 1,302px', orphan: '있음 (2열에 3장)' },
  a: { pcImg: 177, moImg: 494, pcH: 3795, moH: 6536, num: '사례 카드 안 · 1,282px', orphan: '없음' },
  b: { pcImg: 629, moImg: 749, pcH: 5361, moH: 7061, num: '사례 행 안 · 2,111px', orphan: '없음 (한 줄에 1건)' },
  c: { pcImg: 241, moImg: 494, pcH: 4028, moH: 7029, num: '첫 화면 안 · 687px', orphan: '없음' },
  r: { pcImg: 177, moImg: 494, pcH: 3988, moH: 6835, num: '첫 화면 안 · 664px', orphan: '없음' },
};
// Before the "그 외" thumbnails and documents area were added (12-03, 대화 24 → 25).
const BEFORE_MORE = { a: { pcH: 2835, moH: 5655 }, b: { pcH: 4513, moH: 5790 }, c: { pcH: 3146, moH: 6300 }, r: { pcH: 3028, moH: 5954 } };
const px = (n) => `${n.toLocaleString('en-US')}px`;
const vsNow = (key, k) => {
  const d = Math.round((MEASURE[key][k] / MEASURE.now[k] - 1) * 100);
  return d === 0 ? '지금과 비슷' : `지금보다 ${Math.abs(d)}% ${d > 0 ? '김' : '짧음'}`;
};

const M = MEASURE;
const DETAIL = {
  a: {
    idea: '지금 틀(배경·헤더·글씨 규격)은 그대로 두고, 첫 화면 오른쪽에 MJ Dashboard PC·모바일 화면을 놓습니다. 사례 3개는 한 줄에 같은 높이로 놓습니다.',
    good: ['첫 화면에 실제 서비스 화면이 보임', '홈 전용 스타일만 바뀌어 다른 페이지 영향 없음', '사례 카드 3장이 한 줄로 정리되어 빈칸이 없음'],
    bad: [`결과 숫자는 여전히 사례 카드 안(PC ${M.a.num.split(' · ')[1]})에서만 보임`, '카드 폭이 384px로 좁아져 사례 사진 속 글자는 읽기 어려움', `모바일은 ${vsNow('a', 'moH')} (${px(M.now.moH)} → ${px(M.a.moH)})`],
  },
  b: {
    idea: '보고서처럼 큰 제목과 굵은 줄로 구획합니다. 소개 아래에 MJ Dashboard 화면을 넓게 놓고, 사례와 그 외 프로젝트는 번호가 붙은 행으로 읽게 합니다.',
    good: ['사례마다 사진이 크고 역할·결과 표가 잘 읽힘', '그 외 프로젝트와 문서가 표처럼 정리되어 찾기 쉬움'],
    bad: [`PC·모바일 모두 가장 김 (PC ${px(M.b.pcH)}, ${vsNow('b', 'pcH')})`, `사진은 PC 첫 화면 아래쪽(${px(M.b.pcImg)}부터)에 일부만 보임`, '제목 크기(최대 64px)가 사례 페이지 규격(34~46px)보다 큼'],
  },
  c: {
    idea: '어두운 첫 화면 패널에 MJ Dashboard 화면을 넣고, 결과 숫자 5개를 타일로 바로 아래 둡니다. 사례·일하는 방식·그 외도 모두 타일로 묶습니다.',
    good: ['결과 숫자 5개가 첫 화면 바로 아래에 보임', '"업무 도구를 만드는 사람"이라는 인상이 가장 강함'],
    bad: ['어두운 첫 화면이 밝은 사례 페이지들과 달라 공통 틀 결정(11-30)과 어긋남', 'Wiki-ChatBot 숫자가 5개 중 3개로 한 사례에 치우침', '타일 크기가 달라 사례 간 비중이 달라 보임'],
  },
  r: {
    idea: '시안 A를 바탕으로, 첫 화면 아래에 결과 숫자 띠(사례별 대표 숫자 4개)를 밝은 색으로 넣었습니다. 섹션 순서와 글은 지금과 같습니다.',
    good: ['첫 화면에서 누구인지·실제 화면·결과 숫자를 함께 봄', `PC 길이는 ${vsNow('r', 'pcH')} (${px(M.r.pcH)})`, '숫자는 모두 지금 홈에 이미 있는 문장에서 가져옴(생성 시 자동 확인)'],
    bad: [`모바일은 ${vsNow('r', 'moH')} (${px(M.now.moH)} → ${px(M.r.moH)}), 숫자 띠는 모바일 두 번째 화면(996px)에서 보임`, '첫 화면 사진이 이전 양식 페이지(MJ Dashboard)로 연결됨 → 아래 "남는 문제" 참고'],
  },
};

function comparePage() {
  const ctx = { root: '../../', missing: [] };
  const fmt = (n) => (n ? `${n.toLocaleString('en-US')}px` : '측정 전');
  const screens = (n, vh) => (n ? ` <small>(${(n / vh).toFixed(1)}화면)</small>` : '');
  const row = (key, label) => {
    const m = MEASURE[key];
    return `<tr><th scope="row">${label}</th><td data-label="첫 사진 위치 PC">${fmt(m.pcImg)}${m.pcImg >= 900 ? ' <small>첫 화면 밖</small>' : m.pcImg ? ' <small>첫 화면 안</small>' : ''}</td><td data-label="첫 사진 위치 모바일">${fmt(m.moImg)}${m.moImg >= 844 ? ' <small>첫 화면 밖</small>' : m.moImg ? ' <small>첫 화면 안</small>' : ''}</td><td data-label="페이지 길이 PC">${fmt(m.pcH)}${screens(m.pcH, 900)}</td><td data-label="페이지 길이 모바일">${fmt(m.moH)}${screens(m.moH, 844)}</td><td data-label="결과 숫자 PC">${esc(m.num)}</td><td data-label="사례 줄 빈칸">${esc(m.orphan)}</td></tr>`;
  };
  const cardsHtml = DRAFTS.map((d) => {
    const x = DETAIL[d.id];
    return `<article class="cmp-card${d.id === 'r' ? ' is-pick' : ''}">
  <div class="cmp-thumbs">
    <a class="cmp-frame pc" href="${d.id}/" tabindex="-1" aria-hidden="true"><iframe src="${d.id}/" title="${esc(d.name)} PC 미리보기" loading="lazy" tabindex="-1" scrolling="no"></iframe></a>
    <a class="cmp-frame mo" href="${d.id}/" tabindex="-1" aria-hidden="true"><iframe src="${d.id}/" title="${esc(d.name)} 모바일 미리보기" loading="lazy" tabindex="-1" scrolling="no"></iframe></a>
  </div>
  <div class="cmp-body">
    <span class="label">${esc(d.name)}${d.id === 'r' ? ' · 추천' : ''}</span>
    <h3>${esc(d.title)}</h3>
    <p>${esc(x.idea)}</p>
    <div class="cmp-pros"><div><b>좋은 점</b><ul>${x.good.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></div><div><b>아쉬운 점</b><ul>${x.bad.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></div></div>
    <div class="actions"><a class="button${d.id === 'r' ? ' primary' : ''}" href="${d.id}/">${esc(d.name)} 전체 보기 →</a></div>
  </div>
</article>`;
  }).join('\n');

  const main = `<section class="cmp-intro"><div class="wrap">
  <span class="label">메인 디자인 시안 · 2026-12-03</span>
  <h1>메인 페이지 시안 3개와 <em>추천안 1개</em></h1>
  <p class="lead">첫 화면 사진은 요청대로 MJ Dashboard 공개 샘플 화면(PC·모바일, 가상 데이터)을 썼습니다. 네 안 모두 글은 지금 메인(content/home.json)과 같고, 바뀐 것은 배치와 모양입니다. 사례 카드의 사진은 각 사례의 실제 화면을 그대로 둡니다. 다른 서비스의 화면을 넣으면 사례를 잘못 보여 주기 때문입니다. 네 안 모두 '그 외 프로젝트'는 썸네일 카드(서비스·운영 3 · 게임 2)로, 기획 문서·면접 노트·화면 모음은 '문서' 영역으로 따로 모았습니다.</p>
</div></section>
<section class="section white" aria-labelledby="why-title"><div class="wrap">
  <div class="section-heading"><span class="micro">지금 메인</span><div><h2 id="why-title">측정으로 본 지금 메인의 문제</h2><p>PC 1440×900, 모바일 390×844 화면에서 자동으로 쟀습니다.</p></div></div>
  <div class="body-col cmp-facts">
    <div><b>첫 화면에 서비스 화면이 없음</b><span>첫 사진이 PC ${MEASURE.now.pcImg.toLocaleString('en-US')}px(${(MEASURE.now.pcImg / 900).toFixed(1)}화면), 모바일 ${MEASURE.now.moImg.toLocaleString('en-US')}px(${(MEASURE.now.moImg / 844).toFixed(1)}화면) 아래에서 처음 나옵니다. 첫 화면은 글뿐이고 PC에서는 오른쪽 절반이 비어 있습니다.</span></div>
    <div><b>사례 줄에 빈칸</b><span>사례 3장을 2열에 놓아 마지막 차곡 카드 옆이 비고, 첫 줄 두 카드는 965px로 늘어나 Wiki-ChatBot 카드 안에 빈 공간이 생깁니다.</span></div>
    <div><b>사례 사진의 인상이 제각각</b><span>어두운 화면(Wiki-ChatBot), 글자가 읽히지 않는 전체 화면(Mailwork), 일러스트 표지(차곡)가 섞여 있습니다. 시안에서는 같은 16:10 틀에 넣고 읽히는 부분을 잘라 보여 줍니다.</span></div>
    <div><b>유지할 것</b><span>13px 미만 글씨 0, 대비 4.5:1 미만 0, 외부 글꼴 요청 0. 네 안 모두 이 세 가지를 그대로 지킵니다.</span></div>
  </div>
</div></section>
<section class="section" aria-labelledby="cmp-title"><div class="wrap">
  <div class="section-heading"><span class="micro">시안</span><div><h2 id="cmp-title">시안 3개 + 추천안</h2><p>왼쪽은 PC 첫 화면, 오른쪽은 모바일 첫 화면입니다. 눌러서 전체를 볼 수 있습니다.</p></div></div>
  <div class="cmp-list">${cardsHtml}</div>
</div></section>
<section class="section white" aria-labelledby="num-title"><div class="wrap">
  <div class="section-heading"><span class="micro">측정</span><div><h2 id="num-title">숫자로 비교</h2><p>같은 조건(Pretendard 적용, 상단 시안 막대 제외)에서 쟀습니다. 네 안 모두 13px 미만 글씨 0, 대비 미달 0, 모바일 가로 스크롤 없음, 외부 요청 0입니다. 모바일은 첫 화면 사진과 '그 외' 썸네일·문서 영역이 더해져 네 안 모두 지금보다 깁니다. 썸네일·문서 영역을 넣기 전과 비교하면 추천안은 PC ${px(BEFORE_MORE.r.pcH)} → ${px(M.r.pcH)}, 모바일 ${px(BEFORE_MORE.r.moH)} → ${px(M.r.moH)}입니다.</p></div></div>
  <div class="cmp-table-wrap"><table class="data-table cmp-table"><thead><tr><th scope="col">안</th><th scope="col">첫 사진 위치 PC</th><th scope="col">첫 사진 위치 모바일</th><th scope="col">페이지 길이 PC</th><th scope="col">페이지 길이 모바일</th><th scope="col">결과 숫자 PC</th><th scope="col">사례 줄 빈칸</th></tr></thead><tbody>
  ${row('now', '지금 메인')}${row('a', '시안 A 제품 화면형')}${row('b', '시안 B 문서형')}${row('c', '시안 C 대시보드형')}${row('r', '추천안')}
  </tbody></table></div>
</div></section>
<section class="section" aria-labelledby="pick-title"><div class="wrap">
  <div class="section-heading"><span class="micro">추천</span><div><h2 id="pick-title">추천안을 고른 이유</h2></div></div>
  <div class="body-col cmp-facts">
    <div><b>1. 공통 틀 결정과 맞음</b><span>11-30에 "공통 틀은 하나, 사례별 차이는 강조색 하나"로 정했습니다. 추천안과 A는 배경·헤더·글씨 규격이 사례 페이지와 같습니다. C의 어두운 첫 화면과 B의 64px 제목은 메인만 다른 사이트처럼 보이게 합니다.</span></div>
    <div><b>2. 30초 안에 전할 것</b><span>01-home 시안의 목표는 누구인지 · 어떻게 일하는지 · 무엇을 만들어 운영했는지 · 연락처입니다. 추천안은 PC 첫 화면(900px) 안에 소개, 실제 화면, 결과 숫자 띠(664~800px)가 함께 들어옵니다. 같은 구조인 A는 결과 숫자가 사례 카드(1,282px)에 가서야 보입니다.</span></div>
    <div><b>3. 숫자를 사례별로 고르게</b><span>C는 숫자 5개 중 3개가 Wiki-ChatBot입니다. 추천안은 Wiki-ChatBot 2개(검증·사용 인원), Mailwork 1개, 차곡 1개로 나눴습니다. 모두 지금 홈에 이미 있는 문장이고, 문장이 바뀌면 생성이 멈춥니다.</span></div>
    <div><b>4. 바꾸는 범위가 작음</b><span>홈 전용 스타일과 홈 생성 코드(assets/render/home-page.mjs)만 바꾸면 됩니다. 사례 페이지와 공통 헤더는 그대로입니다.</span></div>
  </div>
</div></section>
<section class="section white" aria-labelledby="risk-title"><div class="wrap">
  <div class="section-heading"><span class="micro">남는 문제</span><div><h2 id="risk-title">MJ Dashboard 사진을 첫 화면에 쓸 때</h2></div></div>
  <div class="body-col cmp-facts">
    <div><b>사진은 이전 양식 페이지로 연결됨</b><span>MJ Dashboard는 지금 '그 외'에 있는 이전 양식 사례입니다. 14번 점검에서 13px 미만 글씨가 179/296개였습니다. 첫 화면 사진을 보고 들어간 사람이 가장 오래된 양식을 먼저 보게 됩니다.</span></div>
    <div><b>대표 사례 3개와 첫 화면 사진이 다름</b><span>첫 화면 사진은 MJ Dashboard인데 바로 아래 사례는 Wiki-ChatBot·Mailwork·차곡입니다. 사진 설명에 서비스 이름과 '가상 데이터'를 적어 혼동을 줄였습니다.</span></div>
    <div><b>면접 노트가 더 잘 보이게 됨</b><span>문서 영역에 면접 노트 8개 링크가 한곳에 모입니다. 11-30 검토(portfolio-review.md 3-7)는 답변 초안·"역할 확정 필요" 같은 문구가 있는 면접 노트 공개를 감점 위험으로 보고 비공개를 권했고, 결정 B2는 아직 미정입니다. B2를 정하기 전에는 이 영역에서 면접 노트를 빼고 기획 문서·화면 모음만 두는 방법도 있습니다.</span></div>
    <div><b>제안</b><span>추천안을 실제 메인에 적용한다면 MJ Dashboard를 공통 양식으로 옮기는 작업(시안 D 있음)을 다음 순서로 당기는 것을 권합니다. 옮기기 전에는 사진 링크를 그대로 두되 사진 설명에 '이전 양식'을 표시하는 방법도 있습니다.</span></div>
  </div>
</div></section>`;
  const topBar = `<div class="preview-bar"><div class="wrap"><span><b>메인 디자인 시안</b> · 비교</span>${draftNav('', '')}</div></div>`;
  // Scale each 1440px / 390px iframe down to its thumbnail box.
  const script = `<script>
(() => {
  const fit = () => document.querySelectorAll('.cmp-frame').forEach((f) => {
    const w = f.classList.contains('mo') ? 390 : 1440;
    f.style.setProperty('--s', (f.clientWidth / w).toFixed(4));
  });
  fit();
  addEventListener('resize', fit);
})();
</script>`;
  return page({ ctx, title: '메인 디자인 시안 비교 | Jayden Song', bodyClass: 'dz-compare', accent: 'home', topBar, main: main + script });
}

// ---------- Write ----------
await mkdir(join(ROOT, OUT), { recursive: true });
for (const d of DRAFTS) {
  const ctx = { root: '../../../', missing: [] };
  const topBar = `<div class="preview-bar"><div class="wrap"><span><b>메인 디자인 시안</b> · ${esc(d.name)} ${esc(d.title)}</span>${draftNav(d.id, '../')}</div></div>`;
  const html = page({ ctx, title: `${d.name} ${d.title} | 메인 디자인 시안`, bodyClass: `dz-${d.id}`, accent: 'home', topBar, main: BODIES[d.id](ctx) });
  await mkdir(join(ROOT, OUT, d.id), { recursive: true });
  await writeFile(join(ROOT, OUT, d.id, 'index.html'), html, 'utf8');
  console.log(`wrote ${OUT}/${d.id}/index.html`);
}
await writeFile(join(ROOT, OUT, 'index.html'), comparePage(), 'utf8');
console.log(`wrote ${OUT}/index.html`);
