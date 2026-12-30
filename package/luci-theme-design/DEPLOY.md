# luci-theme-design · 美化 / 三态 / 兼容改造

## 当前状态（r16）

- 设备：`192.168.2.1`（JDCloud RE-CS-02，aarch64，APK 格式，LuCI 26 的 ucode 调度器），主题 = `/luci-static/design`
- 仓库里的主题是 r16：在 r15 的基础上去掉了宽屏上左右两边的大块空白（见下方 r16 一节）；
  r15 是整体按 1Panel 的风格重做的版本（见 r15 一节）。
  设备状态：设备上是 r16（12-30 23:13 你执行了下面三条命令，从 r15 升级；我从网页核对过，见 r16 一节）。
  安装命令由你自己执行（12-30 你说“你把命令给我，我来执行”）。
- 打包：先 `make package/luci-theme-design/clean`，再 `make package/luci-theme-design/compile`，
  产物在 `bin/packages/aarch64_cortex-a53/base/`，r15 也复制了一份到 `dist/`
- 装机（在仓库根目录执行，三条命令按顺序来）。设备的 SSH 只接受密码、没有开 sftp，`scp` 会失败，
  文件用管道传。第 1 条打开一条保持一小时的通道并要一次密码，后面两条不用再输
  （通道还开着的话，第 1 条直接通过，不会再问密码）：
  ```bash
  ssh -fN -o ControlMaster=auto -o ControlPath=/tmp/libwrt-ssh-root -o ControlPersist=3600 root@192.168.2.1
  ```
  ```bash
  ssh -o ControlPath=/tmp/libwrt-ssh-root root@192.168.2.1 "cat > /tmp/luci-theme-design-5.8.0.20240106-r16.apk" < dist/luci-theme-design-5.8.0.20240106-r16.apk && ssh -o ControlPath=/tmp/libwrt-ssh-root root@192.168.2.1 "apk add --allow-untrusted /tmp/luci-theme-design-5.8.0.20240106-r16.apk"
  ```
  ```bash
  ssh -o ControlPath=/tmp/libwrt-ssh-root root@192.168.2.1 "apk list --installed | grep luci-theme-design; uci get luci.main.mediaurlbase"
  ```
  最后一条应该打印带 `-r16` 的版本号和 `/luci-static/design`。
- 换版本时把上面三条里的 `r16` 换成新的版本号。登录页模板有改动时，装之前最好先在路由器上把它渲染一遍：
  给模板加一段前缀补上调度器传入的变量（像 `tmp/sysauth-wrap.ut` 那样，不进版本库），传上去后执行
  `ucode -T -R '/usr/share/ucode/luci/*.uc' 文件`。12-30 装 r15 时这条检查打印过 `TEMPLATE-FAILED`，
  而模板本身没有问题（装上以后由调度器渲染正常），是这条离线检查的写法在路由器上跑不通，原因还没有查清，
  所以它的结果只能当参考。r16 没有改模板。
- 装完如果看到的还是别的主题，先看设备上生效的主题路径：
  ```bash
  ssh root@192.168.2.1 "uci get luci.main.mediaurlbase"
  ```
  应该是 `/luci-static/design`。如果刚改过去又被改回别的主题，说明设备上有脚本在强制别的主题，要先把它找出来。
- 主题的样式和脚本在浏览器里按版本号缓存，版本号取自包数据库的修改时间，升级主题后浏览器会自动取新文件，不用清缓存。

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

## 改动文件（r12 工作区）

