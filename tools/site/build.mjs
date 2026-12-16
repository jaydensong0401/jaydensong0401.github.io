// Build a case page from content JSON.
//   node tools/site/build.mjs wiki-chatbot            → preview/wiki-chatbot/index.html (placeholders allowed)
//   node tools/site/build.mjs wiki-chatbot --publish  → wiki-chatbot/index.html (fails if any placeholder is left)
//   node tools/site/build.mjs home [--publish]         → preview/home/ or index.html (content/home.json)
//   node tools/site/build.mjs resume [--publish]       → preview/resume/ or resume/index.html (content/pages/resume.json)
//   (home's career band also reads resume.json, so rebuild home after changing the resume)
// Content: content/site.json + content/pages/<id>.json · Renderer: assets/render/case-page.mjs (resume: resume-page.mjs)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderCasePage } from '../../assets/render/case-page.mjs';
import { renderHomePage } from '../../assets/render/home-page.mjs';
import { renderResumePage, careerBand } from '../../assets/render/resume-page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [id, flag] = process.argv.slice(2);
if (!id) {
  console.error('usage: node tools/site/build.mjs <page-id> [--publish]');
  process.exit(2);
}
const publish = flag === '--publish';
const readJSON = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'));
const site = await readJSON('content/site.json');
const isHome = id === 'home';
const page = await readJSON(isHome ? 'content/home.json' : `content/pages/${id}.json`);
if (isHome) page.name = '메인';
// The home career band is drawn from the resume (content/pages/resume.json), not written twice.
if (isHome && page.career?.from === 'resume') page.career = careerBand(page.career, await readJSON('content/pages/resume.json'));
// Resume: projects marked "sync" in resume.json are drawn from the portfolio (home card + case page JSON).
if (id === 'resume') {
  const home = await readJSON('content/home.json');
  const cards = Object.fromEntries(home.groups.flatMap((g) => g.cards).map((c) => [c.href, c]));
  page.portfolio = {};
  for (const [pid, c] of Object.entries(page.cases || {})) {
    if (c.sync) page.portfolio[pid] = { card: cards[c.href], page: await readJSON(`content/pages/${c.href.replace(/\/$/, '')}.json`) };
  }
}

const previewBar = `<div class="preview-bar"><div class="wrap">
  <span><b>시범 페이지</b> · ${page.name}</span>
  <span><span class="ph">노란 표시</span>는 아직 답이 필요한 내용입니다. 번호는 content/site-text/QUESTIONS.md의 질문입니다.</span>
  <a href="../design-spec/">디자인 규격 보기 →</a>
</div></div>`;

const render = isHome ? renderHomePage : id === 'resume' ? renderResumePage : renderCasePage;
const { html, missing } = render(site, page, publish
  ? { root: isHome ? '' : '../', mode: 'publish' }
  : { root: '../../', mode: 'preview', noindex: true, extraHead: '<link rel="stylesheet" href="../preview.css">\n', topBar: previewBar });

if (publish && missing.length) {
  console.error(`Not published: ${missing.length} placeholder(s) left in ${isHome ? 'content/home.json' : `content/pages/${id}.json`}`);
  for (const m of missing) console.error(`  - ${m}`);
  process.exit(1);
}
const out = publish ? (isHome ? 'index.html' : `${id}/index.html`) : `preview/${id}/index.html`;
await mkdir(join(ROOT, dirname(out)), { recursive: true });
await writeFile(join(ROOT, out), html, 'utf8');
console.log(`wrote ${out} (${publish ? 'publish' : 'preview'}, ${missing.length} placeholder(s))`);
