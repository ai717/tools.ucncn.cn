# tools.ucncn.cn 子工具开发规范与线上 AI 生成指南

本规范旨在让 **线上大模型（Gemini 1.5 Pro / Claude 3.5 Sonnet / ChatGPT / MuseAI 等）** 能够**一次性白手写出 100% 符合本站标准的单页子工具**。

用户在网页端生成代码后，只需将生成的 HTML 文件保存到 `tools/<slug>.html`，本地 Agent 仅需执行一键注册（更新首页卡片与 sitemap），**无需重新消耗大量 Token 重构或改错**。

---

## 一、子工具核心原则（生死红线）

1. **100% 浏览器本地运算（纯前端，零后端服务器）**：
   - 严禁任何需要后端 API 或服务器转发的代码。
   - 绝对零上传、零网络泄密、免登录、免注册、零外部商业追踪与广告代码。
   - **完全允许引入前端开源库**：不设“单文件纯手写”限制！完全允许使用成熟的纯前端开源库（如处理 GIF 编解码的 `omggif` / `gifuct-js` / `gifshot`、处理 PDF 的 `pdf-lib`、处理音视频流的 `hls.js`、解压缩的 `jszip` 等）。
   - **引入方式**：轻量库（<30KB）可直接内嵌在 script 中；成熟库可通过公信 CDN（如 cdnjs / jsdelivr）引入，或指明存放于 `assets/js/<lib>.min.js`。
2. **样式隔离（禁止全局 CSS 污染）**：
   - 工具私有 CSS 必须被限定在特定的容器类名下（如 `.tool-workbench` 或带前缀），**严禁直接污染全局标签**（如禁止裸写 `a { text-decoration: underline; }`、`body { ... }`、`button { ... }`）。
3. **标准双版本规范**：
   - 每个工具需要产出 **中文版（`tools/<slug>.html`）** 与 **英文版（`tools/en/<slug>.html`）**。
   - 英文版需为纯正英文语境（不可机翻感），除右上角切换按钮保留 `<span>🇨🇳 中文</span>` 外，正文与代码内严禁遗留任何中文字符。
4. **技术指南必须折叠**：
   - 正文下方的 SEO 原理科普与 FAQ 必须包裹在 `.guide-collapse-wrapper.collapsed` 内，默认只露出一小段并带渐变遮罩，保护主交互界面的沉浸式视觉。

---

## 二、标准 HTML 骨架模板（线上 AI 生产契约）

