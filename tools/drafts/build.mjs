// Design drafts (2026-12-02): 시안 A·B·C + 추천안, each with a home page and the Wiki-ChatBot case page.
//   node tools/drafts/build.mjs            → preview/drafts/ (uses the site's assets in place)
//   node tools/drafts/build.mjs --bundle <dir>  → one page holding the comparison and all 8 draft pages (#a-home … #r-wiki),
//                                                for viewers that cannot move between files; assets are copied separately
// Text comes only from existing pages: content/pages/wiki-chatbot.json, content/home.json (지금 시안)
// and tools/drafts/legacy-wiki.json (공통 틀 적용 전 페이지, 122b6c5). No new claims are written here;
// the only new words are section labels and the draft notes.
import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJSON = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'));
const W = await readJSON('content/pages/wiki-chatbot.json');
const H = await readJSON('content/home.json');
const L = await readJSON('tools/drafts/legacy-wiki.json');
const LIVE = 'https://jaydensong0401.github.io/';
const UPDATED = '2026.12.02';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const t = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>'); // *강조*
const plain = (s) => String(s ?? '').replace(/\*/g, '');
const br = (lines) => (Array.isArray(lines) ? lines.map(t).join('<br>') : t(lines));
const ext = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '');
const sec = (type) => W.sections.find((s) => s.type === type);

export const VARIANTS = [
  { key: 'a', name: 'A안', title: '예전 구성 복원', short: '공통 틀 이전 페이지의 구성·화면 비중을 되살리고, 새로 생긴 요약·역할·결과·내 말을 끼워 넣었습니다.' },
  { key: 'b', name: 'B안', title: '지금 틀 + 빠진 내용 복원', short: '지금 공통 틀의 모양은 그대로 두고, 빠졌던 내용만 기존 부품(표·문제 카드·접기)으로 다시 넣었습니다.' },
  { key: 'c', name: 'C안', title: '1분 요약 + 깊이 읽기', short: '첫 화면에서 1분 안에 문제·기준·결정·결과를 보고, 아래 장(章)에서 옛 설명 전체를 읽는 2단 구성입니다.' },
  { key: 'r', name: '추천안', title: '지금 틀 + 예전의 화면 비중과 깊이', short: '지금 틀의 순서와 규격은 지키고, 예전의 큰 화면·설계 설명·산출물과 C안의 요약 줄을 합쳤습니다.' },
];

