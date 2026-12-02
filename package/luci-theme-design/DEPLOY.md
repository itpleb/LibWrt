# luci-theme-design · 美化 / 三态 / 兼容改造

## 当前状态（工作区 r11；设备可能仍为 r9）

- 设备：`192.168.2.1`（qualcommax/ipq60xx，APK 格式），主题 = `/luci-static/design`
- 最新工作区：`PKG_RELEASE:=11`（含 r10 体验项 + **r11 LuCI26 全页兼容层**）
- 打包：`make package/luci-theme-design/compile V=s`，产物 `luci-theme-design-5.8.0.20240106-r11.apk`
- 另有定版方向：`theme-mockup/meridian-design/`（MERIDIAN/子午 设计语言完整预览，
  瑞士国际主义 × 精密仪表，paper/ink 双模式），待确认后移植
- 一键重装（如需）：
  ```bash
  # 文件已在设备 /etc/luci-uploads/luci-theme-design-r9.apk
  # 用 LuCI「系统→软件包」上传，或终端执行：
  apk add --allow-untrusted --force-overwrite /etc/luci-uploads/luci-theme-design-r9.apk
  ```

## 这次修了什么（r4 → r9）

用户反馈：**主题黑乎乎看不到东西、插件不兼容**。

根因：
1. 11/16 工作区被重置，之前的美化文件（design-plus.css / theme.js / 改过的 header.htm）全丢了，设备退回**原版 design 主题**。
2. 原版 header 里的旧 `setTheme()` 直接跟随 `prefers-color-scheme`；系统深色 → `data-theme=dark`。
3. 原版压缩 CSS 的暗色块有严重 bug：背景 `#000` + 前景 `--ifaceboxfontcolor:#404040`（深灰）→ 黑底黑字/大片死黑，实测 143 万纯黑像素、几乎全屏黑。
4. 我的插件暗色修复层丢失 → passwall/openclash/ssr 等页面硬编码浅色样式不兼容。

修复：
- **默认浅色**：无配置时 `light`，不再自动跟随系统变全黑；用户可用右下角按钮循环 `白天→夜间→跟随系统`。
- **修暗色 bug**：design-plus.css 覆盖原版死黑变量（`--ifaceboxfontcolor` 改 `#eceff1`，纯黑容器软化成 `#16181b`），实测纯黑像素归零。
- **quickstart 兼容**：theme.js 同步 `body[theme]` / `data-quickstart-theme` / `color-scheme`，Vue SPA 暗色自动跟随。
- **插件兼容**：design-plus.css 第 5 节覆盖 passwall/openclash/ssr 硬编码浅色、SVG 图表、ifacebox/zonebadge。
- **openclash 深色修复（r5 新增）**：openclash 自带多套配色靠 `html[data-darkmode]` 切换，
  theme.js 现在同步写 `data-darkmode=true/false`，其深色变量（`#1f2937` 等）自动激活，
  实测 openclash 深色纯黑像素 0，浅色/深色内容正确反相。
- **浅色文字可读性修复（r6 新增）**：原版浅色 `--textColor:rgb(132,119,116)` 灰褐色在白底对比度仅 ~4.3:1，文字发虚看不清。
  design-plus.css 新增「READABLE LIGHT」块，把 `--textColor/--inputtextColor/--ifaceboxFontColor/--bttextColor` 等全部改为深墨色 `#2a3234`，
  驼峰/小写变量名双写兼容，实测文字色从 `rgb(132,119,116)` → `rgb(42,50,52)`（对比度 ~12:1）。
- **打包路径 bug 修复（r5）**：第一版 r5 因 staging 残留，静态文件被打包成 `www/design/`
  （少了 `luci-static` 一层），导致安装后 design 静态目录 404。已用干净 staging 重建，
  路径恢复为 `www/luci-static/design/`。
- **防呆**：header 用合法模板语法，`<%`/`%>` 91/91 配对，绝不再出现上次的 `<%--` 解析错误导致回退 bootstrap。

## 改动文件（r11 工作区）

| 文件 | 说明 |
|---|---|
| `htdocs/luci-static/design/css/design-luci26-compat.css` | **r11 新增** LuCI26 控件兼容 |
| `htdocs/luci-static/design/js/theme.js` | 三态 + 插件桥接 |
| `htdocs/luci-static/design/css/design-plus.css` | 对比度/布局/插件覆盖 |
| `luasrc/view/themes/design/header.htm` | cbi.js + translations + r11 钩子 |
| `.backup/` | 原文件备份 | — |
| `dist/*.apk` | r9 签名包（不含 r10 改动，需重新打包） | 310827 B |


### r7 —— 全页面 × 全模式 WCAG 对比度系统审计（本轮核心）

