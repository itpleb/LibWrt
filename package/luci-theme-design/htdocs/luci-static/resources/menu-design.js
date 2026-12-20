'use strict';
'require baseclass';
'require ui';

return baseclass.extend({
	__init__() {
		ui.menu.load().then((tree) => this.render(tree));
	},

	render(tree) {
		let node = tree;
		let url = '';

		this.renderModeMenu(tree);

		if (L.env.dispatchpath.length >= 3) {
			for (var i = 0; i < 3 && node; i++) {
				node = node.children[L.env.dispatchpath[i]];
				url = url + (url ? '/' : '') + L.env.dispatchpath[i];
			}

			if (node)
				this.renderTabMenu(node, url);
		}
	},

	renderTabMenu(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		if (!container)
			return E([]);

		const ul = E('ul', { 'class': 'tabs' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;

		children.forEach(child => {
			const isActive = (L.env.dispatchpath[3 + (level || 0)] == child.name);
			const activeClass = isActive ? ' active' : '';
			const className = 'tabmenu-item-%s%s'.format(child.name, activeClass);

			ul.appendChild(E('li', { 'class': className }, [
				E('a', { 'href': L.url(url, child.name) }, [ _(child.title) ])
			]));

			if (isActive)
				activeNode = child;
		});

		if (ul.children.length == 0)
			return E([]);

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, (level || 0) + 1);

		return ul;
	},

	/* Line icons for the sidebar sections, keyed by the section's menu name.
	   Paths are constants; LuCI's E() does not create SVG nodes in the right
	   namespace, so the icon is parsed from a fixed string. */
	icons: {
		status: 'M3 12h4l3-7.5 4 15 3-7.5h4',
		system: 'M4 7h16M4 12h16M4 17h16',
		network: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-2.6 2.6-2.6 15.4 0 18M12 3c2.6 2.6 2.6 15.4 0 18',
		services: 'M4 7.5 12 3l8 4.5v9L12 21l-8-4.5zM12 12l8-4.5M12 12 4 7.5M12 12v9',
		vpn: 'M12 3 5 6v5c0 4.4 3 8.4 7 10 4-1.6 7-5.6 7-10V6zM9.5 12l1.8 1.8 3.2-3.6',
		nas: 'M4 5.5h16v5H4zM4 13.5h16v5H4zM7.5 8h.01M7.5 16h.01',
		admin: 'M12 8.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.8-3.6 3.9-5.6 7.5-5.6s6.6 2 7.5 5.6',
		logout: 'M14 4h-8v16h8M10 12h11M18 9l3 3-3 3'
	},
	fallbackIcon: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 4v16M4 12h16',

	icon(name) {
		const span = E('span', { 'class': 'nav-ico', 'aria-hidden': 'true' });
		span.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="' +
			(this.icons[name] || this.fallbackIcon) + '"/></svg>';
		return span;
	},

	renderMainMenu(tree, url) {
		const ul = document.querySelector('.main > .main-left > .nav') ||
			document.querySelector('#topmenu');
		if (!ul)
			return;

		const children = ui.menu.getChildren(tree);
		const section = L.env.dispatchpath[1];
		const page = L.env.dispatchpath[2];

		children.forEach(child => {
			const href = L.url(url, child.name);
			const kids = ui.menu.getChildren(child);
			const li = E('li', { 'class': 'slide' });
			const label = E('span', { 'class': 'nav-lbl' }, [ _(child.title) ]);

			if (kids.length) {
				li.appendChild(E('a', {
					'class': 'menu',
					'href': '#',
					'data-title': child.title
				}, [ this.icon(child.name), label ]));

				const sub = E('ul', { 'class': 'slide-menu' });
				kids.forEach(g => {
					/* the current sub-page is marked right away; script.js marks it
					   again once the accordion has opened */
					sub.appendChild(E('li', {
						'class': (section == child.name && page == g.name) ? 'active' : ''
					}, [
						E('a', {
							'href': L.url(url, child.name, g.name),
							'data-title': g.title
						}, [ _(g.title) ])
					]));
				});
				li.appendChild(sub);
			}
			else {
				/* a section without sub-pages is its own entry */
				li.appendChild(E('a', {
					'class': 'menu2' + ((section == child.name) ? ' nav-active' : ''),
					'href': href,
					'data-title': child.title
				}, [ this.icon(child.name), label ]));
			}

			ul.appendChild(li);
		});
	},

	renderModeMenu(tree) {
		const ul = document.querySelector('#modemenu');
		const children = ui.menu.getChildren(tree);

		children.forEach((child, index) => {
			const isActive = L.env.requestpath.length
				? child.name === L.env.requestpath[0]
				: index === 0;

			if (ul) {
				ul.appendChild(E('li', { 'class': isActive ? 'active' : '' }, [
					E('a', { 'href': L.url(child.name) }, [ _(child.title) ]),
					E('span', { 'class': 'divider' }, [ '|' ])
				]));
			}

			if (isActive)
				this.renderMainMenu(child, child.name);
		});

		try { document.dispatchEvent(new Event('design-menu-ready')); } catch (e) {}

		if (ul && ul.children.length > 1)
			ul.style.display = '';
	}
});
