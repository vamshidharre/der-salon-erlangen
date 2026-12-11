(function () {
  'use strict';

  var en = document.documentElement.lang === 'en';
  var t = en
    ? { open: 'Open menu', close: 'Close menu', openUntil: 'Open today until ', closed: 'Closed now', map: 'Map: Der Salon, Nürnberger Str. 59, Erlangen' }
    : { open: 'Menü öffnen', close: 'Menü schließen', openUntil: 'Heute geöffnet bis ', closed: 'Jetzt geschlossen', map: 'Karte: Der Salon, Nürnberger Str. 59, Erlangen' };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasGsap) document.documentElement.classList.remove('js');

  /* Header: transparent -> frosted glass after 50px */
  var header = document.querySelector('.header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 50); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu */
  var menuBtn = document.querySelector('.menu-btn');
  var mobileNav = document.getElementById('mobile-nav');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? t.close : t.open);
    mobileNav.hidden = !open;
    if (open) header.classList.add('is-scrolled'); else onScroll();
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  mobileNav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !mobileNav.hidden) { setMenu(false); menuBtn.focus(); }
  });

  /* Service tabs with sliding pill and cross-fade */
  var tablist = document.querySelector('[role=tablist]');
  var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role=tab]'));
  var pill = tablist.querySelector('.tab-pill');
  function movePill(tab) {
    pill.style.width = tab.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
  }
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    movePill(tab);
    if (focus) tab.focus();
    tablist.scrollTo({ left: tab.offsetLeft - (tablist.clientWidth - tab.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    var panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (hasGsap && !reduceMotion) {
      gsap.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power1.out' });
      gsap.fromTo(panel.querySelectorAll('.svc'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out' });
    }
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t, false); });
    t.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });
  movePill(tabs[0]);
  window.addEventListener('resize', function () {
    movePill(tablist.querySelector('[aria-selected=true]'));
  });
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
      var close = h[1];
      status.textContent = t.openUntil + Math.floor(close / 60) + ':' + String(close % 60).padStart(2, '0');
      status.className = 'status open';
    } else {
      status.textContent = t.closed;
      status.className = 'status closed';
    }
  })();

  /* Google Maps: load only after consent */
  var mapBtn = document.getElementById('map-load');
  mapBtn.addEventListener('click', function () {
    var wrap = document.getElementById('map-consent').parentNode;
    var iframe = document.createElement('iframe');
    iframe.src = 'https://maps.google.com/maps?q=Der%20Salon%2C%20N%C3%BCrnberger%20Str.%2059%2C%2091052%20Erlangen&z=16&output=embed';
    iframe.title = t.map;
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    wrap.innerHTML = '';
    wrap.appendChild(iframe);
  });

  /* Motion */
  if (!hasGsap) return;
  gsap.registerPlugin(ScrollTrigger);
  var mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    gsap.fromTo('[data-hero]', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12, ease: 'power3.out', delay: 0.1 });

    var revealTargets = gsap.utils.toArray('[data-reveal], #p-damen .svc');
    gsap.set(revealTargets, { opacity: 0, y: 24 });
    ScrollTrigger.batch(revealTargets, {
      start: 'top 80%',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', overwrite: true });
      }
    });
  });

  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 960px)', function () {
    gsap.utils.toArray('[data-parallax]').forEach(function (tile, i) {
      gsap.fromTo(tile, { y: 18 + (i % 3) * 12 }, {
        y: -(18 + (i % 3) * 12),
        ease: 'none',
        scrollTrigger: { trigger: tile, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  });
})();