不再逐个试错，改用 CDP 遍历 11 个代表页面 × light/dark 两模式，
对每个文本元素读取真实 `color` 与有效背景色，按 WCAG 公式算对比度，
生成问题清单后逐类根治，最终复测 **全部页面、全部模式低对比元素数 = 0**。

修复前 → 修复后（低对比元素数）：
| 页面 | light 前→后 | dark 前→后 |
|---|---|---|
| status/overview | 12 → 0 | 0 → 0 |
| network/network | 11 → 0 | 0 → 0 |
| system/system | 11 → 0 | 0 → 0 |
| status/realtime | 12 → 0 | 0 → 0 |
| statistics/graphs | 11 → 0 | 0 → 0 |
| admin/status/logs | 12 → 0 | 0 → 0 |
| system/package-manager | 11 → 0 | 0 → 0 |
| services/homeproxy | 12 → 0 | 0 → 0 |
| services/openclash | 31 → 0 | 10 → 0 |
| services/passwall | 30 → 0 | 5 → 0 |
| login | 1 → 0 | 0 → 0 |

根因与修法：
1. **强调色当文字**：`--activeColor:#5ea69b` 用作导航/h1/h2/h3/active tab 文字色，
   白底对比度仅 2.84:1。新增 `--dp-accent-ink:#2f6f64` 深色墨绿专供文字，
   亮青色保留给背景/边框/图标；精准覆盖 12 处 color 用法。
   亮青底上的 active 菜单项改用 `#0d2420` 深字（白字 2.84:1 → 深字约 5:1）。
2. **浅色正文灰**：`--textColor:rgb(132,119,116)` → `#2a3234`（约 12:1）。
3. **插件硬编码色**：
   - openclash 蓝链接/绿统计字/白字蓝底按钮 → 分模式加深/提亮；JS 链接 `href=javascript:` 单独覆盖。
   - passwall `font color=red` 纯红 4:1 → 浅色 `#c1121f` / 深色 `#ff8080`；灰 h4、青 code 同步覆盖。
4. 全程保留亮/小写字变量名双写，兼容源码版与设备压缩版 style.css。


### r8 —— 修复"首页正常、其它页面卡在 Loading view"（关键根因）

现象：首页/quickstart 正常，但 network/system/防火墙等 CBI 页面内容不渲染、一直 Loading。
根因：`String.prototype.format` 由 `/luci-static/resources/cbi.js` 定义，而本 design 主题的
header.htm **从未加载 cbi.js**（bootstrap 等官方主题都在 head 里加载）。LuCI 的 `luci.js`
大量使用 `.format()`，`L.require('ui')` 因此抛 `TypeError: "%s/%s.js%s".format is not a function`，
CBI view 无法实例化。
修复：header.htm 的 `<head>` 中在 luci.js 之前加载 `<%=resource%>/cbi.js`。
验证：network 页 `.cbi-section` 从 0 → 3、文本长度 179 → 5766、maincontent 宽 500px → 1318px。

### r10 —— 首屏体验 / 无障碍 / 大屏 / 移动端优化（本轮，待打包装机）

前三轮修的是"坏"，这一轮优化"体验"。全部改动已通过本地真实文件渲染验证
（`theme-mockup/_verify-r10.html` 挂载真实 CSS/JS + 模拟 LuCI DOM）。

1. **首屏闪烁（FOUC）修复**：theme.js 在 `<head>` 执行时 `<body>` 还不存在，
   `body[data-theme]` 要等 DOMContentLoaded 才设置——浅色模式首帧会先渲染
   原版发灰文字再变深。现在 `<body>` 后紧跟一段内联脚本，把已解析的主题
   同步到 body 属性，任何内容绘制前生效。验证：内联探测 `data-theme=light`
   在内容解析前即就位。
2. **无障碍**：
   - viewport 去掉 `maximum-scale=1,user-scalable=0`，恢复双指缩放能力；
   - 新增 `prefers-reduced-motion` 支持：关闭过渡/动画/平滑滚动；
   - 主题按钮加 `aria-label`（随状态更新）。
3. **触屏优化**：hover 位移效果（导航 translateX、按钮 translateY）收进
   `@media (hover: hover)`，触屏点按后不再残留"卡住的高亮"。
4. **大屏渐进缩放（回应"4K 字体太小、不要限死"）**：根字号按视口渐进放大
   1920px→17px、2560px→18.5px、3440px→20px、4320px→22px（原版固定 16px，
   正文 ~14.7px 在 4K 上过小）。验证：2560px 视口正文 14.7→17px。
5. **移动端**：主题按钮避让底部图标栏（`bottom: calc(20px +
   var(--vssrBottom) + safe-area)`，验证与底栏保持 20px 间距不重叠），
   ≤700px 缩为 40×40 纯图标；尊重 iOS 刘海安全区。
