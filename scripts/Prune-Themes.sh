#!/bin/bash
# SPDX-License-Identifier: MIT
# 仅保留 package/luci-theme-design；删除 feeds 与其它 package 中的 LuCI 主题包
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

KEEP="luci-theme-design"

# package/ 下除 design 外的 luci-theme-*
for d in ./package/luci-theme-*; do
	[ -d "$d" ] || continue
	[ "$(basename "$d")" = "$KEEP" ] && continue
	rm -rf "$d"
	echo "Removed package/$(basename "$d")"
done

# feeds 内所有 luci-theme-*（定制 design 仅在 package/）
for base in ./feeds/luci/themes ./feeds/base/feeds/luci; do
	[ -d "$base" ] || continue
	for d in "$base"/luci-theme-*; do
		[ -d "$d" ] || continue
		rm -rf "$d"
		echo "Removed $d"
	done
done

for d in ./feeds/base/luci-theme-* ./feeds/nas_luci/luci/luci-theme-* \
	./feeds/base/feeds/nas_luci/luci-theme-*; do
	[ -d "$d" ] || continue
	rm -rf "$d"
	echo "Removed $d"
done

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
		-e 's/luci-theme-bootstrap/luci-theme-design/g' \
		-e 's/luci-theme-argon/luci-theme-design/g' \
		-e 's/luci-theme-material/luci-theme-design/g' \
		-e 's/luci-theme-openwrt-2020/luci-theme-design/g' \
		-e 's/luci-theme-openwrt/luci-theme-design/g' \
		"$f" 2>/dev/null || true
done

for f in ./feeds/nas_luci/luci/luci-app-linkeasefull-embed/Makefile \
	./feeds/base/feeds/nas_luci/luci-app-linkeasefull-embed/Makefile; do
	[ -f "$f" ] || continue
	SedI 's/luci-theme-istorenas/luci-theme-design/g' "$f"
done

echo "Prune-Themes: only package/$KEEP remains."