# tools.ucncn.cn 自动化接入收件箱 (Inbox)

欢迎使用子工具快速接入收件箱！

## 📁 目录规范说明

- `tools/inbox/`：**待处理区**。
  - 无论你从线上 AI（Gemini、Claude、ChatGPT、MuseAI）生成了什么文件（单文件 HTML、中英文双文件、或配套的 assets），直接丢进本目录即可。
  - 支持的文件命名随意，例如 `gif-maker.html`、`my-tool-draft.html` 等。
- `tools/inbox/done/`：**已归档区**。
  - 本地 Agent 接入并发布成功后，会自动将原始素材移动到此目录下进行历史追溯与备份，避免重复扫描。

---

## ⚡ 触发接入方式

将文件放入 `tools/inbox/` 后，只需在对话框中对 Agent 发送任意一句：
- `“检查一下 inbox”`
- `“处理收件箱里的新工具”`
- `“把 inbox 里的工具接入上线”`

---

## 🤖 Agent 自动化接入标准流程（SOP）

1. **扫描与初筛**：
   - 自动扫描 `tools/inbox/` 根目录下的所有未归档文件（自动忽略 `done/` 目录）；
   - 解析文件内容，自动提取工具标题、功能介绍、内联/外联依赖、预测分类与推荐 Slug。
2. **向用户发起必要确认**：
   - **品牌名称**：确认中文名与英文名；
   - **URL Slug**：确认唯一的短路径（如 `gif-maker`，无 `.html` 后缀）；
   - **分类归属**：确认归属分类（`finance` 财务日常 / `efficiency` 效率排版 / `media` 文件媒体）；
   - **特性徽章与关键词**：确认大厅卡片显示的特色标签与 SEO 检索词。
3. **自动化规范工程注入**：
   - 自动注入 Google Tag Manager (`GTM-W435M5M8`)；
   - 自动标准化官方顶栏（双行品牌、安全沙盒呼吸绿点、中英语言切换、工具大厅导航）；
   - 自动标准化工具头（SVG 返回链接、胶囊标签）；
   - 自动检查并修复样式隔离（移除全局裸标签污染，限定私有类）；
   - 自动将长篇科普指南与 FAQ 收拢到 `.guide-collapse-wrapper.collapsed`；
   - 自动注入全站统一的 11 个生态友情链接页脚。
4. **生成中英双轨文件**：
   - 生成 `tools/<slug>.html`（中文版）；
   - 生成 `tools/en/<slug>.html`（纯英文版，严格审查 0 汉字残留）；
   - 严格锁定语言变量，彻底杜绝跨页面语言串扰。
5. **大厅与 SEO 自动化注册**：
   - 自动更新 `tools/index.html`（增加分类计数、注入工具卡片、更新 JSON-LD 结构化数据）；
   - 自动更新 `tools/en/index.html`（增加分类计数、注入英文卡片、更新 JSON-LD 结构化数据）；
   - 自动更新 `tools/sitemap.xml`（注入双向互指的 `xhtml:link hreflang` 索引）。
6. **归档与部署**：
   - 将原始素材自动移入 `tools/inbox/done/`；
   - 自动执行 Git commit 并 push 到 GitHub 主分支；
   - 线上验证 HTTP 200。
