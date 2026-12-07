// Tooltips for the ESM pages: one floating bubble that explains the .tip ("i") next to a setting. It opens on
// hover, on keyboard focus and on tap, stays inside the window, and flips below when there is no room above.
export function installTooltips() {
  const pop = document.createElement('div');
  pop.className = 'tooltip-pop';
  pop.setAttribute('role', 'tooltip');
  pop.setAttribute('aria-hidden', 'true');
  document.body.append(pop);
  let current = null;

  function place() {
    if (!current) return;
    const r = current.getBoundingClientRect();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 12), window.innerWidth - w - 12);
    const below = r.top - h - 10 < 8;
    pop.dataset.side = below ? 'below' : 'above';
    pop.style.left = `${left}px`;
    pop.style.top = `${below ? r.bottom + 10 : r.top - h - 10}px`;
    pop.style.setProperty('--arrow-x', `${r.left + r.width / 2 - left}px`);
  }
  function show(tip) {
    if (current === tip) return;
    current = tip;
    pop.textContent = tip.dataset.tip;
    pop.classList.remove('on');
    place();
    requestAnimationFrame(() => pop.classList.add('on'));
  }
  function hide() {
    current = null;
    pop.classList.remove('on');
  }

  const tipOf = (e) => e.target.closest?.('.tip');
  document.addEventListener('mouseover', (e) => { const t = tipOf(e); if (t) show(t); });
  document.addEventListener('mouseout', (e) => { if (tipOf(e) && !tipOf(e).contains(e.relatedTarget)) hide(); });
  document.addEventListener('focusin', (e) => { const t = tipOf(e); if (t) show(t); });
  document.addEventListener('focusout', (e) => { if (tipOf(e)) hide(); });
  // Taps: the tip itself swallows the click (so its label isn't toggled), so listen while capturing.
  document.addEventListener('click', (e) => { const t = tipOf(e); if (t) { if (current === t) hide(); else show(t); } else hide(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', place, { passive: true });
  window.addEventListener('resize', place);
}

// Cards and the hero rise in on the first load only, not each time the form redraws after a save.
export function introOnce() {
  document.body.classList.add('intro');
  setTimeout(() => document.body.classList.remove('intro'), 1600);
}
