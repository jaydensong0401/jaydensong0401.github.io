// Mockups for merging the resume with the portfolio (12-07). Review: docs/resume-merge-review.md
//   node tools/site/merge-designs.mjs  → preview/merge/home/ and preview/merge/resume/ (noindex)
//
// 시안 B (recommended): two pages instead of three.
//   home   = cases as now + a career band drawn from the resume (employers, highlights) → full resume
//   resume = /resume/ + what only /work/ has (업무 강점, team), /work/ redirects here
// Both mockups also show the name unified to 송민제 in the shared header (not decided yet).
// Nothing here changes the published pages; the data comes from the same JSON the real pages use.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHomePage } from '../../assets/render/home-page.mjs';
import { renderResumePage } from '../../assets/render/resume-page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJSON = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'));
const write = async (p, html) => {
  await mkdir(join(ROOT, dirname(p)), { recursive: true });
  await writeFile(join(ROOT, p), html, 'utf8');
  console.log(`wrote ${p}`);
};

const site = await readJSON('content/site.json');
const home = await readJSON('content/home.json');
const resume = await readJSON('content/pages/resume.json');
const work = await readJSON('content/pages/work.json');
const MOCK_RESUME = 'preview/merge/resume/';
const MOCK_HOME = 'preview/merge/home/';

// Shared header after the merge: one career page in the menu, name 송민제.
const mergedSite = {
  ...site,
  name: resume.content.profile.name,
  mark: '송',
  nav: site.nav.map((n) => (n.key === 'work' ? { key: 'resume', text: '이력서', href: MOCK_RESUME }
    : n.key === 'contact' ? { ...n, href: `${MOCK_RESUME}#contact` } : n)),
  footer: { ...site.footer, left: site.footer.left.replace('Jayden Song', resume.content.profile.name) },
};

const bar = (title, other) => `<div class="preview-bar"><div class="wrap">
  <span><b>시안 B</b> · ${title}</span>
  <span>이력은 한 페이지(/resume/)로, 홈에는 이력 요약 띠. 헤더 이름은 송민제로 맞춘 모습입니다(결정 전).</span>
  <a href="${other.href}">${other.text} →</a>
</div></div>`;
const previewOpts = (title, other) => ({
  root: '../../../', mode: 'preview', noindex: true,
  extraHead: '<link rel="stylesheet" href="../../preview.css">\n', topBar: bar(title, other),
});

// 1) Home + career band
const careerSec = resume.content.sections.find((s) => s.type === 'career');
const pr = resume.content.profile;
const homeB = structuredClone(home);
homeB.meta.title = home.meta.title.replace('Jayden Song', pr.name);
homeB.hero.actions = home.hero.actions.map((a) => (a.href === 'work/' ? { text: '이력서', href: MOCK_RESUME } : a));
homeB.career = {
  id: 'career',
  label: '이력',
  heading: `${careerSec.note.replace(/운영 반영까지$/, '*운영 반영까지.*')}`,
  note: `${pr.role} · ${careerSec.employers.map((e) => e.name).join(' · ')}`,
  employers: careerSec.employers.map(({ when, name, role, overview }) => ({ when, name, role, overview })),
  highlights: resume.content.highlights.slice(0, 4),
  actions: [
    { text: '이력서 전체 보기 →', href: MOCK_RESUME },
    { text: '이메일 보내기', href: `mailto:${pr.email}` },
  ],
};
const h = renderHomePage(mergedSite, homeB, previewOpts('홈 + 이력 요약', { text: '통합 이력서 시안', href: '../resume/' }));
await write(`${MOCK_HOME}index.html`, h.html);

// 2) Resume + what only /work/ has
const ways = work.sections.find((s) => s.id === 'ways');
const team = work.summary.facts.find(([k]) => k === '팀');
const resumeB = structuredClone(resume);
resumeB.navKey = 'resume';
resumeB.crumbs = [['포트폴리오', '']];
resumeB.toc = [['strengths', '업무 강점'], ...resume.toc];
resumeB.ways = {
  id: 'strengths',
  heading: ways.heading,
  note: team ? `지금 팀: ${team[1]}` : '',
  items: ways.items,
};
resumeB.portfolio = {};
const cards = Object.fromEntries(home.groups.flatMap((g) => g.cards).map((c) => [c.href, c]));
for (const [pid, c] of Object.entries(resume.cases)) {
  if (c.sync) resumeB.portfolio[pid] = { card: cards[c.href], page: await readJSON(`content/pages/${c.href.replace(/\/$/, '')}.json`) };
}
const r = renderResumePage(mergedSite, resumeB, previewOpts('통합 이력서 (/resume/ + /work/)', { text: '홈 + 이력 요약 시안', href: '../home/' }));
await write(`${MOCK_RESUME}index.html`, r.html);
