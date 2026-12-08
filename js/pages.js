'use strict';
(() => {
  const $ = id => document.getElementById(id);

  /* mobile menu (same behaviour as the landing page) */
  const btn = document.querySelector('.menu-toggle'), nav = $('navigation');
  if (btn && nav) {
    const setMenu = open => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('open', open);
    };
    btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  /* YouTube: plays inline when clicked (used on case-studies/contact if you add a .yt link) */
  document.querySelectorAll('.yt').forEach(a => a.addEventListener('click', e => {
    const id = (a.dataset.yt || '').trim();
    if (!id) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.allowFullscreen = true;
    f.title = a.getAttribute('aria-label') || 'YouTube video';
    a.replaceChildren(f);
    a.removeAttribute('href');
  }));

  /* footer year */
  const y = $('year');
  if (y) y.textContent = String(new Date().getFullYear());
})();