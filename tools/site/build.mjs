// Build a case page from content JSON.
//   node tools/site/build.mjs wiki-chatbot            → preview/wiki-chatbot/index.html (placeholders allowed)
//   node tools/site/build.mjs wiki-chatbot --publish  → wiki-chatbot/index.html (fails if any placeholder is left)
// Content: content/site.json + content/pages/<id>.json · Renderer: assets/render/case-page.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderCasePage } from '../../assets/render/case-page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [id, flag] = process.argv.slice(2);
if (!id) {
  console.error('usage: node tools/site/build.mjs <page-id> [--publish]');
  process.exit(2);
}
const publish = flag === '--publish';
const readJSON = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'));
const site = await readJSON('content/site.json');
const page = await readJSON(`content/pages/${id}.json`);

const previewBar = `<div class="preview-bar"><div class="wrap">
  <span><b>시범 페이지</b> · ${page.name}</span>
  <span><span class="ph">노란 표시</span>는 아직 확인이 필요한 내용입니다. 번호는 docs/input-form.md 항목, "확인"은 저장소 기록에서 가져와 확인이 필요한 값입니다.</span>
  <a href="../design-spec/">디자인 규격 보기 →</a>
</div></div>`;

const { html, missing } = renderCasePage(site, page, publish
  ? { root: '../', mode: 'publish' }
  : { root: '../../', mode: 'preview', noindex: true, extraHead: '<link rel="stylesheet" href="../preview.css">\n', topBar: previewBar });

if (publish && missing.length) {
  console.error(`Not published: ${missing.length} placeholder(s) left in content/pages/${id}.json`);
  for (const m of missing) console.error(`  - ${m}`);
  process.exit(1);
}
const out = publish ? `${id}/index.html` : `preview/${id}/index.html`;
await mkdir(join(ROOT, dirname(out)), { recursive: true });
await writeFile(join(ROOT, out), html, 'utf8');
console.log(`wrote ${out} (${publish ? 'publish' : 'preview'}, ${missing.length} placeholder(s))`);
