#!/usr/bin/env python3
"""Keep tracking fallback, favicons and crawler-readable social tags on public pages.

Run after adding pages: python3 scripts/sync_site_metadata.py
Only root HTML, blog articles and app pages that load js/analytics.js are included.
"""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import re
import os

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://taiwantravelinfo.github.io'
IMAGE = ORIGIN + '/assets/social-share.jpg'
GTM = 'GTM-N38CZ8XN'
MARKER_START = '  <!-- Site identity and sharing: maintained by scripts/sync_site_metadata.py -->'
MARKER_END = '  <!-- End site identity and sharing -->'
FALLBACK_DESCRIPTION = '探索台灣景點、在地美食、全台活動與旅行靈感。 / Explore Taiwan attractions, food, events and travel ideas.'


class Tags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []
        self.title = ''
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))
        if tag == 'title':
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def pages():
    candidates = list(ROOT.glob('*.html')) + list((ROOT/'blog').rglob('*.html')) + list((ROOT/'app').glob('*.html'))
    return sorted(path for path in candidates if re.search(r'<script\b[^>]*src=["\'][^"\']*js/analytics\.js["\']', path.read_text(), re.I))


def tag_attrs(tag):
    parser = Tags()
    parser.feed(tag)
    return parser.tags[0][1] if parser.tags else {}


def sync(path):
    source = path.read_text()
    head_end = source.lower().index('</head>')
    head, tail = source[:head_end], source[head_end:]
    # Remove the generated block first; all other SEO, structured data and page scripts are retained.
    head = re.sub(re.escape(MARKER_START) + r'[\s\S]*?' + re.escape(MARKER_END) + r'\n?', '', head)
    parser = Tags()
    parser.feed(head)
    meta = {attrs.get('property', attrs.get('name')): attrs.get('content', '') for tag, attrs in parser.tags if tag == 'meta'}
    links = [attrs for tag, attrs in parser.tags if tag == 'link']
    title = parser.title.strip() or '台灣吃喝玩樂｜Taiwan Roam'
    description = meta.get('description') or FALLBACK_DESCRIPTION
    relative = path.relative_to(ROOT).as_posix()
    public_path = '/' if relative == 'index.html' else '/' + relative
    canonical = next((link['href'] for link in links if link.get('rel') == 'canonical' and link.get('href')), ORIGIN + public_path)
    html_lang = re.search(r'<html\b[^>]*\blang=["\']([^"\']+)', head, re.I)
    lang = html_lang.group(1) if html_lang else 'zh-TW'
    locale = {'zh-TW':'zh_TW', 'zh-Hant':'zh_TW', 'en':'en_US', 'ja':'ja_JP'}.get(lang, lang.replace('-', '_'))
    article = relative.startswith('blog/') or path.name in {'report_info.html','michelin_info.html','cafe_info.html','spot_info.html','event_info.html'}
    attributes = {
        'og:type': 'article' if article else 'website', 'og:site_name':'台灣吃喝玩樂 Taiwan Roam',
        'og:locale':locale, 'og:title':title, 'og:description':description, 'og:url':canonical,
        'og:image':IMAGE, 'og:image:secure_url':IMAGE, 'og:image:type':'image/jpeg',
        'og:image:width':'1200', 'og:image:height':'630', 'og:image:alt':'台灣吃喝玩樂 Taiwan Roam — Taiwan travel, food and events',
        'twitter:card':'summary_large_image', 'twitter:title':title, 'twitter:description':description,
        'twitter:image':IMAGE, 'twitter:image:alt':'台灣吃喝玩樂 Taiwan Roam — Taiwan travel, food and events'
    }
    def clean_meta(match):
        attrs = tag_attrs(match.group())
        key = attrs.get('property', attrs.get('name', ''))
        return '' if key in attributes else match.group()
    head = re.sub(r'<meta\b[^>]*>', clean_meta, head, flags=re.I)
    def clean_link(match):
        attrs = tag_attrs(match.group())
        # These legacy "translations" point to a coffee list that no longer
        # resolves ?article=; advertising it as the matching article harms hreflang.
        if relative.startswith('blog/') and attrs.get('hreflang') and '/cafe.html?article=' in attrs.get('href', ''):
            return ''
        return '' if attrs.get('rel') in {'icon','shortcut icon','apple-touch-icon','apple-touch-icon-precomposed'} else match.group()
    head = re.sub(r'<link\b[^>]*>', clean_link, head, flags=re.I)
    block = [MARKER_START,
        '  <link rel="icon" type="image/x-icon" href="/favicon.ico">',
        '  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32x32.png">',
        '  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48x48.png">',
        '  <link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon-96x96.png">',
        '  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">']
    if not meta.get('description'):
        block.append(f'  <meta name="description" content="{escape(description, quote=True)}">')
    if not any(link.get('rel') == 'canonical' for link in links):
        block.append(f'  <link rel="canonical" href="{escape(canonical, quote=True)}">')
    for key, value in attributes.items():
        kind = 'property' if key.startswith('og:') else 'name'
        block.append(f'  <meta {kind}="{key}" content="{escape(value, quote=True)}">')
    # Static article hreflang pairs differ by slug; preserve those mappings.
    if path.parent == ROOT and path.name in {'events.html','event_info.html','spot_info.html','cafe_info.html'} and not any(link.get('hreflang') for link in links):
        for alternate in ['zh-TW','en','ja','ko','es','de','th','vi','ms','fil','hi','id','x-default']:
            href = canonical if alternate in {'zh-TW','x-default'} else canonical + '?lang=' + alternate
            block.append(f'  <link rel="alternate" hreflang="{alternate}" href="{escape(href, quote=True)}">')
    script_path = Path(os.path.relpath(ROOT/'js/site-meta.js', path.parent)).as_posix()
    block.append(f'  <script src="{script_path}" defer></script>')
    block.append(MARKER_END)
    # Place metadata early, after the title, rather than after a large embedded stylesheet.
    insertion = re.search(r'</title>', head, re.I)
    offset = insertion.end() if insertion else head.lower().index('<head>') + len('<head>')
    head = head[:offset] + '\n' + '\n'.join(block) + '\n  ' + head[offset:].lstrip()
    head = re.sub(r'(?m)^[ \t]+$', '', head)
    head = re.sub(r'\n(?:[ \t]*\n){2,}', '\n\n', head)
    result = head + tail
    if f'ns.html?id={GTM}' not in result:
        snippet = f'\n  <!-- Google Tag Manager (noscript) -->\n  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id={GTM}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>\n  <!-- End Google Tag Manager (noscript) -->'
        result = re.sub(r'(<body\b[^>]*>)', lambda match: match.group() + snippet, result, count=1, flags=re.I)
    path.write_text(result)


if __name__ == '__main__':
    targets = pages()
    for target in targets:
        sync(target)
    print(f'Updated identity, sharing metadata and GTM fallback on {len(targets)} public pages.')
