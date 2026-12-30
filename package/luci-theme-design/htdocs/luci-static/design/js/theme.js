/* ==========================================================================
   luci-theme-design · unified theme controller
   Three modes: light / dark / auto (follow system).
   The default is AUTO: a browser that has not chosen a mode follows the
   system's light or dark setting, as 1Panel does, without any clicking.
   - Default is LIGHT so the UI is never unexpectedly dark/unreadable.
   - Persists user choice in localStorage (and quickstart's key).
   - Syncs every attribute third-party apps look at:
     body[data-theme], body[theme], body[data-quickstart-theme],
     html[data-theme], color-scheme, meta[theme-color].
   - Cooperates with luci-app-quickstart ThemeSelector (右上角 跟随系统/浅色/深色):
     that widget writes body[theme]=normal|light|dark and
     localStorage['quickstart.theme.preference']=system|light|dark.
   Loaded in <head> BEFORE any page script to avoid flash.
   ========================================================================== */
(function (w, d) {
	'use strict';

	var KEY = 'luci-design-theme';
	var QS_KEY = 'quickstart.theme.preference';
	var VALID = { light: 1, dark: 1, auto: 1 };
	var CYCLE = ['light', 'dark', 'auto'];
	var mql = w.matchMedia ? w.matchMedia('(prefers-color-scheme: dark)') : null;
	var applying = false;

	function toDesign(p) {
		if (p === 'system' || p === 'normal') return 'auto';
		if (VALID[p]) return p;
		return null;
	}

	function toQuickstart(p) {
		return p === 'auto' ? 'system' : p;
	}

	/* UCI mode injected by header.
	   - light/dark -> fixed initial preference
	   - auto / normal / missing -> follow the system (since r15's successor;
	     up to r16 the default was light, because the stock dark mode was
	     unreadable. The dark palette is sound now.)
	   The user can still pick a fixed mode with the header button.
	   localStorage always wins. */
	function uciMode() {
		var m = w.__designUciMode;
		if (m === 'light' || m === 'dark') return m;
		return 'auto';
	}

	function urlPref() {
		try {
			var q = new URLSearchParams(w.location.search).get('theme');
			if (VALID[q]) return q;
			q = toDesign(q);
			if (q) return q;
		} catch (e) {}
		return null;
	}

	function stored() {
		var u = urlPref();
		if (u) return u;
		try {
			var v = toDesign(localStorage.getItem(KEY));
			if (v) return v;
			v = toDesign(localStorage.getItem(QS_KEY));
			if (v) return v;
		} catch (e) {}
		return uciMode();
	}

	function effective(pref) {
		if (pref === 'auto') {
			return mql && mql.matches ? 'dark' : 'light';
		}
		return pref;
	}

	function save(pref) {
		try {
			localStorage.setItem(KEY, pref);
			localStorage.setItem(QS_KEY, toQuickstart(pref));
		} catch (e) {}
	}

	var currentPref = stored();

	function apply(pref, doSave) {
		currentPref = pref;
		if (doSave) save(pref);
		var eff = effective(pref);

		var b = d.body, h = d.documentElement;
		applying = true;

		/* design theme's own attribute = RESOLVED value */
		if (b) {
			b.setAttribute('data-theme', eff);
			b.setAttribute('data-theme-pref', pref);
			/* quickstart: normal = follow system; otherwise the resolved mode */
			b.setAttribute('theme', pref === 'auto' ? 'normal' : eff);
			b.setAttribute('data-quickstart-theme', eff);
			b.setAttribute('data-darkmode', eff === 'dark' ? 'true' : 'false');
		}
		if (h) {
			h.setAttribute('data-theme', eff);
			h.setAttribute('data-theme-pref', pref);
			var dm = eff === 'dark' ? 'true' : 'false';
			h.setAttribute('data-darkmode', dm);
			h.style.colorScheme = eff;
		}

		/* meta theme-color: the page colour of the inner pages, the first stop
		   of the gradient behind the login card */
		var meta = d.querySelector('meta[name="theme-color"]');
		if (!meta) {
			meta = d.createElement('meta');
			meta.setAttribute('name', 'theme-color');
			d.head.appendChild(meta);
		}
		var metas = d.querySelectorAll('meta[name="theme-color"]');
		for (var i = 0; i < metas.length; i++) {
			if (metas[i] !== meta && metas[i].getAttribute('media')) {
				metas[i].setAttribute('data-dp-disabled', '1');
			}
		}
		var onLogin = !!(b && b.classList && b.classList.contains('node-main-login'));
		meta.setAttribute('content', onLogin
			? (eff === 'dark' ? '#151a27' : '#f1f7fe')
			: (eff === 'dark' ? '#2e313d' : '#f4f4f4'));

		syncUI(pref, eff);

		try {
			d.dispatchEvent(new CustomEvent('design-themechange', {
				detail: { pref: pref, effective: eff }
			}));
		} catch (e) {}

		/* release after this turn so MutationObserver does not treat our
		   own writes as a user change from ThemeSelector */
		setTimeout(function () { applying = false; }, 0);
	}

	function findSelector() {
		return d.querySelector('[data-theme-selector], .theme-selector');
	}

	/* last mode whose label/icon were written into the toggle button */
	var renderedPref = null;

	function syncUI(pref, eff) {
		var btn = d.getElementById('designThemeToggle');
		if (btn) {
			/* Write the label/icon only when the mode changes. Doing so is a DOM
			   change of its own, and page scripts watching the DOM (including
			   our own watcher below) would be re-triggered by every rewrite. */
			if (renderedPref !== pref) {
				var label = btn.querySelector('.dt-label');
				var ico = btn.querySelector('.dt-ico');
				var names = { light: '白天', dark: '夜间', auto: '跟随系统' };
				var icons = {
					light: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
					dark: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z',
					auto: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-5.4-5.4c0-1.77.86-3.34 2.18-4.32A9.03 9.03 0 0 0 12 3z'
				};
				if (label) label.textContent = names[pref] || pref;
				if (ico) ico.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + (icons[pref] || icons.auto) + '"/></svg>';
				btn.setAttribute('data-pref', pref);
				var desc = '主题：' + (names[pref] || pref) + '（点击切换）';
				btn.setAttribute('title', desc);
				btn.setAttribute('aria-label', desc);
				renderedPref = pref;
			}
			/* 首页右上角已有 ThemeSelector 时隐藏右下角按钮，避免两套开关打架 */
			btn.style.display = findSelector() ? 'none' : '';
		}

		var sel = findSelector();
		if (sel) {
			sel.setAttribute('data-theme-preference', toQuickstart(pref));
			sel.setAttribute('data-effective-theme', eff);
		}
	}

	function buildUI() {
		if (d.getElementById('designThemeToggle')) return;
		if (!d.body) return;
		var btn = d.createElement('button');
		btn.id = 'designThemeToggle';
		btn.className = 'design-theme-toggle';
		btn.type = 'button';
		btn.innerHTML = '<span class="dt-ico"></span><span class="dt-label"></span>';
		btn.addEventListener('click', function () {
			var i = CYCLE.indexOf(currentPref);
			var next = CYCLE[(i + 1) % CYCLE.length];
			apply(next, true);
			try {
				if (w.dispatchEvent) w.dispatchEvent(new Event('resize'));
			} catch (e) {}
		});
		d.body.appendChild(btn);
		renderedPref = null;
		syncUI(currentPref, effective(currentPref));
	}

	function adoptFromBody() {
		if (applying || !d.body) return;
		var incoming = toDesign(d.body.getAttribute('theme'));
		if (incoming && incoming !== currentPref) {
			apply(incoming, true);
			return true;
		}
		return false;
	}

	/* quickstart ThemeSelector writes body[theme] / data-quickstart-theme.
	   Adopt a real user choice; only re-assert when the DOM drifted. */
	function bridge() {
		if (!w.MutationObserver || !d.body) return;
		var ob = new MutationObserver(function () {
			if (applying) return;
			if (adoptFromBody()) return;
			var eff = effective(currentPref);
			var wantTheme = currentPref === 'auto' ? 'normal' : eff;
			var b = d.body;
			if (b.getAttribute('theme') !== wantTheme) {
				b.setAttribute('theme', wantTheme);
			}
			if (b.getAttribute('data-quickstart-theme') !== eff) {
				b.setAttribute('data-quickstart-theme', eff);
			}
		});
		ob.observe(d.body, {
			attributes: true,
			attributeFilter: ['theme', 'data-quickstart-theme']
		});
		d.addEventListener('quickstart-theme-change', function (ev) {
			if (applying) return;
			var det = ev && ev.detail;
			var incoming = det && toDesign(det.preference);
			if (incoming && incoming !== currentPref) apply(incoming, true);
		});
		w.addEventListener('storage', function (ev) {
			if (!ev || (ev.key !== KEY && ev.key !== QS_KEY)) return;
			var incoming = toDesign(ev.newValue);
			if (incoming && incoming !== currentPref) apply(incoming, false);
		});
	}

	/* quickstart's ThemeSelector mounts asynchronously inside #app. Only the
	   moment it appears or disappears needs a re-sync. The watcher must not
	   react to DOM changes in general: LuCI, menus and views all change the
	   DOM right after load, and re-rendering the toggle on every change once
	   re-triggered this watcher with its own writes and froze the page. */
	function watchSelector() {
		if (!w.MutationObserver || !d.body) return;
		var present = !!findSelector();
		var ob = new MutationObserver(function () {
			var now = !!findSelector();
			if (now === present) return;
			present = now;
			ob.disconnect();
			syncUI(currentPref, effective(currentPref));
			ob.observe(d.body, { childList: true, subtree: true });
		});
		ob.observe(d.body, { childList: true, subtree: true });
		setTimeout(function () { ob.disconnect(); }, 10000);
	}

	function boot() {
		apply(currentPref, false);
		buildUI();
		bridge();
		watchSelector();
	}

	if (mql) {
		var onSys = function () {
			if (currentPref === 'auto') apply('auto', false);
		};
		if (mql.addEventListener) mql.addEventListener('change', onSys);
		else if (mql.addListener) mql.addListener(onSys);
	}

	if (d.readyState === 'loading') {
		d.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
	apply(currentPref, false);

	w.__designTheme = {
		get: function () { return currentPref; },
		set: function (p) {
			var n = toDesign(p) || (VALID[p] ? p : null);
			if (n) apply(n, true);
		},
		effective: function () { return effective(currentPref); }
	};
})(window, document);
