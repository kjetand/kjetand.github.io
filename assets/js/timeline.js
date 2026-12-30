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

  // Overview on wide screens; on phones start where most of the records are.
  let from = MIN, to = MAX;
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
        if (whole) { el.className = 'is-year'; if (scale > 36 || Math.round(t - MIN) % 2 === 0) el.textContent = Math.round(t); }
        else if (step < 1) el.textContent = MONTHS[Math.round((t % 1) * 12)];
        if (x(t) > width - 20) el.classList.add('is-last');
        ticks.append(el);
      }
    }

    // Lanes are worked out for all items at this zoom level, so nothing jumps while panning.
    rows.forEach(({ ul, type, items }) => {
      let used = 1;
      const lanes = [], gap = type === 'guest' ? 3 : 10;
      const size = items.length ? items[0].btn.offsetHeight : 0;
      let last = -Infinity;
      items.forEach(it => {
        const w = it.btn.offsetWidth, pos = (it.at - MIN) * scale;
        let left = type === 'records' || type === 'guest' ? pos - w / 2 : pos - 2;
        left = Math.max(0, Math.min(left, full - w));
        let lane = 0;
        if (type === 'guest') { left = Math.max(left, last + gap); last = left + w; }
        else {
          while (lanes[lane] !== undefined && lanes[lane] > left - gap) lane++;
          lanes[lane] = left + w;
        }
        const top = 16 + lane * (size + (type === 'records' ? 18 : 12));
        it.btn.style.transform = `translate(${left - shift}px, ${top}px)`;
        it.pin.style.transform = `translateX(${pos - shift}px)`;
        it.pin.style.height = top + 'px';
        const out = left - shift + w < 0 || left - shift > width;
        it.li.classList.toggle('is-out', out);
        if (!out) used = Math.max(used, lane + 1);
      });
      const tall = n => 16 + n * (size + (type === 'records' ? 18 : 12));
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
  root.querySelectorAll('.tl__track > i').forEach(i => {
    i.style.left = (i.dataset.from - MIN) / (MAX - MIN) * 100 + '%';
    i.style.width = (i.dataset.to - i.dataset.from) / (MAX - MIN) * 100 + '%';
  });
  $('tl-years').classList.toggle('is-long', MAX - MIN > 9);   // phones then show every second year
  for (let y = MIN; y <= MAX; y++) {
    const s = document.createElement('span');
    s.textContent = y; s.style.left = (y - MIN) / (MAX - MIN) * 100 + '%';
    $('tl-years').append(s);
  }

  new ResizeObserver(() => { layout(); place(); }).observe(stage);
  if (document.fonts) document.fonts.ready.then(layout);
  layout();
})();