| 文件 | 说明 |
|---|---|
| `ucode/template/themes/design/header.ut`、`footer.ut` | **r12 新增** LuCI 26 的 ucode 页壳；r14 加载 `design-ui.css`，主题文件改用包数据库时间做缓存版本 |
| `ucode/template/themes/design/sysauth.ut` | **r13 新增** 自带样式的登录页；r15 改成 1Panel 的布局（左插画、右表单的方形白卡） |
| `htdocs/luci-static/design/images/login-art.svg` | **r15 新增** 登录页插画 |
| `htdocs/luci-static/design/css/design-ui.css` | **r14 新增** 登录后内页的视觉系统，最后加载，决定内页长什么样；r15 整体换成 1Panel 的风格 |
| `htdocs/luci-static/resources/menu-design.js` | **r12 新增** 客户端侧栏菜单、标签、面包屑；r14 加分区图标，并直接标出当前子页面 |
| `htdocs/luci-static/design/js/script.js` | 菜单交互；r12 改成事件委托，并在菜单就绪后标记当前节点；r14 抽屉开合时切换 `body.nav-open` |
| `htdocs/luci-static/design/js/theme.js` | 三态 + 插件桥接；r12 与 quickstart 主题选择器共用偏好 |
| `htdocs/luci-static/design/css/design-plus.css` | 对比度 / 布局 / 插件覆盖；r12 加主题选择器菜单样式；r14 去掉两条强制文字色的规则；r15 调色板换成 1Panel 的 |
| `htdocs/luci-static/design/css/design-luci26-compat.css` | r11 新增，LuCI26 控件兼容；r14 修了下拉框两个指示符号同时显示 |
| `luasrc/view/themes/design/header.htm`、`footer.htm` | 旧版 Lua 调度器用的页壳（r8、r11 的修改在这里） |
| `.backup/` | 原文件备份 |
| `dist/*.apk` | r9、r11、r12、r13、r14、r15 的包 |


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

### r10 —— 首屏体验 / 无障碍 / 大屏 / 移动端优化

前三轮修的是"坏"，这一轮优化"体验"。当时通过本地验证页（真实 CSS/JS + 模拟 LuCI DOM）做过渲染验证，
该验证页所在的 `theme-mockup/` 目录后来已从仓库移除。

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

r10 已并入 r11 和 r12 的包。

### r16 —— 去掉宽屏上两边的大块空白（12-30）

现象（r15 真机截图，窗口约 2300px 宽）：你说“样式还是跟 1panel 还有很大的差别”“你看两边空白太多”。
侧栏和第一张卡片之间、卡片和窗口右边之间各空出一大块。

原因：r15 给内容区设了最大宽度 1760px 并居中。窗口比它宽时多出来的宽度平分到左右两边，2300px 的窗口里各空出 180px。
1Panel 的内容区是铺满的，这是 r15 里和 1Panel 不一致、又最显眼的一处。

改法（都在 `design-ui.css`）：

- **内容区铺满**：去掉最大宽度，卡片从侧栏右侧 20px 一直排到窗口右边 20px。
- **状态页分栏**：状态页是唯一由很多小块组成的一页。窗口宽于 1400px 时，“系统”占满一行，
  “内存”和“存储”并排在下一行；宽于 2020px 时三块并排。后面的块（端口状态、网络、无线……）需要宽度，仍然占满一行。
  窄窗口里还是一列。
- **端口状态的小方块**：LuCI 把它们均分到等宽的列里再逐个居中，宽屏上一行全是空档。现在靠左排紧。
- **页面标题做成 1Panel 顶部标签栏里的那个标签**：白底、蓝色细框，下面一条线通到内容区右边。
  这是 1Panel 很有辨识度的一处，r15 没有。有同级页面标签的页面（防火墙）照旧显示那一排标签；
  标题下面紧跟自己标签的页面（DHCP）保留标题为普通文字，免得两排标签叠在一起。

没动的：表格内容仍然左对齐（路由器页面里长字符串多）；没有“已打开页面”的多标签（LuCI 没有这个机制）。

验证（本地真实页面环境）：

- 窗口 2300px：12 个页面逐个跑诊断，页面脚本零报错、没有横向溢出；状态页、系统页、防火墙页、软件包页截图看过。
- 窗口 1444px、820px（平板）、390px（手机）：状态页、系统页、DHCP 页、DNS 页截图看过，手机和平板上标题标签正常，状态页是一列。
- 文字对比度审计：状态页、系统页、防火墙页、DHCP 页、DNS 页、备份与更新页，浅色和深色都达标。

r16 包（345559 B，62 个文件，`dist/` 里有一份，sha256 `ccb51d3c8fd3a8fbe4fa3ec1c78fa59749e1e8f9d744b7a5388d17b50fcdfc6c`）：

- 包里的四份样式表、三个脚本、菜单脚本、三份 ucode 模板和旧版 Lua 页头都和源文件逐字节一致；脚本压缩后语法通过
- 把验证环境指到包里的文件再跑：状态页（2300px 宽）零报错、无溢出；系统页的截图和用源文件时逐像素相同

