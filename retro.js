// Secular Solstice 2026, light design: page script.
// - Home / Program / Info / Volunteer (address ends in #program, #info or #volunteer;
//   #volunteer is no longer in the menu but still works as a link)
// - Accessibility mode on/off, remembered on this device
// - Draws each menu button's slanted outline
// - Enlarges the diagrams on narrower windows

(function () {
  const root = document.documentElement;

  // ---------- Home / Program / FAQ ----------
  function setPage() {
    // #info is the info page (#faq still works for old links)
    const page = { '#program': 'program', '#faq': 'faq', '#info': 'faq', '#volunteer': 'volunteer' }[location.hash] || 'home';
    root.dataset.page = page;
    // The info page uses the big-box layout (see retro.css: data-big)
    if (page === 'faq') root.dataset.big = ''; else delete root.dataset.big;
    for (const a of document.querySelectorAll('.menu a[data-page]')) {
      if (a.dataset.page === page) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  }
  setPage();
  addEventListener('hashchange', () => { setPage(); drawButtons(); });

  // ---------- Accessibility mode ----------
  const toggle = document.querySelector('.a11y-toggle');
  function setA11y(on) {
    if (on) root.dataset.a11y = ''; else delete root.dataset.a11y;
    toggle.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem('a11y', on ? '1' : '0'); } catch (e) {}
    drawButtons();
  }
  let saved = false;
  try { saved = localStorage.getItem('a11y') === '1'; } catch (e) {}
  toggle.addEventListener('click', () => setA11y(!root.hasAttribute('data-a11y')));

  // ---------- Menu button outlines ----------
  // The rows are cut by "/" slants that run on in straight lines from row to row. So the left-hand
  // buttons get narrower going down and the right-hand ones wider, and the words are ordered to
  // suit. The lettering is made as big as fits, up to --max-font (sizes are set in retro.css).
  const ORDER = {
    three: [['home', 'tickets', 'solstice', 'location'],
            ['donate', 'program', 'playlist', 'livestream'],
            ['info', 'partiful', 'lesswrong', 'afterparty']],
    two: [['home', 'tickets', 'program', 'solstice', 'location', 'livestream'],      // info page, not phones
          ['info', 'donate', 'partiful', 'playlist', 'lesswrong', 'afterparty']],
  };
  const menu = document.querySelector('.menu');
  const buttons = {};
  const NS = 'http://www.w3.org/2000/svg';
  for (const a of document.querySelectorAll('.menu a')) {
    const label = document.createElement('span');
    label.textContent = a.textContent.trim(); a.textContent = '';
    buttons[label.textContent] = a;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.appendChild(document.createElementNS(NS, 'polygon'));
    a.append(svg, label);
  }
  // One of the menu's CSS lengths, in pixels
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden';
  function length(name) {
    probe.style.width = `var(${name})`;
    return probe.getBoundingClientRect().width;
  }
  let shown = null;
  function drawButtons() {
    const rows = ORDER[getComputedStyle(menu).getPropertyValue('--rows').trim() === '2' ? 'two' : 'three'];
    // Keep the page's own order the same as what's seen, for the Tab key and screen readers
    if (rows !== shown) {
      const focused = document.activeElement;
      for (const a of rows.flat()) menu.append(buttons[a]);
      for (const r of menu.querySelectorAll('.row')) r.remove();
      if (menu.contains(focused)) focused.focus({ preventScroll: true });
      shown = rows;
    }
    menu.style.display = 'block';
    menu.append(probe);
    const W = menu.getBoundingClientRect().width, H = length('--btn-h'), S = length('--slant');
    const gap = length('--gap'), rowGap = length('--row-gap'), pad = length('--pad'), maxFont = length('--max-font');
    probe.remove();
    if (!W || !H) return;
    const shift = S * (H + rowGap) / H;          // how far left the lines move with each row down
    const n = rows[0].length, last = n - 1;

    // Word widths, per pixel of font size
    const all = rows.flat().map(w => buttons[w]);
    for (const a of all) a.style.cssText = 'position:absolute;padding:0;font-size:100px';
    const wide = rows.map(r => r.map(w => buttons[w].querySelector('span').getBoundingClientRect().width / 100));

    // Column widths (at mid-height of the top row) needed for a font size
    const columns = f => {
      const side = pad + S / 2 * Math.min(1, 0.75 * f / H);      // room beside a slanted edge
      return rows[0].map((_, i) => Math.max(...wide.map((r, k) =>
        r[i] * f + side + (i === 0 || i === last ? pad : side)
        + (i === 0 ? k * shift : i === last ? -k * shift : 0))));
    };
    const spare = f => W - last * gap - columns(f).reduce((a, b) => a + b);
    let font = maxFont;
    if (spare(font) < 0) {
      let lo = 0;
      for (let i = 0; i < 30; i++) { const mid = (lo + font) / 2; if (spare(mid) >= 0) lo = mid; else font = mid; }
      font = lo;
    }
    const cols = columns(font), extra = spare(font) / n;

    rows.forEach((r, k) => {
      let x = 0;                                 // left edge of the column, at mid-height of the top row
      r.forEach((w, i) => {
        const L = i ? x - k * shift : 0;
        x += cols[i] + extra;
        const R = i < last ? x - k * shift : W;
        x += gap;
        const sl = i ? S / 2 : 0, sr = i < last ? S / 2 : 0;
        const x0 = L - sl, w0 = R + sr - x0;
        const a = buttons[w], label = a.querySelector('span'), svg = a.querySelector('svg');
        a.style.cssText = `position:absolute;display:block;padding:0;left:${x0}px;top:${k * (H + rowGap)}px;`
          + `width:${w0}px;height:${H}px;font-size:${font}px;line-height:${H}px`;
        label.style.cssText = `position:absolute;left:${(L + R) / 2 - x0}px;transform:translateX(-50%)`;
        svg.setAttribute('viewBox', `0 0 ${w0} ${H}`);
        svg.querySelector('polygon').setAttribute('points',
          [[2 * sl, 0], [w0, 0], [w0 - 2 * sr, H], [0, H]].map(p => p.join(',')).join(' '));
      });
    });
  }
  // ---------- Bigger diagrams on narrower windows ----------
  // When the window is taller than the design needs, enlarge the telescope until it reaches
  // 95% of the way down the screen, and the shuttle until it reaches 5% from the top.
  // (Phones use their own stacked layout, so they're left alone.)
  const portrait = matchMedia('(max-aspect-ratio: 3/4)');
  function sizeDrawings() {
    const H = innerHeight, W = innerWidth;
    let ts = 1, ss = 1;
    if (!portrait.matches) {
      const u = Math.min(W / 2000, H / 1055), y0 = (H - 1055 * u) / 2;
      ts = Math.max(1, (0.95 * H - y0 - 189.94 * u) / (934 * u));
      ss = Math.max(1, (y0 + 492 * u - 0.05 * H) / (564 * u));
    }
    root.style.setProperty('--ts', ts.toFixed(4));
    root.style.setProperty('--ss', ss.toFixed(4));
  }
  sizeDrawings();
  addEventListener('resize', sizeDrawings);

  setA11y(saved);
  addEventListener('resize', drawButtons);
  addEventListener('load', drawButtons);
  if (document.fonts) document.fonts.ready.then(drawButtons);
})();
