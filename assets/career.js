'use strict';
(() => {
  const rail = document.getElementById('jobs');
  const all = [...rail.children]; let cards=all;
  const prev = document.getElementById('prev-job');
  const next = document.getElementById('next-job');
  const count = document.getElementById('job-count');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const perPage = () => Math.min(cards.length,Number(getComputedStyle(rail).getPropertyValue('--per')));
  const step = () => cards.length<2 ? rail.clientWidth : cards[1].offsetLeft - cards[0].offsetLeft;
  const limit = () => cards.length - perPage();
  let active = 0;
  let destination = null;

  function display(index) {
    active = Math.min(limit(), Math.max(0, index));
    prev.disabled = active === 0;
    next.disabled = active === limit();
    const range = perPage() === 1 ? String(active + 1) : (active + 1) + '–' + (active + perPage());
    const value = range + ' из ' + cards.length;
    if (count.textContent !== value) count.textContent = value;
  }
  function go(index, instant = false) {
    display(index);
    destination = active;
    const left = Math.min(cards[active].offsetLeft, rail.scrollWidth - rail.clientWidth);
    rail.scrollTo({left, behavior: instant || reduced.matches ? 'instant' : 'smooth'});
    if (Math.abs(rail.scrollLeft - left) < 1) destination = null;
  }
  function sync() {
    const index = Math.round(rail.scrollLeft / step());
    if (destination === index) destination = null;
    if (destination === null) display(index);
  }
  prev.addEventListener('click', () => go(active - 1));
  next.addEventListener('click', () => go(active + 1));
  rail.addEventListener('keydown', e => {
    const keys = {ArrowLeft:active - 1, ArrowRight:active + 1, Home:0, End:limit()};
    if (!(e.key in keys) || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (e.target !== rail) rail.focus({preventScroll:true});
    go(keys[e.key]);
  });
  rail.addEventListener('focusin', e => {
    const index = cards.indexOf(e.target.closest('.job'));
    if (index >= 0 && (index < active || index >= active + perPage())) go(index, true);
  });
  for (const event of ['pointerdown','wheel','touchstart']) {
    rail.addEventListener(event, () => {destination = null;}, {passive:true});
  }
  rail.addEventListener('scroll',sync,{passive:true});
  rail.addEventListener('scrollend',() => {destination = null;sync();});
  new ResizeObserver(() => go(active,true)).observe(rail);
  const years=document.querySelectorAll('.years button');
  for(const button of years) {
    button.addEventListener('click',()=>{
      const year=button.dataset.year;
      for(const other of years)other.setAttribute('aria-pressed',String(other===button));
      for(const card of all)card.hidden=!!year&&!card.dataset.years.split(' ').includes(year);
      cards=all.filter(card=>!card.hidden);
      go(0,true);
    });
  }
  display(0);
})();
