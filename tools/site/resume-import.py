# Import the resume exported from the local career editor (career-page) into content/pages/resume.json.
#
#   python tools/site/resume-import.py <exported resume .html>
#   node tools/site/build.mjs resume            → preview/resume/index.html
#   node tools/site/build.mjs resume --publish  → resume/index.html
#
# Only the "content" key of resume.json is replaced. Page settings that do not come from the editor
# (section names, facts, links to the case pages in "cases", projects added from the portfolio in "add",
# other cases) stay as they are. Projects with "sync": true are drawn from the portfolio, not the editor text.
# The parser follows the editor's export markup (class names such as project, employer, operation).
# If the editor changes that markup, the counts printed at the end will show it.
import html as H
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'content' / 'pages' / 'resume.json'


def text(s):
    return H.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()


def one(pattern, s):
    m = re.search(pattern, s or '', flags=re.S)
    return (m.group(1) or '') if m else ''


def every(pattern, s):
    return re.findall(pattern, s or '', flags=re.S)


def projects(block):
    out = []
    for pid, inner in every(r'<article class="project" id="([^"]+)">(.*?)</article>', block):
        out.append({
            'id': pid,
            'when': text(one(r'<div class="project-index"><span>\d+</span><p>(.*?)</p>', inner)),
            'category': text(one(r'<span class="category">(.*?)</span>', inner)),
            'title': text(one(r'<h3>(.*?)</h3>', inner)),
            'client': text(one(r'<p class="client">(.*?)</p>', inner)),
            'roles': [text(r) for r in every(r'<span>(.*?)</span>', one(r'<div class="roles">(.*?)</div>', inner))],
            'items': [text(li) for li in every(r'<li>(.*?)</li>', one(r'<ul class="achievements">(.*?)</ul>', inner))],
        })
    return out


def heading(block):
    return {
        'eyebrow': text(one(r'<span class="eyebrow">(.*?)</span>', block)),
        'heading': text(one(r'<h2>(.*?)</h2>', block)),
        'note': text(one(r'<div class="section-heading">.*?</div><p>(.*?)</p>', block)),
    }


def parse(src):
    body = src[src.find('<body'):]
    section = lambda sid: one(r'<section id="%s" class="resume-section[^"]*">(.*?)</section>' % sid, body)
    intro = one(r'<div class="intro">(.*?)</div><aside', body)
    content = {
        'profile': {
            'role': text(one(r'<span class="eyebrow">(.*?)</span>', intro)),
            'name': text(one(r'<p class="profile-name">(.*?)</p>', intro)),
            'title': text(one(r'<h1>(.*?)</h1>', intro)).split('\n'),
            'lead': text(one(r'</h1><p>(.*?)</p>', intro)),
            'email': text(one(r'href="mailto:([^"]+)"', intro)),
            'material': H.unescape(one(r'<a href="(https://drive[^"]+)"', intro)),
            'domains': [text(x) for x in every(r'<span>(.*?)</span>', one(r'<div class="domain-labels">(.*?)</div>', intro))],
            'expertise': [{'title': text(t), 'text': text(p)} for t, p in every(r'<div class="skill"><span class="skill-number">\d+</span><div><h2>(.*?)</h2><p>(.*?)</p>', body)],
        },
        'highlights': [text(li) for li in every(r'<li>(.*?)</li>', one(r'<section class="highlights"[^>]*>(.*?)</section>', body))],
        'sections': [],
    }
    secs = content['sections']
    for sid in ('ax', 'hackathon', 'personal'):
        b = section(sid)
        s = {'id': sid, **heading(b), 'type': 'projects', 'projects': projects(b)}
        if '<div class="award-banner">' in b:
            s['award'] = {
                'title': text(one(r'<div class="award-banner">.*?<h3>(.*?)</h3>', b)),
                'text': text(one(r'<div class="award-banner">.*?<p>(.*?)</p>', b)),
            }
        secs.append(s)
    b = section('career')
    employers = []
    for p in b.split('<div class="employer">')[1:]:
        overview = one(r'<div class="employer-overview">(.*?)</div>', p)
        employers.append({
            'when': text(one(r'<span class="eyebrow">(.*?)</span>', p)),
            'name': text(one(r'<h3>(.*?)</h3>', p)),
            'role': text(one(r'<p class="employer-role">(.*?)</p>', p)),
            'overview': text(one(r'<p>(.*?)</p>', overview)),
            'items': [text(li) for li in every(r'<li>(.*?)</li>', overview)],
            'projects': projects(p),
        })
    secs.append({'id': 'career', **heading(b), 'type': 'career', 'employers': employers})
    b = section('operations')
    secs.append({'id': 'operations', **heading(b), 'type': 'operations', 'items': [
        {'cadence': text(c), 'title': text(t), 'text': text(x)}
        for c, t, x in every(r'<span class="cadence">(.*?)</span><h3>(.*?)</h3><p>(.*?)</p>', b)]})
    b = section('education')
    secs.append({
        'id': 'education', **heading(b), 'type': 'education',
        'items': [{'when': text(w), 'title': text(t), 'text': text(x)}
                  for w, t, x in every(r'<article class="education-item"><span>(.*?)</span><div><h3>(.*?)</h3><p>(.*?)</p>', b)],
        'toolkit': [[text(t), text(x)] for t, x in every(r'<div><h3>(.*?)</h3><p>(.*?)</p></div>', one(r'<div class="toolkit">(.*?)</div><div class="qualifications">', b))],
        'qualifications': {
            'title': text(one(r'<div class="qualifications"><h3>(.*?)</h3>', b)),
            'text': text(one(r'<div class="qualifications"><h3>.*?</h3><p>(.*?)</p>', b)),
        },
    })
    return content


def all_projects(content):
    for s in content['sections']:
        yield from s.get('projects', [])
        for e in s.get('employers', []):
            yield from e['projects']


def main():
    if len(sys.argv) != 2:
        sys.exit('usage: python tools/site/resume-import.py <exported resume .html>')
    content = parse(Path(sys.argv[1]).read_text(encoding='utf-8'))
    if not content['profile']['name'] or not content['sections'][0]['projects']:
        sys.exit('Not imported: the file does not look like a career editor export.')
    page = json.loads(TARGET.read_text(encoding='utf-8'))
    page['content'] = content
    TARGET.write_text(json.dumps(page, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    ids = {p['id'] for p in all_projects(content)}
    print(f'wrote {TARGET.relative_to(ROOT)}')
    for s in content['sections']:
        n = len(s.get('projects') or s.get('employers') or s.get('items') or [])
        print(f"  {s['id']}: {n}")
    added = {a['id'] for a in page.get('add', [])}
    linked = [k for k in page.get('cases', {}) if k in ids or k in added]
    lost = [k for k in page.get('cases', {}) if k not in ids and k not in added]
    print(f'  case links kept: {len(linked)}')
    if lost:
        print('  case links whose project id is gone (fix "cases" in resume.json): ' + ', '.join(lost))


if __name__ == '__main__':
    main()
