// Keep the previous formats viewable next to the current site (docs/plan.md 대화 29).
//   node tools/site/legacy.mjs   → legacy/ (hub), legacy/home/, legacy/<id>/ for every case
// Each page is copied from git exactly as it was published, at the commit listed below.
// Relative URLs are re-pointed from the original folder to legacy/<id>/. A file the page used that is
// gone or changed since that commit is restored from the same commit into legacy/_files/<original path>,
// so the copy renders as it did then. Stylesheets restored this way get their url() re-pointed too.
// Every copy gets noindex, a canonical link to the current page and a top bar linking both formats.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc } from '../../assets/render/case-page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = 'legacy';
const SITE = 'https://jaydensong0401.github.io/';
const CASES = ['wiki-chatbot', 'mailwork', 'chagog', 'visitor-system', 'mj-dashboard', 'glgym', 'last-track', 'what-the-hatch'];

// What the previous format was, and the last commit that published it.
const PAGES = [
  { id: 'home', name: '메인', commit: '38625f0', src: 'index.html', when: '2026.12.03 개편 전 메인', current: '',
    // The old home linked these five to their (then only) old-format pages; keep that meaning.
    toLegacy: ['visitor-system', 'mj-dashboard', 'glgym', 'last-track', 'what-the-hatch'] },
  { id: 'wiki-chatbot', name: 'Wiki-ChatBot', commit: '29e1888', when: '2026.11.09 판' },
  { id: 'mailwork', name: 'Mailwork', commit: '29e1888', when: '2026.11.09 판' },
  { id: 'chagog', name: '차곡 가계부', commit: '0944d03', when: '2026.12.02 공통 양식 전환 전' },
  { id: 'visitor-system', name: '방문자 출입 관리', commit: '42e04a1', when: '2026.12.03 공통 양식 전환 전' },
  { id: 'mj-dashboard', name: 'MJ Dashboard', commit: '42e04a1', when: '2026.12.03 공통 양식 전환 전' },
  { id: 'glgym', name: 'GLGYM', commit: '42e04a1', when: '2026.12.03 공통 양식 전환 전' },
  { id: 'last-track', name: 'LAST TRACK : PROTOCOL', commit: '42e04a1', when: '2026.12.03 공통 양식 전환 전' },
  { id: 'what-the-hatch', name: 'What the Hatch?!', commit: '42e04a1', when: '2026.12.03 공통 양식 전환 전' },
];

const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 });
const blobAt = (commit, path) => { try { return git('rev-parse', `${commit}:${path}`).toString().trim(); } catch { return null; } };
const gitHash = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

const isRelative = (u) => u && !/^([a-z][a-z0-9+.-]*:|#|\/\/|\/)/i.test(u);
const split = (u) => { const m = u.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/); return [m[1], m[2] || '', m[3] || '']; };

const relDir = (fromDir, target) => { const r = posix.relative(`/${fromDir}`, `/${target}`); return r ? `${r}/` : './'; };

function makeRewriter(page, fromDir, toDir, restored) {
  // fromDir: folder the file was published in (site path, '' = root). toDir: where the copy now lives.
  const toLegacy = page.toLegacy ?? CASES;
  return (u) => {
    if (!isRelative(u)) return u;
    const [path, query, hash] = split(u);
    const site = posix.normalize(posix.join('/', fromDir, path || '.')).replace(/^\/+|\/+$/g, '');
    const isPage = site.endsWith('.html');
    const isDir = path === '' || path.endsWith('/') || /(^|\/)\.\.?$/.test(path);
    if (isDir || isPage) {
      // Navigation: links between case pages stay inside the previous format, everything else goes to the live page.
      const dir = isPage ? posix.dirname(site).replace(/^\.$/, '') : site;
      const name = isPage && !site.endsWith('index.html') ? posix.basename(site) : '';
      const target = toLegacy.includes(dir) ? `${OUT}/${dir}` : dir;
      return `${relDir(toDir, target)}${name}${query}${hash}`;
    }
    return `${posix.relative(`/${toDir}`, `/${restore(page.commit, site, restored)}`)}${query}${hash}`;
  };
}

// Use the file in place if it is unchanged since the commit; otherwise restore that version.
function restore(commit, site, restored) {
  const blob = blobAt(commit, site);
  if (!blob) return site; // not in git at that commit (or a directory): leave as is, the link check will tell
  if (existsSync(join(ROOT, site)) && gitHash(readFileSync(join(ROOT, site))) === blob) return site;
  // Two pages from different commits may need different versions of the same file: the second one goes under its commit.
  let out = `${OUT}/_files/${site}`;
  if (restored.has(out) && restored.get(out) !== blob) out = `${OUT}/_files/${commit}/${site}`;
  if (!restored.has(out)) {
    restored.set(out, blob);
    let buf = git('cat-file', 'blob', blob);
    if (site.endsWith('.css')) {
      const rw = makeRewriter({ commit, toLegacy: [] }, posix.dirname(site), posix.dirname(out), restored);
      buf = Buffer.from(buf.toString().replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => `url(${q}${rw(u)}${q})`));
    }
    mkdirSync(dirname(join(ROOT, out)), { recursive: true });
    writeFileSync(join(ROOT, out), buf);
  }
  return out;
}

