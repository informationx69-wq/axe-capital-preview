/* AXE Capital — общий скрипт сайта. Без библиотек. */
(function () {
  'use strict';
  var d = document, html = d.documentElement, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA = d.body.getAttribute('data-wa') || '77014950779';
  var waUrl = function (t) { return 'https://wa.me/' + WA + (t ? '?text=' + encodeURIComponent(t) : ''); };

  /* все обработчики прокрутки — не чаще одного раза за кадр (без подлагов) */
  var scrollFns = [], ticking = false;
  var onScrollFrame = function (fn) { scrollFns.push(fn); fn(); };
  addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; for (var i = 0; i < scrollFns.length; i++) scrollFns[i](); });
  }, { passive: true });

  /* шапка: на главной прозрачная над видео, после прокрутки белая */
  var hdr = $('.hdr'), isHomePg = d.body.classList.contains('home'), solid = null;
  onScrollFrame(function () { var s = window.scrollY > 40 || !isHomePg; if (hdr && s !== solid) { solid = s; hdr.classList.toggle('solid', s); } });

  /* прокрутка — родная браузерная (она уже плавная в Chrome, Edge, Safari, Firefox).
     Свой перехват колеса убран 10.12.2026: на тачпадах и Mac давал подёргивания. */

  /* мобильное меню */
  var nav = $('.nav'), bu = $('.burger');
  var setNav = function (o) {
    if (!nav || !bu) return;
    nav.classList.toggle('open', o); bu.setAttribute('aria-expanded', o ? 'true' : 'false');
    html.classList.toggle('lock', o); if (hdr) hdr.classList.toggle('solid', o || window.scrollY > 40 || !d.body.classList.contains('home'));
  };
  if (bu) bu.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });
  if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); });
  if (window.matchMedia) matchMedia('(min-width:1121px)').addEventListener('change', function (e) { if (e.matches) setNav(false); });

  /* WhatsApp: все ссылки ведут на один номер; текст берём из data-text */
  $$('a.js-wa').forEach(function (a) { a.href = waUrl(a.getAttribute('data-text') || ''); a.target = '_blank'; a.rel = 'noopener'; });

  /* форма заявки → готовое сообщение в WhatsApp */
  var form = $('#lead');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (n) { var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; };
    if (!v('name') || !v('phone')) { (form.elements.name.value ? form.elements.phone : form.elements.name).focus(); return; }
    var t = (form.getAttribute('data-hello') || 'Здравствуйте! Заявка с сайта AXE Capital') +
      '\n' + (form.getAttribute('data-l-name') || 'Имя') + ': ' + v('name') +
      '\n' + (form.getAttribute('data-l-phone') || 'Телефон') + ': ' + v('phone') +
      '\n' + (form.getAttribute('data-l-type') || 'Услуга') + ': ' + v('type') +
      (v('msg') ? '\n' + (form.getAttribute('data-l-msg') || 'Об объекте') + ': ' + v('msg') : '');
    var url = waUrl(t), ok = $('.ok', form), a = $('a', ok);
    if (a) a.href = url;
    if (ok) ok.style.display = 'block';
    /* открываем WhatsApp: ссылка-клик внутри действия пользователя работает и на iPhone */
    var tmp = d.createElement('a'); tmp.href = url; tmp.target = '_blank'; tmp.rel = 'noopener';
    d.body.appendChild(tmp); tmp.click(); tmp.remove();
  });

  /* видео первого экрана: один проход, стоп на последнем кадре, надёжный автозапуск */
  var v = $('#hero-video'), hero = $('.hero');
  if (v && hero) {
    /* Видео играет само один раз и замирает на последнем кадре.
       Если браузер не дал запуститься сразу (фоновая вкладка, энергосбережение iPhone) —
       пробуем снова: при загрузке данных, при появлении на экране и при первом касании/прокрутке.
       Нажатие на видео всегда проигрывает его заново. Кнопок поверх видео нет. */
    var pb = $('.hero-play'); if (pb) pb.remove();
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('webkit-playsinline', '');
    var started = false, fin = false, tries = 0;
    var hold = function () { if (fin) return; fin = true; v.pause(); v.classList.add('fin'); };
    var watch = function () { if (v.duration && v.currentTime >= v.duration - 0.12) { hold(); return; } if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(watch); };
    v.addEventListener('play', function () { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(watch); });
    v.addEventListener('timeupdate', function () { if (v.duration && v.currentTime >= v.duration - 0.3) hold(); });
    v.addEventListener('ended', hold);
    v.addEventListener('playing', function () { started = true; v.classList.remove('fin'); });
    var tryPlay = function () {
      if (started || fin) return;
      var q = v.play();
      if (q && q.catch) q.catch(function () { if (++tries < 6) setTimeout(tryPlay, 600 * tries); });
    };
    var replay = function () {
      fin = false; started = false; tries = 0; v.classList.remove('fin');
      try { v.currentTime = 0; } catch (e) {}
      var q = v.play(); if (q && q.catch) q.catch(function () {});
    };
    /* Видео запускается всегда само — в том числе при включённом «Уменьшении движения»
       (по решению владельца: спокойное 8-секундное видео без вспышек).
       Режим энергосбережения iPhone запрещает автозапуск любым сайтам — тогда видео стартует
       от первого касания/прокрутки страницы (touchend и click iOS считает действием пользователя). */
    tryPlay();
    ['loadedmetadata', 'loadeddata', 'canplay'].forEach(function (ev) { v.addEventListener(ev, tryPlay); });
    d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'visible') tryPlay(); });
    addEventListener('pageshow', tryPlay);
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown', 'scroll', 'mousemove'].forEach(function (ev) { addEventListener(ev, tryPlay, { passive: true, capture: true }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) tryPlay(); }).observe(v);
    /* нажатие на видео (или на пустое место первого экрана) — проиграть заново */
    var media = $('.hero-media');
    if (media) media.style.cursor = 'pointer';
    hero.addEventListener('click', function (e) {
      if (e.target.closest('a,button,input,select,textarea')) return;
      if (e.target.closest('.hero-media') || e.target === hero || e.target.closest('.hero-top') || e.target.closest('.hero-bar')) replay();
    });
    $$('source', v).forEach(function (s) { s.addEventListener('error', function () { v.classList.add('fin'); }); });
  }

  /* полный список работ: фильтры по направлению, заказчику и поиск */
  var wl = $('#works-list');
  if (wl) {
    var fd = $('#f-dir'), fc = $('#f-cust'), fq = $('#f-q'), more = $('#works-more'), cnt = $('#works-count'), open = false, LIM = 8;
    var draw = function () {
      var q = (fq && fq.value || '').trim().toLowerCase(), dv = fd ? fd.value : '', cv = fc ? fc.value : '', n = 0, shown = 0;
      $$('li', wl).forEach(function (li) {
        var ok = (!dv || (' ' + li.getAttribute('data-dir') + ' ').indexOf(' ' + dv + ' ') > -1) && (!cv || li.getAttribute('data-cust') === cv) && (!q || li.textContent.toLowerCase().indexOf(q) > -1);
        if (ok) n++;
        var vis = ok && (open || q || dv || cv || n <= LIM); li.hidden = !vis; if (vis) shown++;
      });
      if (cnt) cnt.textContent = cnt.getAttribute('data-tpl').replace('{n}', n);
      if (more) { more.parentNode.hidden = shown >= n; more.textContent = more.getAttribute('data-tpl').replace('{n}', n); }
    };
    [fd, fc].forEach(function (el) { if (el) el.addEventListener('change', draw); });
    if (fq) fq.addEventListener('input', draw);
    if (more) more.addEventListener('click', function () { open = true; draw(); });
    /* переход по ссылке направления: #works?dir=ind не поддерживается хостингом — используем data-атрибуты */
    $$('[data-filter-dir]').forEach(function (a) { a.addEventListener('click', function () { if (fd) { fd.value = a.getAttribute('data-filter-dir'); open = true; draw(); } }); });
    draw();
  }

  /* страница «Проекты»: фильтр по направлению (кнопки + якорь в адресе) */
  var chips = $('.chips[data-for]');
  if (chips) {
    var cards = $$('.pcard');
    var set = function (k) {
      $$('button', chips).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); });
      cards.forEach(function (c) { c.hidden = !!k && (' ' + c.getAttribute('data-dir') + ' ').indexOf(' ' + k + ' ') < 0; });
    };
    chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var k = b.getAttribute('data-k'); set(k); try { history.replaceState(null, '', k ? '#' + k : location.pathname); } catch (er) {} });
    var h = (location.hash || '').slice(1); set($('button[data-k="' + h + '"]', chips) ? h : '');
  }

  /* техника: показать весь список */
  var fb = $('#fleet-more'), fg = $('.fgroups');
  if (fb && fg) fb.addEventListener('click', function () { var o = fg.classList.toggle('open'); fb.textContent = fb.getAttribute(o ? 'data-less' : 'data-more'); });

  /* просмотр фото (галерея проекта, документы) */
  // «Назад к проектам»: если пришли с нашего сайта — вернуться туда же (с той же прокруткой), иначе — на список проектов
  $$('.js-back').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var ref = document.referrer;
      if (ref && ref.indexOf(location.origin) === 0 && ref !== location.href && history.length > 1 && !/\/projects\/(?!index\.html)[^\/]+\.html/.test(ref)) { e.preventDefault(); history.back(); }
    });
  });

  var lb = $('#lb');
  if (lb && lb.showModal) {
    var li = $('img', lb), lc = $('.cnt', lb), list = [], idx = 0;
    var show = function (i) { idx = (i + list.length) % list.length; li.src = list[idx].src; li.alt = list[idx].alt; lc.textContent = list.length > 1 ? (idx + 1) + ' / ' + list.length : ''; $('.pv', lb).hidden = $('.nx', lb).hidden = list.length < 2; };
    $$('[data-lb]').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = b.getAttribute('data-lb');
        var seen = {}; list = [];
        $$('[data-lb="' + g + '"]').forEach(function (x) { var s = x.getAttribute('data-src'); if (!seen[s]) { seen[s] = 1; list.push({ src: s, alt: x.getAttribute('data-alt') || '' }); } });
        show(list.findIndex(function (x) { return x.src === b.getAttribute('data-src'); })); lb.showModal();
      });
    });
    $('.x', lb).addEventListener('click', function () { lb.close(); });
    $('.pv', lb).addEventListener('click', function () { show(idx - 1); });
    $('.nx', lb).addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.tagName === 'FIGURE') lb.close(); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1); });
    var x0 = null; li.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    li.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1)); x0 = null; });
  }


  /* ночная карта: анимация «облёта» запускается, когда карта появляется на экране */
  $$('.kz-night').forEach(function (m) {
    if (still || !('IntersectionObserver' in window)) { m.classList.add('play'); return; }
    var svg = $('svg', m);
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { m.classList.add('play'); o.disconnect(); } }, { threshold: 0.25 });
    o.observe(m);
    /* когда карты нет на экране — её бесконечные анимации стоят на паузе (меньше нагрузки при прокрутке) */
    new IntersectionObserver(function (es) {
      var on = es[0].isIntersecting; m.classList.toggle('off', !on);
      if (svg && svg.pauseAnimations) { if (on) svg.unpauseAnimations(); else svg.pauseAnimations(); }
    }, { rootMargin: '100px' }).observe(m);
  });

  /* стрелка «Наверх» (справа, над WhatsApp): появляется после прокрутки */
  (function () {
    var lang = (html.getAttribute('lang') || 'ru').slice(0, 2);
    var tl = lang === 'en' ? 'Back to top' : lang === 'kk' ? 'Жоғарыға' : 'Наверх';
    var t = d.createElement('button');
    t.type = 'button'; t.className = 'top-btn hide'; t.setAttribute('aria-label', tl); t.title = tl;
    t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    t.addEventListener('click', function () {
      var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    });
    d.body.appendChild(t);
    var showTop = function () { t.classList.toggle('hide', window.scrollY < innerHeight * 0.6); };
    onScrollFrame(showTop);
  })();

  /* нижнее меню телефона: подсветка текущего раздела */
  var tabs = $$('.tabbar a[data-sec]');
  if (tabs.length) {
    var mark = function () {
      var y = window.scrollY + innerHeight * 0.4, cur = tabs[0];
      tabs.forEach(function (a) { var el = d.getElementById(a.getAttribute('data-sec')); if (el && el.getBoundingClientRect().top + window.scrollY <= y) cur = a; });
      tabs.forEach(function (a) { a.toggleAttribute('aria-current', a === cur); });
    };
    onScrollFrame(mark);
  }
})();
