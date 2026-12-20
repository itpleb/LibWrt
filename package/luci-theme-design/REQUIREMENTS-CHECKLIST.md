# OpenWrt 主题项目 · 问题与需求全清单

> 按对话时间线整理，状态截至 **2026-12-19**。  
> 主线只有一个：`package/luci-theme-design`（工作区 r12）。打包产物和装机命令见 [DEPLOY.md](./DEPLOY.md)。

---

## 一、设计方向

| # | 需求 / 反馈 | 现状 |
|---|-------------|------|
| 1 | 设计现代化 OpenWrt 主题，先用 HTML 出效果图 | 已做过多轮效果图；效果图目录已随仓库整理移除 |
| 2 | 自适应；4K 屏字体过小，不要限死 4K | 已做：根字号随视口渐进放大（1920 / 2560 / 3440 / 4320 四档） |
| 3 | 按效果图做真正的 OpenWrt 主题 | 落地在 `luci-theme-design`：改造原主题，并补上 LuCI 26 的 ucode 模板（r12） |
| 4 | 取另外一个名字 | 现网主题名沿用 Design；tides、MERIDIAN 两套命名已移除 |
| 5 | 华硕 ROG 风格 →「风格好丑，全新设计」 | 已否决 |
| 6 | 再换一版 →「界面太丑」 | 已否决 |
| 7 | 复刻 ASUS Dark →「真丑，用你最好的经验设计」 | 已否决 |
| 8 | MERIDIAN / 子午 →「这个不错」 | 后来被否决（「不好看，你全新设计一个，不要受之前的记忆影响」）。随后的 TIDES / 潮汐 效果图获认可（「非常好看」），也做成过主题包。最终仓库只保留 design 作为默认主题（提交 `06116f2`），Argon、tides、MERIDIAN 都已移除 |

---

## 二、功能问题

| # | 需求 / 反馈 | 现状 |
|---|-------------|------|
| 9 | 改 `package/luci-theme-design`，美化并兼容其它页面 | r4–r12 持续改造 |
| 10 | quickstart 与主题不兼容 | 已修（r4）。r12 进一步和 quickstart 右上角的主题选择器共用一份偏好，首页不再同时出现两个开关 |
| 11 | 白天 / 夜间 / 跟随系统三态 | 已实现，选择存 localStorage |
| 12 | 提供设备地址与凭据，先盘点改动面 | 设备 `192.168.2.1`（LuCI 26.309，apk 格式）。我这边没有免密 SSH，装机命令需要你在终端执行 |
| 13 | 安装后效果和效果图不一样 | 当时设备实际启用的仍是 Argon，所以看到的不是新主题；切换没有生效的原因没有最终确认 |
| 14 | 装了还是没变 | 曾因打包路径、模板语法错误回退到原版，r5 之后已修 |
| 15 | 只有首页和向导正常，其它页面不正常 | 已修（r8：缺 `cbi.js`，页面卡在 Loading） |
| 16 | 插件要和主题兼容（openclash / passwall / ssr 等） | r4–r7 做对比度和硬编码颜色覆盖；r11 补齐 LuCI 26 控件样式 |

---

## 三、视觉显示问题

| # | 需求 / 反馈 | 现状 |
|---|-------------|------|
| 17 | 全黑 | 已修：默认浅色，暗色里的纯黑区域软化 |
| 18 | 主题黑乎乎看不到东西 | 同 17 |
| 19 | 白色模式看不到文字 | 已修（r6：正文色改深墨色） |
| 20 | 白底仍看不清、不整洁 | 已修（r7：11 个页面 × 2 种模式对比度审计） |
| 21 | 样式乱了 | 已修（r9：内页内容被 `#maincontent` 居中挤压） |
| 22 | 内容挤在左侧、右侧一大片空白 | 已修（r9） |

---

## 四、部署与推进

| # | 需求 / 反馈 | 现状 |
|---|-------------|------|
| 23 | 开工吧 | 已开工 |
| 24 | 安装（多次重装 r2→r9） | 设备上确认过的版本是 r9；之后出了 r11，本轮是 r12 |
| 25 | 优化完了吗 | 显示类问题已全部处理；r12 之前没有打包和真机验证的记录，本轮补打包，待装机验证 |
| 26 | 目前的主题用的是哪个 | `luci-theme-design`，`/luci-static/design` |
| 27 | 完整分析一下，有哪些方面要改的全部改掉 | r7 全站审计 + r11 LuCI 26 全页兼容 |
| 28 | 找最好看的样式来做 | 见第 8 条 |

---

## 五、之后追加的要求

| # | 需求 / 反馈 | 现状 |
|---|-------------|------|
| 29 | GitHub 上定时执行的任务取消，要手动 | 已完成：`Auto-Clean`、`Cache-Clean` 两个定时工作流已删除（提交 `147545c`、`0269799`），剩下 6 个工作流都只能手动触发 |
| 30 | 样式美化继续；继续完成主题优化 | 进行中。本轮修了 r12 在异步菜单下当前节点标记丢失的问题；剩下的要对着真机页面继续调 |
| 31 | 把我跟你说要做的写成 md 文件 | 本文件。原版停在 11-28 的状态，这次按现状重写 |
| 32 | 跑完 `./scripts/Packages.sh` 后 `make menuconfig` 报 `target pattern contains no '%'` | 已修复，原因和修法见 [DEPLOY.md](./DEPLOY.md) 的「构建环境」 |

---

## 待办

| 优先级 | 事项 | 分工 |
|--------|------|------|
| P0 | 安装 r12 并过一遍页面：登录页、首页（quickstart）、接口、系统、OpenClash、PassWall2，白天和夜间各看一次 | 你装机，把不对的页面截图发我 |
| P1 | 按截图继续调样式 | 我 |
| P1 | 确认 r12 没问题后提交 | 你确认，我整理提交内容 |
| P3 | 更多第三方应用页面回归 | 按需 |

## 工作区里未提交的改动

本轮（12-19）改的：

- `scripts/Packages.sh`：macOS 上复制插件目录的写法
- `package/luci-theme-design/htdocs/luci-static/design/js/script.js`：当前节点标记
- `package/luci-theme-design/dist/luci-theme-design-5.8.0.20240106-r12.apk`：r12 的包
- `package/luci-theme-design/DEPLOY.md` 和本文件

本轮之前就已经在工作区的：

- design r12 其余文件（12-09）：`Makefile`（r12）、`js/theme.js`、`css/design-plus.css`、`ucode/template/themes/design/`、`resources/menu-design.js`
- `scripts/Packages.sh` 里 OpenClash、PassWall2 两行
- `config/GENERAL.txt`、`config/TEST.txt`、`confs/.config4JDCloud RE-CS-02`（只编 Passwall2，不编 HomeProxy / Passwall）
- `package/` 下各插件目录（未跟踪）

## 已否决（不再做）

- ROG 风、另一版「换皮」、ASUS Dark 复刻、MERIDIAN 印刷风

---

## 相关路径

- 现网主题包：`package/luci-theme-design/`
- 部署、版本说明和装机命令：[DEPLOY.md](./DEPLOY.md)
- GitHub Actions：`.github/workflows/`（6 个，全部手动触发）
