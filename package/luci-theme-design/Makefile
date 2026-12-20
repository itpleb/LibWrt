# This program is free software; you can redistribute it and/or
# modify it under the terms of the GNU General Public License
# as published by the Free Software Foundation; either version 2
# of the License, or (at your option) any later version.

include $(TOPDIR)/rules.mk

LUCI_TITLE:=Design Theme
LUCI_DEPENDS:=+luci-compat
PKG_VERSION:=5.8.0.20240106
PKG_RELEASE:=14

# csstidy truncates values like calc(var(--x) + 26px) after the nested
# parenthesis, which silently drops the padding that keeps the page clear of
# the sidebar. The stylesheets are small; ship them as written.
LUCI_MINIFY_CSS:=0

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
