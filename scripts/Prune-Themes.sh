#!/bin/bash
# SPDX-License-Identifier: MIT
# 仅保留 package/luci-theme-argon；删除 feeds 与其它目录中的 LuCI 主题包
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

KEEP="luci-theme-argon"

# package/ 下除 Argon 外的 luci-theme-*
for d in ./package/luci-theme-*; do
	[ -d "$d" ] || continue
	[ "$(basename "$d")" = "$KEEP" ] && continue
	rm -rf "$d"
	echo "Removed package/$(basename "$d")"
done

# 重复克隆残留
rm -rf ./package/luci-theme-argon/luci-theme-argon \
	./package/luci-theme-argon/luci-app-argon-config \
	./package/luci-theme-argon/.git 2>/dev/null || true

# feeds 内所有 luci-theme-*（含 feed 自带的 argon，以 package/ 定制版为准）
for base in ./feeds/luci/themes ./feeds/base/feeds/luci; do
	[ -d "$base" ] || continue
	for d in "$base"/luci-theme-*; do
		[ -d "$d" ] || continue
		rm -rf "$d"
		echo "Removed $d"
	done
done

# 其它 feed / 根 feeds 中的主题包
for d in ./feeds/base/luci-theme-* ./feeds/nas_luci/luci/luci-theme-* \
	./feeds/base/feeds/nas_luci/luci-theme-*; do
	[ -d "$d" ] || continue
	rm -rf "$d"
	echo "Removed $d"
done

# collection 默认主题指向 argon
if sed --version 2>/dev/null | grep -q GNU; then
	SedI() { sed -i "$@"; }
else
	SedI() { sed -i '' "$@"; }
fi

for f in ./feeds/luci/collections/Makefile ./feeds/luci/collections/*/Makefile \
	./feeds/base/feeds/luci/luci-*/Makefile \
	./feeds/luci/collections/luci-*/Makefile; do
	[ -f "$f" ] || continue
	SedI \
		-e 's/luci-theme-bootstrap/luci-theme-argon/g' \
		-e 's/luci-theme-design/luci-theme-argon/g' \
		-e 's/luci-theme-material/luci-theme-argon/g' \
		-e 's/luci-theme-openwrt-2020/luci-theme-argon/g' \
		-e 's/luci-theme-openwrt/luci-theme-argon/g' \
		"$f" 2>/dev/null || true
done

# linkease 嵌入页：原依赖 istorenas 主题，改为 argon
for f in ./feeds/nas_luci/luci/luci-app-linkeasefull-embed/Makefile \
	./feeds/base/feeds/nas_luci/luci-app-linkeasefull-embed/Makefile; do
	[ -f "$f" ] || continue
	SedI 's/luci-theme-istorenas/luci-theme-argon/g' "$f"
done

echo "Prune-Themes: only package/$KEEP remains."