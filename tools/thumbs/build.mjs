// Project thumbnails (1200×675 webp) for home cards and link previews.
//   node tools/thumbs/build.mjs              → all projects
//   node tools/thumbs/build.mjs wiki glgym   → only these
// Needs Node and Playwright with Chromium (not a project dependency: install it where you run this).
// Which layout (decided 2026-12-03): sections with a public result number use B, the others use the card layout.
//   card   (서비스: 차곡·방문자·MJ·GLGYM) — same grid as the 차곡 cover: logo + name, title, two-line subtitle on the left,
//          the decisive part of the real screen, cropped and enlarged, in a rounded panel on the right; subtitle 40px so it stays ≥ 13px on a 476px card
//   screen (AX: Wiki-ChatBot·Mailwork) — B: dark brand field, headline, tilted real screen, result number
//   art    (게임: LAST TRACK·What the Hatch) — B: the case page's first-screen image (key art) cropped to 16:9, subtitle, result number, gameplay inset
// Bottom left stays empty in every layout: the home card puts its badge ("가상 데이터 · 실제 구현 화면") there.
// In thumbnail pixels the badge covers y 593–646 on a 496px card and y 560–635, x 40–651 on a 356px phone card,
// so nothing that has to be read goes below y 540.
import { createRequire } from 'node:module';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const f = (p) => `file://${join(ROOT, p)}`;
const TILT = 'transform:perspective(2200px) rotateY(-14deg) rotateX(5deg) rotateZ(1deg);transform-origin:left center';

