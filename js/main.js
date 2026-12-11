(function () {
  'use strict';

  var en = document.documentElement.lang === 'en';
  var t = en
    ? { openUntil: 'Open until ', closed: 'Closed now', map: 'Map: Der Salon, Nürnberger Str. 59, Erlangen' }
    : { openUntil: 'Geöffnet bis ', closed: 'Jetzt geschlossen', map: 'Karte: Der Salon, Nürnberger Str. 59, Erlangen' };
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasGsap) document.documentElement.classList.remove('js');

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

  /* Looks rail progress (native scroll on touch / small screens) */
  var rail = document.querySelector('.rail');
  var railBar = document.querySelector('.rail-progress i');
  var railCount = document.querySelector('.rail-count');
  var total = rail ? rail.children.length : 0;
  function setRail(p) {
    p = Math.max(0, Math.min(1, p));
    if (railBar) railBar.style.transform = 'scaleX(' + (0.1 + p * 0.9) + ')';
    if (railCount) railCount.textContent = String(Math.min(total, Math.round(p * (total - 1)) + 1)).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
  }
  if (rail) {
    rail.addEventListener('scroll', function () {
      var max = rail.scrollWidth - rail.clientWidth;
      if (max > 0) setRail(rail.scrollLeft / max);
    }, { passive: true });
  }

  if (!hasGsap) return;
  gsap.registerPlugin(ScrollTrigger);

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

  var mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    gsap.set('[data-hero-photo]', { x: 0, y: 0, xPercent: window.matchMedia('(max-width: 899px)').matches ? 0 : -50, yPercent: 0 });
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.hero-word .ch', { yPercent: 115, duration: 1.2, stagger: 0.045 })
      .fromTo('[data-hero-photo]', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 28px 28px)', scale: 1.12 }, { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 28px 28px)', scale: 1, duration: 1.3 }, 0.1)
      .fromTo('[data-hero]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.4)
      .from('[data-sticker]', { scale: 0, rotation: -25, duration: 0.8, stagger: 0.1, ease: 'back.out(2)' }, 0.7);

    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to('.hero-word .ln:first-child', { xPercent: -18, ease: 'none' }, 0)
      .to('.hero-word .ln:last-of-type', { xPercent: 14, ease: 'none' }, 0)
      .to('[data-hero-photo] img', { scale: 1.15, ease: 'none' }, 0)
      .to('[data-hero-photo]', { y: function () { return -window.innerHeight * 0.1; }, ease: 'none' }, 0);

    var revealTargets = gsap.utils.toArray('[data-reveal]');
    gsap.set(revealTargets, { opacity: 0, y: 30 });
    ScrollTrigger.batch(revealTargets, {
      start: 'top 88%',
      once: true,
      onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', overwrite: true }); }
    });

    gsap.fromTo('.footer-word', { xPercent: 12 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  });

  /* Desktop: pin the looks and scroll them sideways */
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1024px)', function () {
    var section = document.querySelector('.looks');
    if (!section || !rail) return;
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
    return function () { section.classList.remove('is-pinned'); };
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
