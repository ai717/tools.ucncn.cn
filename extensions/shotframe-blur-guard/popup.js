(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function setStatus(msg, isErr) {
    var el = $('status-msg');
    el.style.color = isErr ? '#c53030' : '#2e7d4a';
    el.textContent = msg;
  }

  function getActiveTab(cb) {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (!tabs || !tabs[0]) { setStatus('未找到当前标签页', true); return; }
      cb(tabs[0]);
    });
  }

  /* Injected Function 1: Auto-Blur sensitive text nodes in page DOM */
  function pageAutoBlur(opts) {
    var patterns = [];
    if (opts.email) {
      patterns.push(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g);
    }
    if (opts.money) {
      // Currency symbols + numbers, or Chinese currency amounts
      patterns.push(/(?:[$€£¥￥]\s?\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2})?\s?(?:元|万元|USD|CNY|RMB))/g);
    }
    if (opts.secret) {
      // Mainland CN mobile, API keys (sk-..., ghp_..., AIza...), 11+ digit card/ID runs
      patterns.push(/(?:\+?86[-\s]?)?1[3-9]\d{9}|(?:sk-|pk_|ghp_|AIza)[A-Za-z0-9_-]{12,}|\b\d{12,19}\b/g);
    }
    if (patterns.length === 0) return 0;

    // Inject blur stylesheet once
    if (!document.getElementById('sf-blur-style')) {
      var st = document.createElement('style');
      st.id = 'sf-blur-style';
      st.textContent = '.sf-pii-blurred{filter:blur(7px)!important;-webkit-filter:blur(7px)!important;background:rgba(0,0,0,0.06);border-radius:4px;user-select:none!important;transition:filter .15s;} .sf-el-blurred{filter:blur(9px)!important;-webkit-filter:blur(9px)!important;transition:filter .15s;}';
      (document.head || document.documentElement).appendChild(st);
    }

    var skipTags = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, CODE: 0 };
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = node.parentNode;
        if (!p || skipTags[p.tagName]) return NodeFilter.FILTER_REJECT;
        if (p.classList && (p.classList.contains('sf-pii-blurred') || p.classList.contains('sf-el-blurred'))) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    var textNodes = [];
    var n;
    while ((n = walker.nextNode())) textNodes.push(n);

    var hitCount = 0;
    textNodes.forEach(function (tNode) {
      var txt = tNode.nodeValue;
      var matches = [];
      patterns.forEach(function (re) {
        re.lastIndex = 0;
        var m;
        while ((m = re.exec(txt)) !== null) {
          matches.push({ start: m.index, end: m.index + m[0].length, str: m[0] });
          if (m.index === re.lastIndex) re.lastIndex++;
        }
      });
      if (matches.length === 0) return;

      // Sort & merge overlapping intervals
      matches.sort(function (a, b) { return a.start - b.start; });
      var merged = [matches[0]];
      for (var i = 1; i < matches.length; i++) {
        var last = merged[merged.length - 1];
        if (matches[i].start <= last.end) {
          last.end = Math.max(last.end, matches[i].end);
        } else {
          merged.push(matches[i]);
        }
      }

      var frag = document.createDocumentFragment();
      var cursor = 0;
      merged.forEach(function (rg) {
        if (rg.start > cursor) {
          frag.appendChild(document.createTextNode(txt.slice(cursor, rg.start)));
        }
        var sp = document.createElement('span');
        sp.className = 'sf-pii-blurred';
        sp.setAttribute('data-sf-blurred', '1');
        sp.textContent = txt.slice(rg.start, rg.end);
        frag.appendChild(sp);
        hitCount++;
        cursor = rg.end;
      });
      if (cursor < txt.length) {
        frag.appendChild(document.createTextNode(txt.slice(cursor)));
      }
      if (tNode.parentNode) tNode.parentNode.replaceChild(frag, tNode);
    });

    return hitCount;
  }

  /* Injected Function 2: Interactive Click-to-Blur Picker Mode */
  function pageEnablePicker() {
    if (!document.getElementById('sf-blur-style')) {
      var st = document.createElement('style');
      st.id = 'sf-blur-style';
      st.textContent = '.sf-pii-blurred{filter:blur(7px)!important;-webkit-filter:blur(7px)!important;background:rgba(0,0,0,0.06);border-radius:4px;user-select:none!important;} .sf-el-blurred{filter:blur(9px)!important;-webkit-filter:blur(9px)!important;}';
      (document.head || document.documentElement).appendChild(st);
    }
    if (window.__sfPickerActive) return 'already';
    window.__sfPickerActive = true;

    var banner = document.createElement('div');
    banner.id = 'sf-picker-banner';
    banner.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#191914;color:#fff;padding:8px 16px;border-radius:999px;font:600 13px/1.4 sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3);pointer-events:none;';
    banner.textContent = '🎯 点选网页任意块即可糊码 / 再次点击取消 · 按 Esc 完成退出';
    document.body.appendChild(banner);

    var hovered = null;
    var prevOutline = '';

    function onOver(e) {
      if (!window.__sfPickerActive) return;
      var t = e.target;
      if (!t || t === document.body || t === document.documentElement) return;
      if (hovered && hovered !== t) hovered.style.outline = prevOutline;
      hovered = t;
      prevOutline = t.style.outline || '';
      t.style.outline = '2px dashed #ef4444';
    }
    function onClick(e) {
      if (!window.__sfPickerActive) return;
      e.preventDefault();
      e.stopPropagation();
      var t = e.target;
      if (!t || t === document.body || t === document.documentElement) return;
      if (t.classList.contains('sf-el-blurred')) {
        t.classList.remove('sf-el-blurred');
        t.removeAttribute('data-sf-blurred');
      } else {
        t.classList.add('sf-el-blurred');
        t.setAttribute('data-sf-blurred', '1');
      }
    }
    function cleanup() {
      window.__sfPickerActive = false;
      if (hovered) hovered.style.outline = prevOutline;
      var b = document.getElementById('sf-picker-banner');
      if (b) b.remove();
      document.removeEventListener('mouseover', onOver, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey, true);
    }
    function onKey(e) {
      if (e.key === 'Escape') cleanup();
    }

    document.addEventListener('mouseover', onOver, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);
    return 'started';
  }

  /* Injected Function 3: Unblur All */
  function pageUnblurAll() {
    var count = 0;
    document.querySelectorAll('.sf-el-blurred').forEach(function (el) {
      el.classList.remove('sf-el-blurred');
      el.removeAttribute('data-sf-blurred');
      count++;
    });
    document.querySelectorAll('span.sf-pii-blurred').forEach(function (sp) {
      var txt = document.createTextNode(sp.textContent);
      if (sp.parentNode) sp.parentNode.replaceChild(txt, sp);
      count++;
    });
    return count;
  }

  $('btn-auto-blur').addEventListener('click', function () {
    var opts = {
      email: $('chk-email').checked,
      money: $('chk-money').checked,
      secret: $('chk-secret').checked
    };
    getActiveTab(function (tab) {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: pageAutoBlur,
        args: [opts]
      }, function (res) {
        if (chrome.runtime.lastError) {
          setStatus('当前页面受浏览器保护，无法注入', true);
          return;
        }
        var n = (res && res[0] && res[0].result) || 0;
        setStatus(n > 0 ? ('已自动糊掉 ' + n + ' 处敏感信息') : '未检测到新的匹配项');
      });
    });
  });

  $('btn-pick-blur').addEventListener('click', function () {
    getActiveTab(function (tab) {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: pageEnablePicker
      }, function () {
        if (chrome.runtime.lastError) {
          setStatus('无法在该页面开启点选模式', true);
          return;
        }
        window.close();
      });
    });
  });

  $('btn-unblur').addEventListener('click', function () {
    getActiveTab(function (tab) {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: pageUnblurAll
      }, function (res) {
        if (chrome.runtime.lastError) { setStatus('还原失败', true); return; }
        var n = (res && res[0] && res[0].result) || 0;
        setStatus('已还原 ' + n + ' 处模糊区域');
      });
    });
  });

  function getTargetUrl() {
    return $('target-lang').value === 'en'
      ? 'https://tools.ucncn.cn/en/shotframe?from=ext'
      : 'https://tools.ucncn.cn/shotframe?from=ext';
  }

  $('btn-capture-sf').addEventListener('click', function () {
    setStatus('正在抓取当前画面...');
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, function (dataUrl) {
      if (chrome.runtime.lastError || !dataUrl) {
        setStatus('截图失败：当前页面可能受系统限制', true);
        return;
      }
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        var title = (tabs && tabs[0] && tabs[0].title ? tabs[0].title : 'webpage').replace(/[\\/:*?"<>|]/g, '_').slice(0, 32);
        chrome.storage.local.set({
          sfPendingImage: dataUrl,
          sfPendingName: title + '.png',
          sfPendingAt: Date.now()
        }, function () {
          chrome.tabs.create({ url: getTargetUrl() });
          window.close();
        });
      });
    });
  });

  $('btn-capture-dl').addEventListener('click', function () {
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, function (dataUrl) {
      if (chrome.runtime.lastError || !dataUrl) {
        setStatus('截图失败', true);
        return;
      }
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'shotframe-blur-capture-' + Date.now() + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setStatus('已下载原图 PNG');
    });
  });

  $('btn-open-sf').addEventListener('click', function () {
    chrome.tabs.create({ url: getTargetUrl().replace('?from=ext', '') });
    window.close();
  });
})();