真机（12-30 23:13，你执行了开头“装机”一节的三条命令之后，我从网页核对，没有登录）：

- 设备提供的 12 个主题文件（四份样式表、三个脚本、菜单脚本、插画、图标、favicon、manifest）
  和 r16 包里的文件逐一比对哈希，全部一致；主题文件的版本号是 `1798643607`
- 提供的样式表里有 r16 的规则（内容区铺满、标题标签、状态页分栏）
- 登录页照常由主题模板渲染（r16 没有改模板）
- 登录后的页面效果我看不到，需要你刷新后看

### r15 —— 按 1Panel 的风格重做（12-25）

需求：你说“请按 1panel 的风格来做”。内页和登录页都按这个方向重做。

先把 1Panel 的界面规范查准，没有凭印象做：

- 拉了 1Panel 仓库（v2.6.1）前端的样式源码，读出它的颜色和尺寸
  （`frontend/src/styles/element.scss`、`element-dark.scss`，`layout/` 下的侧栏、页脚，以及登录页）
- 看了官方界面截图和公开演示站的登录页

1Panel 的控件是 Element Plus。对照如下，右边是本主题 r15 的取值：

| 1Panel | 本主题 |
|---|---|
| 主色 `#005EEB`，悬停 `#196EED`，浅底 `#E5EEFD` | 相同 |
| 页面底 `#F4F4F4`，卡片白色 | 相同 |
| 文字 `#1F2329`，次要文字 `#646A73` | 相同 |
| 分隔线 `#E4E7ED`，控件边线 `#DCDFE6` | 相同 |
| 侧栏 180px；底色是 10% 的主色；菜单项 42px 高、4px 圆角的半透明白块；选中项白底、蓝色描边、左侧一根蓝条 | 相同 |
| 卡片标题 16px，前面一根 4×14 的蓝色竖条 | 相同 |
| 输入框、下拉框 32px 高、4px 圆角、1px 灰线，聚焦时线变蓝 | 相同 |
| 按钮四种：默认（白底灰线）、主要（实心蓝）、朴素（浅蓝底）、危险（浅红底） | 相同 |
| 深色：页面 `#2E313D`、卡片 `#242633`、线 `#434552`，主色 `#3D8EFF` | 相同 |
| 字体 Helvetica Neue、PingFang SC | 相同 |
| 登录页：浅蓝渐变背景，1000×415 的直角白卡，左边插画、右边表单 | 布局相同；插画是自己画的 SVG，没有用 1Panel 的品牌图 |

和 1Panel 不一样的地方（有意为之）：

- **表格内容左对齐**。1Panel 的表格全部居中；路由器页面里长字符串多（SSID、速率列表、进程命令行），居中不好读。
- **没有顶栏，也没有“已打开页面”标签栏**，LuCI 没有这个概念。防火墙这类页面顶部切换同级页面的标签（`#tabmenu`）做成了 1Panel 那种带边框的标签卡。
- **页面上方的标题保留**。1Panel 的标题都在卡片里，LuCI 每个分区自带的标题和说明照旧显示在卡片上方。
- 状态指示（“刷新”那个小标签）在侧栏底部那一条的左边，“退出”在右边，对应 1Panel 侧栏底部的“节点名 + 退出”。
- 语义色的文字比 Element Plus 的深一些（例如成功色文字用 `#3F8A1E`，不是 `#67C23A`），否则白底上只有 2:1，看不清。

按钮的分工沿用 r14：每页只有一个实心的“保存并应用”；“保存”“添加”是浅蓝底；表格行里的操作是蓝色文字，删除类是红色文字；
“重置”在 1Panel 里对应“取消”，所以是白底灰线的默认按钮，不再是红框。

顺带修掉的问题：

- **r14 遗留的悬停样式**：原版样式表里 `.main>.main-left>.nav>.slide>.menu:hover{background:var(--activeColor);color:#fff}`
  的优先级比 r14 的悬停规则高，鼠标移到侧栏一级菜单上会出现实色底加白字（r14 没有测悬停）。现在的选择器带上 `.menu / .menu2`，优先级压过它。
  同样原因，r14 里给一级菜单写的内边距其实一直没生效（用的是原版的 2.5rem）。
