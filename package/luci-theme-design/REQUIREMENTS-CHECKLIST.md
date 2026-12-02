# OpenWrt 主题项目 · 问题与需求全清单

> 按对话时间线整理；状态截至 **工作区 r11**（LuCI26 兼容层 + r10 体验项），**MERIDIAN 预览待移植**。  
> 技术细节见 [DEPLOY.md](./DEPLOY.md)。

---

## 一、设计方向（反复否决，最后定版）

| # | 需求 / 反馈 | 状态 |
|---|-------------|------|
| 1 | 设计现代化 OpenWrt 主题，先用 HTML 出效果图 | 已做（`theme-mockup/`） |
| 2 | 自适应；4K 屏字体过小，不要限死 4K | r10 渐进根字号；MERIDIAN 预览同步考虑 |
| 3 | 按效果图做真正的 OpenWrt 主题 | 进行中（当前载体 `luci-theme-design` 改造） |
| 4 | 取另外一个名字 | 多版命名：design 改造 / tides / **MERIDIAN·子午** |
| 5 | 华硕 ROG 风格 →「风格好丑，全新设计」 | 已否决 |
| 6 | 再换 →「界面太丑」 | 已否决 |
| 7 | 复刻 ASUS Dark →「真丑，用最好经验做现代主题」 | 已否决 |
| 8 | **MERIDIAN / 子午** →「这个不错」 | **定版设计语言**（`theme-mockup/meridian-design/`），待确认后移植 |

---

## 二、功能问题

| # | 需求 / 反馈 | 状态 |
|---|-------------|------|
| 9 | 改 `package/luci-theme-design`，美化并兼容其它页面 | r4–r9 持续改造 |
| 10 | quickstart 与主题不兼容 | r4+ theme.js 同步 `body[theme]` / `data-quickstart-theme` |
| 11 | 白天 / 夜间 / 跟随系统三态 | 已实现（右下角循环 + localStorage） |
| 12 | 提供设备地址与凭据，先盘点改动面 | 已对接 `192.168.2.1`，DEPLOY 记录审计范围 |
| 13 | 安装后效果与效果图不一致 | 多轮打包路径、回退原版等已修；MERIDIAN 与现网 design 仍为两阶段 |
| 14 | 装了还是没变 | 曾遇 staging 路径错误、模板错误回退 bootstrap；r5+ 已修 |
| 15 | 仅首页/向导正常，其它页面不正常 | **r8**：缺 `cbi.js` → Loading 卡死，已修 |
| 16 | 插件与主题兼容（openclash / passwall / ssr 等） | r4–r7 WCAG + 硬编码色覆盖 + `data-darkmode` 桥接 |

---

## 三、视觉显示问题

| # | 需求 / 反馈 | 状态 |
|---|-------------|------|
| 17 | 全黑 | 默认改浅色 + 暗色变量修复，纯黑像素审计归零 |
| 18 | 主题黑乎乎看不到 | 同 17 + r6 可读浅色 |
| 19 | 白色模式看不到文字 | r6 `--textColor` 等 → `#2a3234` |
| 20 | 白底仍看不清、不整洁 | r7 全站对比度审计（11 页 × 2 模式 = 0 低对比） |
| 21 | 样式乱了 | **r9**：`#maincontent` flex 居中误用于内页 |
| 22 | 内容挤左侧、右侧空白 | **r9**：`body.logged-in` 布局覆盖，登录页仍居中 |

---

## 四、部署与推进

| # | 需求 / 反馈 | 状态 |
|---|-------------|------|
| 23 | 开工 | 已开工 |
| 24 | 安装（多次重装 r2→r9） | 设备现装 **r9** |
| 25 | 优化完了吗 | 功能/视觉大头已关；r10 体验项、MERIDIAN 移植未关 |
| 26 | 目前用的哪个主题 | **`luci-theme-design`**，`mediaurlbase=/luci-static/design` |
| 27 | 完整分析，能改的全改 | r7 系统审计 + DEPLOY 变更表 |
| 28 | 找最好看的样式（最新） | MERIDIAN 完整预览已出，**待你确认后移植装机** |

---

## 按「已解决 / 待办」分组

### 已解决（或在 r9 上已验证）

- 设计语言定稿方向：**MERIDIAN / 子午**（HTML 预览认可；代码移植未完成）
- 在 **design 主题上** 落地：三态模式、quickstart 同步、对比度/死黑/浅色可读性
- CBI 全页 Loading：**cbi.js**（r8）
- 内页布局挤左：**#maincontent** flex（r9）
- 插件页：openclash / passwall / homeproxy 等对比度与暗色桥接（r7）
- 打包路径 `luci-static`、header 模板语法、默认不再「跟系统变全黑」

### 待办

| 优先级 | 事项 |
|--------|------|
| P0 | **你确认** MERIDIAN 预览（paper/ink）→ 新建 `luci-theme-meridian` 或替换 design 视觉层 |
| P1 | **打包装机 r11**（含 r10 + LuCI26 控件兼容；`make package/luci-theme-design/compile`） |
| P2 | 新主题命名与菜单注册（若与 design 分叉：`luci-theme-tides` 等为备选壳） |
| P3 | 效果图 vs 真机最终视觉对齐验收（登录 / overview / 各插件页截图对比） |
| P3 | 长期：更多第三方 LuCI 应用样式回归（按需加 design-plus 段） |

### 已否决（不再做）

- ROG 风、另一版「换皮」、ASUS Dark 复刻

---

## 快速对照表（你提供的摘要）

| 问题 | 处理 |
|------|------|
| 三态模式、quickstart 兼容、对比度 | 已修并装机（r7） |
| CBI 页面卡 Loading（只有首页正常） | 缺 cbi.js，**r8** |
| 样式乱、内容挤左侧 | `#maincontent` flex，**r9** |
| 找最好看的样式 | MERIDIAN 完整预览，**待确认后移植装机** |

---

## 相关路径

- 现网主题包：`package/luci-theme-design/`
- MERIDIAN 效果图：`theme-mockup/meridian-design/`
- 本地验证页：`theme-mockup/_verify-r10.html`、`theme-mockup/_verify-meridian.html`
- 部署与版本说明：`package/luci-theme-design/DEPLOY.md`