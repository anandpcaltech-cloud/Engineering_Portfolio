/* motion.js: theme toggle, origin-aware menu, tap pill guide, section fade-up,
   magnetic buttons, button-to-progress, velocity tilt.
   Animates transform and opacity only. Every effect is skipped or reduced under
   prefers-reduced-motion, and none of them depends on hover. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = reduceMQ.matches;
  reduceMQ.addEventListener && reduceMQ.addEventListener('change', function (e) { reduce = e.matches; });
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };

  // ---------- header height variable (sticky pills sit under it) ----------
  var header = $('.site-header');
  var pillsBar = $('.pills');
  function setHeights() {
    if (header) root.style.setProperty('--header-h', header.offsetHeight + 'px');
    root.style.setProperty('--pills-h', pillsBar ? pillsBar.offsetHeight + 'px' : '0px');
  }
  setHeights();
  window.addEventListener('resize', setHeights);
  if (window.ResizeObserver && header) new ResizeObserver(setHeights).observe(header);

  // ---------- theme toggle with squash (dark is the default) ----------
  var tgl = $('.theme');
  if (tgl) {
    var thumb = $('.thumb', tgl);
    var isLight = function () { return root.getAttribute('data-theme') === 'light'; };
    var sync = function () { tgl.setAttribute('aria-checked', isLight() ? 'true' : 'false'); };
    sync();
    tgl.addEventListener('click', function () {
      var next = isLight() ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      if (!reduce && thumb) {
        thumb.classList.remove('to-dark', 'to-light');
        void thumb.offsetWidth;
        thumb.classList.add(next === 'dark' ? 'to-dark' : 'to-light');
      }
      sync();
    });
  }

  // ---------- nav blur once past the hero; scroll cue ----------
  var hero = $('.hero'), cue = $('.scroll-cue');
  var onScroll = function () {
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > (hero ? hero.offsetHeight - header.offsetHeight - 8 : 8));
    if (cue && y > 8) cue.classList.add('gone');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---------- origin-aware mobile menu ----------
  var btn = $('.menu-btn'), nav = $('#site-nav');
  if (btn && nav) {
    var mq = window.matchMedia('(max-width: 759.98px)');
    var isOpen = function () { return nav.classList.contains('open'); };
    var setOrigin = function () {
      var b = btn.getBoundingClientRect(), n = nav.getBoundingClientRect();
      nav.style.transformOrigin = (b.left + b.width / 2 - n.left) + 'px ' + (b.top + b.height / 2 - n.top) + 'px';
    };
    var open = function () {
      setOrigin();
      nav.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      var first = $('a', nav);
      if (first) first.focus({ preventScroll: true });
    };
    var close = function (refocus) {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      if (refocus) btn.focus();
    };
    // Closed panel must not be tabbable
    var inert = function () { $$('a', nav).forEach(function (a) { a.tabIndex = (mq.matches && !isOpen()) ? -1 : 0; }); };
    inert();
    mq.addEventListener && mq.addEventListener('change', function () { close(false); inert(); });
    btn.addEventListener('click', function () { if (isOpen()) close(true); else { open(); } inert(); });
    nav.addEventListener('transitionend', inert);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { close(true); inert(); } });
    document.addEventListener('pointerdown', function (e) {
      if (isOpen() && !nav.contains(e.target) && !btn.contains(e.target)) { close(false); inert(); }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { close(false); } });
    window.addEventListener('resize', function () { if (isOpen()) setOrigin(); });
  }

  // ---------- section fade-up, once ----------
  var rev = $$('.reveal');
  if (rev.length) {
    if (!('IntersectionObserver' in window) || reduce) {
      rev.forEach(function (el) { el.classList.add('in'); });
    } else {
      var ro = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -20% 0px', threshold: 0 });
      rev.forEach(function (el) { ro.observe(el); });
    }
  }

  // ---------- tap pill guide ----------
  var track = $('.pills-track');
  if (track) {
    var hl = $('.pill-hl', track);
    var links = $$('a', track);
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var current = -1, lock = 0, first = true;

    var place = function (i, instant) {
      var a = links[i];
      if (!a || !hl) return;
      if (instant) track.classList.add('snap');
      hl.style.width = a.offsetWidth + 'px';
      hl.style.setProperty('--x', a.offsetLeft + 'px');
      hl.classList.add('ready');
      if (instant) { void hl.offsetWidth; track.classList.remove('snap'); }
      // keep the active pill in view inside the horizontal scroller
      var want = a.offsetLeft - (track.clientWidth - a.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, want), behavior: reduce || instant ? 'auto' : 'smooth' });
    };
    var activate = function (i) {
      if (i === current) return;
      links.forEach(function (a, k) { if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      place(i, first);
      first = false;
      current = i;
    };

    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        var t = targets[i];
        if (!t) return;
        e.preventDefault();
        lock = Date.now() + 900;                       // ignore scroll updates while we travel
        activate(i);
        t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        if (history.replaceState) history.replaceState(null, '', '#' + t.id);
      });
    });

    if ('IntersectionObserver' in window) {
      var visible = {};
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
        if (Date.now() < lock) return;
        // active = last target whose top has passed the sticky bars
        var best = -1;
        targets.forEach(function (t, i) {
          if (t && t.getBoundingClientRect().top <= header.offsetHeight + pillsBar.offsetHeight + 24) best = i;
        });
        activate(best < 0 ? 0 : best);
      }, { rootMargin: '0px 0px -55% 0px', threshold: [0, 1] });
      targets.forEach(function (t) { if (t) io.observe(t); });
      window.addEventListener('scroll', function () {
        if (Date.now() < lock) return;
        var best = -1;
        targets.forEach(function (t, i) {
          if (t && t.getBoundingClientRect().top <= header.offsetHeight + pillsBar.offsetHeight + 24) best = i;
        });
        activate(best < 0 ? 0 : best);
      }, { passive: true });
    }
    window.addEventListener('resize', function () { if (current >= 0) place(current, true); });
    var start = targets.findIndex(function (t) { return t && ('#' + t.id) === location.hash; });
    activate(start >= 0 ? start : 0);
    setHeights();
  }

  // ---------- spring helper (magnetic + tilt) ----------
  function Spring(apply, k, c) {
    var x = 0, v = 0, target = 0, raf = 0, last = 0;
    k = k || 170; c = c || 20;
    function step(t) {
      var dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t;
      v += (-k * (x - target) - c * v) * dt;
      x += v * dt;
      apply(x);
      if (Math.abs(x - target) < 0.01 && Math.abs(v) < 0.01) { x = target; apply(x); raf = 0; return; }
      raf = requestAnimationFrame(step);
    }
    return {
      to: function (t) { target = t; if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } },
      get: function () { return x; }
    };
  }

  // ---------- magnetic buttons (pointer devices only) ----------
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var mags = $$('.magnetic').map(function (el) {
    var sx = Spring(function (v) { el._x = v; el.style.transform = 'translate(' + el._x.toFixed(2) + 'px,' + (el._y || 0).toFixed(2) + 'px)'; });
    var sy = Spring(function (v) { el._y = v; el.style.transform = 'translate(' + (el._x || 0).toFixed(2) + 'px,' + el._y.toFixed(2) + 'px)'; });
    return { el: el, sx: sx, sy: sy };
  });
  if (mags.length) {
    var pending = null, ticking = false;
    var update = function () {
      ticking = false;
      var e = pending;
      mags.forEach(function (m) {
        if (!fine.matches || reduce || !e) { m.sx.to(0); m.sy.to(0); return; }
        var r = m.el.getBoundingClientRect();
        var dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
        var dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
        if (Math.hypot(dx, dy) <= 60) {
          var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          var vx = e.clientX - cx, vy = e.clientY - cy, d = Math.hypot(vx, vy) || 1;
          var pull = Math.min(6, d / 10);               // never more than 6 px
          m.sx.to(vx / d * pull); m.sy.to(vy / d * pull);
        } else { m.sx.to(0); m.sy.to(0); }
      });
    };
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      pending = e;
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { pending = null; update(); });
    window.addEventListener('blur', function () { pending = null; update(); });
  }

  // ---------- button to progress (the link keeps working without JS) ----------
  $$('a.dl').forEach(function (a) {
    var busy = false;
    a.addEventListener('click', function () {
      if (busy) return;                                   // let the browser follow the link
      busy = true;
      a.classList.add('is-progress');
      var wait = reduce ? 200 : 900;
      setTimeout(function () {
        a.classList.remove('is-progress');
        a.classList.add('is-done');
        setTimeout(function () { a.classList.remove('is-done'); busy = false; }, 1200);
      }, wait);
    });
  });

  // ---------- velocity tilt (clamped to 3 degrees) ----------
  var tilts = $$('.tilt');
  if (tilts.length) {
    var ang = Spring(function (v) {
      if (reduce) return;
      var t = 'perspective(900px) rotateX(' + v.toFixed(3) + 'deg)';
      for (var i = 0; i < tilts.length; i++) tilts[i].style.transform = t;
    }, 120, 14);
    var lastY = window.scrollY, lastT = performance.now(), idle = 0;
    window.addEventListener('scroll', function () {
      if (reduce) return;
      var now = performance.now(), dy = window.scrollY - lastY, dt = Math.max(1, now - lastT);
      lastY = window.scrollY; lastT = now;
      var v = dy / dt;                                    // px per ms
      ang.to(Math.max(-3, Math.min(3, -v * 1.4)));        // hard clamp
      clearTimeout(idle);
      idle = setTimeout(function () { ang.to(0); }, 90);
    }, { passive: true });
  }

  // ---------- heading reveals: whole lines wipe up, 500 ms, 80 ms apart ----------
  var heads = $$('h1.split-lines, h2.split-lines');
  if (heads.length && !reduce) {
    var hio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in-view'); hio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 }) : null;
    var split = function (h) {
      if (h.children.length && !h.querySelector('.ln')) return;           // leave headings that hold other markup alone
      var text = h.getAttribute('data-text') || h.textContent.replace(/\s+/g, ' ').trim();
      h.setAttribute('data-text', text);
      h.textContent = '';
      var words = text.split(' '), probes = words.map(function (w, i) {
        var s = document.createElement('span'); s.textContent = w + (i < words.length - 1 ? ' ' : ''); h.appendChild(s); return s;
      });
      var lines = [], top = null;
      probes.forEach(function (s, i) {
        if (top === null || Math.abs(s.offsetTop - top) > 4) { lines.push([]); top = s.offsetTop; }
        lines[lines.length - 1].push(words[i]);
      });
      h.textContent = '';
      lines.forEach(function (l, i) {
        var ln = document.createElement('span'), inner = document.createElement('span');
        ln.className = 'ln'; inner.textContent = l.join(' ') + ' '; inner.style.setProperty('--i', i);
        ln.appendChild(inner); h.appendChild(ln);
      });
    };
    var run = function () { heads.forEach(split); };
    run();
    heads.forEach(function (h) { if (hio) hio.observe(h); else h.classList.add('in-view'); });
    var rt; var lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; run(); } }, 200);
    });
  }
})();
