// Mockups for merging the resume with the portfolio (12-07). Review: docs/resume-merge-review.md
//   node tools/site/merge-designs.mjs  → preview/merge/home/ and preview/merge/resume/ (noindex)
//
// 시안 B (recommended): two pages instead of three.
//   home   = cases as now + a career band drawn from the resume (employers, highlights) → full resume
//   resume = /resume/ + what only /work/ has (업무 강점, team), /work/ redirects here
// 12-07 decisions shown here before they go into the real pages:
//   B · name 송민제 everywhere · GLGYM / LAST TRACK / What the Hatch drawn from the portfolio (RESUME_NEXT below)
//   + the data analysis project rewritten from the final deck (the user's part: 대출)
// Nothing here changes the published pages; the data comes from the same JSON the real pages use.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHomePage } from '../../assets/render/home-page.mjs';
import { renderResumePage, resumeContent } from '../../assets/render/resume-page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJSON = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'));
const write = async (p, html) => {
  await mkdir(join(ROOT, dirname(p)), { recursive: true });
  await writeFile(join(ROOT, p), html, 'utf8');
  console.log(`wrote ${p}`);
};

const site = await readJSON('content/site.json');
const home = await readJSON('content/home.json');
const resumeNow = await readJSON('content/pages/resume.json');

// Settings that move into content/pages/resume.json once the mockup is approved.
const RESUME_NEXT = {
  sync: ['last-track', 'what-the-hatch', 'glgym'],
  fixes: [
    ['지원 1,000팀 중 40팀', '약 1,000팀 중 40팀'],
    ['데이터 분석 팀 프로젝트에서 카드사 데이터 분석 고객 세분화·VIP 스코어링 모델 설계',
      '데이터 분석 팀 프로젝트(6인)에서 카드 대출 파트 담당: 행동 리스크 점수(0–12점)와 고객가치 × 리스크 4분면 CRM 분기 설계'],
  ],
  // Source: 5팀_고객데이터분석_최종결과물.pdf (2026.07.14), PART 03-03 대출, slides 28–38.
  override: {
    'vip-scoring': {
      title: '카드사 실적 하락 방어를 위한 고객 데이터 분석',
      client: 'InnerCircle 데이터분석 9기 · 6인 팀 · 2026.07 발표',
      roles: ['대출 파트 분석'],
      items: [
        '6개월 이자·수수료 수익 1,172.9억 중 카드론이 54.9%(644억)로, 수익은 소수의 대출에서 나온다는 데서 출발',
        '상품마다 남는 방식이 달라 전략을 나눔: 카드론은 완납 이탈 방어(만기 전 재유치), 현금서비스·리볼빙은 연체 관리',
        '위험 신호 6개를 더한 행동 리스크 점수(0–12점) 설계: 5점 이상에서 실측 연체율이 8.2배로 뛰는 구간을 기준선으로',
        '고객가치 × 행동 리스크 4분면으로 대출 이용자를 나누고, 증액 제안·유지·조기 회수·한도 동결을 월간 배치로 배정하는 흐름 설계',
      ],
    },
  },
};
const resume = structuredClone(resumeNow);
for (const id of RESUME_NEXT.sync) resume.cases[id].sync = true;
resume.fixes = RESUME_NEXT.fixes;
resume.override = RESUME_NEXT.override;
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
  <span>이력은 한 페이지(/resume/)로, 홈에는 이력 요약 띠. 이름은 사이트 전체 송민제.</span>
  <a href="${other.href}">${other.text} →</a>
</div></div>`;
const previewOpts = (title, other) => ({
  root: '../../../', mode: 'preview', noindex: true,
  extraHead: '<link rel="stylesheet" href="../../preview.css">\n', topBar: bar(title, other),
});

// 1) Home + career band
const shown = resumeContent(resume);
const careerSec = shown.sections.find((s) => s.type === 'career');
const pr = shown.profile;
const homeB = structuredClone(home);
homeB.meta.title = home.meta.title.replace('Jayden Song', pr.name);
homeB.hero.actions = home.hero.actions.map((a) => (a.href === 'work/' ? { text: '이력서', href: MOCK_RESUME } : a));
homeB.career = {
  id: 'career',
  label: '이력',
  heading: `${careerSec.note.replace(/운영 반영까지$/, '*운영 반영까지.*')}`,
  note: `${pr.role} · ${careerSec.employers.map((e) => e.name).join(' · ')}`,
  employers: careerSec.employers.map(({ when, name, role, overview }) => ({ when, name, role, overview })),
  highlights: shown.highlights.slice(0, 4),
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
