"""Render public reasoning sections from editable JSON.

Run from any directory: python tools/render-explanations.py
Uses only the Python standard library. It replaces its own comment-delimited
blocks and preserves each existing case's other sections, branding and text.

Interview notes are no longer generated or linked from the public site.
"""
from pathlib import Path
from html import escape
import json,re

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'content'/'explanations'
BASE='https://jaydensong0401.github.io/'
GENERATED='<meta name="generator" content="tools/site/build.mjs">'
NAME=json.loads((ROOT/'content'/'site.json').read_text(encoding='utf-8'))['name']  # shared with the rest of the site

def text(value):
    if value is None:return ''
    if isinstance(value,str):return value
    if isinstance(value,list):return ' / '.join(text(v) for v in value)
    if isinstance(value,dict):return ' · '.join(text(v) for v in value.values())
    return str(value)

def inline(value):
    s=escape(text(value))
    s=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',s)
    s=re.sub(r'`([^`]+)`',r'<code>\1</code>',s)
    return s

def paragraphs(value):
    return ''.join('<p>'+inline(p)+'</p>' for p in text(value).split('\n\n') if p.strip())

def block_replace(html,name,content,before=None):
    start='<!-- portfolio:'+name+':start -->';end='<!-- portfolio:'+name+':end -->'
    block=start+'\n'+content+'\n'+end
    pattern=re.escape(start)+r'.*?'+re.escape(end)
    if re.search(pattern,html,re.S):return re.sub(pattern,lambda _:block,html,count=1,flags=re.S)
    if before and before in html:return html.replace(before,block+'\n'+before,1)
    raise ValueError('No insertion target for '+name)

def first_section(html,anchor):
    match=re.search(r'<section\b[^>]*\bid=[\"\']'+re.escape(anchor)+r'[\"\'][^>]*>',html)
    if not match:raise ValueError('Missing existing case anchor: '+anchor)
    return match.group(0)

def public_section(p):
    cards=[]
    for i,s in enumerate(p['publicSections'],1):
        cards.append('<article class="ex-problem"><div class="ex-problem-top"><span>문제 '+str(i)+'</span><h3>'+inline(s['title'])+'</h3></div>'
          +'<div class="ex-story"><h4>문제와 원인</h4>'+paragraphs(s['problem'])+paragraphs(s['cause'])+'</div>'
          +'<div class="ex-story"><h4>선택한 해결과 이유</h4>'+paragraphs(s['decision'])+paragraphs(s['why'])+'</div>'
          +'<div class="ex-story"><h4>감수한 점</h4>'+paragraphs(s['tradeoff'])+'</div>'
          +'<div class="ex-evidence"><h4>확인한 근거</h4>'+paragraphs(s['evidence'])+'<h4>다음 확인</h4>'+paragraphs(s['nextCheck'])+'</div></article>')
    return '<section class="reasoning-section" id="problem-solving"><div class="ex-wrap"><header class="ex-section-head"><div><span class="ex-kicker">PROBLEM · DECISION · EVIDENCE</span><h2>문제를 정의하고,<br>해결의 기준을 정한 과정.</h2></div></header><div class="ex-problems">'+''.join(cards)+'</div><p class="ex-reading-note">프로젝트의 동작·설계 근거와 실제 사용 효과는 구분해 설명합니다.</p></div></section>'

def main():
    index=json.loads((DATA/'index.json').read_text(encoding='utf-8'))
    projects=[]
    for meta in index['projects']:
        p=json.loads((DATA/(meta['id']+'.json')).read_text(encoding='utf-8'));p.update(meta);projects.append(p)
        source=ROOT/p['id']/'index.html';html=source.read_text(encoding='utf-8')
        if GENERATED in html:continue  # pages made by tools/site/build.mjs keep their own sections
        if 'assets/explanations.css' not in html:html=html.replace('</head>','<link rel="stylesheet" href="../assets/explanations.css"></head>',1)
        content=public_section(p)
        if '<!-- portfolio:reasoning:start -->' in html:html=block_replace(html,'reasoning',content)
        else:html=block_replace(html,'reasoning',content,before=first_section(html,p['insertBefore']))
        source.write_text(html,encoding='utf-8')
    sitemap=ROOT/'sitemap.xml';xml=sitemap.read_text(encoding='utf-8')
    modified={'':index['updated']}
    for p in projects:
        modified[p['id']+'/']=p.get('updated',index['updated'])
    for route,date in modified.items():
        loc='<loc>'+BASE+route+'</loc>'
        if loc not in xml:xml=xml.replace('</urlset>','<url>'+loc+'<lastmod>'+date+'</lastmod></url></urlset>')
        else:xml=re.sub('(<url>\\s*'+re.escape(loc)+r'\s*<lastmod>)([^<]*)(</lastmod>)',lambda m:m.group(1)+max(m.group(2),date)+m.group(3),xml)  # never move a newer date back
    sitemap.write_text(xml,encoding='utf-8')
    print('Rendered',len(projects),'projects checked. Interview pages are not generated.')

if __name__=='__main__':main()
