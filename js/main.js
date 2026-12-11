(function () {
  'use strict';

  var root = document.documentElement;
  var en = root.lang === 'en';
  var t = en
    ? { open: 'Open menu', close: 'Close menu', openUntil: 'Open until ', closed: 'Closed now', map: 'Map: Der Salon, Nürnberger Str. 59, Erlangen', dec: '.' }
    : { open: 'Menü öffnen', close: 'Menü schließen', openUntil: 'Geöffnet bis ', closed: 'Jetzt geschlossen', map: 'Karte: Der Salon, Nürnberger Str. 59, Erlangen', dec: ',' };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasGsap) root.classList.remove('js', 'js-intro');

  /* Mobile menu */
  var menuBtn = document.querySelector('.menu-btn');
  var mobileNav = document.getElementById('mobile-nav');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? t.close : t.open);
    mobileNav.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  mobileNav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !mobileNav.hidden) { setMenu(false); menuBtn.focus(); }
  });

  /* Active nav link */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en_) {
        if (!en_.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + en_.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
  }

  /* Service tabs with sliding pill and cross-fade */
  var tablist = document.querySelector('[role=tablist]');
  var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role=tab]'));
  var pill = tablist.querySelector('.tab-pill');
  var preview = document.querySelector('.svc-preview');
  function movePill(tab) {
    pill.style.width = tab.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
  }
  function selectTab(tab, focus) {
    tabs.forEach(function (x) {
      var on = x === tab;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    movePill(tab);
    if (focus) tab.focus();
    tablist.scrollTo({ left: tab.offsetLeft - (tablist.clientWidth - tab.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    var panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (preview && panel.dataset.img) preview.querySelector('img').src = panel.dataset.img;
    if (hasGsap && !reduceMotion) {
      gsap.fromTo(panel.querySelectorAll('.svc'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, ease: 'power2.out' });
    }
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });
  movePill(tabs[0]);
  window.addEventListener('resize', function () { movePill(tablist.querySelector('[aria-selected=true]')); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { movePill(tablist.querySelector('[aria-selected=true]')); });
  }

  /* Before / after slider */
  document.querySelectorAll('.ba').forEach(function (ba) {
    var range = ba.querySelector('.ba-range');
    function update() { ba.style.setProperty('--pos', range.value + '%'); }
    range.addEventListener('input', update);
    update();
  });

  /* Opening hours: highlight today and show open / closed (Europe/Berlin) */
  (function () {
    var hours = { 1: [540, 1110], 2: [540, 1110], 3: [540, 1110], 4: [540, 1110], 5: [540, 1110], 6: [540, 1080], 0: null };
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    var get = function (type) { return parts.filter(function (p) { return p.type === type; })[0].value; };
    var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    var mins = parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10);
    var row = document.querySelector('.hours tr[data-day="' + day + '"]');
    if (row) row.classList.add('today');
    var status = document.getElementById('open-status');
    var h = hours[day];
    if (h && mins >= h[0] && mins < h[1]) {
      status.textContent = t.openUntil + Math.floor(h[1] / 60) + ':' + String(h[1] % 60).padStart(2, '0');
      status.className = 'status open';
    } else {
      status.textContent = t.closed;
      status.className = 'status closed';
    }
  })();

  /* Google Maps: load only after consent */
  document.getElementById('map-load').addEventListener('click', function () {
    var wrap = document.getElementById('map-consent').parentNode;
    var iframe = document.createElement('iframe');
    iframe.src = 'https://maps.google.com/maps?q=Der%20Salon%2C%20N%C3%BCrnberger%20Str.%2059%2C%2091052%20Erlangen&z=16&output=embed';
    iframe.title = t.map;
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    wrap.innerHTML = '';
    wrap.appendChild(iframe);
  });

  /* Rail progress (native scroll on touch / small screens) */
  var rail = document.querySelector('.rail');
  var railBar = document.querySelector('.rail-progress i');
  var railCount = document.querySelector('.rail-count');
  var looksTotal = rail ? rail.children.length : 0;
  function setRail(p) {
    p = Math.max(0, Math.min(1, p));
    if (railBar) railBar.style.transform = 'scaleX(' + (0.1 + p * 0.9) + ')';
    if (railCount) railCount.textContent = String(Math.min(looksTotal, Math.round(p * (looksTotal - 1)) + 1)).padStart(2, '0') + ' / ' + String(looksTotal).padStart(2, '0');
  }
  if (rail) {
    rail.addEventListener('scroll', function () {
      var max = rail.scrollWidth - rail.clientWidth;
      if (max > 0) setRail(rail.scrollLeft / max);
    }, { passive: true });
  }

  if (!hasGsap) return;

  gsap.registerPlugin(ScrollTrigger);

  /* Split the manifest paragraph into words, keeping <em> and inline images */
  function splitWords(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var s = document.createElement('span');
          s.className = 'w';
          s.textContent = part;
          frag.appendChild(s);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1 && node.tagName === 'EM') {
        splitWords(node);
      }
    });
  }
  document.querySelectorAll('[data-words]').forEach(splitWords);

  /* Split hero word into letters */
  document.querySelectorAll('[data-hero-word]').forEach(function (w) {
    var txt = w.textContent;
    w.textContent = '';
    txt.split('').forEach(function (c) {
      var s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      w.appendChild(s);
    });
  });

  function counters() {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var end = parseFloat(el.dataset.count);
      var dec = parseInt(el.dataset.dec || '0', 10);
      var o = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 85%', once: true,
        onEnter: function () {
          gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: function () { el.textContent = o.v.toFixed(dec).replace('.', t.dec); } });
        }
      });
    });
  }

  var mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    gsap.set('[data-hero-photo]', { x: 0, y: 0, xPercent: -50, yPercent: -52 });
    var heroTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
    heroTl
      .from('.hero-word .ch', { yPercent: 115, duration: 1.3, stagger: 0.05 })
      .fromTo('[data-hero-photo]', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 28px 28px)', scale: 1.12 }, { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 28px 28px)', scale: 1, duration: 1.4 }, 0.15)
      .fromTo('[data-hero]', { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1, stagger: 0.09, ease: 'power3.out' }, 0.5)
      .from('[data-sticker]', { scale: 0, rotation: -25, duration: 0.9, stagger: 0.12, ease: 'back.out(2)' }, 0.8);

    /* Intro loader, once per session */
    var intro = document.querySelector('.intro');
    if (root.classList.contains('js-intro') && intro) {
      var pct = intro.querySelector('.intro-pct');
      var c = { v: 0 };
      gsap.timeline({
        onComplete: function () {
          root.classList.remove('js-intro');
          try { sessionStorage.setItem('ds-intro', '1'); } catch (e) {}
        }
      })
        .from('.intro-word span', { yPercent: 110, duration: 0.9, ease: 'expo.out' })
        .to(c, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: function () { pct.textContent = Math.round(c.v) + '%'; } }, 0.1)
        .to('.intro-bar i', { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0.1)
        .to('.intro-inner', { opacity: 0, y: -20, duration: 0.4, ease: 'power2.in' }, '+=0.1')
        .to(intro, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' })
        .add(function () { heroTl.play(); }, '-=0.55');
    } else {
      root.classList.remove('js-intro');
      heroTl.play();
    }

    /* Hero scroll: word spreads, photo drifts */
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to('.hero-word .ln:first-child', { xPercent: -18, ease: 'none' }, 0)
      .to('.hero-word .ln:last-of-type', { xPercent: 14, ease: 'none' }, 0)
      .to('[data-hero-photo] img', { scale: 1.15, ease: 'none' }, 0)
      .to('[data-hero-photo]', { y: function () { return -window.innerHeight * 0.1; }, ease: 'none' }, 0);

    /* Manifest words fill in as you scroll */
    var words = gsap.utils.toArray('.manifest-text .w');
    if (words.length) {
      gsap.to(words, {
        color: '#0d0c0b', stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: '.manifest-text', start: 'top 75%', end: 'bottom 45%', scrub: true }
      });
    }

    /* Reveals */
    var revealTargets = gsap.utils.toArray('[data-reveal], #p-damen .svc');
    gsap.set(revealTargets, { opacity: 0, y: 30 });
    ScrollTrigger.batch(revealTargets, {
      start: 'top 85%',
      once: true,
      onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out', overwrite: true }); }
    });

    counters();

    /* Footer wordmark slides in */
    gsap.fromTo('.footer-word', { xPercent: 12 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  });

  mm.add('(prefers-reduced-motion: reduce)', function () {
    root.classList.remove('js-intro');
    document.querySelectorAll('[data-count]').forEach(function (el) {
      el.textContent = parseFloat(el.dataset.count).toFixed(parseInt(el.dataset.dec || '0', 10)).replace('.', t.dec);
    });
  });

  /* Desktop: pin the looks and scroll them sideways; gallery parallax */
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1024px)', function () {
    var section = document.querySelector('.looks');
    if (section && rail) {
      section.classList.add('is-pinned');
      var dist = function () { return Math.max(0, rail.scrollWidth - window.innerWidth + 40); };
      gsap.to(rail, {
        x: function () { return -dist(); },
        ease: 'none',
        scrollTrigger: {
          trigger: section, start: 'top top', end: function () { return '+=' + dist(); },
          pin: true, scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: function (self) { setRail(self.progress); }
        }
      });
      gsap.utils.toArray('.look img').forEach(function (img) {
        gsap.fromTo(img, { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: function () { return '+=' + dist(); }, scrub: true } });
      });
    }
    gsap.utils.toArray('[data-parallax]').forEach(function (tile, i) {
      gsap.fromTo(tile, { y: 20 + (i % 4) * 14 }, { y: -(20 + (i % 4) * 14), ease: 'none', scrollTrigger: { trigger: tile, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    return function () { if (section) section.classList.remove('is-pinned'); };
  });

  /* Fine pointer: cursor ring and price preview image */
  if (finePointer && !reduceMotion) {
    var cursor = document.querySelector('.cursor');
    document.body.classList.add('has-cursor');
    var cx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
    var cy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
    var px, py;
    if (preview) {
      px = gsap.quickTo(preview, 'x', { duration: 0.6, ease: 'power3' });
      py = gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3' });
    }
    window.addEventListener('pointermove', function (e) {
      cursor.style.opacity = '1'; cx(e.clientX); cy(e.clientY);
      if (px) { px(e.clientX + 30); py(e.clientY - 140); }
    }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      var big = e.target.closest('[data-cursor]');
      cursor.classList.toggle('is-big', !!big);
      cursor.textContent = big ? big.dataset.cursor : '';
      if (preview) preview.classList.toggle('on', !!e.target.closest('.svc'));
    });
    document.addEventListener('pointerleave', function () { cursor.style.opacity = '0'; });
    document.addEventListener('pointerenter', function () { cursor.style.opacity = '1'; });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
