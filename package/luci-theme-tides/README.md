# 潮汐 TIDES — LibWrt LuCI 主题

流量如潮汐涨落,设备如潮来去。路由器管理界面按"消费级操作系统"的质感打造:
深靛夜色 / 瓷白昼色双模式、流量双色(青蓝=下载、紫粉=上传)、实时呼吸的潮汐波形、
系统字体栈(SF Pro / HarmonyOS Sans / MiSans / PingFang SC)、无等宽无全大写。

## 组成

| 文件 | 作用 |
|---|---|
| `ucode/template/themes/tides/header.ut` | 页壳:侧栏 + 顶栏,保留 `#topmenu #tabmenu #modemenu #indicators #maincontent` 硬钩子 |
| `ucode/template/themes/tides/footer.ut` | 闭合 + `L.require('tides-appearance')` + `L.require('menu-tides')` |
| `ucode/template/themes/tides/sysauth.ut` | 登录页(左标语波形 / 右表单;调度器按 `themes/<basename>/sysauth` 优先取它) |
| `htdocs/luci-static/tides/cascade.css` | 全套 LuCI 控件接管(含显示协议、z-index 阶梯、body 级 modal 副本、插件暗色兼容) |
| `htdocs/luci-static/tides/mobile.css` | ≤854px 移动端适配 |
| `htdocs/luci-static/resources/menu-tides.js` | 图标侧栏 + 标签菜单 + 页脚面包屑 |
| `htdocs/luci-static/resources/tides-appearance.js` | 明暗/缩放偏好、quickstart 桥、时钟、移动端抽屉 |
| `htdocs/luci-static/resources/view/tides/dashboard.js` | 潮汐总览视图:真实数据波形(/proc/net/dev 差分)、CPU/内存、接口、DHCP 名册、服务 |
| `root/usr/share/luci/menu.d/luci-theme-tides.json` | 注册 `admin/status/tides` 菜单 |
| `root/etc/uci-defaults/40_luci-theme-tides` | 注册主题(首装自动激活,升级不覆盖用户选择) |

## 数据来源(总览页全部真实数据)

- 吞吐:`/proc/net/dev` 对 WAN 设备(pppoe-wan/wan/eth0 启发式)差分 → 波形
- CPU:`/proc/stat` 差分;内存/负载:`system info`
- 接口:`network.interface dump`
- 设备名册:`/tmp/dhcp.leases`
- 服务:`/etc/rc.d` 启动链接

若 rpcd ACL 不允许某文件,对应块静默降级,不影响整页。

## 构建 / 安装

```bash
cd /Volumes/LinuxDevEnv/github/LibWrt
make package/luci-theme-tides/compile V=s
# 产物: bin/packages/aarch64_cortex-a53/base/luci-theme-tides-1.0.0-r1.apk
scp bin/packages/aarch64_cortex-a53/base/luci-theme-tides-1.0.0-r1.apk root@192.168.2.1:/tmp/
ssh root@192.168.2.1 "apk add --allow-untrusted /tmp/luci-theme-tides-1.0.0-r1.apk && uci set luci.main.mediaurlbase=/luci-static/tides && uci commit luci && /etc/init.d/uhttpd restart"
```

免编译直装(覆盖静态文件):

```bash
scp -r htdocs/luci-static/tides root@192.168.2.1:/www/luci-static/
scp -r ucode/template/themes/tides root@192.168.2.1:/usr/share/ucode/luci/template/themes/
scp htdocs/luci-static/resources/menu-tides.js htdocs/luci-static/resources/tides-appearance.js root@192.168.2.1:/www/luci-static/resources/
ssh root@192.168.2.1 "mkdir -p /www/luci-static/resources/view"
scp -r htdocs/luci-static/resources/view/tides root@192.168.2.1:/www/luci-static/resources/view/
ssh root@192.168.2.1 "mkdir -p /usr/share/luci/menu.d; uci set luci.themes.Tides=/luci-static/tides; uci set luci.main.mediaurlbase=/luci-static/tides; uci commit luci; /etc/init.d/uhttpd restart"
```

(menu.d JSON 需随 apk 安装;免编译路径请手动 `scp root/usr/share/luci/menu.d/luci-theme-tides.json root@192.168.2.1:/usr/share/luci/menu.d/`)

## 交互

- 顶栏月亮按钮:跟随系统 → 白天 → 夜间 循环(localStorage `tides-prefs`)
- 大屏自动放大(--ui-scale,按视口宽度连续缩放,不封顶 4K)
- 移动端(≤900px):侧栏收进抽屉,菜单按钮在顶栏
- `prefers-reduced-motion`:停用动效

## 效果图

`theme-mockup/tides-design/index.html` 与 `login.html`(获批的原型,双击即开)。
