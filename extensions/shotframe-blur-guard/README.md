# ShotFrame 隐私糊码与截图助手 (Chrome 扩展)

在截图发帖、做教程或汇报之前，直接在当前网页把敏感的**邮箱地址、金额/余额、手机号/API Key** 或**任意网页区块**一键糊掉，然后直接拍照送入 [ShotFrame (tools.ucncn.cn/shotframe)](https://tools.ucncn.cn/shotframe) 进行美化与箭头标注。

## 核心功能
1. **🫧 一键智能糊码（不破坏页面排版）**：自动匹配网页里的邮箱、`¥/$` 金额、手机号与 `sk-`/`ghp_` 密钥并施加高斯模糊。
2. **🎯 点选网页元素糊码**：点击任意网页块（头像、用户名、订单行等）一键模糊，再点一次恢复，按 `Esc` 退出。
3. **📸 拍照直通 ShotFrame**：无需先保存本地再拖入，点击一次直接抓取当前视口画面并自动导入 ShotFrame 画布。
4. **🔒 100% 本地零上传**：只申请 `activeTab`、`scripting`、`storage` 最小权限，无后台服务器通信。

## 安装方法（Chrome / Edge 开发者模式 10 秒加载）
1. 下载并解压 `shotframe-blur-guard.zip`（或直接使用本目录 `tools/extensions/shotframe-blur-guard`）。
2. 打开 Chrome 浏览器地址栏输入 `chrome://extensions/`（Edge 为 `edge://extensions/`）。
3. 开启右上角 **「开发者模式」**。
4. 点击左上角 **「加载已解压的扩展程序」**，选择解压后的文件夹即可使用！
