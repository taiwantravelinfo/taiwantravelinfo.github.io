#!/usr/bin/env python3
"""Read-only tracking, favicon, social tags and sitemap validation."""
from collections import Counter
from pathlib import Path
import json
import re
import struct
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit
from sync_site_metadata import ROOT, ORIGIN, IMAGE, GTM, Tags, pages


def check():
    targets = pages()
    assert targets, 'No public pages found'
    for path in targets:
        source = path.read_text()
        head = source[:source.lower().index('</head>')]
        parsed = Tags()
        parsed.feed(head)
        metadata = [(attrs.get('property', attrs.get('name')),attrs.get('content','')) for tag,attrs in parsed.tags if tag == 'meta']
        counts = Counter(key for key,value in metadata)
        meta = dict(metadata)
        for key in ['description','og:type','og:title','og:description','og:url','og:image','og:image:width','og:image:height','twitter:card','twitter:image']:
            assert counts[key] == 1 and meta[key].strip(), f'{path}: missing or duplicate {key}'
        assert parsed.title.strip(), f'{path}: missing title'
        assert meta['og:image'] == IMAGE and meta['twitter:image'] == IMAGE, path
        assert meta['og:image:width'] == '1200' and meta['og:image:height'] == '630', path
        canonical = [attrs for tag,attrs in parsed.tags if tag == 'link' and attrs.get('rel') == 'canonical']
        assert len(canonical) == 1 and canonical[0]['href'].startswith(ORIGIN + '/'), path
        assert meta['og:url'] == canonical[0]['href'], path
        assert len(re.findall(r'<script\b[^>]*src=["\'][^"\']*js/analytics\.js["\']',source,re.I)) == 1, path
        assert source.count(f'ns.html?id={GTM}') == 1, path
        assert len([1 for tag,attrs in parsed.tags if tag == 'script' and attrs.get('src','').endswith('js/site-meta.js')]) == 1, path
        icons = [attrs for tag,attrs in parsed.tags if tag == 'link' and attrs.get('rel') in ['icon','apple-touch-icon']]
        assert len(icons) == 5, path
        for icon in icons:
            assert (ROOT/icon['href'].lstrip('/')).is_file(), f'{path}: broken icon {icon}'
        for tag,attrs in parsed.tags:
            if tag == 'script' and attrs.get('src','').endswith(('js/analytics.js','js/site-meta.js')):
                assert (path.parent/attrs['src']).resolve().is_file(), f'{path}: bad relative script path'
            if attrs.get('hreflang'):
                assert '/cafe.html?article=' not in attrs.get('href',''), f'{path}: legacy wrong language article'
        for block in re.findall(r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script>',head,re.I):
            json.loads(block)
    for size in [32,48,96,180]:
        filename = 'apple-touch-icon.png' if size == 180 else f'favicon-{size}x{size}.png'
        png = (ROOT/'assets'/filename).read_bytes()
        assert png[:8] == b'\x89PNG\r\n\x1a\n'
        assert struct.unpack('>II',png[16:24]) == (size,size)
    assert (ROOT/'favicon.ico').read_bytes()[:4] == b'\x00\x00\x01\x00'
    assert (ROOT/'assets/social-share.jpg').stat().st_size > 10000
    sitemap = ET.parse(ROOT/'sitemap.xml')
    for node in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc'):
        relative = urlsplit(node.text).path.lstrip('/') or 'index.html'
        assert (ROOT/relative).is_file(), f'Sitemap URL has no local page: {node.text}'
    assert 'https://taiwantravelinfo.github.io/sitemap.xml' in (ROOT/'robots.txt').read_text()
    print(f'Passed: {len(targets)} public pages; single GTM entry, fallback iframe, canonical, static previews, icons, script paths, structured data and sitemap.')


if __name__ == '__main__':
    check()