// ───────────────────────── data ─────────────────────────
const P = {
  wiki: {
    out: 'wiki-chatbot/assets/thumb.webp', layout: 'screen',
    brand: 'WIKI-CHATBOT', logo: { src: 'assets/brands/wiki-chatbot/logo.svg' },
    title: 'Wiki-ChatBot', tagline: ['흩어진 혜택 정책 문의를', '근거가 붙은 답변으로'],
    metric: { num: '85문항', label: '답변 검증 통과 · 사내 6명 사용' },
    t: { dark: '#1d1f1f', dark2: '#2a2d2d', onDark: '#d8b69b' },
    screen: (s) => s.browser({ src: 'wiki-chatbot/assets/wiki-chat-answer-2026-12.jpg', w: 1861 }, { w: 1861, h: 975, scale: 0.5 }, `left:560px;top:96px;${TILT}`),
  },
  mailwork: {
    out: 'assets/mailwork-thumb.webp', layout: 'screen',
    brand: 'MAILWORK', logo: { src: 'assets/brands/mailwork/favicon.svg' },
    title: 'Mailwork', tagline: ['메일 속 요청을', '오늘 해야 할 업무로'],
    metric: { num: '실패 0건', label: '멈춘 자동 갱신 복구 · 17통 · 11대화' },
    t: { dark: '#141414', dark2: '#22211e', onDark: '#e3ad6f' },
    // from the logo row down: 내 할 일 7 · 답장 대기 5 · 업무 목록
    screen: (s) => s.browser({ src: 'assets/mailwork-overview.png', w: 1440 }, { y: 200, w: 1440, h: 1300, scale: 0.62 }, `left:560px;top:96px;${TILT}`),
  },
  visitor: {
    out: 'assets/visitor-thumb.webp',
    brand: '방문자 관리', logo: { src: 'assets/brands/visitor-system/favicon.png', box: true },
    title: ['방문자', '출입 관리'], tagline: ['현장 등록은 바로,', '사전 신청은 승인 후 명단에'],
    t: { bg: '#f1f4fa', ink: '#111827', ink2: '#374151', accent: '#2563eb', panel: '#dfe7f6', device: '#111827' },
    // 방문현황 배지와 사전등록 요청·방문요청 확인 버튼, 왼쪽에 현장 등록 화면
    panel: (s) => s.browser({ src: 'assets/visitor-dashboard.jpg', w: 1280 }, { x: 800, y: 0, w: 420, h: 720, scale: 0.9 }, 'left:170px;top:56px')
      + s.phone({ src: 'assets/visitor-register.jpg', w: 390 }, 230, 'left:26px;top:190px'),
  },
  mj: {
    out: 'mj-dashboard/assets/thumb.webp',
    brand: 'MJ DASHBOARD', mark: 'MJ', // the registered logo is a portrait photo; the app header uses this mark
    title: 'MJ Dashboard', tagline: ['흩어진 일과 기록을', '하나의 흐름으로'],
    t: { bg: '#f2f4f8', ink: '#151a26', ink2: '#3e4656', accent: '#2457eb', panel: '#e1e7f4', device: '#151a26' },
    // 오늘의 확인 필요·주의·정상과 일정 카드
    panel: (s) => s.browser({ src: 'mj-dashboard/assets/home-desktop.jpg', w: 2880 }, { x: 440, y: 290, w: 2400, h: 1360, scale: 0.36 }, 'left:36px;top:56px')
      + s.phone({ src: 'mj-dashboard/assets/home-mobile.jpg', w: 780 }, 230, 'left:262px;top:200px'),
  },
  glgym: {
    out: 'assets/glgym/thumb.webp',
    brand: 'GLGYM', logo: { src: 'assets/brands/glgym/logo-highres.png', crop: { x: 262, y: 0, w: 517, h: 448, natW: 1024 } },
    title: 'GLGYM', titleSub: '수업 예약', tagline: ['수업 예약부터', '운영 기준까지'],
    t: { bg: '#f1f4f9', ink: '#15233f', ink2: '#3a4760', accent: '#2b57a6', panel: '#dce5f3', device: '#15233f' },
    // 회원 예약 화면과 지정 수업시간 수정 화면
    panel: (s) => s.phone({ src: 'assets/glgym/member-mo.jpg', w: 390 }, 290, 'left:46px;top:64px;transform:rotate(-3deg)')
      + s.phone({ src: 'assets/glgym/member-schedule-change-mo.jpg', w: 390 }, 250, 'left:300px;top:150px;transform:rotate(4deg)'),
  },
  chagog: {
    out: 'chagog/assets/thumb.webp', // chagog/assets/cover.webp stays as the case page hero
    brand: 'CHAGOG', logo: { src: 'chagog/assets/symbol.svg' },
    title: '차곡 가계부', tagline: ['사진 한 장으로 시작하는', '생활비 기록'],
    t: { bg: '#f6f5ee', ink: '#1f3d2a', ink2: '#3b5a45', accent: '#3b6a48', panel: '#e1ead6', device: '#1f3d2a' },
    panel: (s) => s.phone({ src: 'chagog/assets/home.webp', w: 780 }, 320, 'left:110px;top:56px;transform:rotate(-3deg)'),
  },
  // games: the case page's first-screen image, cropped to 16:9 around the title (its own lettering is the title)
  lasttrack: {
    out: 'assets/last-track/thumb.webp', layout: 'art',
    art: { src: 'assets/last-track/cover.png', w: 1200, h: 630, x: 50 },
    inset: { src: 'last-track/full/assets/play-01-console.webp', w: 1920, h: 1080 },
    tagline: ['세 행동의 선택을', '하나의 탈출 경험으로'],
    metric: { num: '본선 진출', label: '약 1,000팀 중 40팀 · OpenAI Game Builders Seoul' },
    t: { dark: '#070b09', onDark: '#c9d46a' },
  },
  hatch: {
    out: 'assets/what-the-hatch/thumb.webp', layout: 'art',
    art: { src: 'assets/what-the-hatch/cover.png', w: 1280, h: 720, x: 0 },
    inset: { src: 'assets/what-the-hatch/hatchery.png', w: 1280, h: 720 },
    tagline: ['굴리는 여정이,', '부화할 세계를 바꾼다'],
    metric: { num: '40명', label: '본선 진출자가 참가한 현장 해커톤' },
    t: { dark: '#0f162c', onDark: '#f7b733' },
  },
};

// ───────────────────────── parts ─────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const lines = (x) => (Array.isArray(x) ? x : [x]).map(esc).join('<br>');

// region {x,y,w,h} of an image at `scale`
function shot(img, { x = 0, y = 0, w, h, scale = 1 }) {
  return `<div class="shot" style="width:${w * scale}px;height:${h * scale}px"><img src="${f(img.src)}" style="width:${img.w * scale}px;left:${-x * scale}px;top:${-y * scale}px" alt=""></div>`;
}
const S = {
  browser: (img, crop, style) => `<div class="browser" style="${style}"><div class="bar"><i></i><i></i><i></i></div>${shot(img, crop)}</div>`,
  phone: (img, width, style) => {
    const scale = (width - 20) / img.w;
    return `<div class="phone" style="${style}">${shot(img, { w: img.w, h: (width * 2.08 - 20) / scale, scale })}</div>`;
  },
};