- **用 Lua 控制器的插件页**（OpenClash、PassWall 2、AppFilter）走旧页壳 `header.htm`，侧栏菜单是服务端生成的：
  没有图标，也没有“退出”这一项。r15 给这种菜单用 CSS 补上同一套图标（遮罩图，跟随文字颜色）；
  侧栏底部那一条只认真正带 `logout` 的那一项，没有时菜单底部留出位置，不会被状态条盖住。
- **卡片规则里混着 `:has()` 的选择器**拆成了单独的规则。老浏览器不认识 `:has()` 时会整条丢弃，原来会连卡片底一起丢掉。
- **深色模式的修正有一半没生效**（r14 起就有）：原版样式表的变量名是驼峰写法（`--ifaceboxFontColor`），r13 及以前打包时被压缩工具改成全小写，
  所以深色修正只写了小写名。r14 关掉了 CSS 压缩，原版变量名保持驼峰，这些小写名就对不上了。
  后果之一：深色模式下防火墙区域标签里的接口名是深灰色（原版留下的 `#404040`）。现在两种写法都有。
- **文字对比度**：写了个审计脚本，逐个文字节点算对比度（29 个页面 × 浅色 / 深色）。修完后所有可见文字都 ≥ 4.5:1（大号字 ≥ 3:1），禁用项和隐藏项除外。改了这些：
  - 浅色下成功色的文字（“已连接”的接口卡片标题、“刷新”标签）由 `#3F8A1E` 加深到 `#387A17`；
  - 深色下侧栏当前项、页脚链接、浅色按钮上的文字调亮（`#86BDFF`、`#8C919D`）；
  - 协议名、端口这类 `<var>` 元素原版写死了另一个主题的蓝色（`#0069D6`），深色下看不清，改成主题的链接色；
  - 原版把所有叫 `.warning` 的元素刷成橙底白字（有的页面用它做“不支持的设备”提示框），深色下变成浅灰字压在橙色上，现在按警告提示条的样式来；
  - 接口卡片标题和防火墙区域标签带的区域颜色（lan 绿、wan 红）改成在卡片底色上兑 30% 的淡色，两种模式下都能读，不再是整块实色；
  - 下拉框的“未指定”、文件选择框的按钮（原版是蓝色底、悬停变紫）一并改成主题的样子。

验证（本地真实页面环境，窗口 1444 宽）：

- 34 个页面逐页跑诊断：页面脚本没有因为样式报错，没有页面级横向溢出。
  跑不通的几页（实时曲线、管理权、统计设置、tailscale、cloudflared）是本地环境缺页面文件或预设数据，和 r14 时一样。
- 浅色、深色各看一遍；手机宽度（390px）看概览、无线、系统、软件包、DNS 和打开的侧栏抽屉；
  平板宽度（820px）看系统页和无线页（深色）。
- 弹窗（浅、深、手机）、通知条、展开的下拉框、侧栏展开和收起、窗口很矮时侧栏底部的“退出”条都截图看过。
- 模拟了 Lua 页壳生成的侧栏（去掉图标和“退出”）：图标、底部留白、抽屉都正常。
- 文字对比度审计：29 个页面 × 浅色 / 深色，低于 4.5:1 的文字节点为 0（禁用项和隐藏项除外）。
  提示条四种（信息、成功、警告、错误）和原版的 `.warning` 提示框在两种模式下都看过。
- 登录页：模板渲染成静态页后加载真实的 `theme.js`，看了正常、密码错误、警告提示、附加字段、深色、手机宽度、平板宽度。
  模板里内嵌的 CSS 和 JS 避开了 ucode 的模板符号，括号配对。

r15 包（344639 B，62 个文件，`dist/` 里有一份，sha256 `0624bdba03126a9b639b645ba13eea7e57c244dc13a1a143d647c660daedf1ac`）：

- 包里的四份样式表、登录页插画、`manifest.json`、三份 ucode 模板和旧版 Lua 页头都和源文件逐字节一致；
  四个脚本压缩后语法通过，这一版新增的内容都在
- 把验证环境指到包里的文件再跑 10 个页面：页面脚本零报错、无页面级横向溢出，截图和用源文件时一样；
  登录页的静态预览用包里的 `theme.js`（压缩后）和插画渲染正常

真机（12-30，你执行了开头“装机”一节的四条命令之后，我从网页核对，没有登录）：

