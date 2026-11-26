#
# 潮汐 TIDES — LibWrt LuCI theme
# Copyright (C) 2026 Tides Theme Project - Apache-2.0
#

include $(TOPDIR)/rules.mk

LUCI_TITLE:=Tides Theme (潮汐)
LUCI_DEPENDS:=+luci-base
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0

LUCI_MINIFY_CSS:=0
LUCI_MINIFY_JS:=0

define Package/luci-theme-tides/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	uci -q delete luci.themes.Tides
	uci commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