线上大模型生成时，**必须严格套用以下结构填充**（以中文版为例，英文版对应替换文字与相对路径）：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <!-- Google 代码 (GTM-W435M5M8) -->
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-W435M5M8"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>
  <!-- End Google 代码 -->

  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>{{工具中文全称}} — {{副标题/核心卖点}} | 不烧心工具</title>
  <meta name="description" content="{{100~150字高权重精准SEO描述，突出纯本地计算、隐私安全、核心功能}}">
  <meta name="keywords" content="{{精准逗号分隔长尾关键词}}">
  <meta name="author" content="不烧心免费工具 (tools.ucncn.cn)">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta name="theme-color" content="#386641">

  <!-- 规范链接与双向 hreflang -->
  <link rel="canonical" href="https://tools.ucncn.cn/{{slug}}">
  <link rel="alternate" hreflang="zh-CN" href="https://tools.ucncn.cn/{{slug}}">
  <link rel="alternate" hreflang="en" href="https://tools.ucncn.cn/en/{{slug}}">
  <link rel="alternate" hreflang="x-default" href="https://tools.ucncn.cn/en/{{slug}}">

  <!-- Favicon -->
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='24' fill='%23386641'/%3E%3Cpath d='M30 70 C30 42 50 30 70 30 C70 58 50 70 30 70 Z' fill='%23ffffff'/%3E%3Cpath d='M30 70 L52 48' stroke='%23386641' stroke-width='4' stroke-linecap='round'/%3E%3Ccircle cx='68' cy='32' r='5' fill='%23dbebe0'/%3E%3C/svg%3E">

  <!-- 全站公共核心样式基座 -->
  <link rel="stylesheet" href="assets/css/style.css?v=20261125_2">

  <style>
    /* 1. 顶部返回与标题区域规范 */
    .tool-header { padding: 32px 0 20px; }
    .back-link {
      display: inline-flex !important;
      align-items: center !important;
      gap: 6px !important;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--text-muted);
      margin-bottom: 16px;
      text-decoration: none;
      transition: color var(--transition-fast);
    }
    .back-link:hover { color: var(--primary); }
    .back-link svg { display: inline-block !important; flex-shrink: 0; }
    
    .tool-page-title {
      font-size: 1.85rem;
      font-weight: 800;
      color: var(--text-main);
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 10px 0;
      letter-spacing: -0.02em;
      flex-wrap: wrap;
    }
    .tool-page-desc {
      font-size: 1rem;
      line-height: 1.6;
      color: var(--text-muted);
      max-width: 960px;
      margin: 0;
    }

    /* 2. 技术指南防干扰折叠容器规范 */
    .guide-collapse-wrapper {
      position: relative;
      margin-top: 32px;
      border-radius: var(--radius-lg, 16px);
      background: var(--bg-card, #ffffff);
      border: 1px solid var(--border-color, #e5e7eb);
      transition: all 0.3s ease;
      overflow: hidden;
    }
    .guide-collapse-wrapper.collapsed .guide-article { max-height: 220px; overflow: hidden; }
    .guide-collapse-wrapper:not(.collapsed) .guide-article { max-height: none; }
    .guide-collapse-overlay {
      display: none;
      position: absolute;
      bottom: 52px;
      left: 0;
      right: 0;
      height: 100px;
      background: linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, var(--bg-card, #ffffff) 92%);
      pointer-events: none;
      z-index: 5;
    }
    .guide-collapse-wrapper.collapsed .guide-collapse-overlay { display: block; }
    .btn-guide-toggle {
      width: 100%;
      padding: 16px;
      background: var(--bg-subtle, #f9fafb);
      border: none;
      border-top: 1px solid var(--border-color, #e5e7eb);
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--primary, #386641);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background 0.2s;
      position: relative;
      z-index: 10;
    }
    .btn-guide-toggle:hover { background: #f0fdf4; }
    .guide-collapse-wrapper:not(.collapsed) .toggle-icon { transform: rotate(180deg); }

    /* 3. 本工具专有 CSS（严格加前缀，绝不写全局裸 a/button） */
    /* ... 开发者自由发挥的工具样式 ... */
  </style>
</head>
<body>
  <!-- 统一标准页头（100% 锁死结构，严禁删改属性） -->
  <header class="site-header">
    <div class="container header-inner">
      <a href="./" class="brand" title="返回不烧心免费工具大厅">
        <div class="brand-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2a10 10 0 0 1 10 10c0 5.523-4.477 10-10 10S2 17.523 2 12A10 10 0 0 1 12 2z"></path>
            <path d="M12 6v6l4 2"></path>
          </svg>
        </div>
        <div class="brand-text">
          <span class="brand-title">不烧心免费工具</span>
          <span class="brand-subtitle">tools.ucncn.cn · 免费、免登录、不上传、无广告</span>
        </div>
      </a>

      <div class="header-actions">
        <a href="en/{{slug}}" class="lang-switch-btn" title="Switch to English version">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
          <span>English</span>
        </a>
        <div class="header-badge" title="安全沙盒运作中：数据绝不上传服务器">
          <span class="pulse-dot"></span>
          <span>纯本地沙盒已就绪</span>
        </div>
        <a href="./" class="nav-link">
          <span>🏠 工具大厅</span>
        </a>
      </div>
    </div>
  </header>

  <!-- 页面主体容器 -->
  <main style="padding-bottom: 60px;">
    <div class="container">
      <!-- 统一面包屑导航与标题 -->
      <div class="tool-header">
        <a href="./" class="back-link">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
          返回工具大厅
        </a>
        <h1 class="tool-page-title">
          <span>{{Emoji}} {{工具中文名称}}</span>
          <span style="font-size: 0.8rem; font-weight: 500; background: var(--bg-subtle); padding: 3px 10px; border-radius: 999px; border: 1px solid var(--border-color); color: var(--text-muted);">
            {{特性胶囊标签，如：100% 浏览器本地运算}}
          </span>
        </h1>
        <p class="tool-page-desc">
          {{清晰明了的工具功能描述，2~3句话}}
        </p>
      </div>

      <!-- ================= 核心工具工作区 ================= -->
      <section class="tool-workbench">
        <!-- 工具核心交互 HTML -->
      </section>
      <!-- ================================================= -->

      <!-- 原理与常见问答（可折叠保洁区域） -->
      <div class="guide-collapse-wrapper collapsed" id="guideCollapseWrapper">
        <article class="guide-article" style="padding: 24px 20px; background: transparent; border: none; box-shadow: none;">
          <h2>📖 {{工具名称}}原理与深度技术科普</h2>
          <p>{{原理科普段落}}</p>
          
          <div class="faq-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-top: 16px;">
            <div class="faq-item" style="padding: 16px; border: 1px solid var(--border-color); border-radius: 12px; background: var(--bg-subtle);">
              <h4 style="margin: 0 0 8px 0; font-size: 0.95rem; font-weight: 700;">❓ 问题 1</h4>
              <p style="margin: 0; font-size: 0.875rem; color: var(--text-muted);">回答 1</p>
            </div>
            <!-- 更多 FAQ -->
          </div>
        </article>
        <div class="guide-collapse-overlay" id="guideCollapseOverlay"></div>
        <button type="button" class="btn-guide-toggle" id="btnToggleGuide">
          <span id="guideToggleText">📖 展开原理科普与常见问答</span>
          <svg class="toggle-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
        </button>
      </div>
    </div>
  </main>

  <!-- 统一纯净页脚（11 个生态友情链接） -->
  <footer class="site-footer">
    <div class="container">
      <div class="footer-friend-links">
        <span class="friend-links-label">友情链接：</span>
        <div class="friend-links-list">
          <a href="https://www.moyunews.com/" target="_blank" rel="noopener" class="footer-link">摸鱼杂货店</a>
          <span class="footer-sep">·</span>
          <a href="https://muse.itis.chat/" target="_blank" rel="noopener" class="footer-link">Muse实战案例库</a>
          <span class="footer-sep">·</span>
          <a href="https://free.itis.chat/" target="_blank" rel="noopener" class="footer-link">免费开源数字资源</a>
          <span class="footer-sep">·</span>
          <a href="https://m.ucncn.cn/" target="_blank" rel="noopener" class="footer-link">搞钱实验室</a>
          <span class="footer-sep">·</span>
          <a href="https://doin.win/" target="_blank" rel="noopener" class="footer-link">小游戏大全</a>
          <span class="footer-sep">·</span>
          <a href="https://itis.chat/" target="_blank" rel="noopener" class="footer-link">AI资源导航</a>
          <span class="footer-sep">·</span>
          <a href="https://hao.itis.chat/" target="_blank" rel="noopener" class="footer-link">薅羊毛日报</a>
          <span class="footer-sep">·</span>
          <a href="https://grokbot.itis.chat/" target="_blank" rel="noopener" class="footer-link">GrokBot实战案例</a>
          <span class="footer-sep">·</span>
          <a href="https://time.ucncn.cn/" target="_blank" rel="noopener" class="footer-link">专注时钟&amp;倒计时</a>
          <span class="footer-sep">·</span>
          <a href="https://star.ucncn.cn/" target="_blank" rel="noopener" class="footer-link">太空偷窥局</a>
          <span class="footer-sep">·</span>
          <a href="https://xianyu.itis.chat/" target="_blank" rel="noopener" class="footer-link">AI小微产品雷达</a>
        </div>
      </div>
      <div class="footer-bottom" style="justify-content: center; text-align: center;">
        <div class="footer-desc">
          &copy; 2026 tools.ucncn.cn · 用着不烧心的免费在线工具箱。免费、免登录、不上传、无广告。
        </div>
      </div>
    </div>
  </footer>

  <!-- 折叠控制器与核心 JS 逻辑 -->
  <script>
    (function() {
      // 1. 折叠控制逻辑
      var wrap = document.getElementById('guideCollapseWrapper');
      var btn = document.getElementById('btnToggleGuide');
      var txt = document.getElementById('guideToggleText');
      if (btn && wrap) {
        btn.addEventListener('click', function() {
          var isCollapsed = wrap.classList.contains('collapsed');
          if (isCollapsed) {
            wrap.classList.remove('collapsed');
            txt.textContent = '🔼 收起原理科普与常见问答';
          } else {
            wrap.classList.add('collapsed');
            txt.textContent = '📖 展开原理科普与常见问答';
            wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
      }

      // 2. 本工具核心逻辑
      // ...
    })();
  </script>
  <script src="assets/js/common.js"></script>
</body>
</html>
```

---

## 三、英文版（`tools/en/<slug>.html`）差异清单

1. 路径调整：
   - CSS 引用：`href="../assets/css/style.css?v=20261125_2"`
   - 语言切换链接：`href="../{{slug}}"`，文字为 `<span>🇨🇳 中文</span>`
   - 返回大厅链接：`href="./"`，文字为 `Back to Tools Hub`
   - JS 引用：`src="../assets/js/common.js"`
2. 页头文字差异：
   - `brand-title` 为 `NoHeartburn Tools`
   - `brand-subtitle` 为 `tools.ucncn.cn · Free, No Login, No Uploads, No Ads`
   - 沙盒徽章为 `100% Local Sandbox`
   - 右侧导航为 `🏠 Tools Hub`
3. 友情链接英文标签：
   - `Moyu News` · `Muse Case` · `itis Free` · `Money Lab` · `Mini Games` · `AI Navigation` · `Deals Daily` · `GrokBot Case` · `Focus Clock` · `Space Peep Bureau` · `AI Micro-Product Radar`
4. 语言纯度：
   - 除了 `<span>🇨🇳 中文</span>`，全页不得出现任何中文字符。
