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

  var mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .fromTo('[data-hero-photo] img', { scale: 1.08 }, { scale: 1, duration: 1.8, ease: 'power2.out' })
      .fromTo('[data-hero]', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.2);

    gsap.to('[data-hero-photo] img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    var revealTargets = gsap.utils.toArray('[data-reveal]');
    gsap.set(revealTargets, { opacity: 0, y: 24 });
    ScrollTrigger.batch(revealTargets, {
      start: 'top 90%',
      once: true,
      onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', overwrite: true }); }
    });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
