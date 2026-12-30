'use strict';
'require baseclass';
'require ui';

return baseclass.extend({
	__init__() {
		ui.menu.load().then((tree) => this.render(tree));
		this.watchTables();
	},

	/* 1Panel centres every column of its tables. A column that carries long
	   text — a rate list, a command line, a description — would read badly
	   centred, so the columns of every table that has a header row are
	   measured and the long ones are marked (.dp-long) to stay left. The
	   pass runs once the menu is ready and again whenever a view adds or
	   replaces rows. It only sets classes, and the observer watches child
	   lists only, so the two cannot keep re-triggering each other. */
	alignTables() {
		const root = document.getElementById('maincontent');
		if (!root) return;

		const skip = 'select, textarea, button, .cbi-dropdown, .cbi-dynlist, script, style';

		const textOf = (node) => {
			let out = '';
			for (let i = 0; i < node.childNodes.length; i++) {
				const child = node.childNodes[i];
				if (child.nodeType === 3) out += child.nodeValue;
				else if (child.nodeType === 1 && !child.matches(skip)) out += textOf(child);
			}
			return out.replace(/\s+/g, ' ').trim();
		};

		root.querySelectorAll('table, .table').forEach((table) => {
			if (table.parentElement.closest('table, .table')) return;
			const native = (table.tagName === 'TABLE');
			const rows = native ? table.rows : table.querySelectorAll(':scope > .tr, :scope > .thead > .tr, :scope > .tbody > .tr');
			if (!rows || rows.length < 2) return;
			const cellsOf = (row) => native ? row.cells : row.querySelectorAll(':scope > .th, :scope > .td');
			const head = Array.from(cellsOf(rows[0])).filter((cell) => cell.tagName === 'TH' || cell.classList.contains('th'));
			if (!head.length) return;
			const ncol = head.length;
			const long = [];
			for (let c = 0; c < ncol; c++) long[c] = false;
			for (let r = 1; r < rows.length; r++) {
				const cells = cellsOf(rows[r]);
				for (let c = 0; c < cells.length && c < ncol; c++) {
					if (head[c].classList.contains('cbi-section-actions')) continue;
					if (textOf(cells[c]).length > 28) long[c] = true;
				}
			}
			for (let r = 0; r < rows.length; r++) {
				const cells = cellsOf(rows[r]);
				for (let c = 0; c < cells.length && c < ncol; c++) cells[c].classList.toggle('dp-long', long[c]);
			}
			table.classList.add('dp-table');
		});
	},

	watchTables() {
		const root = document.getElementById('maincontent');
		if (!root || !window.MutationObserver || root.dataset.dpTables) return;
		root.dataset.dpTables = '1';
		let timer = null;
		const schedule = () => {
			if (timer !== null) return;
			timer = window.setTimeout(() => { timer = null; this.alignTables(); }, 120);
		};
		new MutationObserver(schedule).observe(root, { childList: true, subtree: true });
		this.alignTables();
		schedule();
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

	/* Line icons for the sidebar sections, keyed by the section's menu name:
	   a gauge for status, sliders for system, a globe for network, a box for
	   services, a shield for VPN, a rack for NAS, bars for statistics.
	   Paths are constants; LuCI's E() does not create SVG nodes in the right
	   namespace, so the icon is parsed from a fixed string. */
	icons: {
		status: 'M4 19h16M5.5 16.5a7.5 7.5 0 1 1 13 0M12 16.5l2.8-4.6',
		system: 'M4 7h16M4 12h16M4 17h16M9 4.5v5M15 9.5v5M7 14.5v5',
		network: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-2.6 2.6-2.6 15.4 0 18M12 3c2.6 2.6 2.6 15.4 0 18',
		services: 'M4 7.5 12 3l8 4.5v9L12 21l-8-4.5zM12 12l8-4.5M12 12 4 7.5M12 12v9',
		vpn: 'M12 3 5 6v5c0 4.4 3 8.4 7 10 4-1.6 7-5.6 7-10V6zM9.5 12l1.8 1.8 3.2-3.6',
		nas: 'M4 5.5h16v5H4zM4 13.5h16v5H4zM7.5 8h.01M7.5 16h.01',
		statistics: 'M4 20h16M7.5 20v-6M12 20V6M16.5 20v-9',
		admin: 'M12 8.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.8-3.6 3.9-5.6 7.5-5.6s6.6 2 7.5 5.6',
		logout: 'M14 4h-8v16h8M10 12h11M18 9l3 3-3 3'
	},
	fallbackIcon: 'M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z',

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
