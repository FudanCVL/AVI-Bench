'use strict';

(() => {
  const panel = $('#page-sidebar');
  const toggle = $('#side-rail-toggle');
  const backdrop = $('#side-rail-backdrop');
  const desktop = matchMedia('(min-width: 1680px)');
  const links = [...panel.querySelectorAll('a')];
  const views = { '#stage-title': 'stages', '#taxonomy-title': 'taxonomy' };
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const tableTitle = $('#model-rankings');
  const chart = $('#avi-index-trend');
  const chartToggle = $('#toggle-progress');

  function setOpen(open) {
    const expanded = !desktop.matches && open;
    toggle.hidden = desktop.matches;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Close page contents' : 'Open page contents');
    backdrop.hidden = !expanded;
    panel.inert = !desktop.matches && !expanded;
    panel.setAttribute('aria-hidden', String(panel.inert));
    panel.classList.toggle('is-open', expanded);
    document.body.classList.toggle('side-rail-open', expanded);
    for (const el of $$('body > header, body > main, body > footer')) el.inert = expanded;
    if (expanded) links[0].focus({preventScroll:true});
  }

  function dismiss() {
    setOpen(false);
    toggle.focus({preventScroll:true});
  }
  toggle.onclick = () => setOpen(backdrop.hidden);
  backdrop.onclick = dismiss;
  backdrop.tabIndex = -1;
  document.addEventListener('keydown', e => {
    if (backdrop.hidden) return;
    if (e.key === 'Escape') dismiss();
    if (e.key === 'Tab') {
      const items = [...links,toggle];
      const index = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(index+(e.shiftKey?-1:1)+items.length)%items.length].focus();
    }
  });
  desktop.addEventListener('change', () => {
    const focused = panel.contains(document.activeElement) || document.activeElement === toggle;
    setOpen(false);
    if (focused) (desktop.matches?links[0]:toggle).focus({preventScroll:true});
  });

  // Both legacy score anchors now point into the same switchable table.
  function jump(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    if (target === chart && chart.hidden) chartToggle.click();
    if (views[hash]) target.click();
    else target.tabIndex = -1;
    target.focus({preventScroll:true});
    (views[hash] ? tableTitle : target).scrollIntoView({block:'start'});
  }
  for (const link of links) {
    link.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      setOpen(false);
      if (location.hash !== link.hash) history.pushState(null,'',link.hash);
      jump(link.hash);
    };
  }
  window.addEventListener('hashchange', () => {
    if (views[location.hash] || (location.hash === '#avi-index-trend' && chart.hidden)) jump(location.hash);
  });

  function highlight() {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 3;
    const current = atEnd ? sections.at(-1) :
      sections.filter(section => !section.hidden && section.getBoundingClientRect().top <= 114).at(-1);
    const hash = current ? '#' + current.id : '';
    for (const link of links) {
      if (hash === link.hash) {
        if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current','location');
      } else link.removeAttribute('aria-current');
    }
  }
  document.addEventListener('metricchange', () => {
    if (views[location.hash] && views[location.hash] !== mode)
      history.replaceState(history.state,'','#'+$('.table-title [data-mode][aria-pressed=true]').id);
    highlight();
  });
  chartToggle.addEventListener('click', highlight);
  window.addEventListener('scroll',highlight,{passive:true});
  window.addEventListener('resize',highlight);
  setOpen(false);
  if (views[location.hash]) jump(location.hash);
  highlight();
})();