// ---------- page shell ----------
function page({ v, kind, root, css, title, body, accent }) {
  const home = kind === 'home' ? 'index.html' : '../index.html';
  const wiki = kind === 'home' ? 'wiki-chatbot/index.html' : 'index.html';
  const compare = kind === 'home' ? '../index.html' : '../../index.html';
  const bar = `<div class="draft-bar"><div class="wrap">
  <p><b>${esc(v.name)} · ${esc(v.title)}</b><span>${esc(v.short)}</span></p>
  <nav aria-label="시안 안에서 이동"><a href="${home}"${kind === 'home' ? ' aria-current="page"' : ''}>메인</a><a href="${wiki}"${kind === 'wiki' ? ' aria-current="page"' : ''}>Wiki-ChatBot</a><a href="${compare}">← 시안 비교</a></nav>
</div></div>`;
  const header = `<header class="header"><div class="wrap header-inner">
  <a class="brand" href="${home}"><span class="brand-mark">JS</span>Jayden Song<small>PORTFOLIO</small></a>
  <nav class="nav" aria-label="주 메뉴"><a href="${home}#work">AI로 만든 서비스</a><a href="${LIVE}work/"${ext(LIVE)}>업무 역량</a><a href="${LIVE}screens/"${ext(LIVE)}>화면 모음</a><a href="${LIVE}work/#contact"${ext(LIVE)}>연락처</a></nav>
</div></header>`;
  const footer = `<footer class="footer"><div class="wrap"><span>© 2026 Jayden Song · 시안 ${UPDATED}</span><span>실제 화면이 아닌 경우 가상 예시 데이터입니다.</span></div></footer>`;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="generator" content="tools/drafts/build.mjs">
<title>${esc(title)}</title>
<link rel="icon" href="${root}assets/favicon.svg">
<link rel="stylesheet" href="${root}assets/fonts/pretendard/pretendard.css">
<link rel="stylesheet" href="${root}assets/common.css">
<link rel="stylesheet" href="${css}">
</head>
<body data-accent="${accent}" class="draft-${v.key} page-${kind}">
<a class="skip" href="#main">본문으로 이동</a>
${bar}
${header}
<main id="main">
${body}
</main>
${footer}
<script>
{ // 산출물 넘겨 보기: 이전·다음 버튼
  document.querySelectorAll('[data-deck]').forEach((deck) => {
    const track = deck.querySelector('.deck-track');
    const step = () => track.clientWidth * 0.8;
    deck.querySelector('[data-prev]').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    deck.querySelector('[data-next]').addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  });
}
</script>
</body>
</html>
`;
}

// ---------- shared parts ----------
const img = (root, src, alt, extra = '') => `<img src="${root}${esc(src)}" alt="${esc(alt)}"${extra}>`;
const facts = (list) => `<dl class="case-meta">${list.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${t(val)}</dd></div>`).join('')}</dl>`;
const ul = (items) => `<ul>${items.map((i) => `<li>${t(i)}</li>`).join('')}</ul>`;
const sumBoxes = () => `<div class="summary-boxes"><section class="sum-box"><h2>${esc(W.summary.didTitle)}</h2>${ul(W.summary.did)}</section><section class="sum-box"><h2>결과</h2>${ul(W.summary.results)}</section></div>`;
function head(num, label, heading, note, id) {
  const n = note ? `<p>${t(note)}</p>` : '';
  return `<div class="section-heading"><span class="micro">${num ? `${esc(num)} / ` : ''}${esc(label)}</span><div><h2${id ? ` id="${id}-title"` : ''}>${br(heading)}</h2>${n}</div></div>`;
}
const flow = (steps) => `<div class="flow" style="--steps:${steps.length}">${steps.map((s, i) => `<div class="flow-item"><span>${String(i + 1).padStart(2, '0')}</span><h3>${t(s.title)}</h3><p>${t(s.text)}</p></div>`).join('')}</div>`;
function table(columns, rows) {
  const h = columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('');
  const b = rows.map((r) => `<tr><th scope="row">${t(r[0])}</th>${r.slice(1).map((c, i) => `<td data-label="${esc(columns[i + 1])}">${t(c)}</td>`).join('')}</tr>`).join('');
  return `<div class="table-scroll"><table class="data-table"><thead><tr>${h}</tr></thead><tbody>${b}</tbody></table></div>`;
}
const caption = (s) => (s ? `<p class="caption">${t(s)}</p>` : '');
const fold = (summary, inner, open = false) => `<details class="fold"${open ? ' open' : ''}><summary>${t(summary)}</summary><div class="fold-body">${inner}</div></details>`;
const foldGrid = (grid) => `<div class="fold-grid">${grid.map(([a, b]) => `<div><b>${t(a)}</b>${t(b)}</div>`).join('')}</div>`;
const decisionFold = () => { const f = sec('decisions').folds[0]; return fold(f.summary, foldGrid(f.grid) + `<p>${t(f.after)}</p>`); };
const verifyFold = () => { const f = sec('results').folds[0]; return fold(f.summary, table(f.table.columns, f.table.rows) + `<p>${t(f.after)}</p>`); };

function problemCard(p, i, changeLabel) {
  const rows = [['상황', p.situation], ['원인', p.cause], ['내가 정한 기준', p.criteria], [changeLabel, p.change], ['결과', p.result]].filter(([, x]) => x);
  return `<article class="problem"><div class="problem-top"><span class="micro">문제 ${i + 1} · ${esc(p.when)}</span><h3>${t(p.title)}</h3></div><dl>${rows.map(([k, x]) => `<dt>${esc(k)}</dt><dd>${t(x)}</dd>`).join('')}</dl></article>`;
}
const incidents = () => { const s = sec('problems'); return s.items.map((p, i) => problemCard(p, i, s.changeLabel)).join(''); };
const incidentFold = () => { const f = sec('problems').folds[0]; return fold(f.summary, f.paragraphs.map((p) => `<p>${t(p)}</p>`).join('')); };

// Design problems (옛 페이지 '문제를 정의하고, 해결의 기준을 정한 과정')
const DP_PARTS = [['cause', '문제와 원인'], ['choice', '선택한 해결과 이유'], ['tradeoff', '감수한 점'], ['evidence', '확인한 근거'], ['next', '다음 확인']];
function designColumns() { // A안: 예전 3단 그대로
  return `<div class="dp-cols">${L.designProblems.items.map((d, i) => `<article class="dp-col"><span class="micro">문제 ${i + 1}</span><h3>${t(d.title)}</h3>${DP_PARTS.map(([k, label]) => `<h4>${label}</h4>${d[k].map((p) => `<p>${t(p)}</p>`).join('')}`).join('')}</article>`).join('')}</div><p class="caption">${t(L.designProblems.note)}</p>`;
}
function designCards({ parts = ['cause', 'choice', 'tradeoff', 'next'], first = true, foldRest = false } = {}) { // B·C안: 문제 카드 모양
  return L.designProblems.items.map((d, i) => {
    const pick = (k) => (first ? [d[k][0]] : d[k]);
    const rows = parts.map((k) => [DP_PARTS.find(([x]) => x === k)[1], pick(k)]);
    const rest = foldRest ? fold('근거와 다음 확인', ['evidence', 'next'].map((k) => `<p><b>${DP_PARTS.find(([x]) => x === k)[1]}</b> ${t(d[k][0])}</p>`).join('')) : '';
    return `<article class="problem design"><div class="problem-top"><span class="micro">설계 문제 ${i + 1}</span><h3>${t(d.title)}</h3></div><dl>${rows.map(([k, ps]) => `<dt>${k}</dt><dd>${ps.map(t).join('<br><br>')}</dd>`).join('')}</dl>${rest}</article>`;
  }).join('');
}
function designTiles() { // 추천안: 3단 카드, 감수한 점은 보이게, 근거·다음 확인은 접기
  return `<div class="dp-tiles">${L.designProblems.items.map((d, i) => `<article class="dp-tile"><span class="micro">설계 문제 ${i + 1}</span><h3>${t(d.title)}</h3><dl><dt>선택한 해결</dt><dd>${t(d.choice[0])}</dd><dt>감수한 점</dt><dd>${t(d.tradeoff[0])}</dd></dl>${fold('문제와 원인 · 근거 · 다음 확인', `<p><b>문제와 원인</b> ${t(d.cause[0])}</p><p><b>확인한 근거</b> ${t(d.evidence[0])}</p><p><b>다음 확인</b> ${t(d.next[0])}</p>`)}</article>`).join('')}</div>`;
}

const personas = () => `<div class="personas">${L.personas.map((p) => `<div class="insight"><h3>${t(p.title)}</h3><p>${t(p.text)}</p></div>`).join('')}</div>`;
const criteria = () => { const s = sec('criteria'); return `<div class="goals">${s.items.map((x) => `<div class="insight"><h3>${t(x.title)}</h3><p>${t(x.text)}</p></div>`).join('')}</div>`; };
const roleTable = () => { const s = sec('role'); return table(s.columns, s.rows) + caption(s.source); };
const decisionTable = () => { const s = sec('decisions'); return table(s.columns, s.rows) + caption(s.source); };
const bgParas = () => sec('background').paragraphs.map((p) => `<p>${t(p)}</p>`).join('');

function scopeSplit(root, reverse = false) {
  const s = L.scopeScreen;
  return `<div class="split${reverse ? ' reverse' : ''}"><figure class="image-frame">${img(root, s.image, s.imageAlt)}</figure><div class="split-text"><span class="label">${t(s.label)}</span><h3>${br(s.title)}</h3>${s.paragraphs.map((p) => `<p>${t(p)}</p>`).join('')}</div></div>`;
}
function chunking({ cardsClass = 'chunk-cards', foldCards = false } = {}) {
  const c = L.chunking;
  const pipe = `<ol class="pipe">${c.pipeline.map((p) => `<li><span>${t(p.tag)}</span><b>${t(p.title)}</b><small>${t(p.text)}</small></li>`).join('')}</ol>`;
  const cards = `<div class="${cardsClass}">${c.cards.map((k) => `<article><span class="micro">${t(k.tag)}</span><h4>${t(k.title)}</h4><p>${t(k.text)}</p><p class="why"><b>이유</b> ${t(k.why)}</p></article>`).join('')}</div>`;
  const cardBlock = foldCards ? fold('청킹 기준 4가지 펼쳐 보기 (ID · 1,200자 · 약 1,700자 · 출처)', cards + caption(c.source)) : cards + caption(c.source);
  return `<div class="chunking"><span class="label">${t(c.label)}</span><h3>${t(c.title)}</h3><p class="chunk-intro">${t(c.intro)}</p>${pipe}<div class="callout"><strong>${t(c.note.title)}</strong>${t(c.note.text)}</div>${cardBlock}</div>`;
}
function answerRows() {
  const a = L.answer;
  return `<div class="answer-rows">${a.items.map((x, i) => `<div class="answer-row"><span class="micro">${String(i + 1).padStart(2, '0')}</span><div><h4>${t(x.title)}</h4><p>${t(x.text)}</p></div><div class="answer-side"><b>${t(x.side)}</b><p>${t(x.sideText)}</p></div></div>`).join('')}</div><div class="callout"><strong>${t(a.callout.title)}</strong>${t(a.callout.text)}</div>`;
}
function scopeText() {
  const s = L.scopeScreen;
  return `<div class="prose scope-text"><span class="label">${t(s.label)}</span><h3>${br(s.title)}</h3>${s.paragraphs.map((p) => `<p>${t(p)}</p>`).join('')}</div>`;
}
const adminImg = () => sec('screens').images.find((g) => /admin/.test(g.src));
const figureWide = (root, g) => `<figure class="wide-figure"><div class="image-frame">${img(root, g.src, g.alt, ' loading="lazy"')}</div><p class="caption"><b>${t(g.title)}</b> — ${t(g.caption)}</p></figure>`;
const answerTable = () => table(['항목', '하는 일', '왜'], L.answer.items.map((x) => [x.title, x.text, x.sideText]));
function policySteps(root, { withImage = true } = {}) {
  const o = L.operations;
  const steps = `<ol class="steps">${o.steps.map((s) => `<li><b>${t(s.title)}</b><span>${t(s.text)}</span></li>`).join('')}</ol>`;
  const body = withImage
    ? `<div class="split steps-split"><figure class="image-frame sticky">${img(root, o.addImage, o.addImageAlt)}<figcaption class="caption">정책 추가 · 실제 서비스 원본 화면</figcaption></figure><div class="split-text">${steps}</div></div>`
    : steps;
  return `<div class="policy-add"><h3>${t(o.addTitle)}</h3><p class="lead-s">${t(o.addIntro)}</p>${body}<div class="callout"><strong>${t(o.note.title)}</strong>${t(o.note.text)}</div></div>`;
}
function reviewSplit(root) {
  const r = L.operations.review;
  return `<div class="split reverse"><figure class="image-frame">${img(root, r.image, r.imageAlt)}<figcaption class="caption">정책 검토·승인 · 실제 서비스 원본 화면</figcaption></figure><div class="split-text"><span class="label">${t(r.label)}</span><h3>${br(r.title)}</h3>${r.paragraphs.map((p) => `<p>${t(p)}</p>`).join('')}</div></div>`;
}
function gallery(root, images) {
  return `<div class="gallery">${images.map((g) => `<figure><div class="image-frame">${img(root, g.src, g.alt, ' loading="lazy"')}</div><p class="caption"><b>${t(g.title)}</b> — ${t(g.caption)}</p></figure>`).join('')}</div>`;
}
function deck(root, { open = true } = {}) {
  const d = L.deck;
  const inner = `<div class="deck" data-deck><div class="deck-head"><p class="caption">${t(d.note)}</p><div class="deck-buttons"><button type="button" class="button" data-prev aria-label="이전 장">←</button><button type="button" class="button" data-next aria-label="다음 장">→</button></div></div><div class="deck-track" tabindex="0" aria-label="${esc(d.title)}">${d.images.map((src, i) => `<figure>${img(root, src, `${d.title} ${i + 1} / 8 · 예시 데이터`)}<figcaption>${i + 1} / 8</figcaption></figure>`).join('')}</div></div>`;
  return open ? `<div class="deck-block"><h3>${t(d.title)} <small>${t(d.when)}</small></h3>${inner}</div>` : fold(`${d.title} · ${d.when}`, inner);
}
const stats = () => `<div class="stats">${sec('results').stats.map(([n, l]) => `<div class="stat"><strong>${t(n)}</strong><span>${t(l)}</span></div>`).join('')}</div>`;
const userQuote = () => { const q = sec('results').quote; return `<div class="callout"><strong>${t(q.label)}</strong>${t(q.text)}</div>`; };
const myQuotes = () => `<div class="quotes">${sec('retro').quotes.map((q) => `<blockquote class="quote"><p>${t(q.text)}</p><cite>${t(q.cite)}</cite></blockquote>`).join('')}</div>`;
const retroRows = () => `<div class="retro">${sec('retro').rows.map(([k, x]) => `<div><b>${t(k)}</b><p>${t(x)}</p></div>`).join('')}</div>`;
const scopeLists = () => `<div class="scope-grid">${[L.scope.now, L.scope.next].map((s) => `<div class="scope"><h3>${t(s.title)}</h3>${ul(s.items)}</div>`).join('')}</div>`;
const policyFlow = () => flow(sec('screens').flow);
function others(homeHref) {
  const list = W.others.map((o) => `<a class="case-chip" href="${LIVE}${o.href}"${ext(LIVE)}>${esc(o.text)}</a>`).join('');
  return `<section class="all-cases"><div class="wrap"><h2>다른 사례도 살펴보세요.</h2><div>${list}</div></div></section>`;
}
function caseNav(homeHref, toc) {
  return `<nav class="case-nav" aria-label="사례 안 이동"><div class="wrap"><span class="crumbs"><a href="${homeHref}">포트폴리오</a> / Wiki-ChatBot</span><span class="toc">${toc.map(([id, txt]) => `<a href="#${id}">${esc(txt)}</a>`).join('')}</span></div></nav>`;
}
function heroCopy(root, { title = W.summary.title, extra = false, actions = true } = {}) {
  const s = W.summary;
  const a = actions ? `<div class="actions">${s.actions.map((x) => `<a class="button${x.primary ? ' primary' : ''}" href="${x.href}">${esc(x.text)}</a>`).join('')}</div>` : '';
  return `<div class="source-brand">${img(root, W.brand.logo, W.brand.logoAlt)}<small>${esc(W.brand.note)}</small></div><span class="label">${esc(s.label)}</span><h1>${br(title)}</h1><p class="lead">${t(s.lead)}</p>${extra ? `<p class="lead">${t(L.heroExtra)}</p>` : ''}${a}`;
}
const heroImg = (root) => img(root, W.summary.hero.src, W.summary.hero.alt);
const section = (id, inner, cls = '') => `<section class="section${cls ? ' ' + cls : ''}" id="${id}" aria-labelledby="${id}-title"><div class="wrap">${inner}</div></section>`;

// ---------- Wiki-ChatBot pages ----------
function wikiA(root) {
  const hero = `<section class="a-hero"><div class="wrap">
<figure class="a-shot">${heroImg(root)}<figcaption><span>${esc(L.heroImage.caption)}</span><span>2026.12 캡처</span></figcaption></figure>
<div class="a-hero-grid"><div>${heroCopy(root, { actions: false })}</div><div><p class="lead">${t(L.heroExtra)}</p><div class="actions"><a class="button primary" href="#work">작업 방식 살펴보기 ↓</a><a class="button" href="#chunking">엑셀 청킹 설계</a><a class="button" href="#operations">내부 정책 추가 방법</a></div></div></div>
${facts(W.summary.facts)}
${personas()}
${sumBoxes()}
</div></section>`;
  const body = [
    hero,
    section('problem-solving', head('', 'PROBLEM · DECISION · EVIDENCE', L.designProblems.heading, null, 'problem-solving') + designColumns(), 'white'),
    section('role', head('', '내 역할 · 새로 추가', sec('role').heading, null, 'role') + roleTable()),
    section('work', head('01', '작업 방식', ['임직원의 질문에서 출발해,', '확인할 정책의 범위를 정합니다.'], '혜택 오퍼링·프리빌리지·기프트에 대한 문의를 차종·연식·기준일과 연결하고, 그 조건에 맞는 자료를 찾는 순서로 구성했습니다.', 'work') + flow(sec('background').flow) + scopeSplit(root) + `<div id="chunking">${chunking()}</div>`, 'white'),
    section('answer', head('02', L.answer.label, L.answer.title, L.answer.intro, 'answer') + answerRows()),
    section('operations', head('03', L.operations.label, L.operations.title, L.operations.intro, 'operations') + policyFlow() + policySteps(root) + reviewSplit(root), 'white'),
    section('decisions', head('', '내가 내린 결정 · 새로 추가', sec('decisions').heading, null, 'decisions') + decisionTable() + decisionFold() + fold('10월 19일 답변 검증에서 겪은 문제 3건 펼쳐 보기', `<div class="problems">${incidents()}</div>`)),
    section('results', head('04', L.scope.label, L.scope.title, null, 'results') + stats() + userQuote() + verifyFold() + scopeLists() + deck(root, { open: false }) + `<div class="a-retro">${myQuotes()}${retroRows()}</div>`, 'white'),
  ].join('\n');
  const closing = `<section class="a-closing"><div class="wrap"><div><span class="micro">PLAN · BUILD · VALIDATE</span><h2>업무를 이해하고, 쓸 수 있는 서비스로.</h2><p>서비스 기획 · 업무 자동화 · AI 프로토타입</p></div><a class="button" href="../index.html#work">프로젝트 둘러보기 →</a></div></section>`;
  return caseNav('../index.html', [['problem-solving', '문제 정의'], ['work', '작업 방식'], ['operations', '운영 방식'], ['results', '검증']]) + body + others() + closing;
}

function currentHero(root) {
  return `<section class="case-hero"><div class="wrap"><div class="case-hero-grid"><div>${heroCopy(root)}</div><figure class="hero-media">${heroImg(root)}</figure></div>${facts(W.summary.facts)}${sumBoxes()}</div></section>`;
}
function wikiB(root) {
  const bg = sec('background');
  const body = [
    currentHero(root),
    section('background', head('01', bg.label, bg.heading, null, 'background') + `<div class="body-col"><div class="prose">${bgParas()}</div>${personas()}${flow(bg.flow)}</div>`),
    section('criteria', head('02', sec('criteria').label, sec('criteria').heading, sec('criteria').note, 'criteria') + `<div class="body-col">${criteria()}</div>`, 'white'),
    section('role', head('03', sec('role').label, sec('role').heading, null, 'role') + `<div class="body-col">${roleTable()}</div>`),
    section('decisions', head('04', '내가 내린 결정', sec('decisions').heading, null, 'decisions') + `<div class="body-col">${decisionTable()}${decisionFold()}</div>`, 'white'),
    section('problems', head('05', '문제와 해결', sec('problems').heading, sec('problems').note, 'problems') + `<div class="body-col"><div class="problems">${incidents()}</div>${incidentFold()}<h3 class="sub-h">설계할 때 정한 문제 <span class="new-tag">복원</span></h3><div class="problems">${designCards({ parts: ['cause', 'choice', 'tradeoff', 'evidence', 'next'] })}</div></div>`),
    section('design', head('06', '설계', ['임직원의 질문에서 출발해,', '확인할 정책의 범위를 정합니다.'], null, 'design') + `<div class="body-col">${scopeText()}${chunking()}<h3 class="sub-h">${br(L.answer.title)}</h3>${answerTable()}</div>`, 'white'),
    section('screens', head('07', sec('screens').label, sec('screens').heading, sec('screens').note, 'screens') + `<div class="body-col">${gallery(root, sec('screens').images)}<h3 class="sub-h">${t(sec('screens').flowTitle)}</h3>${policyFlow()}${fold(sec('screens').folds[0].summary, `<ol>${L.operations.steps.map((s) => `<li><b>${t(s.title)}</b> ${t(s.text)}</li>`).join('')}</ol><p>${t(L.operations.note.text)}</p>`)}${deck(root, { open: false })}</div>`),
    section('results', head('08', '결과', sec('results').heading, null, 'results') + `<div class="body-col">${stats()}${userQuote()}${verifyFold()}${scopeLists()}</div>`, 'white'),
    section('retro', head('09', sec('retro').label, sec('retro').heading, null, 'retro') + `<div class="body-col">${myQuotes()}${retroRows()}</div>`),
  ].join('\n');
  return caseNav('../index.html', [['decisions', '결정'], ['problems', '문제와 해결'], ['design', '설계'], ['screens', '화면'], ['results', '결과']]) + body + others();
}

function wikiC(root) {
  const s = W.summary;
  const crit = sec('criteria').items;
  const dec = sec('decisions').rows;
  const top = `<section class="c-top"><div class="wrap">
<div class="c-top-head">${heroCopy(root, { actions: false })}</div>
<div class="c-summary"><figure class="image-frame">${heroImg(root)}</figure>
<ol class="c-steps">
<li><span class="micro">1 · 문제</span><b>${t(plain(sec('background').heading))}</b><p>${t(sec('background').paragraphs[0])}</p></li>
<li><span class="micro">2 · 내가 정한 기준</span><b>${crit.map((c) => esc(c.title)).join(' · ')}</b><p>${t(crit[1].text)}</p></li>
<li><span class="micro">3 · 내가 내린 결정</span><b>${t(dec[2][0])}</b><p>${t(dec[2][1])}</p></li>
<li><span class="micro">4 · 결과</span><div class="c-nums">${sec('results').stats.map(([n, l]) => `<div><strong>${t(n)}</strong><small>${t(l)}</small></div>`).join('')}</div></li>
</ol></div>
${facts(s.facts)}
<p class="c-more"><a class="link" href="#c1">깊이 읽기 ↓</a></p>
</div></section>`;
  const ch = [
    ['c1', '배경과 문제', `${bgParas()}${personas()}${flow(sec('background').flow)}`],
    ['c2', '판단 기준과 내 역할', `${criteria()}<h3 class="sub-h">${t(sec('role').heading)}</h3>${roleTable()}`],
    ['c3', '내가 내린 결정', `${decisionTable()}${decisionFold()}`],
    ['c4', '문제와 해결', `<h3 class="sub-h">운영 중 겪은 문제 · 10월 19일 검증</h3><div class="problems">${incidents()}</div>${incidentFold()}<h3 class="sub-h">설계할 때 정한 문제</h3><div class="problems">${designCards({ parts: ['cause', 'choice', 'tradeoff'], foldRest: true })}</div>`],
    ['c5', '설계', `${scopeSplit(root)}${chunking()}<h3 class="sub-h">${br(L.answer.title)}</h3>${answerRows()}`],
    ['c6', '운영과 화면', `${policyFlow()}${policySteps(root)}${reviewSplit(root)}${figureWide(root, adminImg())}`],
    ['c7', '산출물', deck(root)],
    ['c8', '결과와 회고', `${stats()}${userQuote()}${verifyFold()}${scopeLists()}${myQuotes()}${retroRows()}`],
  ];
  const toc = `<nav class="c-toc" aria-label="깊이 읽기 목차"><b>깊이 읽기</b><ol>${ch.map(([id, n]) => `<li><a href="#${id}">${esc(n)}</a></li>`).join('')}</ol></nav>`;
  const chapters = ch.map(([id, n, inner], i) => `<section class="c-chapter" id="${id}" aria-labelledby="${id}-title"><h2 id="${id}-title"><span>${i + 1}</span>${esc(n)}</h2>${inner}</section>`).join('');
  return caseNav('../index.html', [['c3', '결정'], ['c4', '문제와 해결'], ['c5', '설계'], ['c6', '화면'], ['c8', '결과']]) + top + `<div class="wrap c-layout">${toc}<div class="c-body">${chapters}</div></div>` + others();
}

function wikiR(root) {
  const s = W.summary;
  const bg = sec('background');
  const hero = `<section class="r-hero"><div class="wrap">
<div class="r-hero-grid"><div class="r-hero-copy">${heroCopy(root)}</div><figure class="r-shot">${heroImg(root)}<figcaption class="caption">${esc(L.heroImage.caption)}</figcaption></figure></div>
${facts(s.facts)}
<div class="r-strip">
<section><h2>문제</h2><p>${t(plain(bg.heading))}</p><p class="muted">${t(bg.paragraphs[2])}</p></section>
<section><h2>${esc(s.didTitle)}</h2>${ul(s.did)}</section>
<section><h2>결과</h2>${ul(s.results)}</section>
</div>
</div></section>`;
  const rhead = (num, label, heading, note, id) => head(num, label, heading, note, id);
  const body = [
    hero,
    section('background', rhead('01', bg.label, bg.heading, null, 'background') + `<div class="r-two"><div class="prose">${bgParas()}</div>${personas()}</div>${flow(bg.flow)}`),
    section('criteria', rhead('02', sec('criteria').label, sec('criteria').heading, sec('criteria').note, 'criteria') + criteria(), 'white'),
    section('role', rhead('03', sec('role').label, sec('role').heading, null, 'role') + roleTable()),
    section('decisions', rhead('04', '내가 내린 결정', sec('decisions').heading, null, 'decisions') + decisionTable() + decisionFold(), 'white'),
    section('problems', rhead('05', '문제와 해결', sec('problems').heading, sec('problems').note, 'problems') + `<div class="problems">${incidents()}</div>${incidentFold()}<h3 class="sub-h">설계할 때 정한 문제</h3>${designTiles()}`),
    section('design', rhead('06', '설계', ['임직원의 질문에서 출발해,', '확인할 정책의 범위를 정합니다.'], null, 'design') + scopeSplit(root) + chunking({ cardsClass: 'chunk-cards two', foldCards: true }) + fold('답변 구조 4가지 펼쳐 보기: ' + plain(L.answer.title.join(' ')), answerRows()), 'white'),
    section('screens', rhead('07', '운영과 화면', sec('screens').heading, sec('screens').note, 'screens') + policyFlow() + policySteps(root) + `<h3 class="sub-h">승인과 자료 관리 화면</h3>` + gallery(root, sec('screens').images.filter((g) => /review|admin/.test(g.src))) + deck(root)),
    section('results', rhead('08', '결과', sec('results').heading, null, 'results') + stats() + userQuote() + verifyFold() + fold('소개하는 범위와 더 확인할 내용 펼쳐 보기', scopeLists()), 'white'),
    section('retro', rhead('09', sec('retro').label, sec('retro').heading, null, 'retro') + myQuotes() + retroRows()),
  ].join('\n');
  return caseNav('../index.html', [['decisions', '결정'], ['problems', '문제와 해결'], ['design', '설계'], ['screens', '화면'], ['results', '결과']]) + body + others();
}

// ---------- home pages ----------
const homeCard = (k) => H.featured.cards.find((c) => c.name === k);
const moreItem = (k) => H.more.items.find((c) => c.name === k);
function projects(draftWiki) {
  const f = (name) => homeCard(name);
  return [
    { cat: 'ax', name: 'Wiki-ChatBot', img: f('Wiki-ChatBot').image, alt: f('Wiki-ChatBot').imageAlt, tag: '실제 서비스 원본 화면', icon: f('Wiki-ChatBot').icon, label: f('Wiki-ChatBot').label, line: f('Wiki-ChatBot').line, meta: f('Wiki-ChatBot').meta, links: [['사례 보기 →', draftWiki], ['화면 모음', LIVE + 'screens/']] },
    { cat: 'ax', name: 'Mailwork', img: f('Mailwork').image, alt: f('Mailwork').imageAlt, tag: '가상 데이터 · 실제 구현 화면', icon: f('Mailwork').icon, label: f('Mailwork').label, line: f('Mailwork').line, meta: f('Mailwork').meta, links: [['사례 보기 →', LIVE + 'mailwork/'], ['공개 데모 ↗', 'https://jaydensong0401.github.io/emailtask-dashboard/'], ['상세 AX 기획서 ↗', 'https://jaydensong0401.github.io/emailtask-dashboard/portfolio/']] },
    { cat: 'svc', name: '차곡 가계부', img: f('차곡 가계부').image, alt: f('차곡 가계부').imageAlt, tag: '가상 데이터 · 실제 구현 화면', icon: f('차곡 가계부').icon, label: f('차곡 가계부').label, line: f('차곡 가계부').line, meta: f('차곡 가계부').meta, links: [['사례 보기 →', LIVE + 'chagog/'], ['차곡 열기 ↗', 'https://chagog.site/']] },
    { cat: 'svc', name: '방문자 출입 관리', img: 'assets/visitor-dashboard.jpg', alt: '방문자 출입 관리 대시보드 (가상 데이터)', tag: '가상 데이터 · 실제 구현 화면', icon: moreItem('방문자 출입 관리').icon, label: '서비스 · 운영', line: moreItem('방문자 출입 관리').line, tags: 'QR 등록 · 사전 신청 · 승인 · 계정 관리', links: [['사례 보기 →', LIVE + 'visitor-system/'], ['화면 모음', LIVE + 'screens/']] },
    { cat: 'svc', name: 'MJ Dashboard', img: 'assets/home-desktop.jpg', alt: 'MJ Dashboard PC 홈 화면 (가상 데이터)', tag: '가상 데이터 · 실제 구현 화면', icon: moreItem('MJ Dashboard').icon, label: '서비스 · 개인 업무 공간', line: moreItem('MJ Dashboard').line, tags: 'PC·모바일 샘플 화면 · 원본과 복구', links: [['사례 보기 →', LIVE + 'mj-dashboard/'], ['화면 모음', LIVE + 'screens/']] },
    { cat: 'svc', name: 'GLGYM', img: 'assets/glgym/member-pc.jpg', alt: 'GLGYM 회원 수업 예약 PC 화면 (가상 데이터)', tag: '원본 UI · 가상 데이터 · PC', icon: moreItem('GLGYM').icon, label: '서비스 · 예약과 운영', line: moreItem('GLGYM').line, tags: 'PC·모바일 원본 UI · 가상 데이터 캡처', links: [['사례 보기 →', LIVE + 'glgym/'], ['화면 모음', LIVE + 'screens/']] },
    { cat: 'game', name: 'What the Hatch?!', img: 'assets/hatch-cover.png', alt: 'What the Hatch?! 대표 비주얼', tag: '게임 대표 비주얼', icon: moreItem('What the Hatch?!').icon, label: 'GAME · OpenAI Game Builders Seoul', line: moreItem('What the Hatch?!').line, links: [['사례 보기 →', LIVE + 'what-the-hatch/'], ['플레이 ↗', 'https://limitless-egg.pages.dev/']] },
    { cat: 'game', name: 'LAST TRACK : PROTOCOL', img: 'assets/last-track/cover.png', alt: 'LAST TRACK : PROTOCOL 대표 비주얼', tag: '게임 대표 비주얼', icon: moreItem('LAST TRACK : PROTOCOL').icon, label: 'GAME · OpenAI Game Builders Seoul', line: moreItem('LAST TRACK : PROTOCOL').line, links: [['기획 포트폴리오 전문 ↗', LIVE + 'last-track/full/'], ['사례 보기 →', LIVE + 'last-track/'], ['플레이 ↗', 'https://last-track-protocol.ehwlfk2.workers.dev/']] },
  ];
}
const CATS = {
  ax: { label: 'AX · AI 업무 도구', heading: '업무의 판단을 돕는 도구.', note: 'AI의 역할과 사람의 통제를 함께 설계합니다.' },
  svc: { label: '서비스 · 운영', heading: '일상과 운영을 잇는 서비스.', note: '회원과 관리자, 기록과 후속 행동을 연결합니다.' },
  game: { label: 'OpenAI Game Builders Seoul', heading: '직접 플레이하는 경험.', note: '참여작 2개 · 팀 프로젝트의 개인 역할과 제작 과정을 함께.' },
};
const linkOut = ([txt, href], primary) => `<a class="button${primary ? ' primary' : ''}" href="${esc(href)}"${ext(href)}>${esc(txt)}</a>`;
function projCard(root, p, { meta = true, size = '' } = {}) {
  const m = meta && p.meta ? `<dl class="home-card-meta">${p.meta.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${t(x)}</dd></div>`).join('')}</dl>` : '';
  const tags = p.tags ? `<p class="micro">${t(p.tags)}</p>` : '';
  return `<article class="home-card ${size}"><a class="home-card-media" href="${esc(p.links[0][1])}"${ext(p.links[0][1])}>${img(root, p.img, p.alt, ' loading="lazy"')}<span class="media-tag">${esc(p.tag)}</span></a><div class="home-card-body"><span class="micro">${t(p.label)}</span><h3>${img(root, p.icon, '')}${esc(p.name)}</h3><p class="home-card-line">${t(p.line)}</p>${m}${tags}<div class="actions">${p.links.map((l, i) => linkOut(l, i === 0)).join('')}</div></div></article>`;
}
function homeHeroCopy() {
  const h = H.hero;
  return `<span class="label">${esc(h.label)}</span><h1>${br(h.title)}</h1><p class="lead">${t(h.lead)}</p>${facts(h.facts)}<div class="actions">${h.actions.map((a, i) => linkOut([a.text, a.href === '#work' ? '#work' : LIVE + a.href], i === 0)).join('')}</div>`;
}
const heroIndex = (ps) => `<aside class="hero-index"><span class="micro">WORK COLLECTION</span><h2>관점은 연결하고,<br>프로젝트는 구분해서.</h2>${Object.entries(CATS).map(([k, c]) => `<div><b>${esc(c.label)}</b><p>${ps.filter((p) => p.cat === k).map((p) => `<a href="${esc(p.links[0][1])}"${ext(p.links[0][1])}>${esc(p.name)}</a>`).join(' · ')}</p></div>`).join('')}</aside>`;
function ways(compact = false) {
  const w = H.ways;
  return `<section class="section ways${compact ? ' compact' : ''}"><div class="wrap">${head('', w.label, w.heading)}<div class="goals">${w.items.map((i) => `<div class="insight"><span class="micro">${esc(i.num)}</span><h3>${t(i.title)}</h3><p>${t(i.text)}</p><p class="caption">근거: ${t(i.proof)}</p></div>`).join('')}</div></div></section>`;
}
function catSection(root, key, ps, opts = {}) {
  const c = CATS[key];
  const list = ps.filter((p) => p.cat === key);
  const cls = key === 'game' ? 'section game-band' : `section${opts.white ? ' white' : ''}`;
  return `<section class="${cls}" id="${key}"><div class="wrap"><div class="cat-head"><div><span class="micro">${esc(c.label)}</span><h2>${esc(c.heading)}</h2></div><p>${esc(c.note)}</p></div><div class="home-grid">${list.map((p) => projCard(root, p, opts)).join('')}</div></div></section>`;
}
const resources = () => `<section class="section white"><div class="wrap"><div class="cat-head"><div><span class="micro">자료</span><h2>전체 자료</h2></div><p>${t(moreItem('전체 자료').line)}</p></div><div class="actions">${linkOut(['화면 모음 ↗', LIVE + 'screens/'], true)}${linkOut(['면접 노트 모음 ↗', LIVE + 'interview/'])}${linkOut(['LAST TRACK 기획 포트폴리오 전문 ↗', LIVE + 'last-track/full/'])}${linkOut(['Mailwork 상세 AX 기획서 ↗', 'https://jaydensong0401.github.io/emailtask-dashboard/portfolio/'])}</div></div></section>`;

function homeA(root, ps) {
  return `<section class="home-hero a-home-hero"><div class="wrap a-home-grid"><div>${homeHeroCopy()}</div>${heroIndex(ps)}</div></section>
<div class="wrap preview-note"><span>기획 · 구현 · 검증으로 연결한 프로젝트 기록</span><a class="link" href="${LIVE}screens/"${ext(LIVE)}>전체 화면과 자료 펼쳐 보기 ↗</a></div>
<div id="work"></div>
${catSection(root, 'ax', ps, { meta: false })}
${catSection(root, 'svc', ps, { meta: false, white: true })}
${catSection(root, 'game', ps, { meta: false })}
${ways()}
<section class="section white"><div class="wrap a-explain"><div><span class="micro">EXPLAIN THE WORK</span><h2>문제의 원인부터,<br>선택의 이유와 근거까지.</h2><p>각 사례의 문제·해결 과정을 읽고 프로젝트별 면접 설명 노트로 이어갈 수 있습니다.</p></div>${linkOut(['프로젝트별 면접 준비 노트 ↗', LIVE + 'interview/'])}</div></section>`;
}
function homeB(root, ps) {
  const featured = ps.filter((p) => ['Wiki-ChatBot', 'Mailwork', '차곡 가계부'].includes(p.name));
  const rest = ps.filter((p) => !featured.includes(p));
  return `<section class="home-hero"><div class="wrap">${homeHeroCopy()}</div></section>
${ways()}
<section class="section" id="work"><div class="wrap">${head('', H.featured.label, H.featured.heading, H.featured.note)}<div class="home-grid">${featured.map((p) => projCard(root, p)).join('')}</div></div></section>
<section class="section white"><div class="wrap">${head('', H.more.label, H.more.heading, H.more.note)}<div class="more-cards">${rest.map((p) => projCard(root, p, { meta: false, size: 'small' })).join('')}</div></div></section>
${resources()}`;
}
function homeC(root, ps) {
  const row = (p) => `<article class="proj-row"><a class="proj-thumb" href="${esc(p.links[0][1])}"${ext(p.links[0][1])}>${img(root, p.img, p.alt, ' loading="lazy"')}</a><div class="proj-main"><span class="micro">${t(p.label)}</span><h3>${img(root, p.icon, '')}${esc(p.name)}</h3><p>${t(p.line)}</p>${p.tags ? `<p class="micro">${t(p.tags)}</p>` : ''}</div><div class="proj-side">${p.meta ? `<dl class="home-card-meta">${p.meta.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${t(x)}</dd></div>`).join('')}</dl>` : '<p class="caption">이전 양식 사례 · 역할·결과 줄은 답을 받은 뒤 추가</p>'}<div class="actions">${p.links.slice(0, 2).map((l, i) => linkOut(l, i === 0)).join('')}</div></div></article>`;
  return `<section class="home-hero c-home-hero"><div class="wrap">${homeHeroCopy()}</div></section>
<section class="section white" id="work"><div class="wrap"><div class="cat-head"><div><span class="micro">프로젝트 ${ps.length}개</span><h2>AI로 만든 서비스</h2></div><p>${t(H.featured.note)}</p></div>${Object.entries(CATS).map(([k, c]) => `<h3 class="c-cat">${esc(c.label)} <small>${esc(c.note)}</small></h3><div class="proj-list">${ps.filter((p) => p.cat === k).map(row).join('')}</div>`).join('')}</div></section>
${ways()}
${resources()}`;
}
function homeR(root, ps) {
  return `<section class="home-hero r-home-hero"><div class="wrap a-home-grid"><div>${homeHeroCopy()}</div>${heroIndex(ps)}</div></section>
${ways(true)}
<div id="work"></div>
${catSection(root, 'ax', ps, { white: true })}
${catSection(root, 'svc', ps)}
${catSection(root, 'game', ps)}
${resources()}`;
}

