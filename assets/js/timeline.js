(function () {
  const root = document.getElementById('tl');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const MIN = +root.dataset.from, MAX = +root.dataset.to, SHORTEST = 0.7;   // years
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const stage = $('tl-stage'), jump = $('tl-jump');
  root.classList.add('is-live');

  // "1961-07-16" -> 1961.54
  function toYears(d) {
    const [y, m, day] = String(d).split('-').map(Number);
    return y + (m ? (m - 1) / 12 + (day ? (day - 1) / 365 : 1 / 24) : 0);
  }
  function pretty(d) {
    const [y, m, day] = String(d).split('-').map(Number);
    return [day, m && MONTHS[m - 1], y].filter(Boolean).join(' ');
  }

  const rows = [...root.querySelectorAll('ul[data-row]')].map(ul => ({
    ul, type: ul.dataset.row,
    items: [...ul.children].map(li => {
      const time = li.querySelector('time');
      time.textContent = time.dataset.label || pretty(li.dataset.date) + (li.dataset.to ? ' to ' + pretty(li.dataset.to) : '');
      const pin = document.createElement('i');
      pin.className = 'tl__pin';
      li.prepend(pin);
      return { li, pin, btn: li.querySelector('button'), at: toYears(li.dataset.date) };
    }).sort((a, b) => a.at - b.at)
  }));

  // Wide screens start with everything, or with the years in data-start; phones where most of the records are.
  let [from, to] = root.dataset.start ? root.dataset.start.split(',').map(Number) : [MIN, MAX];
  if (window.innerWidth < 760) [from, to] = root.dataset.phone ? root.dataset.phone.split(',').map(Number) : [MIN + 2.1, MIN + 3.4];

  let settle;
  function layout() {
    clearTimeout(settle);
    const shrink = [];
    const width = stage.clientWidth, scale = width / (to - from), full = (MAX - MIN) * scale, shift = (from - MIN) * scale;
    const x = t => (t - from) * scale;

    stage.querySelectorAll('.tl__era').forEach(e => {
      const a = Math.max(0, x(+e.dataset.from)), b = Math.min(width, x(+e.dataset.to));
      e.style.left = a + 'px'; e.style.width = Math.max(0, b - a) + 'px';
      e.firstChild.style.visibility = b - a > e.firstChild.scrollWidth + 12 ? '' : 'hidden';
    });

    const step = scale < 260 ? 1 : 0.25, ticks = $('tl-ticks');
    ticks.replaceChildren();
    ticks.classList.toggle('is-tight', scale < 75);   // little room per year: smaller years
    for (let t = Math.ceil(from / 0.25) * 0.25; t <= to + 1e-6; t += 0.25) {
      const el = document.createElement('i'), whole = Math.abs(t - Math.round(t)) < 1e-6;
      if (whole || (t * 2) % 1 === 0 || step < 1) {
        el.style.left = x(t) + 'px';
        if (whole) { el.className = 'is-year'; if (Math.round(t - MIN) % (scale > 56 ? 1 : scale > 24 ? 2 : 5) === 0) el.textContent = Math.round(t); }
        else if (step < 1) el.textContent = MONTHS[Math.round((t % 1) * 12)];
        if (x(t) > width - 20) el.classList.add('is-last');
        ticks.append(el);
      }
    }

    // Lanes are worked out for all items at this zoom level, so nothing jumps while panning.
    rows.forEach(({ ul, type, items }) => {
      if (ul.hidden) return;                          // collapsed
      let used = 1;
      const lanes = [], gap = 10, cards = type !== 'milestones', space = cards ? 18 : 12;
      const size = items.length ? items[0].btn.offsetHeight : 0;
      items.forEach(it => {
        const w = it.btn.offsetWidth, pos = (it.at - MIN) * scale;
        let left = cards ? pos - w / 2 : pos - 2;
        left = Math.max(0, Math.min(left, full - w));
        let lane = 0;
        while (lanes[lane] !== undefined && lanes[lane] > left - gap) lane++;
        lanes[lane] = left + w;
        const top = 16 + lane * (size + space);
        it.btn.style.transform = `translate(${left - shift}px, ${top}px)`;
        it.pin.style.transform = `translateX(${pos - shift}px)`;
        it.pin.style.height = top + 'px';
        const out = (cards ? left - shift + w < 0 : left - shift < -4) || left - shift > width;   // milestones go before their text is cut in half
        it.li.classList.toggle('is-out', out);
        if (!out) used = Math.max(used, lane + 1);
      });
      const tall = n => 16 + n * (size + space);
      if (window.innerWidth >= 760) { ul.style.height = tall(Math.max(1, lanes.length)) + 'px'; return; }
      // Phones: only as tall as what is showing. Grow at once, shrink when the movement has stopped.
      ul.style.height = Math.max(parseFloat(ul.style.height) || 0, tall(used)) + 'px';
      shrink.push(() => { ul.style.height = tall(used) + 'px'; });
    });
    settle = setTimeout(() => shrink.forEach(f => f()), 300);

    const pct = t => (t - MIN) / (MAX - MIN) * 100 + '%';
    $('tl-window').style.left = pct(from);
    $('tl-window').style.width = (to - from) / (MAX - MIN) * 100 + '%';
    $('tl-in').disabled = to - from <= SHORTEST + 1e-6;
    $('tl-out').disabled = to - from >= MAX - MIN - 1e-6;
    const known = [...jump.options].find(o => o.value && Math.abs(+o.value.split(',')[0] - from) < 1e-6 && Math.abs(+o.value.split(',')[1] - to) < 1e-6);
    jump.value = known ? known.value : '';
  }

  function view(a, b) {
    const span = Math.min(MAX - MIN, Math.max(SHORTEST, b - a));
    from = Math.max(MIN, Math.min(a, MAX - span));
    to = from + span;
    closePop();
    layout();
  }
  const zoom = f => { const mid = (from + to) / 2, half = (to - from) / 2 * f; view(mid - half, mid + half); };
  $('tl-in').addEventListener('click', () => zoom(0.6));
  $('tl-out').addEventListener('click', () => zoom(1 / 0.6));
  jump.addEventListener('change', () => view(...jump.value.split(',').map(Number)));

  // ---- Details: a popup next to the item (a sheet at the bottom on phones) ----
  const pop = $('tl-pop'), body = $('tl-pop-body');
  let current = null;
  function place() {
    if (!current) return;
    pop.style.left = pop.style.top = '';
    if (window.innerWidth < 760) return;               // CSS puts it at the bottom
    const box = root.getBoundingClientRect(), b = current.btn.getBoundingClientRect();
    const w = pop.offsetWidth, h = pop.offsetHeight, gap = 14, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    // beside the item if there is room, otherwise under or over it; always inside the window
    let x = b.right + gap, y = b.top + b.height / 2 - h / 2;
    if (x + w > vw - 10) x = b.left - gap - w;
    if (x < 10) { x = b.left + b.width / 2 - w / 2; y = b.bottom + gap + h < vh ? b.bottom + gap : b.top - gap - h; }
    x = Math.max(10, Math.min(x, vw - w - 10));
    y = Math.max(10, Math.min(y, vh - h - 10));
    pop.style.left = x - box.left + 'px';
    pop.style.top = y - box.top + 'px';
  }
  function closePop(refocus) {
    if (!current) return;
    current.li.classList.remove('is-active');
    current.btn.removeAttribute('aria-expanded');
    if (refocus) current.btn.focus({ preventScroll: true });
    current = null;
    pop.hidden = true;
  }
  function select(it) {
    if (current === it) return closePop();
    closePop();
    current = it;
    it.li.classList.add('is-active');
    it.btn.setAttribute('aria-expanded', 'true');
    body.replaceChildren(...it.li.querySelector('.tl__info').cloneNode(true).childNodes);
    body.querySelector('h3').id = 'tl-pop-title';
    pop.hidden = false;
    place();
    pop.focus({ preventScroll: true });
  }
  $('tl-close').addEventListener('click', () => closePop(true));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(true); });
  document.addEventListener('click', e => { if (current && !dragged && !pop.contains(e.target) && !e.target.closest('.tl__item')) closePop(); });
  const all = rows.flatMap(r => r.items);
  all.forEach(it => {
    it.btn.addEventListener('click', () => { if (!dragged) select(it); });
    it.btn.addEventListener('focus', () => {          // tabbing to something outside the view brings it in
      if (it.at < from || it.at > to) view(it.at - (to - from) / 2, it.at + (to - from) / 2);
    });
  });

  // ---- Collapse a category; the choice is remembered on all timelines ----
  let closed = [];
  try { closed = JSON.parse(localStorage.getItem('tl-closed')) || []; } catch (e) { /* private window */ }
  rows.forEach(({ ul, type, items }) => {
    const h2 = ul.previousElementSibling, b = document.createElement('button'), n = document.createElement('small');
    b.type = 'button';
    b.className = 'tl__toggle';
    n.textContent = items.length;
    ul.id = 'tl-row-' + type;
    b.setAttribute('aria-controls', ul.id);
    b.append(...h2.childNodes, ' ', n);
    h2.append(b);
    const show = open => {
      ul.hidden = !open;
      ul.parentElement.classList.toggle('is-closed', !open);
      b.setAttribute('aria-expanded', open);
    };
    show(!closed.includes(type));
    b.addEventListener('click', () => {
      closePop();
      show(ul.hidden);
      closed = closed.filter(t => t !== type).concat(ul.hidden ? type : []);
      try { localStorage.setItem('tl-closed', JSON.stringify(closed)); } catch (e) { /* private window */ }
      layout();
    });
  });

  // ---- Drag the chart sideways, or the window in the strip above ----
  let dragged = false;
  function drag(el, move) {
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      dragged = false;
      const x0 = e.clientX, a = from, b = to, edge = e.target.dataset && e.target.dataset.edge;
      const onMove = ev => {
        if (Math.abs(ev.clientX - x0) > 4) dragged = true;
        if (dragged) move(ev.clientX - x0, a, b, edge);
      };
      const end = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    });
  }
  drag($('tl-chart'), (dx, a, b) => { const d = -dx / stage.clientWidth * (b - a); view(a + d, b + d); });
  drag($('tl-window'), (dx, a, b, edge) => {
    const d = dx / root.querySelector('.tl__track').clientWidth * (MAX - MIN);
    if (edge === 'from') view(Math.min(Math.max(MIN, a + d), b - SHORTEST), b);
    else if (edge === 'to') view(a, Math.max(Math.min(MAX, b + d), a + SHORTEST));
    else view(a + d, b + d);
  });

  // ---- Strip ----
  // A mark for every album: tall for the musician's own, short for those with others.
  const marks = document.createElement('div');
  marks.className = 'tl__marks';
  ['guest', 'records'].forEach(type => rows.filter(r => r.type === type).forEach(r => r.items.forEach(it => {
    const m = document.createElement('u');
    if (type === 'guest') m.className = 'is-guest';
    m.style.left = (it.at - MIN) / (MAX - MIN) * 100 + '%';
    marks.append(m);
  })));
  $('tl-window').before(marks);
  root.querySelectorAll('.tl__track > i').forEach(i => {
    i.style.left = (i.dataset.from - MIN) / (MAX - MIN) * 100 + '%';
    i.style.width = (i.dataset.to - i.dataset.from) / (MAX - MIN) * 100 + '%';
  });
  $('tl-years').classList.toggle('is-long', MAX - MIN > 9 && MAX - MIN < 18 || MAX - MIN > 50);   // phones then show every second label
  for (let y = MIN; y <= MAX; y += MAX - MIN >= 18 ? 5 : 1) {   // long careers: every fifth year
    const s = document.createElement('span');
    s.textContent = y; s.style.left = (y - MIN) / (MAX - MIN) * 100 + '%';
    $('tl-years').append(s);
  }

  new ResizeObserver(() => { layout(); place(); }).observe(stage);
  if (document.fonts) document.fonts.ready.then(layout);
  layout();
})();