- `apk add` 从 r14 升级到 r15，执行了 post-upgrade；`apk list --installed` 里是 `luci-theme-design-5.8.0.20240106-r15`；
  主题仍是 `/luci-static/design`
- 设备通过 HTTP 提供的 12 个主题文件（四份样式表、三个脚本、菜单脚本、插画、图标、favicon、manifest）
  和包里的文件逐一比对哈希，全部一致；主题文件的版本号是 `1798641047`
- 登录页由新模板渲染：标题“JDC · 需要授权”，插画、主题按钮都在，没有报错文字；
  用无头浏览器打开 `http://192.168.2.1/` 截图正常，脚本能跑（主题按钮的文字是“浅色”）
- 第 2 条命令的离线模板检查打印了 `TEMPLATE-FAILED`，是误报，原因没查清（见开头“装机”一节）
- 你装上之后看了状态页，反馈是：**样式和 1Panel 还是有很大差别，两边空白太多**。
  空白的原因在这一版样式里：内容区设了最大宽度 1760px 并居中，屏幕更宽时多出来的宽度平分到了左右两边；
  1Panel 的内容区是铺满的。这个在下一版里改。

- 用 Lua 控制器 + CBI 的插件页（OpenClash、PassWall 2、AppFilter）在本地跑不起来，只按同一套类名和模拟出来的侧栏推断，没有实际看过。
- 真机上登录后的页面我看不到（拿不到登录会话），需要你过一遍。

### r14 —— 重做登录后内页的样式（12-21）

现象（r13 真机）：登录页已经正常，内页“好难看、有点错乱”。

怎么查的：之前只在手写的样板页里核对样式，样板页和真实页面的结构并不一样，所以没发现。
这一轮在本地搭了一个环境：把构建目录里真实的 LuCI 页面脚本（`luci-base`、状态、系统、网络、防火墙、软件包等）
放进浏览器跑，后端数据用预设值代替。看到的就是真实页面的 DOM，一共跑通了 30 多页。

根因：原版 `style.css` 是给很老的 LuCI 写的，和 LuCI 26 的页面对不上，比较明显的有：

1. 所有 `.label` 都被绝对定位到页面右上角。状态页每个信息块标题旁的“隐藏 / 显示”按钮、
   无线页的状态标签因此全飞到右上角叠在一起。
2. `.ifacebox-body strong { font-size: 0 !important }` 把接口卡片里的字段名去掉了，只剩一列值。
3. 没有卡片：`fieldset.cbi-section` 只有一圈边框，`div.cbi-section`（状态页的信息块、表格分区、标签页面板）
   什么底都没有，内容直接浮在灰色背景上。
4. 表格单元被强制居中，单元格里的 `.cbi-value-field` 被写死成 20% 宽，行里的按钮高度不一，
   隔行加底色；按钮有蓝、紫、灰、青好几种颜色。
5. 下拉框的“展开”和“更多”两个符号同时显示；手机上打开侧栏后汉堡按钮消失，只能点遮罩关闭。

修复（新文件 `design-ui.css`，在原版三份样式表之后加载，内页的外观全部由它决定）：

- **卡片**：每个分区是一张白色圆角卡片，标题和说明在卡片内。标签页面板只有在不含别的分区时才自己当卡片。
- **按钮**：每页只有一个实心按钮（“保存并应用”）；“保存”“添加”是浅青底；
  编辑、重启、扫描这类是文字按钮；“删除”“重置”是红字或红框；表格行里的按钮统一 30px 高。
- **表格**：`.table / .tr / .td / .th` 用真正的表格布局（LuCI 的 div 网格表和原生表一致），
  表头小字灰色，行之间用细线，悬停有浅色底。
- **标签**：`.label` 回到它所在的内容里，做成小胶囊。
- **接口卡片**：字段名（灰色）和值一起显示，图标加深，状态页的端口磁贴带上区域色条。
- **侧栏**：分区前加线性图标和展开箭头；当前分区用青色文字（收起时也认得出），当前页面用浅青色胶囊，不再两个高亮叠在一起。
- **主题切换按钮**移到右上角状态栏：原来在右下角，会盖住短页面的“保存并应用”。
- **弹窗**的遮罩盖住侧栏和顶栏（原来侧栏在遮罩之上）。
- **下拉框**只显示该显示的符号；表单里的下拉框宽度随内容，不再一律撑满。
- **手机**：侧栏抽屉收起后不再留一条 20px 的白边盖住内容左缘（主题给所有元素用了
  `box-sizing: border-box`，宽度为 0 时内边距还在）；抽屉打开时汉堡按钮保留；
  复选框那一行的标签靠左。
