# Shotframe 截图工坊 — tools.ucncn.cn 规范化优化 · CHANGES

优化日期：2026-11-29。源文件 `../screenshot-beautifier.html`（65,169 字节，1126 行）**未动**，本次改动只写在 `optimized/` 目录下。规范依据：线上 `tools.ucncn.cn/dev.html`（v2 契约）与 `image-compress` 中英文实页骨架（当日实测）。

## 交付物

| 文件 | 说明 | 大小 |
|---|---|---|
| `screenshot-beautifier.html` | 中文版。磁盘路径 `tools/screenshot-beautifier.html`，公开地址 `/screenshot-beautifier` | 64,931 字节 |
| `en-screenshot-beautifier.html` | 英文版。磁盘路径 `tools/en/screenshot-beautifier.html`，公开地址 `/en/screenshot-beautifier` | 64,810 字节 |
| `registration.json` | 大厅卡片登记 JSON：slug `screenshot-beautifier`，分类 `media` | — |
| `CHANGES.md` | 本文件 | — |

## 改了什么（相对原文件）

1. **补齐站级骨架**：头部加入 GTM-W435M5M8（与线上完全一致的 gtm.js + dataLayer/gtag 片段）、完整 SEO 头（title、description、keywords、author、robots、`theme-color #386641`、canonical、hreflang zh-CN / en / x-default、OG、Twitter、叶芽 favicon、JSON-LD `@graph`：WebApplication + FAQPage 4 问），并引入 `assets/css/style.css?v=20261125_2`（英文版为 `../assets/css/`）。
2. **换成站点顶栏**：删掉自有 `.topbar`（品牌 + CH/EN 切换 + Pro 按钮），改用 `header.site-header`：双行品牌、呼吸灯沙盒徽章、🏠 工具大厅链接；双语切换改为顶栏链接（中文版 → `en/screenshot-beautifier`，英文版 → `../screenshot-beautifier`，文案 `🇨🇳 中文`）。英文版顶栏品牌按线上英文页实样为 `NoHeartburn Tools` / `Free, No Login, No Uploads, No Ads`，徽章为 `100% Local Sandbox`。
3. **新增 `div.tool-header`**：返回工具大厅（SVG 箭头）、H1、简介、四枚胶囊徽章（`font-size:0.8rem; border-radius:999px;` 细灰边框浅底，用内联样式实现，不新增全局规则），Pro 解锁按钮移到这一行（保持 `id="pro-open"`）。
4. **CSS 样式隔离（红线）**：删除裸 `*`、`html`、`body`、`button` 选择器；全部工具样式收进 `.tool-workbench` 作用域；`#toast`、`#drop-overlay`、`dialog#pro-dialog`、`#pro-open`、`#file-input` 保留为 ID 选择器；CSS 变量重命名为 `--sf-*`（如 `--sf-bg`、`--sf-accent`），不再与 `style.css` 的 `--bg-*` 等变量冲突；深色模式 `@media (prefers-color-scheme: dark)` 保留，作用于 `--sf-*` 变量。页面底色、字号等现跟随站点主题（原文件的暖灰底色改为站点浅绿灰底）。
5. **指南折叠**：三步教程 + 4 条 FAQ 包进 `<div class="guide-collapse-wrapper collapsed">`（用 `style.css` 自带的折叠样式、渐变遮罩与 `.btn-guide-toggle` 按钮），默认只露 220px，首屏即用；折叠切换按钮文案为每语言新增的 2 条字符串（`guide_show` / `guide_hide`），其余文案全部复用原文件词典，未重译、未编新文案。
6. **换成站点底栏**：删掉自有 `footer.site`，改用 `footer.site-footer`，11 条生态友情链接按线上顺序、原 URL 逐一对应；英文版链接文案按线上英文页翻译（Moyu News、Muse Case 等），URL 不变。原“赞助位”文案移入指南文章末尾作段落保留。
7. **单语言文件**：删掉页内 CH/EN 切换按钮与 `applyLang()` 切换逻辑；每文件只含一种语言词典（中文版 80 条、含新增 2 条折叠文案；英文版同数），文案直接写入 HTML，`document.title` 一次定死；示例截图的待办内容也按语言拆分（中文版中文待办、英文版英文待办）。
8. **脚本**：`assets/js/common.js`（英文版 `../assets/js/common.js`）在 `</body>` 前引入，但核心功能不依赖它；复制图片失败仍走原有的 toast 降级。

## 原样保留的功能（逻辑 diff 已核对）

拖拽 / 点击 / 粘贴导入截图、Canvas 程序化示例图、10 套模板（6 免费 + 4 Pro）、渐变 / 纯色 / Mesh 背景、自定义色、角度、留白、圆角、阴影、截图占比、比例 auto / 4:3 / 3:2 / 16:9 / 1:1 / 4:5、macOS 浏览器框、主副标题、1×/2×/3× PNG 导出、复制图片、Pro 解锁（`?pro=1` 或解锁码 `PRO2026` / `SHOTFRAME`）。渲染函数 `layout` / `render` / `paintBackground` / `drawSample` 与原文件逐行一致（diff 仅剩单语言替换与折叠切换绑定）。

## 已知保留点（不是漏改）

- 中文版可见英文残留仅为品牌与术语：`Shotframe`、`Mesh`、`PRO`、`Ctrl / ⌘ + V`、示例图里的 `✓ Donezo`（示例待办应用 mock 的固定标题，中英文版都有）。
- 英文版全文唯一中文是顶栏切换按钮 `🇨🇳 中文`，与线上英文页实测结果一致（全站英文版也只有这一处中文）。
- 原文件 560px 媒体查询整段删除：它只管已删的顶栏样式；手机端预览置顶、控件全宽由保留的 920px 断点继续承担。
- 折叠切换的 2 条按钮文案是本次唯一新增文案（规范要求的新交互所必需）。

## 上线前还需要在站上做的事（本次无法代办）

1. 把两文件分别存为 `tools/screenshot-beautifier.html` 与 `tools/en/screenshot-beautifier.html`。
2. `sitemap.xml` 各加一条：`https://tools.ucncn.cn/screenshot-beautifier` 与 `https://tools.ucncn.cn/en/screenshot-beautifier`（lastmod 与其它工具一致，带 hreflang 互链）。
3. 首页大厅按 `registration.json` 加一张卡片；分类计数更新：`media` 由 5 变 6，总数 22 变 23，`全部工具` 计数同步更新。
4. 上线后实测：中文版与英文版各走一遍导入 → 套模板 → 3× 导出 → 复制；点一次顶栏语言切换，确认双向跳转；手机 390px 下确认预览在上、控件在下、无横向溢出；另确认 `assets/css/style.css?v=20261125_2` 与 `assets/js/common.js` 相对路径在两目录下均能加载（英文版用 `../assets/`）。
