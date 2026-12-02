#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (C) 2026 VIKINGYFY

#移除luci-app-attendedsysupgrade
find ./feeds/luci/collections/ -type f -name "Makefile" -exec sed -i "/attendedsysupgrade/d" {} +
# 删除 feeds 中除 package/luci-theme-design 外的全部主题包，并统一 collection 依赖
[ -x ./scripts/Prune-Themes.sh ] && ./scripts/Prune-Themes.sh
#修改默认主题
find ./feeds/luci/collections/ -type f -name "Makefile" -exec sed -i \
	"s/luci-theme-bootstrap/luci-theme-$WRT_THEME/g; s/luci-theme-argon/luci-theme-$WRT_THEME/g" {} +
#修改immortalwrt.lan关联IP
find ./feeds/luci/modules/luci-mod-system/ -type f -name "flash.js" -exec sed -i "s/192\.168\.[0-9]*\.[0-9]*/$WRT_IP/g" {} +
#添加编译日期标识
find ./feeds/luci/modules/luci-mod-status/ -type f -name "10_system.js" -exec sed -i "s/(\(luciversion || ''\))/(\1) + (' \/ $WRT_MARK-$WRT_DATE')/g" {} +

#修改默认WIFI账号密码
WIFI_UC="./package/network/config/wifi-scripts/files/lib/wifi/mac80211.uc"
ROUTER_TOOL="./package/emortal/luci-app-router-tool/root/etc/config/router-tool"
for file in "$ROUTER_TOOL" "$WIFI_UC"; do
	[ -f "$file" ] && sed -i "s/ssid '.*'/ssid '$WRT_SSID'/g; s/key '.*'/key '$WRT_WORD'/g" "$file"
done

CFG_FILE="./package/base-files/files/bin/config_generate"
#修改默认IP地址
sed -i "s/192\.168\.[0-9]*\.[0-9]*/$WRT_IP/g" $CFG_FILE
#修改默认主机名
sed -i "s/hostname='.*'/hostname='$WRT_NAME'/g" $CFG_FILE

#配置文件修改
echo "CONFIG_PACKAGE_luci=y" >> ./.config
echo "CONFIG_LUCI_LANG_zh_Hans=y" >> ./.config
echo "CONFIG_PACKAGE_luci-theme-$WRT_THEME=y" >> ./.config
# 仅 Argon 有独立配置插件；design 等主题不写 luci-app-* 避免无效 CONFIG
if [ "$WRT_THEME" = "argon" ]; then
	echo "CONFIG_PACKAGE_luci-app-argon=y" >> ./.config
	echo "CONFIG_PACKAGE_luci-app-argon-config=y" >> ./.config
fi
# 固件里只留一个主题包（常见多余主题显式关掉）
for t in argon aurora bootstrap material openwrt openwrt-2020 footstrap fluent kucat shadcn meridian tides vantage istorenas sora rogue lumen void; do
	[ "$t" = "$WRT_THEME" ] && continue
	echo "# CONFIG_PACKAGE_luci-theme-$t is not set" >> ./.config
done

#引入私有扩展配置
if [ -f "$GITHUB_WORKSPACE/config/PRIVATE.txt" ]; then
	echo "Applying private configurations from PRIVATE.txt..."
	cat $GITHUB_WORKSPACE/config/PRIVATE.txt >> ./.config
fi

#手动调整的插件
if [ -n "$WRT_PACKAGE" ]; then
	echo -e "$WRT_PACKAGE" >> ./.config
fi

#高通平台调整
DTS_PATH="./target/linux/qualcommax/dts/"
if [[ "${WRT_TARGET^^}" == *"QUALCOMMAX"* ]]; then
	#无WIFI配置调整Q6大小
	if [[ "$WRT_WIFI" == "WIFI-NO" ]]; then
		find $DTS_PATH -type f ! -iname '*nowifi*' -exec sed -i 's/ipq\(6018\|8074\).dtsi/ipq\1-nowifi.dtsi/g' {} +
		echo "qualcommax set up nowifi successfully!"
	fi
fi