// ---------- build ----------
const WIKI = { a: wikiA, b: wikiB, c: wikiC, r: wikiR };
const HOME = { a: homeA, b: homeB, c: homeC, r: homeR };

export async function build(outDir, rootFromDrafts) {
  // rootFromDrafts: path from <outDir> to the folder that holds assets/, wiki-chatbot/assets/, chagog/assets/
  for (const v of VARIANTS) {
    const homeRoot = '../' + rootFromDrafts;
    const wikiRoot = '../../' + rootFromDrafts;
    const ps = projects('wiki-chatbot/index.html');
    await mkdir(join(outDir, v.key, 'wiki-chatbot'), { recursive: true });
    await writeFile(join(outDir, v.key, 'index.html'), page({ v, kind: 'home', root: homeRoot, css: '../drafts.css', accent: 'home', title: `${v.name} 메인 · 시안`, body: HOME[v.key](homeRoot, ps) }));
    await writeFile(join(outDir, v.key, 'wiki-chatbot', 'index.html'), page({ v, kind: 'wiki', root: wikiRoot, css: '../../drafts.css', accent: 'wiki', title: `${v.name} Wiki-ChatBot · 시안`, body: WIKI[v.key](wikiRoot) }));
  }
}

// 시안 비교 페이지: tools/drafts/compare.html (<!--HEAD--> / <!--BODY--> 두 부분)
export async function buildCompare(outFile, root, { fullDoc = true } = {}) {
  const src = (await readFile(join(ROOT, 'tools/drafts/compare.html'), 'utf8')).replaceAll('{{ROOT}}', root);
  const [, headPart, bodyPart] = src.split(/<!--HEAD-->|<!--BODY-->/);
  const html = fullDoc
    ? `<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="generator" content="tools/drafts/build.mjs">${headPart}</head>\n<body data-accent="home" class="compare">\n${bodyPart}</body>\n</html>\n`
    : `<meta name="claude:viewport-fit-sides" content="cover">${headPart}<div class="compare" data-accent="home">${bodyPart}</div>\n`;
  await writeFile(outFile, html);
}