- `design-plus.css` 去掉两条强制文字色的规则（浅色下把所有 `span / td / p` 刷成深色、
  深色下把接口卡片和标签全部刷成浅色），文字颜色统一由 `design-ui.css` 决定。
- **缓存版本**：主题的样式和脚本原来用 LuCI 自己的版本号做缓存标识，这个号在主题升级时不变，
  浏览器会继续用旧文件。现在改用包数据库的修改时间（和 LuCI 自己对 `luci.js` 的做法一致），升级后自动取新文件。
- **打包不再压缩 CSS**：构建规则（`luci.mk`）默认用 csstidy 压缩 CSS。它会把 `calc(var(--x) + 26px)`
  这样的值从内层右括号后面截断，r14 的 `.main` 内边距因此变成了 `calc(var(--dp-top-h)`，是无效值——
  装到设备上内容会顶到侧栏和顶栏下面。本地验证用的是源文件，所以没发现，是打包后把包里的文件和源文件对比才看出来的。
  主题包现在在 `Makefile` 里设了 `LUCI_MINIFY_CSS:=0`，样式表原样打包（四份加起来约 140 KB）。
  r13 及之前的样式表里没有这种写法，不受影响。

验证（本地真实页面环境，窗口 1444 宽）：

- 状态概览、路由、进程、连接、系统、密码、启动项、备份与更新、计划任务、重启、SSH、挂载点、LED、
  软件包、接口、无线、DHCP、DNS、静态路由、诊断、交换机、防火墙三个分区、CPufreq、终端、OpenList：
  页面脚本零报错，没有横向溢出。
- 浅色、深色各看一遍；窗口 1100 宽看系统页。
- 手机宽度（390px）看状态页、系统页、接口页、无线页、防火墙页，表单行变上下排，侧栏是抽屉，
  打开和收起都试过；平板宽度（768px）看接口页，底部是图标栏。
- 端口转发的“添加”弹窗、主题按钮、下拉框、侧栏展开 / 收起都实际操作过。

r14 包（335089 B，61 个文件）：

- 包里的四份样式表和源文件逐字节一致（关闭压缩后）；四个脚本压缩后语法通过
- 把验证环境指到包里的文件再跑 25 个页面：页面脚本零报错、无横向溢出，侧栏图标正常

真机验证（12-21，通过 SSH 更新 r14 之后）：

- `apk add` 从 r13 升级到 r14；主题仍是 `/luci-static/design`；uhttpd、rpcd 没有重启
- 设备通过 HTTP 提供的 8 个主题文件（4 份样式、3 个脚本、菜单脚本）和包里的文件逐一比对哈希，一致
- 登录页仍由主题的登录模板渲染；主题文件的版本号是 `1797789484`（包数据库的修改时间），
  LuCI 自己的脚本还是 `26.309`，和预期一致
- 在设备上用它自带的 `ucode` 解释器把装上去的 `header.ut` 渲染了一遍
  （调度器传给模板的变量用预设值代替，`ubus`、`uci` 用真实的）：没有报错，
  8 个主题文件都带上了新的版本号。模板要按 `-T`（模板模式）编译，直接 `ucode -c` 会把 `{#` 当成语法错误
- 登录后的页面在浏览器里的效果我看不到，需要你过一遍

没能验证的：

- 用 Lua 控制器 + CBI 的插件页（OpenClash、PassWall 2、AppFilter）在本地跑不起来，
  它们的页面是服务端生成的，用的是同一套 `cbi-value / cbi-section / cbi-button` 类名，按这套样式走，
  但没有实际看过。
- 真机上登录后的页面我看不到（拿不到登录会话），需要你过一遍，重点看上面这三个插件。

### r13 —— 修复“页面卡死”，重做登录页（12-20）

现象（真机，刷入含 r12 的固件后）：登录页样式简陋、看不到登录按钮；页面会卡死。

