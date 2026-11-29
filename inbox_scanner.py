#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools.ucncn.cn Inbox Scanner & Metadata Extractor
Usage:
    python tools/inbox_scanner.py         # Scan inbox and output pending files with inferred metadata
"""

import os, sys, glob, re, json
from bs4 import BeautifulSoup

INBOX_DIR = os.path.join(os.path.dirname(__file__), "inbox")
DONE_DIR = os.path.join(INBOX_DIR, "done")

def scan_inbox():
    if not os.path.exists(INBOX_DIR):
        print(json.dumps({"status": "empty", "files": []}))
        return

    # Find files in inbox/ directly (not in done/, and ignore README.md / hidden files)
    items = [
        f for f in glob.glob(os.path.join(INBOX_DIR, "*"))
        if os.path.isfile(f) and not os.path.basename(f).lower().startswith("readme") and not os.path.basename(f).startswith(".")
    ]
    
    if not items:
        print(json.dumps({"status": "empty", "files": [], "message": "Inbox 目前为空，没有待处理文件。"}))
        return

    results = []
    for fpath in items:
        fname = os.path.basename(fpath)
        ext = os.path.splitext(fname)[1].lower()
        size_bytes = os.path.getsize(fpath)
        
        info = {
            "filename": fname,
            "path": fpath,
            "size_kb": round(size_bytes / 1024, 2),
            "ext": ext,
            "inferred": {}
        }
        
        if ext in [".html", ".htm"]:
            try:
                with open(fpath, "r", encoding="utf-8", errors="ignore") as fp:
                    content = fp.read()
                soup = BeautifulSoup(content, "html.parser")
                
                title = soup.title.string.strip() if soup.title and soup.title.string else ""
                meta_desc = ""
                desc_tag = soup.find("meta", attrs={"name": "description"})
                if desc_tag and desc_tag.get("content"):
                    meta_desc = desc_tag["content"].strip()
                
                h1_text = ""
                h1_tag = soup.find("h1")
                if h1_tag:
                    h1_text = h1_tag.get_text().strip()
                
                # Check language
                has_chinese = bool(re.search(r"[\u4e00-\u9fa5]", content))
                lang_detected = "zh" if has_chinese else "en"
                
                # Inferred slug from filename
                base_slug = re.sub(r"[^a-zA-Z0-9_-]", "", os.path.splitext(fname)[0].lower())
                base_slug = re.sub(r"[-_](?:zh|en|cn|draft|v\d+)$", "", base_slug)
                
                info["inferred"] = {
                    "title": title or h1_text,
                    "h1": h1_text,
                    "description": meta_desc,
                    "language": lang_detected,
                    "suggested_slug": base_slug
                }
            except Exception as e:
                info["error"] = str(e)
                
        results.append(info)
        
    output = {
        "status": "pending_files",
        "count": len(results),
        "files": results
    }
    print(json.dumps(output, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    scan_inbox()