// 한 쪽짜리 묶음: 시안 비교 + 시안 8쪽을 한 HTML에 넣고 주소 뒤 #으로 바꿔 봅니다.
// 다른 파일로 이동할 수 없는 화면(예: 앱 안의 미리보기)에서도 모든 시안을 볼 수 있게 하기 위한 것입니다.
// 주소: #compare(비교) · #a-home · #a-wiki … #r-wiki, 시안 안 위치는 #r-wiki--decisions 처럼 붙입니다.
const VIEW = /^[abcr]-(?:home|wiki)(?:--|$)/;
function singleView(v, kind) {
  const id = `${v.key}-${kind}`;
  let body = kind === 'home' ? HOME[v.key]('', projects(`#${v.key}-wiki`)) : WIKI[v.key]('');
  body = body.replaceAll('href="../index.html#work"', `href="#${v.key}-home--work"`).replaceAll('href="../index.html"', `href="#${v.key}-home"`);
  const seg = (items) => `<span class="seg">${items.join('')}</span>`;
  const cur = (on) => (on ? ' aria-current="page"' : '');
  const bar = `<div class="draft-bar"><div class="wrap">
  <p><b>${esc(v.name)} · ${esc(v.title)}</b><span>${esc(v.short)}</span></p>
  <nav aria-label="시안 바꿔 보기"><a href="#compare">← 시안 비교</a>${seg(VARIANTS.map((x) => `<a href="#${x.key}-${kind}"${cur(x.key === v.key)}>${esc(x.name)}</a>`))}${seg([`<a href="#${v.key}-wiki"${cur(kind === 'wiki')}>Wiki-ChatBot</a>`, `<a href="#${v.key}-home"${cur(kind === 'home')}>메인</a>`])}</nav>
</div></div>`;
  const header = `<header class="header"><div class="wrap header-inner">
  <a class="brand" href="#${v.key}-home"><span class="brand-mark">JS</span>Jayden Song<small>PORTFOLIO</small></a>
  <nav class="nav" aria-label="주 메뉴"><a href="#work">AI로 만든 서비스</a><a href="${LIVE}work/"${ext(LIVE)}>업무 역량</a><a href="${LIVE}screens/"${ext(LIVE)}>화면 모음</a><a href="${LIVE}work/#contact"${ext(LIVE)}>연락처</a></nav>
</div></header>`;
  const footer = `<footer class="footer"><div class="wrap"><span>© 2026 Jayden Song · 시안 ${UPDATED}</span><span>실제 화면이 아닌 경우 가상 예시 데이터입니다.</span></div></footer>`;
  let html = bar + header + `<div class="view-main">${body}</div>` + footer;
  html = html.replace(/\b(id|aria-labelledby)="([^"]+)"/g, (_, attr, x) => `${attr}="${id}--${x}"`)
    .replace(/href="#([^"]*)"/g, (m, x) => (x === 'compare' || VIEW.test(x) ? m : `href="#${id}--${x}"`));
  return `<div class="view draft-${v.key} page-${kind}" data-view="${id}" data-accent="${kind === 'wiki' ? 'wiki' : 'home'}" data-title="${esc(`${v.name} ${kind === 'wiki' ? 'Wiki-ChatBot' : '메인'} · 시안`)}" hidden>${html}</div>`;
}
export async function buildSingle(outFile) {
  const src = (await readFile(join(ROOT, 'tools/drafts/compare.html'), 'utf8')).replaceAll('{{ROOT}}', '');
  const [, headPart, bodyPart] = src.split(/<!--HEAD-->|<!--BODY-->/);
  const compareBody = bodyPart.replace(/href="([abcr])\/wiki-chatbot\/index\.html"/g, 'href="#$1-wiki"').replace(/href="([abcr])\/index\.html"/g, 'href="#$1-home"')
    .replaceAll('${d.k}/wiki-chatbot/index.html', '#${d.k}-wiki').replaceAll('${d.k}/index.html', '#${d.k}-home');
  const views = [`<div class="view" data-view="compare" data-accent="home" data-title="포트폴리오 시안 비교">${compareBody}</div>`];
  for (const v of VARIANTS) for (const kind of ['wiki', 'home']) views.push(singleView(v, kind));
  const style = `<style>
[hidden] { display: none !important; }
.draft-bar nav { flex-wrap: wrap; align-items: center; gap: 6px 18px; }
.draft-bar .seg { display: inline-flex; gap: 2px; background: #2f3a34; border-radius: 6px; padding: 2px; }
.draft-bar .seg a { padding: 3px 10px; border-radius: 4px; border-bottom: 0; }
.draft-bar .seg a[aria-current="page"] { background: #f1f4ef; color: #202924; }
</style>`;
  const script = `<script>
{ // 주소 뒤 #으로 보여 줄 쪽을 고릅니다
  const views = Array.from(document.querySelectorAll('.view'));
  const show = () => {
    let h = '';
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = ''; }
    const m = h.match(/^([abcr]-(?:home|wiki))(?:--.*)?$/);
    const name = m ? m[1] : 'compare';
    let current = views[0];
    views.forEach((v) => { const on = v.dataset.view === name; v.hidden = !on; if (on) current = v; });
    document.body.dataset.accent = current.dataset.accent;
    document.title = current.dataset.title;
    const target = h ? document.getElementById(h) : null;
    if (target && !target.closest('[hidden]')) target.scrollIntoView();
    else window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', show);
  show();
  // 산출물 넘겨 보기: 이전·다음 버튼
  document.querySelectorAll('[data-deck]').forEach((deck) => {
    const track = deck.querySelector('.deck-track');
    const step = () => track.clientWidth * 0.8;
    deck.querySelector('[data-prev]').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    deck.querySelector('[data-next]').addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  });
}
</script>`;
  await writeFile(outFile, `<meta name="claude:viewport-fit-sides" content="cover">${headPart}${style}\n${views.join('\n')}\n${script}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--bundle');
  if (i > 0) {
    const out = process.argv[i + 1];
    await mkdir(out, { recursive: true });
    await cp(join(ROOT, 'preview/drafts/drafts.css'), join(out, 'drafts.css'));
    await cp(join(ROOT, 'preview/drafts/shots'), join(out, 'shots'), { recursive: true });
    await buildSingle(join(out, 'index.html'));
    console.log(`bundle pages written to ${out} (copy assets separately)`);
  } else {
    await build(join(ROOT, 'preview/drafts'), '../../');
    await buildCompare(join(ROOT, 'preview/drafts/index.html'), '../../');
    console.log('wrote preview/drafts/index.html and {a,b,c,r}/index.html, {a,b,c,r}/wiki-chatbot/index.html');
  }
}