6. **Firefox 滚动条主题化**（此前只有 -webkit 规则）、`::selection` 选区色。
7. **代码清理**：theme.js 删除死代码（空 if 块、无效 busy 标志），
   MutationObserver 桥接改为纯发散检查（自证无环）。

注意：工作区 r10 尚未打包，设备上仍是 r9；重新打包安装后生效。

### r11 ——「直改到兼容为止」LuCI 26 全页 + 插件收尾

根因：design 的 `style.css` 缺少 LuCI 26 `ui.js` 依赖的控件样式（`cbi-dropdown` 显示协议、`#modal_overlay`、`.spinning` 等），
jsview 页（软件包、新版应用页）渲染异常；另缺官方主题的 **translations** 脚本；侧栏菜单 typo `k.query` 导致部分链接 500。

修复：
- 新增 `design-luci26-compat.css`（dropdown/dynlist/modal/spinner/indicator）
- `header.htm`：加载 `admin/translations`；`cbi.js` 在 `theme.js` 之前；`#indicators` 钩子
- 侧栏：`http.build_querystring(nnode.query)`（原为未定义的 `k.query`）
- `design-plus.css`：扩展插件内联浅色覆盖 + `data-darkmode` + 宽表横向滚动
- `theme.js`：`body[data-darkmode]` 与 `html` 同步（openclash/passwall）

### r9 —— 修复"样式乱了：内容挤在左侧、右侧一大片空白"

现象：登录后各页面主内容被压成左侧窄条，右侧大面积空白。
根因：stock style.css 的 `#maincontent{display:flex;align-items:center;justify-content:center}`
是为**登录卡片**设计的居中布局；套在已登录的 CBI 页面上时，`.container` 变为 flex item，
宽度收缩到内容宽度并居中，导致表单挤在左侧一小块。
修复：design-plus.css 新增布局覆盖——仅对 `body.logged-in` 的 `#maincontent` 改为
`display:block; height:auto; text-align:left`，`.container`/`#view` 恢复 100% 宽度；
登录页（无 `logged-in` class）保留原有居中。
验证：本地同结构测试页内容从"仅 x<400"变为"铺满 x=300~1400"；真机 CSS 含 LAYOUT FIX 标记。

## 验证状态

- [x] r10 本地验证（`theme-mockup/_verify-r10.html`，真实 CSS/JS + 模拟 LuCI DOM）：
  - 首屏属性内联同步：内容解析前 `body[data-theme]` 已就位（无 FOUC）
  - 三态循环 light→dark→auto：html/body/theme/quickstart/darkmode 全同步，localStorage 持久化
  - 暗色：body `#101113`、文字 `#eceff1`、纯黑元素 0；过渡期瞬时读数为动画首帧，非 bug
  - 移动端 375px：按钮 40×40 纯图标、与底部图标栏 20px 间距不重叠
  - 2560px 视口：根字号 16→18.5px，正文 14.7→17px
  - 新增 media 规则（reduced-motion / hover:hover / min-width:2560）全部正确解析
  - 控制台 0 报错；header.htm 模板符号 93/93 配对
- [x] 本地三态渲染：light 暗像素 32 / dark 纯黑 0 / auto 跟随系统
- [x] 真机资源镜像渲染：light `#f1f4f5`、dark `#16181b`，纯黑像素均 0
- [x] 真机 header.htm 10407B、`media_error=0`、新 CSS/JS 已加载
- [x] 旧 setTheme / 写死 data-theme 已从页面消失
- [x] apk 签名 + ADBd 校验 + 权限校验（644/755）
- [x] 真机安装 `code:0`，一路升级至 r9
- [x] r8：CBI 页面 cbi.js 已加载、section 从 0→3（解除 Loading view 卡死）
- [x] r9：布局覆盖生效，登录页保留居中、内页内容满宽
- [x] **系统审计：11 页面 × 2 模式，全部文本元素对比度 ≥ 4.5:1（低对比数 = 0）**
- [x] 视觉回归：明暗分明、无死黑死白（纯黑像素 0~9）
- [x] 浅色文字色实测 `rgb(42,50,52)`（CDP getComputedStyle），对比度清晰
- [x] r6 静态文件全部 HTTP 200（style.css 62475B / design-plus.css 10601B / theme.js 6780B）
- [x] openclash/passwall/quickstart/overview 全部 `media_error=0`、新 CSS/JS 已加载
- [x] 静态文件全部 HTTP 200（style.css 62475B / design-plus.css 9530B / theme.js 6780B）
  - 设备 theme.js 含 `data-darkmode` 桥接

## 主题切换

右下角圆形按钮点击循环：`白天 / 夜间 / 跟随系统`，选择存入 localStorage。
