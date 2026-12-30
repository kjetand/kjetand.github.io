/* Search and sorting on the Artists page. Without JavaScript the page is a plain list by last name. */
(function () {
  var form = document.getElementById('artist-find'), list = document.getElementById('artist-list');
  if (!form || !list) return;
  var search = document.getElementById('artist-search'), sort = document.getElementById('artist-sort');
  var count = document.getElementById('artist-count'), none = document.getElementById('artist-none');
  var byName = Array.prototype.slice.call(list.querySelectorAll('.tl-banner'));
  var plain = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };

  function update() {
    var words = plain(search.value).split(/\s+/).filter(Boolean), shown = 0;
    byName.forEach(function (a) {
      var text = plain(a.dataset.find);
      a.hidden = !words.every(function (w) { return text.indexOf(w) > -1; });
      if (!a.hidden) shown++;
    });
    count.textContent = shown + (shown === 1 ? ' timeline' : ' timelines');
    none.hidden = shown > 0;
  }
  function order() {
    var items = byName.slice();
    if (sort.value === 'year') items.sort(function (a, b) { return a.dataset.year - b.dataset.year; });
    items.forEach(function (a) { list.append(a); });
  }
  form.hidden = false;
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  search.addEventListener('input', update);
  sort.addEventListener('change', order);
  order(); update();   // the browser may have kept the last choice
})();
