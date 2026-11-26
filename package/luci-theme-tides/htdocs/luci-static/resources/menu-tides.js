'use strict';
'require baseclass';
'require ui';

/**
 * 潮汐 TIDES — icon rail menu renderer
 *
 * Fills the LuCI hard-coded hooks:
 *   #topmenu  -> vertical icon rail (children of the active top-level node)
 *   #tabmenu  -> horizontal tabs for deeper levels
 *   #modemenu -> footer breadcrumb of top-level nodes
 */
return baseclass.extend({
	__init__: function () {
		this.bindChrome();
		ui.menu.load().then(L.bind(this.render, this));
	},

	/* ---------- section icons (18px stroke icons) ---------- */
	icons: {
		status:      '<path d="M4 13h3l2.5-6 3 12 2.5-8 2 2h3"/>',
		network:     '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-5.5 5-5.5 12 0 17 5.5-5 5.5-12 0-17Z"/>',
		system:      '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.14-1.4l2-1.55-2-3.46-2.35.95A7 7 0 0 0 14 5.1L13.7 2.6h-3.4L10 5.1a7 7 0 0 0-2.5 1.44l-2.36-.95-2 3.46 2 1.55a7 7 0 0 0 0 2.8l-2 1.55 2 3.46 2.35-.95A7 7 0 0 0 10 18.9l.3 2.5h3.4l.3-2.5a7 7 0 0 0 2.5-1.44l2.36.95 2-3.46-2-1.55c.09-.46.14-.92.14-1.4Z"/>',
		services:    '<path d="M12 3.5 20 8v8l-8 4.5L4 16V8Z"/><path d="M12 11.5 20 8M12 11.5 4 8M12 11.5V20"/>',
		vpn:         '<path d="M12 3 5 6v5c0 4.4 3 8.4 7 10 4-1.6 7-5.6 7-10V6Z"/><path d="M9.5 12l1.8 1.8 3.2-3.6"/>',
		nas:         '<rect x="4" y="5" width="16" height="5" rx="1.5"/><rect x="4" y="14" width="16" height="5" rx="1.5"/><path d="M7.5 7.5h.01M7.5 16.5h.01"/>',
		admin:       '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5"/>',
		logout:      '<path d="M14 4h-8v16h8"/><path d="M10 12h11m-3-3 3 3-3 3"/>',
		dashboard:   '<path d="M4 5h6v6H4zM14 5h6v3h-6zM14 12h6v7h-6zM4 15h6v4H4z"/>',
		wireless:    '<path d="M3 10.5a13 13 0 0 1 18 0M6.5 14a8.5 8.5 0 0 1 11 0M10 17.3a4 4 0 0 1 4 0"/><circle cx="12" cy="19.8" r="1" fill="currentColor" stroke="none"/>'
	},
	fallbackIcon: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/>',

	/* display groups for rail sections (fixed editorial order) */
	groups: {
		status:   _('Overview'),
		network:  _('Network'),
		services: _('Services'),
		vpn:      _('Services'),
		nas:      _('Services'),
		system:   _('System'),
		admin:    _('System'),
		dashboard: _('Overview')
	},
	groupOrder: ['Overview', 'Network', 'Services', 'System', null],

	bindChrome: function () {},

	/* ---------- menu tree ---------- */
	render: function (tree) {
		this.renderModeMenu(tree);

		var node = tree;
		var url = '';
		if (L.env.dispatchpath.length >= 3) {
			for (var i = 0; i < 3 && node; i++) {
				node = node.children ? node.children[L.env.dispatchpath[i]] : null;
				url += (url ? '/' : '') + L.env.dispatchpath[i];
			}
			if (node) this.renderTabMenu(node, url);
		}
	},

	/** Rail: children of the active top-level node, grouped + iconified. */
	renderMainMenu: function (parent, parentName) {
		var host = document.getElementById('topmenu');
		if (!host) return;

		var children = ui.menu.getChildren(parent);
		if (!children.length) return;

		var items = {}, has = {};
		children.forEach(function (child) {
			var g = this.groups[child.name] || null;
			has[g] = true;
			if (!items[g]) items[g] = [];
			items[g].push(child);
		}, this);

		var order = this.groupOrder.filter(function (g) { return has[g]; })
			.concat([null].filter(function (g) { return has[g]; }));

		order.forEach(function (g) {
			if (g) {
				var gh = E('li', { 'class': 'td-nav-group' }, g);
				host.appendChild(gh);
			}
			items[g].forEach(function (child) {
				var isActive = (L.env.dispatchpath[1] === child.name);
				var li = E('li', { 'class': isActive ? 'active' : '' });

				li.appendChild(E('a', {
					'href': L.url(parentName, child.name),
					'class': 'td-nav-item',
					'data-title': child.title
				}, [
					E('span', { 'aria-hidden': 'true' }, this.iconHtml(child.name)),
					E('span', {}, _(child.title))
				]));

				/* sub-links only for the active section, keeping the rail short */
				if (isActive) {
					var sub = ui.menu.getChildren(child);
					if (sub.length) {
						var ul = E('ul', { 'class': 'td-nav-sub' });
						sub.forEach(function (s) {
							ul.appendChild(E('li', {
								'class': (L.env.dispatchpath[2] === s.name) ? 'active' : ''
							}, [
								E('a', { 'href': L.url(parentName, child.name, s.name) }, _(s.title))
							]));
						});
						li.appendChild(ul);
					}
				}
				host.appendChild(li);
			}, this);
		}, this);

		host.style.display = '';
	},

	iconHtml: function (name) {
		var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
			(this.icons[name] || this.fallbackIcon) + '</svg>';
		var t = document.createElement('template');
		t.innerHTML = svg.trim();
		return t.content.firstChild;
	},

	/** Footer breadcrumb of top-level nodes; also drives the rail render. */
	renderModeMenu: function (tree) {
		var menu = document.getElementById('modemenu');
		var children = ui.menu.getChildren(tree);

		children.forEach(function (child, index) {
			if (!menu) return;
			var isActive = L.env.requestpath.length
				? child.name === L.env.requestpath[0]
				: index === 0;

			menu.appendChild(E('li', {}, [
				E('a', { 'href': L.url(child.name), 'class': isActive ? 'active' : null }, [_(child.title)])
			]));

			if (isActive)
				this.renderMainMenu(child, child.name);
		}, this);

		if (menu) {
			if (menu.children.length > 1) menu.style.display = '';
			else menu.style.display = 'none';
		}
	},

	/** Tabs for the 3rd+ navigation level, rendered into #tabmenu. */
	renderTabMenu: function (tree, url, level) {
		var container = document.getElementById('tabmenu');
		if (!container) return;

		var depth = (level || 0) + 1;
		var ul = E('ul', { 'class': 'td-tabs' });
		var children = ui.menu.getChildren(tree);
		var activeNode = null;

		if (children.length === 0) return;

		children.forEach(function (child) {
			var isActive = (L.env.dispatchpath[depth + 2] === child.name);
			ul.appendChild(E('li', {
				'class': isActive ? 'active' : ''
			}, [
				E('a', { 'href': L.url(url, child.name) }, [_(child.title)])
			]));
			if (isActive) activeNode = child;
		});

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, depth);
	}
});
