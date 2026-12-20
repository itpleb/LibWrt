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

	renderMainMenu(tree, url) {
		const ul = document.querySelector('.main > .main-left > .nav') ||
			document.querySelector('#topmenu');
		if (!ul)
			return;

		const children = ui.menu.getChildren(tree);

		children.forEach(child => {
			const href = L.url(url, child.name);
			const kids = ui.menu.getChildren(child);
			const li = E('li', { 'class': 'slide' });
			const title = _(child.title);

			if (kids.length) {
				li.appendChild(E('a', {
					'class': 'menu',
					'href': '#',
					'data-title': child.title
				}, [ title ]));

				const sub = E('ul', { 'class': 'slide-menu' });
				kids.forEach(g => {
					sub.appendChild(E('li', {}, [
						E('a', {
							'href': L.url(url, child.name, g.name),
							'data-title': g.title
						}, [ _(g.title) ])
					]));
				});
				li.appendChild(sub);
			} else {
				li.appendChild(E('a', {
					'class': 'menu2',
					'href': href,
					'data-title': child.title
				}, [ title ]));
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