function logo(p, size) {
  if (p.mark) return `<span class="mark" style="width:${size}px;height:${size}px;font-size:${size * 0.36}px">${p.mark}</span>`;
  const l = p.logo;
  if (l.crop) {
    const scale = size / l.crop.w;
    return `<span style="display:grid;place-items:center;width:${size}px;height:${size}px">${shot({ src: l.src, w: l.crop.natW }, { ...l.crop, scale })}</span>`;
  }
  return `<img class="logo${l.box ? ' box' : ''}" src="${f(l.src)}" style="width:${size}px;height:${size}px" alt="">`;
}

const BASE_CSS = `
@import url('${f('assets/fonts/pretendard/pretendard.css')}');
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:675px;overflow:hidden}
body{font-family:'Pretendard Variable',Pretendard,sans-serif;-webkit-font-smoothing:antialiased;word-break:keep-all}
.c{position:relative;width:1200px;height:675px;overflow:hidden}
.shot{position:relative;overflow:hidden}
.shot img{position:absolute;display:block;max-width:none}
.logo{display:block;object-fit:contain}
.logo.box{background:#fff;border-radius:14px;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.mark{display:grid;place-items:center;border-radius:50%;background:#3b4252;color:#fff;font-weight:800;letter-spacing:-.02em}
.browser{position:absolute;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 30px 60px -20px rgba(15,20,30,.35),0 0 0 1px rgba(0,0,0,.06)}
.browser .bar{height:30px;display:flex;align-items:center;gap:7px;padding:0 14px;background:#f1f1ef;border-bottom:1px solid rgba(0,0,0,.06)}
.browser .bar i{width:10px;height:10px;border-radius:50%;background:#d4d2cc}
.phone{position:absolute;padding:10px;border-radius:46px;box-shadow:0 30px 60px -18px rgba(15,20,30,.45)}
.phone .shot{border-radius:36px}
`;

function card(p) {
  const t = p.t;
  const twoLine = Array.isArray(p.title);
  return `<style>
  .c{background:${t.bg};color:${t.ink}}
  .phone{background:${t.device}}
  .l{position:absolute;left:72px;top:68px;width:515px;display:flex;flex-direction:column}
  .brand{display:flex;align-items:center;gap:16px;font-weight:800;font-size:26px;letter-spacing:.03em;color:${t.accent}}
  h1{margin-top:${twoLine ? 40 : 64}px;font-size:96px;line-height:1.08;font-weight:850;letter-spacing:-.035em;white-space:nowrap}
  h1 small{font-size:.36em;font-weight:700;letter-spacing:-.01em;color:${t.ink2};margin-left:14px}
  .tag{margin-top:${twoLine ? 26 : 40}px;font-size:40px;line-height:1.42;font-weight:600;color:${t.ink2};letter-spacing:-.03em}
  .panel{position:absolute;left:632px;top:28px;width:540px;height:619px;border-radius:40px;background:${t.panel};overflow:hidden}
  .arc{position:absolute;border-radius:50%;border:1px solid ${t.accent}26}
  </style>
  <div class="c">
    <div class="l">
      <div class="brand">${logo(p, 60)}<span>${esc(p.brand)}</span></div>
      <h1 class="fit">${lines(p.title)}${p.titleSub ? `<small>${esc(p.titleSub)}</small>` : ''}</h1>
      <p class="tag">${lines(p.tagline)}</p>
    </div>
    <div class="panel"><span class="arc" style="width:900px;height:900px;left:-560px;top:180px"></span><span class="arc" style="width:1200px;height:1200px;left:-760px;top:60px"></span>${p.panel(S)}</div>
  </div>`;
}

const metric = (m) => `<div class="metric"><b>${esc(m.num)}</b><span>${esc(m.label)}</span></div>`;

