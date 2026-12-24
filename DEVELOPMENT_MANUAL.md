# 不烧心免费工具箱 (tools.ucncn.cn) 开发者手册与接入流水线

> **当前版本**：v2.1  
> **更新时间**：2026-11-29  
> **核心原则**：免费、免登录、0上传（纯前端沙盒）、无广告、用着不烧心。

---

## 目录
1. [项目架构总览](#一项目架构总览)
2. [Inbox 快速接入流水线 (SOP)](#二inbox-快速接入流水线-sop)
3. [必要确认项交互契约](#三必要确认项交互契约)
4. [工程规范与红线约束](#四工程规范与红线约束)
5. [第三方库与静态资源规范](#五第三方库与静态资源规范)
6. [质量审计与部署验证](#六质量审计与部署验证)

---

## 一、项目架构总览

- **托管环境**：GitHub Pages 纯静态托管，无任何后端应用服务器或数据库。
- **域名体系**：
  - 中文站根域：`https://tools.ucncn.cn/<slug>`
  - 英文站子域：`https://tools.ucncn.cn/en/<slug>`
  - 静态资源：`/assets/css/`、`/assets/js/`
- **URL 路由标准**：
  - 采用 **纯净扩展名（Clean URL）**，页面链接统一省略 `.html`（如 `/dazi` 而非 `/dazi.html`）；
  - 配套 `tools/404.html` 智能处理历史尾部斜杠或扩展名跳转。

---

## 二、Inbox 快速接入流水线 (SOP)

为了最大化利用线上顶尖大模型（Gemini 1.5 Pro、Claude 3.5 Sonnet、ChatGPT、MuseAI 等）的代码生成能力，并避免重复消耗 Token 重构，站点设立了 **Inbox 自动化收件箱机制**：

```
[线上大模型 (Gemini / Claude / MuseAI)]
                  │
                  ▼ 1. 生成代码并导出
       [保存至 tools/inbox/<draft>.html]
                  │
                  ▼ 2. 对本地 Agent 发出指令：“检查 inbox”
        [Agent 自动扫描与元数据提取]
                  │
                  ▼ 3. 必要信息确认（品牌名、Slug、分类、特性标签）
           [用户拍板 / 一键确认]
                  │
                  ▼ 4. 自动化工程标准注入与双语生成
       ├── 注入 GTM (GTM-W435M5M8)
       ├── 注入标准双行 Header 与脉冲沙盒绿点徽章
       ├── 样式沙盒化隔离（消除全局裸标签污染）
       ├── 折叠式场景指南与 FAQ 规范构建
       ├── 注入 11 个生态友链 Footer
       ├── 生成 tools/<slug>.html 与 tools/en/<slug>.html（0中文残留）
       ├── 更新 tools/index.html & en/index.html（分类计数 + 卡片网格 + JSON-LD）
       └── 更新 tools/sitemap.xml（双语互指 hreflang）
                  │
                  ▼ 5. 归档与上线
       ├── 源文件自动移至 tools/inbox/done/
       ├── Git 自动提交并推送远程 main 分支
       └── 线上 HTTP 200 验证完成
```

---

## 三、必要确认项交互契约

当 Agent 扫描到 `tools/inbox/` 存在新文件时，在开始构建前，**必须向用户提出以下 4 项必要确认**：

1. **品牌与工具名称**：
   - 中文名（如：`视频/图片转 GIF 动图制作器` / `巨字牌 (GiantSign)`）
   - 英文名（如：`Video & Image to GIF Maker`）
2. **短 URL Slug**：
   - 唯一的全小写、短横线路径（如 `gif-maker`，禁止包含 `.html`），线上访问即为 `tools.ucncn.cn/<slug>`。
3. **所属分类（三选一）**：
   - `finance`：常用财务与日常（发票、大写转换、密码生成、时薪测算、单位换算）
   - `efficiency`：效率与内容排版（Markdown排版、字数统计、文本Diff、花体字、大字报）
   - `media`：文件与设备辅助（图片压缩、PDF处理、代码转图、流媒体、图片转SVG、GIF制作）
4. **特色徽章与长尾检索词**：
   - 卡片徽章文案（如 `纯本地运算`、`新媒体神器`、`高清动图`）；
   - 中英文 SEO 关键词集合。

---

## 四、工程规范与红线约束

### 1. 样式隔离（生死线）
- 严禁在工具内部写未受作用域约束的裸标签样式：
  - ❌ 禁止：`a { ... }`、`body { ... }`、`button { ... }`、`h1 { ... }`、`* { ... }`；
  - ✅ 规范：`.tool-workbench a { ... }`、`#myToolContainer button { ... }`；
- 避免因单个工具的局部样式破坏全局导航条 Logo 下划线、全局字号或按钮圆角。

### 2. 折叠式指南规范（抽屉交互）
- 正文下方的技术原理、操作指南与 FAQ 必须收拢入折叠层；
- **CSS 关键规则**：`max-height` 和 `overflow: hidden` **必须作用于内部的 `.guide-article`**，展开按钮 `.btn-guide-toggle` 必须置于底端常驻可见，渐变遮罩覆于按钮上方，禁止裁切按钮本身。

### 3. 多语言硬隔离规范
- 中文页面（`/slug`）：硬编码 `var lang = "zh";`，使用纯中文词典；
- 英文页面（`/en/slug`）：硬编码 `var lang = "en";`，除语言切换按钮保留 `<span>🇨🇳 中文</span>` 外，正文及脚本中汉字残留严格为 0；
- **严禁跨页面读取或写入 `localStorage` 语言偏好**，防止用户浏览英文版后返回中文版被恶意冲刷为英文。

---

## 五、第三方库与静态资源规范

**我们绝不强制所有代码都必须硬写在单个 HTML 中**：
- **微型库（< 30KB）**：如纯 JS GIF 编解码（`omggif`）、微型 LZW 算法等，优先直接内嵌在 HTML 的 `<script>` 中，免去外部依赖；
- **成熟中重型开源库（100KB ~ 1MB）**：如 `pdf-lib`、`hls.js`、`jszip` 等，存放于 `tools/assets/js/<lib>.min.js`，页面通过 `<script src="assets/js/<lib>.min.js"></script>`（英文版为 `../assets/js/...`）本地加载；
- **CDN 引用**：允许使用公信权威 CDN（cdnjs / jsdelivr），但优先推荐本地化镜像以保证 100% 离线脱网可用。

---

## 六、质量审计与部署验证

在完成构建并移动到 `/inbox/done/` 之前，执行以下自动化检查：

```powershell
# 1. 检查英文版是否残留中文字符（期望仅包含 {"中文"}）
python -c 'import re; text=open("tools/en/<slug>.html", encoding="utf-8").read(); print(set(re.findall(r"[\u4e00-\u9fa5]+", text)))'

# 2. 检查 JavaScript 语法合法性
node --check tools/<slug>.html
node --check tools/en/<slug>.html

# 3. 检查全网双向 sitemap 互指与首页总数计数匹配
```

验证通过后，将源文件移入 `tools/inbox/done/`，并执行 Git Commit & Push 部署至生产环境。

---

## 七、运营与变现校准指南（Balgyeon 复盘 & Google AdSense 硬性自查标准）

> 来源复盘：*60 Web Apps Shipped, 0 Paid Downloads Yet* —— 戒除“盲目堆 60 个空白小工具 + 赌 PH/X 冷启动”的陷阱，回归**“先做搜索前门，再谈变现与 AdSense”**。

1. **搜索前门优先于数量堆积**：
   - 不靠 PH 当日 1 票或新号偶发曝光赌冷启动，专心吃长尾搜索意图（先在 1~3 天内做透 1 个带具体规格楔子的高意图工具，胜过 10 个空白半成品）；
   - 必须携带**具体规格楔子**（如 `国考 20KB 二分压缩`、`教资照片压缩 200KB`、`300 DPI 6寸8张排版`、`视频压到 8MB / 20MB`），避开泛关键词死海竞争。
2. **过 Google AdSense 硬性内容门禁（防“低价值内容”拒审）**：
   - 每个子工具页下方必须配齐 **300~500 字真实使用指南 + 常见问题 FAQ**（中文页指南正文 ≥ 300 字，英文页 ≥ 200 词）；严禁只留一个空白交互框；
   - 每个工具页 `<head>` 必须包含有效的 **`WebApplication` + `FAQPage` JSON-LD**；
   - 全站必须提供可访问的 **`/privacy`（隐私政策与 Cookie/AdSense 说明）**、**`/about`（关于本站与本地架构说明）**、**`/llms.txt`** 与双向 **`/sitemap.xml`**；
   - 涉及考试、签证、健康或天文数据的工具页面，显著位置必须标注“仅供参考，请以官方/专业最新要求为准”。
3. **上线前执行全站一键自查**：
   ```powershell
   python tools/audit_seo_adsense.py
   ```
   确认全部中英文页面输出 0 条 `LOW` 或缺失 Schema 告警后再推送部署。
