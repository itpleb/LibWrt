'use strict';
'require baseclass';
'require ui';

/**
 * 潮汐 TIDES — appearance controller
 *
 * Loaded via L.require('tides-appearance') from footer.ut. It owns:
 *   - theme (light / dark / auto) + scale preference (localStorage: tides-prefs)
 *   - adaptive scaling by viewport width (--ui-scale, not hard-capped at 4K)
 *   - topbar toggle + rail drawer + clocks
 *   - plugin bridge: body[data-theme]/body[theme]/body[data-quickstart-theme]
 *     and meta[theme-color], kept in sync for quickstart & friends
 *
 * The <head> inline script already applied prefs before first paint.
 */
return baseclass.extend({
	__init__: function () {
		this.key = 'tides-prefs';
		this.prefs = this.load();
		this.applyAll();
		this.bind();
		this.bridge();
		this.startClock();
	},

	load: function () {
		var def = { theme: 'auto', scale: 'auto' };
		try {
			return Object.assign(def, JSON.parse(localStorage.getItem(this.key) || '{}'));
		} catch (e) {
			return def;
		}
	},

	save: function () {
		try { localStorage.setItem(this.key, JSON.stringify(this.prefs)); } catch (e) {}
	},

	eff: function (pref) {
		if (pref === 'auto')
			return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
		return pref === 'dark' ? 'dark' : 'light';
	},

	autoScale: function () {
		var w = Math.max(window.innerWidth || 1600, 960);
		if (w <= 1600) return 1;
		var t = Math.min((w - 1600) / (3840 - 1600), 1), v = 1 + t * 0.7;
		if (w > 3840)
			v += Math.min((w - 3840) / 3840, 1) * 0.25;
		return Math.min(Math.round(Math.min(v, 2) * 100) / 100, 2);
	},

	scale: function () {
		return this.prefs.scale === 'auto'
			? this.autoScale()
			: Math.max(0.9, Math.min(2.2, Number(this.prefs.scale) || 1));
	},

	applyAll: function () {
		var d = document.documentElement;
		var th = this.eff(this.prefs.theme);
		d.setAttribute('data-theme', th);
		d.setAttribute('data-darkmode', th === 'dark' ? 'true' : 'false');
		d.style.setProperty('--ui-scale', String(this.scale()));

		window.__tdState = { pref: this.prefs.theme, eff: th };

		var b = document.body;
		if (b) {
			b.setAttribute('data-theme', th);
			b.setAttribute('theme', this.prefs.theme === 'auto' ? 'normal' : th);
			b.setAttribute('data-quickstart-theme', th);
		}
		var m = document.querySelector('meta[name="theme-color"]');
		if (m) m.setAttribute('content', th === 'dark' ? '#0b0e14' : '#f3f5f8');

		var btn = document.getElementById('tdThemeBtn');
		if (btn) btn.title = _('Display mode: %s').format(this.prefs.theme);
	},

	/* quickstart writes body[theme] / data-quickstart-theme itself;
	   re-assert ours when it diverges (divergence check is loop-safe) */
	bridge: function () {
		if (!window.MutationObserver || !document.body) return;
		var self = this;
		new MutationObserver(function () {
			var th = self.eff(self.prefs.theme);
			var wantTheme = self.prefs.theme === 'auto' ? 'normal' : th;
			var b = document.body;
			if (b.getAttribute('theme') !== wantTheme ||
				b.getAttribute('data-quickstart-theme') !== th) {
				b.setAttribute('theme', wantTheme);
				b.setAttribute('data-quickstart-theme', th);
			}
		}).observe(document.body, {
			attributes: true,
			attributeFilter: ['theme', 'data-quickstart-theme']
		});
	},

	bind: function () {
		var self = this;

		var themeBtn = document.getElementById('tdThemeBtn');
		if (themeBtn) themeBtn.addEventListener('click', function () {
			var order = ['auto', 'light', 'dark'];
			var i = order.indexOf(self.prefs.theme);
			self.prefs.theme = order[(i + 1) % order.length];
			self.save();
			self.applyAll();
		});

		/* mobile rail drawer */
		var rail = document.getElementById('tdRail');
		var mask = document.getElementById('tdMask');
		var menuBtn = document.getElementById('tdMenuBtn');
		function setDrawer(open) {
			if (!rail) return;
			rail.classList.toggle('td-open', open);
			if (mask) mask.classList.toggle('td-visible', open);
		}
		if (menuBtn) menuBtn.addEventListener('click', function () {
			setDrawer(!rail.classList.contains('td-open'));
		});
		if (mask) mask.addEventListener('click', function () { setDrawer(false); });
		document.addEventListener('keydown', function (ev) {
			if (ev.key === 'Escape') setDrawer(false);
		});
		document.addEventListener('click', function (ev) {
			var a = ev.target.closest && ev.target.closest('#topmenu a[href]');
			if (a && window.innerWidth <= 900) setDrawer(false);
		});
		window.addEventListener('resize', function () {
			if (window.innerWidth > 900) setDrawer(false);
		});

		window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
			if (self.prefs.theme === 'auto') self.applyAll();
		});

		var t = null;
		function rescale() {
			clearTimeout(t);
			t = setTimeout(function () { self.applyAll(); }, 150);
		}
		window.addEventListener('resize', rescale);
		if (window.visualViewport)
			window.visualViewport.addEventListener('resize', rescale);
	},

	startClock: function () {
		function two(n) { return n < 10 ? '0' + n : '' + n; }
		function tick() {
			var d = new Date(),
			    s = two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds());
			['tdClock', 'tdFootClock'].forEach(function (id) {
				var el = document.getElementById(id);
				if (el) el.textContent = s;
			});
		}
		tick();
		setInterval(tick, 1000);
	}
});
