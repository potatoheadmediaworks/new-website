'use strict';
(() => {
  const { REELS: reels, SERVICES: serviceReels } = window.PMWReelData;
  const byNumber = Object.fromEntries(reels.map(reel => [reel.n, reel]));

  Object.entries(serviceReels).forEach(([id, service]) => {
    const thumbs = document.querySelector(`#${id} .thumbs`);
    if (!thumbs) return;
    thumbs.innerHTML = service.reels.map(number => {
      const reel = byNumber[number];
      const video = `assets/placeholder/reel-${reel.file || reel.n}.mp4`;
      const inner = `<video data-src="${video}" muted loop playsinline preload="none"></video>
        <div class="thumb-caption"><div class="thumb-client">${reel.client}</div>${reel.url ? '<div class="thumb-watch">▶ Watch</div>' : ''}</div>`;
      return reel.url
        ? `<a class="thumb" data-i="${reel.n}" href="${reel.url}" target="_blank" rel="noopener" aria-label="Watch ${reel.client}'s reel on Instagram (opens in a new tab)">${inner}</a>`
        : `<div class="thumb" data-i="${reel.n}" role="group" aria-label="${reel.client}'s reel">${inner}</div>`;
    }).join('');
  });

  const videoObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    const video = entry.target;
    if (entry.intersectionRatio < 0.25) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    video.play().catch(() => {});
  }), { threshold: 0.25 });
  document.querySelectorAll('.services .thumb video').forEach(video => {
    video.addEventListener('error', () => video.parentElement.classList.add('no-video'), { once: true });
    video.muted = true;
    videoObserver.observe(video);
  });

  const canHover = matchMedia('(hover: hover)').matches;
  let peekY = 0, lastUserScroll = 0;
  const closePeek = () => document.querySelectorAll('.service.peek').forEach(item => item.classList.remove('peek'));
  const noteUserScroll = () => {
    lastUserScroll = performance.now();
    closePeek();
  };
  addEventListener('wheel', noteUserScroll, { passive: true });
  addEventListener('touchstart', noteUserScroll, { passive: true });
  addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab'].includes(event.key)) noteUserScroll();
  });
  document.querySelectorAll('.service').forEach(item => {
    const button = item.querySelector('.service-head');
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      if (!open) {
        item.classList.remove('peek');
        item.dataset.hold = '1';
      }
    });
    if (!canHover) return;
    button.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || item.classList.contains('peek') || item.dataset.hold) return;
      if (button.getAttribute('aria-expanded') === 'true') return;
      if (performance.now() - lastUserScroll < 350) return;
      document.querySelectorAll('.service.peek').forEach(other => {
        if (other !== item) other.classList.remove('peek');
      });
      item.classList.add('peek');
      peekY = scrollY;
    });
    item.addEventListener('pointerleave', () => {
      item.classList.remove('peek');
      delete item.dataset.hold;
    });
  });
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - peekY) < 40 || performance.now() - lastUserScroll > 500) return;
    closePeek();
  }, { passive: true });
})();