// B · AX: dark brand field, headline, tilted real screen, result number (above the badge zone)
function screen(p) {
  const t = p.t;
  return `<style>
  .c{background:radial-gradient(900px 600px at 85% 30%,${t.dark2} 0%,${t.dark} 70%);color:#fff}
  .top{position:absolute;left:60px;top:56px;display:flex;align-items:center;gap:14px;font-size:20px;font-weight:700;letter-spacing:.05em;color:#ffffffb8}
  .name{position:absolute;left:60px;top:140px;font-size:22px;font-weight:700;color:${t.onDark}}
  h1{position:absolute;left:60px;top:178px;font-size:52px;line-height:1.28;font-weight:800;letter-spacing:-.035em;white-space:nowrap}
  .metric{position:absolute;left:60px;top:392px}
  .metric b{display:block;font-size:64px;font-weight:850;letter-spacing:-.03em;line-height:1.1;color:${t.onDark}}
  .metric span{display:block;margin-top:10px;font-size:22px;line-height:1.4;font-weight:600;color:#ffffffc0}
  .browser{box-shadow:0 40px 80px -20px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.08)}
  </style>
  <div class="c">
    ${p.screen(S)}
    <div class="top">${logo(p, 44)}<span>${esc(p.brand)}</span></div>
    <div class="name">${esc(p.title)}</div>
    <h1 class="fit" data-max="480">${lines(p.tagline)}</h1>
    ${metric(p.metric)}
  </div>`;
}

// B · 게임: key art as is (its lettering is the title), subtitle and result number (above the badge zone), gameplay inset
function art(p) {
  const { art: a, t } = p;
  const scale = 675 / a.h;
  return `<style>
  .c{background:${t.dark};color:#fff}
  .veil{position:absolute;inset:0;background:linear-gradient(0deg,${t.dark} 0%,${t.dark}f2 30%,${t.dark}cc 45%,${t.dark}66 58%,${t.dark}00 72%)}
  .tag{position:absolute;left:60px;top:336px;font-size:30px;line-height:1.4;font-weight:700;letter-spacing:-.02em;text-shadow:0 2px 12px rgba(0,0,0,.6)}
  .metric{position:absolute;left:60px;top:432px;text-shadow:0 2px 12px rgba(0,0,0,.6)}
  .metric b{display:block;font-size:52px;font-weight:850;letter-spacing:-.03em;line-height:1.1;color:${t.onDark}}
  .metric span{display:block;margin-top:8px;font-size:20px;line-height:1.4;font-weight:600;color:#ffffffd0}
  .inset{position:absolute;right:48px;bottom:48px;border-radius:12px;overflow:hidden;box-shadow:0 0 0 2px #ffffff40,0 24px 48px -12px #000}
  </style>
  <div class="c">
    ${shot(a, { x: a.x, y: 0, w: 1200 / scale, h: a.h, scale })}
    <div class="veil"></div>
    <p class="tag">${lines(p.tagline)}</p>
    ${metric(p.metric)}
    <div class="inset">${shot(p.inset, { w: p.inset.w, h: p.inset.h, scale: 330 / p.inset.w })}</div>
  </div>`;
}

// shrink a title that is too wide for its column (data-max overrides the column width)
const FIT_JS = `<script>document.fonts.ready.then(()=>{for(const el of document.querySelectorAll('.fit')){const max=el.dataset.max?+el.dataset.max:el.parentElement.clientWidth;let s=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>max&&s>40){s-=2;el.style.fontSize=s+'px'}}document.body.dataset.ready='1'})</script>`;
const LAYOUTS = { card, screen, art };
const page = (body) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>${body}${FIT_JS}</body></html>`;

// ───────────────────────── render ─────────────────────────
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(P);
const unknown = ids.filter((id) => !P[id]);
if (unknown.length) { console.error(`unknown: ${unknown.join(', ')} (known: ${Object.keys(P).join(', ')})`); process.exit(2); }

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 675 }, deviceScaleFactor: 2 });
const pg = await ctx.newPage();
const enc = await ctx.newPage();
const tmp = join(ROOT, 'tools', 'thumbs', '.page.html');
try {
  for (const id of ids) {
    const p = P[id];
    await writeFile(tmp, page(LAYOUTS[p.layout || 'card'](p)), 'utf8');
    await pg.goto(f('tools/thumbs/.page.html'));
    await pg.waitForSelector('body[data-ready="1"]');
    await pg.waitForLoadState('networkidle');
    const png = (await pg.screenshot()).toString('base64');
    // 2400×1350 render → 1200×675 webp, encoded by Chromium
    const webp = await enc.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 1200; c.height = 675;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, 1200, 675);
      return c.toDataURL('image/webp', 0.86).split(',')[1];
    }, png);
    const out = join(ROOT, p.out);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, Buffer.from(webp, 'base64'));
    console.log(`wrote ${p.out}`);
  }
} finally {
  await browser.close();
  await import('node:fs/promises').then((fs) => fs.rm(tmp, { force: true }));
}
