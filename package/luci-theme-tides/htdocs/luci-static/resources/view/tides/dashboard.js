'use strict';
'require baseclass';
'require rpc';
'require poll';

/**
 * 潮汐 TIDES — dashboard view (admin/status/tides)
 *
 * Real data only:
 *   - throughput: /proc/net/dev deltas on the WAN device, drawn as the tide chart
 *   - CPU / memory / uptime: system board+info and /proc/stat deltas
 *   - interfaces: network.interface dump
 *   - clients: /tmp/dhcp.leases
 *   - services: /etc/rc.d symlink names
 */

var callSystemBoard = rpc.declare({ object: 'system', method: 'board' });
var callSystemInfo = rpc.declare({ object: 'system', method: 'info' });
var callInterfaceDump = rpc.declare({ object: 'network.interface', method: 'dump' });
var callReadFile = rpc.declare({ object: 'file', method: 'read', params: [ 'path' ] });
var callListDir = rpc.declare({ object: 'file', method: 'list', params: [ 'path' ] });

var CSS = `
.tdv-hero{position:relative;border-radius:var(--r-panel);overflow:hidden;background:var(--panel);border:1px solid var(--line);box-shadow:var(--e1);padding:18px 22px 0;margin-bottom:18px}
.tdv-head{display:flex;align-items:flex-end;gap:26px;flex-wrap:wrap;padding-bottom:6px}
.tdv-now{display:flex;gap:30px}
.tdv-now .k{font-size:12px;color:var(--ink-3);display:flex;align-items:center;gap:6px}
.tdv-now .k i{width:8px;height:8px;border-radius:3px;flex:none}
.tdv-now .k.dn i{background:linear-gradient(135deg,var(--flow-a),var(--flow-b))}
.tdv-now .k.up i{background:linear-gradient(135deg,var(--flow-c),var(--flow-d))}
.tdv-now .v{font-size:34px;font-weight:640;line-height:1.15;letter-spacing:-.015em;margin-top:2px;font-variant-numeric:tabular-nums}
.tdv-now .v u{font-size:13px;font-weight:440;color:var(--ink-3);text-decoration:none;margin-left:4px;letter-spacing:0}
.tdv-sum{margin-left:auto;display:flex;gap:10px;padding-bottom:6px;flex-wrap:wrap}
.tdv-chip{display:flex;align-items:baseline;gap:7px;padding:8px 14px;border-radius:var(--r);background:var(--inset);font-size:12px;color:var(--ink-3)}
.tdv-chip b{font-size:14px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.tdv-canvas{display:block;width:100%;height:210px;margin-top:6px}
.tdv-foot{display:flex;gap:22px;padding:9px 2px 13px;font-size:12px;color:var(--ink-3);flex-wrap:wrap}
.tdv-foot b{color:var(--ink-2);font-weight:520;font-variant-numeric:tabular-nums}
.tdv-grid{display:grid;grid-template-columns:1.18fr 1fr;gap:18px}
.tdv-panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--r-panel);box-shadow:var(--e1);padding:16px 6px 8px}
.tdv-ptitle{display:flex;align-items:center;gap:9px;padding:0 18px 10px;font-size:13.5px;font-weight:600}
.tdv-ptitle a{margin-left:auto;font-size:12px;color:var(--ink-3);font-weight:400}
.tdv-ptitle a:hover{color:var(--accent)}
.tdv-row{display:flex;align-items:center;gap:13px;padding:11px 18px;border-top:1px solid var(--line)}
.tdv-row:hover{background:var(--inset)}
.tdv-row .who{min-width:0}
.tdv-row .who b{font-size:13.5px;font-weight:560;display:block;line-height:1.35}
.tdv-row .who small{font-size:11.5px;color:var(--ink-3);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tdv-row .end{margin-left:auto;text-align:right;flex:none}
.tdv-row .end b{font-size:13px;font-weight:540;display:block}
.tdv-row .end small{font-size:11px;color:var(--ink-3)}
.tdv-pill{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:520;color:var(--ink-2);padding:3px 10px;border-radius:var(--r-pill);background:var(--inset);box-shadow:inset 0 0 0 1px var(--line)}
.tdv-pill i{width:6px;height:6px;border-radius:50%;background:var(--ink-3)}
.tdv-pill.ok{color:var(--ok)}.tdv-pill.ok i{background:var(--ok)}
.tdv-pill.warn{color:var(--warn)}.tdv-pill.warn i{background:var(--warn)}
.tdv-pill.crit{color:var(--crit)}.tdv-pill.crit i{background:var(--crit)}
.tdv-face{width:34px;height:34px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:13px;font-weight:620;color:#fff}
.tdv-svcs{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:18px}
.tdv-svc{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--e1);padding:13px 15px;display:flex;align-items:center;gap:11px}
.tdv-svc b{font-size:13px;font-weight:560;display:block}
.tdv-svc small{font-size:11px;color:var(--ink-3)}
.tdv-svc .st{margin-left:auto}
.tdv-empty{padding:14px 18px;color:var(--ink-3);font-size:12.5px}
@media(max-width:1120px){.tdv-grid{grid-template-columns:1fr}.tdv-svcs{grid-template-columns:repeat(2,1fr)}}
@media(max-width:680px){.tdv-now{gap:18px}.tdv-now .v{font-size:26px}.tdv-sum{margin-left:0;width:100%}.tdv-svcs{grid-template-columns:1fr 1fr}}
`;

