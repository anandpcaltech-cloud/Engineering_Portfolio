/* render.js: image slots, skeleton handoff, image viewer, YouTube tap-to-load.
   Reads content/site.json for slot details (optional slots, captions, alt fallback).
   It never writes body copy. If site.json cannot be fetched (for example from file://),
   everything falls back to what is already in the HTML. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- find the site root so site.json and @800 images resolve from any page depth ----
  var rootPath = (function () {
    var s = document.querySelector('script[src$="js/render.js"]');
    return s ? s.getAttribute('src').replace(/js\/render\.js$/, '') : '';
  })();

  var meta = {};
  function loadMeta() {
    if (location.protocol === 'file:' || !window.fetch) return Promise.resolve();
    return fetch(rootPath + 'content/site.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.images) j.images.forEach(function (s) { meta[s.id + '|' + s.section] = s; }); })
      .catch(function () {});
  }

  // ---- slots ----
  var slots = [].slice.call(document.querySelectorAll('figure.slot'));
  var small = Math.min(window.innerWidth, screen.width || 9999) * (window.devicePixelRatio || 1) <= 900;

  function ready(fig, img) {
    fig.classList.remove('is-loading', 'is-missing');
    fig.classList.add('is-loaded');
  }
  function missing(fig) {
    fig.classList.remove('is-loading', 'is-loaded');
    fig.classList.add('is-missing');
    var a = fig.querySelector('a.frame');
    if (a) { a.removeAttribute('href'); a.setAttribute('aria-hidden', 'true'); a.tabIndex = -1; }
    if (fig.classList.contains('optional')) fig.classList.add('is-hidden');
  }

  slots.forEach(function (fig) {
    var img = fig.querySelector('img');
    if (!img) return;
    fig.classList.add('is-loading');
    var full = img.getAttribute('src');
    var triedSmall = false;
    function onLoad() { if (img.naturalWidth) ready(fig, img); else missing(fig); }
    function onError() {
      if (triedSmall) { triedSmall = false; img.src = full; return; }   // @800 was absent: use the full file
      missing(fig);
    }
    img.addEventListener('load', onLoad);
    img.addEventListener('error', onError);
    // Phones: try the 800 px version first; fall back to the full image if it is not there.
    if (small && !img.complete && /\.jpg$/.test(full) && !fig.classList.contains('no-viewer-small')) {
      triedSmall = true;
      img.src = full.replace(/\.jpg$/, '@800.jpg');
    }
    if (img.complete) { if (img.naturalWidth) ready(fig, img); else if (!triedSmall) missing(fig); }
  });

  // ---- viewer ----
  var viewer, vImg, vCap, vCount, vPrev, vNext, vClose, list = [], idx = 0, opener = null;

  function build() {
    viewer = document.createElement('div');
    viewer.className = 'viewer';
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-modal', 'true');
    viewer.setAttribute('aria-label', 'Image viewer');
    viewer.innerHTML =
      '<div class="viewer-stage"><img alt=""></div>' +
      '<div class="viewer-bar"><p class="viewer-cap"></p><span class="viewer-count"></span></div>' +
      '<button type="button" class="v-close" aria-label="Close">&times;</button>' +
      '<button type="button" class="v-prev" aria-label="Previous image">&#8249;</button>' +
      '<button type="button" class="v-next" aria-label="Next image">&#8250;</button>';
    document.body.appendChild(viewer);
    vImg = viewer.querySelector('img');
    vCap = viewer.querySelector('.viewer-cap');
    vCount = viewer.querySelector('.viewer-count');
    vPrev = viewer.querySelector('.v-prev');
    vNext = viewer.querySelector('.v-next');
    vClose = viewer.querySelector('.v-close');
    vClose.addEventListener('click', close);
    vPrev.addEventListener('click', function () { go(-1); });
    vNext.addEventListener('click', function () { go(1); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target.className === 'viewer-stage') close(); });
    // swipe
    var x0 = null, y0 = 0;
    viewer.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    viewer.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  function info(fig) {
    var img = fig.querySelector('img');
    var m = meta[fig.getAttribute('data-slot') + '|' + fig.getAttribute('data-section')] || {};
    var cap = fig.querySelector('figcaption');
    return {
      src: img.currentSrc ? img.getAttribute('src') : img.getAttribute('src'),
      alt: img.getAttribute('alt') || m.alt || '',
      cap: (cap && cap.textContent) || m.caption || ''
    };
  }

  function show(i, instant) {
    idx = i;
    var it = list[i];
    var full = it.src.replace(/@800\.jpg$/, '.jpg');
    function apply() {
      vImg.src = full; vImg.alt = it.alt;
      vCap.textContent = it.cap || it.alt;
      vCount.textContent = list.length > 1 ? (i + 1) + ' / ' + list.length : '';
      vPrev.hidden = vNext.hidden = list.length < 2;
      vImg.classList.remove('swap');
    }
    if (instant) { apply(); return; }
    vImg.classList.add('swap');
    setTimeout(apply, reduce ? 0 : 150);
  }
  function go(d) { show((idx + d + list.length) % list.length); }

  function open(fig) {
    if (!viewer) build();
    var sec = fig.getAttribute('data-section');
    var figs = slots.filter(function (f) {
      return f.getAttribute('data-section') === sec && f.classList.contains('is-loaded') && !f.classList.contains('no-viewer');
    });
    list = figs.map(info);
    var i = figs.indexOf(fig);
    if (i < 0) return;
    opener = document.activeElement;
    document.body.classList.add('viewer-open');
    show(i, true);
    viewer.classList.add('open');
    vClose.focus();
  }
  function close() {
    viewer.classList.remove('open');
    document.body.classList.remove('viewer-open');
    if (opener && opener.focus) opener.focus();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('figure.slot a.frame');
    if (!a) return;
    var fig = a.closest('figure.slot');
    if (fig.classList.contains('is-missing') || fig.classList.contains('no-viewer')) { e.preventDefault(); return; }
    e.preventDefault();
    open(fig);
  });
  document.addEventListener('keydown', function (e) {
    if (!viewer || !viewer.classList.contains('open')) return;
    if (e.key === 'Escape') { close(); }
    else if (e.key === 'ArrowRight') { go(1); }
    else if (e.key === 'ArrowLeft') { go(-1); }
    else if (e.key === 'Tab') {                       // keep focus inside the viewer
      var f = [vClose, vPrev, vNext].filter(function (b) { return !b.hidden; });
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  // ---- YouTube: the link works without JS; with JS, tapping loads the embed in place ----
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.video[data-yt]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + a.getAttribute('data-yt') + '?autoplay=1&rel=0';
    f.title = a.textContent.replace(/^Play video: /, '');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    var w = document.createElement('div');
    w.className = 'video';
    w.appendChild(f);
    a.replaceWith(w);
  });

  loadMeta().then(function () {
    slots.forEach(function (fig) {
      var m = meta[fig.getAttribute('data-slot') + '|' + fig.getAttribute('data-section')];
      var img = fig.querySelector('img');
      if (m && img && !img.getAttribute('alt') && m.alt) img.setAttribute('alt', m.alt);
    });
  });
})();
