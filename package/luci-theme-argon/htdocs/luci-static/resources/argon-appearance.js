'use strict';
'require baseclass';
return baseclass.extend({
  __init__: function () {
    this.mode = (window.__argonUi && window.__argonUi.mode) || 'normal';
    this.apply();
  },
  eff: function () {
    if (this.mode === 'dark') return 'dark';
    if (this.mode === 'light') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  },
  apply: function () {
    var th = this.eff(), h = document.documentElement, b = document.body;
    if (!b) return;
    h.setAttribute('data-ap-effective', th);
    h.setAttribute('data-darkmode', th === 'dark' ? 'true' : 'false');
    b.setAttribute('data-theme', th);
    b.setAttribute('theme', this.mode === 'normal' ? 'normal' : th);
    b.setAttribute('data-quickstart-theme', th);
    b.setAttribute('data-darkmode', th === 'dark' ? 'true' : 'false');
  }
});