根因一（卡死，r12 引入的回归）：r12 的 `theme.js` 在启动后的 8 秒内监视整个页面的 DOM 变化，
每有一次变化就重写右下角主题按钮的文字和图标。这两次重写本身也是 DOM 变化，于是自己触发自己，
形成无休止的循环，占满浏览器主线程。只要页面在加载后 8 秒内发生一次 DOM 变化就会触发：
登录页上 LuCI 启动时会添加状态图标，内页上侧栏菜单和内容区一渲染就会触发。
本地复现：人为制造 1 次 DOM 变化，按钮文字被重写 41 次、图标 40 次（探针在第 41 次强制截断）。

修复：按钮的文字和图标只在模式变化时重写；监视器只在 quickstart 的主题选择器出现或消失时才动作，
动作期间先暂停监视。修复后同一次 DOM 变化只引起 1 次重写。

根因二（登录页）：原版 design 的登录样式是按旧版 LuCI 的登录模板写的
（`<fieldset>` 加 `.cbi-input-user` / `.cbi-input-password`，并隐藏标签）。
LuCI 26 的基础登录模板换成了 `<div>` 和 `.cbi-input-text`，这些规则全部对不上：
标签重新出现、图标消失、布局错乱。

修复：新增主题自己的登录页模板 `ucode/template/themes/design/sysauth.ut`，调度器会优先使用它。
页面自带全部样式和脚本，不加载主题样式表，只加载 `theme.js` 以共用白天 / 夜间偏好：

- 左侧品牌区：图标、主机名、标题和两层缓慢起伏的水波
- 右侧表单：带图标的输入框、整宽的登录按钮、右上角的明暗切换
- 适配手机宽度，尊重“减弱动效”，支持密码错误提示和第三方登录插件附加的字段

（这一版的登录页外观已经被 r15 换成 1Panel 的布局，上面两条描述的是 r13 当时的样子。）

r12 的 ucode 页壳和 quickstart 协同本身没有问题，r12 的验证记录之所以写着“语法通过”，
是因为当时浏览器窗格不可用，没能实际运行这段脚本。

验证（本地浏览器，模板渲染成静态页后加载真实 `theme.js`）：

- 白天、夜间、手机宽度、密码错误四种情况截图核对；页面不滚动、无横向溢出
- 明暗切换按钮：白天、夜间、跟随系统依次循环并写入 localStorage
- 内嵌脚本语法通过，模板符号配对
真机验证（12-20，通过 SSH 更新 r13 之后）：

- `apk add` 从 r12 升级到 r13；当前主题仍是 `/luci-static/design`；uhttpd、rpcd 正常
- 在设备本机取登录页（`curl -H "Accept-Language: zh-CN,zh;q=0.9" http://127.0.0.1/cgi-bin/luci/`）：
  页面由新模板渲染（`dl-body`、水波、表单标记都在，主机名和固件版本正确），
  没有模板错误和主题回退；`theme.js`、`menu-design.js`、图标都是 HTTP 200
- 设备的语言是“自动”，按浏览器的 `Accept-Language` 显示；取页时带上这个请求头才能看到中文
- 登录后的内页是否还会卡死，需要在浏览器里登录后确认

### r12 —— ucode 页壳 + quickstart 主题选择器协同

LuCI 26 的调度器优先用 ucode 模板（`ucode/template/themes/<名字>/header`）。design 之前只有 Lua 模板，
只能靠兼容层显示。r12 补上 `header.ut`、`footer.ut` 和客户端菜单 `menu-design.js`，结构和 Lua 版一致，
`#topmenu`、`#tabmenu`、`#modemenu`、`#indicators`、`#maincontent` 这些 LuCI 硬编码的钩子都保留。

quickstart 首页右上角自带主题选择器（跟随系统 / 浅色 / 深色）。r12 让主题控制器和它共用一份偏好
（`localStorage` 里的 `luci-design-theme` 与 `quickstart.theme.preference` 同步写入），
监听它的 `quickstart-theme-change` 事件，并在它存在时隐藏右下角的旧开关。

12-19 修复：

- **当前节点标记丢失**：菜单改成异步渲染后，`script.js` 加载时菜单还是空的，
  `body` 上的 `node-<分区>-<页面>` class 和依赖它的页面小修不再生效。
  现在等菜单就绪事件（`design-menu-ready`）触发时再标记一次；同步渲染的 Lua 路径行为不变。

验证范围（只有静态验证，**没有真机验证**）：