function fmtBits(bps) {
	if (bps >= 1e9) return (bps / 1e9).toFixed(2) + ' Gb/s';
	if (bps >= 1e6) return (bps / 1e6).toFixed(1) + ' Mb/s';
	if (bps >= 1e3) return (bps / 1e3).toFixed(1) + ' kb/s';
	return Math.round(bps) + ' b/s';
}

function hue(str) {
	var h = 0;
	for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
	return h;
}

return baseclass.extend({
	title: _('Tides overview'),

	load: function () {
		return Promise.all([
			L.resolveDefault(callSystemBoard(), {}),
			L.resolveDefault(callSystemInfo(), {}),
			L.resolveDefault(callInterfaceDump(), { interface: [] }),
			L.resolveDefault(callReadFile('/proc/net/dev'), ''),
			L.resolveDefault(callReadFile('/tmp/dhcp.leases'), ''),
			L.resolveDefault(callListDir('/etc/rc.d'), [])
		]);
	},

	parseNetDev: function (text) {
		var out = {};
		String(text || '').split('\n').forEach(function (line) {
			var m = line.match(/^\s*([^:]+):\s*(\d+)(?:\s+\d+){7}\s+(\d+)(?:\s+\d+){7}\s*$/);
			if (m) out[m[1].trim()] = { rx: +m[2], tx: +m[3] };
		});
		return out;
	},

	pickWanDevice: function (ifaces, netdev) {
		var dev = null;
		(ifaces || []).forEach(function (i) {
			if (!dev && /^wan/i.test(i.interface || ''))
				dev = i.l3_device || i.device || null;
		});
		if (dev && netdev[dev]) return dev;
		return ['pppoe-wan', 'wan', 'wan0', 'eth0', 'br-lan'].filter(function (d) { return netdev[d]; })[0] || null;
	},

	render: function (data) {
		var board = data[0], info = data[1], ifaces = data[2].interface || [];
		var leasesRaw = String(data[4] || '');
		var rcdir = data[5] || [];

		/* services from rc.d symlinks */
		var known = ['openclash', 'passwall', 'passwall2', 'homeproxy', 'shadowsocksr', 'ddns', 'upnpd', 'miniupnpd', 'wireguard', 'sqm', 'adguardhome'];
		var svcMap = {};
		rcdir.forEach(function (e) {
			var m = (e.name || '').match(/^S\d+(.+)$/);
			if (m) svcMap[m[1].toLowerCase()] = true;
		});
		var svcs = known.filter(function (n) { return svcMap[n]; }).slice(0, 4);

		/* leases */
		var leases = leasesRaw.split('\n').filter(function (l) { return l.trim(); }).map(function (l) {
			var f = l.split(/\s+/);
			return { exp: +f[0], mac: f[1], ip: f[2], name: f[3] };
		});

		var css = E('style', { 'type': 'text/css' }, CSS);

		var hero = E('div', { 'class': 'tdv-hero' }, [
			E('div', { 'class': 'tdv-head' }, [
				E('div', { 'class': 'tdv-now' }, [
					E('div', {}, [
						E('div', { 'class': 'k dn' }, [ E('i'), _('Download') ]),
						E('div', { 'class': 'v' }, [ E('span', { id: 'tdvDn' }, '—'), E('u', {}, 'Mb/s') ])
					]),
					E('div', {}, [
						E('div', { 'class': 'k up' }, [ E('i'), _('Upload') ]),
						E('div', { 'class': 'v' }, [ E('span', { id: 'tdvUp' }, '—'), E('u', {}, 'Mb/s') ])
					])
				]),
				E('div', { 'class': 'tdv-sum' }, [
					E('span', { 'class': 'tdv-chip' }, [ _('CPU'), E('b', { id: 'tdvCpu' }, '—') ]),
					E('span', { 'class': 'tdv-chip' }, [ _('Memory'), E('b', { id: 'tdvMem' }, '—') ]),
					E('span', { 'class': 'tdv-chip' }, [ _('Load'), E('b', { id: 'tdvLoad' }, '—') ])
				])
			]),
			E('canvas', { 'class': 'tdv-canvas', 'id': 'tdvChart', 'role': 'img', 'aria-label': _('Realtime throughput') }),
			E('div', { 'class': 'tdv-foot' }, [
				E('span', {}, [ _('Peak'), ' ', E('b', { id: 'tdvPeak' }, '—') ]),
				E('span', {}, [ _('Clients'), ' ', E('b', { id: 'tdvClients' }, String(leases.length)) ]),
				E('span', { 'style': 'margin-left:auto' }, board.model || '')
			])
		]);

		/* interfaces panel */
		var ifRows = ifaces.slice(0, 8).map(function (i) {
			var addr = (i['ipv4-address'] && i['ipv4-address'][0] && i['ipv4-address'][0].address) ||
				(i['ipv6-address'] && i['ipv6-address'][0] && i['ipv6-address'][0].address) || '—';
			return E('div', { 'class': 'tdv-row' }, [
				E('div', { 'class': 'who' }, [
					E('b', {}, i.interface || '?'),
					E('small', {}, (i.device || i.l3_device || '') + ' · ' + (i.proto || ''))
				]),
				E('div', { 'class': 'end' }, [
					E('span', { 'class': 'tdv-pill ' + (i.up ? 'ok' : '') }, [ E('i'), i.up ? _('Up') : _('Down') ]),
					E('small', { 'class': 'num' }, addr)
				])
			]);
		});

		var ifPanel = E('div', { 'class': 'tdv-panel' }, [
			E('div', { 'class': 'tdv-ptitle' }, _('Interfaces'), E('a', { 'href': L.url('admin', 'network', 'network') }, _('Settings'))),
			ifRows.length ? ifRows : E('div', { 'class': 'tdv-empty' }, _('No interface data'))
		]);

		/* clients panel */
		var clRows = leases.slice(0, 8).map(function (l) {
			var name = (l.name && l.name != '*') ? l.name : (l.mac || '?');
			var ch = name.charAt(0).toUpperCase();
			var col = 'hsl(' + hue(name) + ',52%,46%)';
			return E('div', { 'class': 'tdv-row' }, [
				E('span', { 'class': 'tdv-face', 'style': 'background:' + col }, ch),
				E('div', { 'class': 'who' }, [
					E('b', {}, name),
					E('small', { 'class': 'num' }, l.ip || '')
				]),
				E('div', { 'class': 'end' }, [ E('small', {}, l.mac || '') ])
			]);
		});

		var clPanel = E('div', { 'class': 'tdv-panel' }, [
			E('div', { 'class': 'tdv-ptitle' }, _('Clients'), E('a', { 'href': L.url('admin', 'status', 'routes') }, _('Details'))),
			clRows.length ? clRows : E('div', { 'class': 'tdv-empty' }, _('No DHCP leases'))
		]);

		var svcNodes = svcs.map(function (n) {
			return E('div', { 'class': 'tdv-svc' }, [
				E('div', { 'class': 'who' }, [ E('b', {}, n), E('small', {}, _('service')) ]),
				E('span', { 'class': 'st tdv-pill ok' }, [ E('i'), _('On') ])
			]);
		});

		var page = E('div', {}, [
			css, hero,
			E('div', { 'class': 'tdv-grid' }, [ ifPanel, clPanel ]),
			svcNodes.length ? E('div', { 'class': 'tdv-svcs' }, svcNodes) : E([])
		]);

		/* ---- polling ---- */
		var N = 110, histDn = [], histUp = [];
		var last = null, lastCpu = null, wanDev = this.pickWanDevice(ifaces, this.parseNetDev(data[3]));
		var canvas = page.querySelector('#tdvChart'), ctx = canvas.getContext('2d');
		var dpr = Math.min(window.devicePixelRatio || 1, 2);

		function sizeCanvas() {
			var r = canvas.getBoundingClientRect();
			if (r.width) { canvas.width = r.width * dpr; canvas.height = 210 * dpr; draw(); }
		}

		function draw() {
			var W = canvas.width, H = canvas.height;
			if (!W) return;
			ctx.clearRect(0, 0, W, H);
			var max = Math.max.apply(null, histDn.concat([1])) * 1.15;
			var step = W / (N - 1);

			function curve(arr) {
				ctx.beginPath();
				ctx.moveTo(0, H);
				for (var i = 0; i < arr.length; i++) {
					var x = i * step, y = H - (arr[i] / max) * (H - 14) - 6;
					if (i === 0) ctx.lineTo(x, y);
					else {
						var px = (i - 1) * step, py = H - (arr[i - 1] / max) * (H - 14) - 6;
						ctx.bezierCurveTo(px + step / 2, py, x - step / 2, y, x, y);
					}
				}
				ctx.lineTo(W, H);
				ctx.closePath();
			}

			ctx.strokeStyle = 'rgba(140,150,175,.14)';
			ctx.lineWidth = 1 * dpr;
			[0.33, 0.66].forEach(function (f) {
				ctx.beginPath(); ctx.moveTo(0, H * f); ctx.lineTo(W, H * f); ctx.stroke();
			});

			[['up', 'rgba(192,132,252,.28)', '#ec4899', '#c084fc'],
			 ['dn', 'rgba(56,189,248,.32)', '#38bdf8', '#2563eb']].forEach(function (s) {
				var arr = s[0] === 'dn' ? histDn : histUp;
				if (!arr.length) return;
				curve(arr);
				var g = ctx.createLinearGradient(0, 0, 0, H);
				g.addColorStop(0, s[1]); g.addColorStop(1, 'rgba(0,0,0,0)');
				ctx.fillStyle = g; ctx.fill();
				ctx.beginPath();
				for (var i = 0; i < arr.length; i++) {
					var x = i * step, y = H - (arr[i] / max) * (H - 14) - 6;
					if (i === 0) ctx.moveTo(x, y);
					else {
						var px = (i - 1) * step, py = H - (arr[i - 1] / max) * (H - 14) - 6;
						ctx.bezierCurveTo(px + step / 2, py, x - step / 2, y, x, y);
					}
				}
				var lg = ctx.createLinearGradient(0, 0, W, 0);
				lg.addColorStop(0, s[2]); lg.addColorStop(1, s[3]);
				ctx.strokeStyle = lg; ctx.lineWidth = 2 * dpr; ctx.lineJoin = 'round'; ctx.stroke();
			});
		}

		var self = this;
		function tick() {
			Promise.all([
				L.resolveDefault(callReadFile('/proc/net/dev'), null),
				L.resolveDefault(callSystemInfo(), null),
				L.resolveDefault(callReadFile('/proc/stat'), null)
			]).then(function (d) {
				var net = d[0], sys = d[1], stat = d[2];
				var now = Date.now();

				if (net) {
					var nd = self.parseNetDev(net);
					var dev = wanDev && nd[wanDev] ? wanDev : self.pickWanDevice(null, nd);
					if (dev) {
						wanDev = dev;
						var cur = nd[dev];
						if (last && last.dev === dev && nd[dev]) {
							var dt = (now - last.t) / 1000;
							var dnBps = Math.max(0, (cur.rx - last.rx) * 8 / dt);
							var upBps = Math.max(0, (cur.tx - last.tx) * 8 / dt);
							histDn.push(dnBps); if (histDn.length > N) histDn.shift();
							histUp.push(upBps); if (histUp.length > N) histUp.shift();
							setText('tdvDn', (dnBps / 1e6).toFixed(1));
							setText('tdvUp', (upBps / 1e6).toFixed(1));
							setText('tdvPeak', fmtBits(Math.max.apply(null, histDn)));
						}
						last = { dev: dev, rx: cur.rx, tx: cur.tx, t: now };
					}
				}

				if (sys) {
					var m = sys.memory || {};
					var used = m.total - m.free - (m.buffered || 0) - (m.cached || 0);
					setText('tdvMem', Math.round(used * 100 / m.total) + ' %');
					if (sys.load && sys.load[0] != null)
						setText('tdvLoad', String(sys.load.map(function (x) { return x / 65536; })[0].toFixed(2)));
				}

				if (stat) {
					var f = String(stat).split('\n')[0].split(/\s+/).slice(1).map(Number);
					var tot = f.reduce(function (a, b) { return a + b; }, 0);
					var idle = (f[3] || 0) + (f[4] || 0);
					if (lastCpu) {
						var dTot = tot - lastCpu.tot, dIdle = idle - lastCpu.idle;
						if (dTot > 0)
							setText('tdvCpu', Math.round((1 - dIdle / dTot) * 100) + ' %');
					}
					lastCpu = { tot: tot, idle: idle };
				}

				draw();
			});
		}

		function setText(id, v) {
			var el = page.querySelector('#' + id);
			if (el) el.textContent = v;
		}

		sizeCanvas();
		window.addEventListener('resize', sizeCanvas);
		poll.add(tick, 2);

		return page;
	}
});
