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
    // Info and program use the big-box layout (see retro.css: data-big)
    if (page === 'faq' || page === 'program') root.dataset.big = ''; else delete root.dataset.big;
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
  // Each row is one bar cut by "/" slants: the first button has a straight left side,
  // the last a straight right side, and the ones in between are slanted both sides.
  const NS = 'http://www.w3.org/2000/svg';
  for (const a of document.querySelectorAll('.menu a')) {
    const label = document.createElement('span');
    label.textContent = a.textContent; a.textContent = '';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.appendChild(document.createElementNS(NS, 'polygon'));
    a.append(svg, label);
  }
  function drawButtons() {
    // Group the buttons by the line they're actually on (the FAQ page puts all of them on one).
    const lines = new Map();
    for (const a of document.querySelectorAll('.menu a')) {
      const top = Math.round(a.getBoundingClientRect().top);
      if (!lines.has(top)) lines.set(top, []);
      lines.get(top).push(a);
    }
    for (const items of lines.values()) {
      items.forEach((a, i) => {
        const w = a.offsetWidth, h = a.offsetHeight;
        if (!w || !h) return;
        const cs = getComputedStyle(a.closest('.menu'));
        const k = parseFloat(cs.getPropertyValue('--slant')) || h * 0.39;
        const first = i === 0, last = i === items.length - 1;
        const pts = [
          [first ? 0 : k, 0],          // top left
          [w, 0],                      // top right
          [last ? w : w - k, h],       // bottom right
          [0, h],                      // bottom left
        ];
        const svg = a.querySelector('svg');
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        svg.querySelector('polygon').setAttribute('points', pts.map(p => p.join(',')).join(' '));
      });
    }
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