const BAR_STYLE = 'position:relative;z-index:100;background:#202924;color:#fff;font:600 14px/1.6 "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;letter-spacing:0;';
const bar = (page, toDir) => {
  const nowHref = relDir(toDir, page.id === 'home' ? '' : page.id);
  return `<div class="legacy-bar" style="${BAR_STYLE}"><div style="max-width:1200px;margin:0 auto;padding:10px 20px;display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center">`
    + `<span>이전 양식 보관본 · ${esc(page.name)} · ${esc(page.when)}</span>`
    + `<a href="${nowHref}" style="color:#9ed9b5;text-decoration:underline;text-underline-offset:3px">${page.id === 'home' ? '지금 메인 보기 →' : '새 양식으로 보기 →'}</a>`
    + `<a href="${relDir(toDir, OUT)}" style="color:#fff;text-decoration:underline;text-underline-offset:3px">이전 양식 전체 목록</a>`
    + '</div></div>';
};

function copyPage(page, restored) {
  const src = page.src ?? `${page.id}/index.html`;
  const fromDir = posix.dirname(src) === '.' ? '' : posix.dirname(src);
  const toDir = page.id === 'home' ? `${OUT}/home` : `${OUT}/${page.id}`;
  const rw = makeRewriter(page, fromDir, toDir, restored);
  let html = git('show', `${page.commit}:${src}`).toString();
  html = html.replace(/\b(href|src|poster|action)=(["'])([^"']*)\2/g, (m, a, q, u) => `${a}=${q}${rw(u)}${q}`);
  html = html.replace(/\bsrcset=(["'])([^"']*)\1/g, (m, q, v) => `srcset=${q}${v.split(',').map((part) => { const [u, ...d] = part.trim().split(/\s+/); return [rw(u), ...d].join(' '); }).join(', ')}${q}`);
  html = html.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => (u.startsWith('data:') ? m : `url(${q}${rw(u)}${q})`));
  // The owner's name follows content/site.json (12-16: 송민제 on every page, old formats included).
  // Only the name and the "JS" logo letters change; layout and copy stay as published.
  const { name, mark } = JSON.parse(readFileSync(join(ROOT, 'content/site.json'), 'utf8'));
  html = html.replace(/Jayden Song|JAYDEN SONG/g, name).replace(/>JS</g, `>${mark}<`);
  // Search engines: the current page is the one to index.
  const canonical = `${SITE}${page.id === 'home' ? '' : `${page.id}/`}`;
  html = html.replace(/<link[^>]*rel=["']canonical["'][^>]*>\s*/gi, '').replace(/<meta[^>]*name=["']robots["'][^>]*>\s*/gi, '');
  html = html.replace(/<head([^>]*)>/i, `<head$1>\n<meta name="robots" content="noindex,follow">\n<link rel="canonical" href="${canonical}">`);
  html = html.replace(/<body([^>]*)>/i, (m) => `${m}\n${bar(page, toDir)}`);
  const out = join(ROOT, toDir, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  return `${toDir}/index.html`;
}

function hub() {
  const site = JSON.parse(readFileSync(join(ROOT, 'content/site.json'), 'utf8'));
  const row = (p) => {
    const old = p.id === 'home' ? 'home/' : `${p.id}/`;
    const now = p.id === 'home' ? '../' : `../${p.id}/`;
    return `<li class="lg-row"><div><b>${esc(p.name)}</b><small>${esc(p.when)}</small></div><div class="actions"><a class="button primary" href="${now}">${p.id === 'home' ? '지금 메인' : '새 양식'}</a><a class="button" href="${old}">이전 양식</a></div></li>`;
  };
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="tools/site/legacy.mjs">
<meta name="robots" content="noindex,follow">
<title>이전 양식 모아 보기 | ${esc(site.name)}</title>
<link rel="icon" href="../assets/favicon.svg">
<link rel="stylesheet" href="../assets/fonts/pretendard/pretendard.css">
<link rel="stylesheet" href="../assets/common.css">
<style>
.lg-list { list-style: none; margin: 0; padding: 0; border-top: 2px solid var(--ink); }
.lg-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 16px 0; border-bottom: 1px solid var(--line); }
.lg-row b { display: block; font-size: 18px; }
.lg-row small { color: var(--muted); font-size: var(--fs-small); }
.lg-row .button { padding: 10px 14px; font-size: var(--fs-small); }
</style>
</head>
<body data-accent="home">
<a class="skip" href="#main">본문으로 이동</a>
<header class="header"><div class="wrap header-inner">
  <a class="brand" href="../"><span class="brand-mark">${esc(site.mark)}</span>${esc(site.name)}<small>${esc(site.tagline)}</small></a>
  <nav class="nav" aria-label="주 메뉴">${site.nav.filter((n) => !n.hidden).map((n) => `<a href="../${esc(n.href)}">${esc(n.text)}</a>`).join('')}</nav>
</div></header>
<main id="main">
<section class="section" style="border-top:0"><div class="wrap">
  <div class="home-head"><span class="micro">보관</span><h1 style="font-size:var(--fs-h2)">이전 양식 모아 보기</h1><p>지금 사이트와 바꾸기 전 양식을 나란히 볼 수 있게 남겨 둔 페이지입니다. 이전 양식은 검색 결과에 나오지 않게 해 두었습니다.</p></div>
  <ul class="lg-list">${PAGES.map(row).join('')}</ul>
</div></section>
</main>
<footer class="footer"><div class="wrap"><span>© 2026 ${esc(site.name)}</span><span><a href="../">메인으로 →</a></span></div></footer>
</body>
</html>
`;
}

rmSync(join(ROOT, OUT), { recursive: true, force: true });
const restored = new Map(); // restored path → blob
for (const p of PAGES) console.log(`wrote ${copyPage(p, restored)}  (${p.commit}:${p.src ?? `${p.id}/index.html`})`);
writeFileSync(join(ROOT, OUT, 'index.html'), hub());
console.log(`wrote ${OUT}/index.html (hub)`);
console.log(`restored ${restored.size} file(s) that changed or were removed since:`);
for (const f of [...restored.keys()].sort()) console.log(`  ${f}`);
