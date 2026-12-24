#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SEO & Google AdSense Launch Readiness Auditor for tools.ucncn.cn
Checks:
  - privacy.html / about.html (ZH & EN) + llms.txt + robots.txt + sitemap.xml
  - Every tool HTML page (ZH >= 300 CJK+word tokens, EN >= 200 English words in guide)
  - Every tool HTML page has WebApplication + FAQPage JSON-LD
  - Zero unexpected Hanzi in /en/
"""

import os
import re
import json
import html as html_lib
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.abspath(__file__))
SKIP = {'index.html', '404.html', 'dev.html', 'privacy.html', 'about.html'}


def strip_tags(s):
    s = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', s, flags=re.S)
    s = re.sub(r'<[^>]+>', ' ', s)
    return html_lib.unescape(re.sub(r'\s+', ' ', s)).strip()


def check_dir(base, is_en=False):
    pages = sorted([f for f in os.listdir(base) if f.endswith('.html') and f not in SKIP])
    weak = []
    for fn in pages:
        txt = open(os.path.join(base, fn), 'r', encoding='utf-8').read()
        has_faq = 'FAQPage' in txt
        has_webapp = 'WebApplication' in txt
        m_guide = re.search(r'<article[^>]*class=["\'][^"\']*guide-article[^"\']*["\'][^>]*>(.*?)</article>', txt, re.S)
        guide_txt = strip_tags(m_guide.group(1)) if m_guide else ''
        if is_en:
            metric = len(re.findall(r'[A-Za-z0-9]+', guide_txt))
            min_ok = 200
            cleaned = txt.replace('🇨🇳 中文', '')
            if fn == 'rmb-capital.html':
                cleaned = re.sub(r'[零壹贰叁肆伍陆柒捌玖拾佰仟万亿元角分整负]', '', cleaned)
            hanzi = re.findall(r'[\u4e00-\u9fff]+', cleaned)
        else:
            metric = len(re.findall(r'[\u4e00-\u9fff]', guide_txt)) + len(re.findall(r'[A-Za-z0-9]+', guide_txt))
            min_ok = 300
            hanzi = []
        if metric < min_ok or not has_faq or not has_webapp or hanzi:
            weak.append((fn, metric, has_faq, has_webapp, len(hanzi)))
    return len(pages), weak


def main():
    required = ['llms.txt', 'robots.txt', 'sitemap.xml', 'privacy.html', 'about.html', 'en/privacy.html', 'en/about.html']
    missing = [r for r in required if not os.path.exists(os.path.join(ROOT, r))]
    ET.parse(os.path.join(ROOT, 'sitemap.xml'))
    zh_n, zh_weak = check_dir(ROOT, False)
    en_n, en_weak = check_dir(os.path.join(ROOT, 'en'), True)

    print(f'Required site files missing: {missing or "None"}')
    print(f'ZH tools checked: {zh_n}, issues: {len(zh_weak)}')
    for item in zh_weak:
        print('  ZH ISSUE:', item)
    print(f'EN tools checked: {en_n}, issues: {len(en_weak)}')
    for item in en_weak:
        print('  EN ISSUE:', item)
    if missing or zh_weak or en_weak:
        raise SystemExit(1)
    print('ALL ADSENSE & SEO GATES PASSED!')


if __name__ == '__main__':
    main()