- `script.js`、`theme.js`、`design.js`、`menu-design.js` 四个脚本经系统 JavaScriptCore 解析，语法通过
- `header.ut`、`footer.ut` 的 `{% %}`、`{{ }}` 配对；登录页走 LuCI 基础 `sysauth` 模板，套用本主题页头
- r12 依赖的 quickstart 接口（存储键、`system/light/dark` 取值、事件名和 `detail.preference`、
  `data-theme-selector` 标记）已在 `luci-app-quickstart` 的打包文件里逐一核对
- r12 包已编译并核对：312524 B、58 个文件，两套模板、`menu-design.js` 和本轮的 `script.js` 改动都在包里。
  包里的脚本和样式会被构建规则压缩，压缩后的四个脚本语法通过
- 菜单渲染后侧栏是否正确展开、页面 class 是否生效，需要装到设备上确认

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

点击循环：`浅色 / 深色 / 跟随系统`，选择存入 localStorage。

- 电脑上（宽于 992px）：侧栏右上角、贴着侧栏右边缘的小圆按钮，位置和 1Panel 的“收起菜单”按钮一样，只有图标，鼠标停上去有提示（r15）。
- 手机和平板：顶栏右侧的按钮，宽度大于 700px 时带文字。
- 登录页：表单标题右边的“☀ 浅色 ⌄”文字按钮（r15）。
- 首页有 quickstart 主题选择器时，上面这个按钮会隐藏，改用它自己的菜单（r12）。

## 构建环境

### `./scripts/Packages.sh` 在 macOS 上会弄坏构建树（12-19 已修）

现象：跑完 `./scripts/Packages.sh` 后，`make prepare-tmpinfo`、`make menuconfig` 报

```
tmp/info/.files-packageinfo.mk:3: *** target pattern contains no '%'.  Stop.
```

原因：脚本里"从大仓库单独提取插件"的那一行原来是
`find $REPO_PATH/*/ ... -prune -exec cp -rf {} ./package \;`。`find` 给出的路径末尾带 `/`，
Linux 的 `cp` 复制的是目录本身，macOS 自带的 `cp` 复制的却是**目录里的内容**。
于是在 macOS 上，OpenClash 和 PassWall2 的文件被直接倒进 `package/` 根目录
（多出 `htdocs/`、`luasrc/`、`po/`、`root/`），`package/Makefile`（整个 package 目录的构建规则）
被 PassWall2 的 Makefile 覆盖。包扫描把这个 Makefile 当成一个包来解析，
生成了畸形条目 `Makefile:# call BuildPackage - OpenWrt buildroot signature`，make 解析不了。

修法：

- 脚本改成 `-exec sh -c 'cp -rf "${1%/}" ./package/' _ {} \;`，去掉末尾的 `/`。
  两种 `cp` 的行为就一致了：复制目录本身；目标目录已存在时是合并，不会多套一层。
- 已经弄坏时恢复（在仓库根目录）：
  ```bash
  git checkout -- package/Makefile
  rm -rf package/htdocs package/luasrc package/po package/root
  rm -rf tmp/info tmp/.packageinfo && make prepare-tmpinfo
  ```
  第二行只适用于这些目录是脚本倒出来的、git 没有跟踪的情况（`git status` 里显示为未跟踪）。
  12-19 那次的散落文件没有直接删，移到了 `tmp/package-root-spill-20261219/`，确认无用后可以删掉。

两点提醒：

- 清空 `tmp/info` 之后重建索引，要把两千多个包逐个重新扫一遍，而且是单线程，
  12-19 在 macOS 上实测花了半小时左右。之后只扫有改动的包，就快了。
  新增包目录不需要清空 `tmp/info`：包列表每次都会重新生成。
- `make menuconfig` 启动时会打印几行提示，都是原本就有的，不影响使用：
  `jool`、`openvswitch`、`QModem` 缺依赖的警告，以及 `OpenWrt-nikki` 里
  `mihomo-alpha` 和 `mihomo-meta` 互斥写法引起的 `recursive dependency detected`。
- `package/tools/`（12-18 出现，里面是 `codemirror`、`po2lmo`）也是散落在 `package/` 根下的目录，
  来源没有确认。它不在包索引里，也没有脚本引用，不参与构建，可以删除；12-19 没有动它。
