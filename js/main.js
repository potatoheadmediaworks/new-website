'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} }
  };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= sound (synthesised, opt-in, no audio files) ================= */
  let actx = null, soundOn = false;
  function ensureAudio() {
    if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; actx = new C(); }
    if (actx.state === 'suspended') actx.resume();
    return true;
  }
  function blip(f1, f2, dur, type = 'square', vol = .05) {
    if (!soundOn || !ensureAudio()) return;
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + .02);
  }
  const sfx = {
    click: () => blip(620, 240, .07),
    open: () => { blip(300, 600, .09, 'triangle', .06); },
    close: () => { blip(600, 300, .09, 'triangle', .06); },
    tick: () => blip(900, 700, .03, 'sine', .035)
  };
  const prompt = $('sound-prompt'), toggle = $('sound-toggle');
  function setSound(on, persist = true) {
    soundOn = on;
    toggle.hidden = false; toggle.setAttribute('aria-pressed', String(on)); toggle.textContent = on ? 'sound on' : 'sound off';
    if (persist) store.set('pmw-sound', on ? 'on' : 'off');
    if (on) { ensureAudio(); sfx.open(); }
  }
  const saved = store.get('pmw-sound');
  if (saved === 'on') toggle.hidden = false, toggle.textContent = 'sound off'; // needs a click to resume audio (browser rule)
  else if (saved === 'off') toggle.hidden = false;
  else {
    setTimeout(() => { prompt.hidden = false; }, 1500);
    setTimeout(() => { if (!prompt.hidden) { prompt.hidden = true; toggle.hidden = false; } }, 14000);
  }
  $('sound-yes').addEventListener('click', () => { prompt.hidden = true; setSound(true); });
  $('sound-no').addEventListener('click', () => { prompt.hidden = true; setSound(false); });
  toggle.addEventListener('click', () => setSound(!soundOn));
  document.addEventListener('click', e => { if (e.target.closest('a, button') && !e.target.closest('#sound-toggle, #sound-yes')) sfx.click(); });
  let lastTickY = 0;
  addEventListener('scroll', () => { if (Math.abs(scrollY - lastTickY) > 420) { lastTickY = scrollY; sfx.tick(); } }, { passive: true });

  /* ================= mobile menu ================= */
  const menuBtn = document.querySelector('.menu-toggle'), nav = $('navigation');
  const closeMenu = () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open);
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

  /* ================= shared scroll state (direction + a little speed boost) ================= */
  const pageScroll = { dir: 1, boost: 0, lastY: scrollY };
  addEventListener('scroll', () => {
    const d = scrollY - pageScroll.lastY; pageScroll.lastY = scrollY;
    if (Math.abs(d) < .5) return;
    pageScroll.dir = d > 0 ? 1 : -1;
    pageScroll.boost = Math.min(pageScroll.boost + Math.abs(d) / 60, 3);
  }, { passive: true });

  /* ================= hero: image trail (follows the mouse, autoplays when idle) =================
     Put images in assets/trail/. Best: add assets/trail/trail.json listing every file,
     e.g. ["photo1.jpg","photo2.png"]: a browser can't read a folder on its own.
     Without that list it looks for t0, t1, t2 … in .jpg/.jpeg/.png/.webp and skips gaps. */
  const hero = $('home'), trail = $('trail');
  const TRAIL_DIR = 'assets/trail/', TRAIL_EXT = ['jpg', 'jpeg', 'png', 'webp'];
  const trailReady = [], trailKeep = [];
  const loadImg = src => new Promise(res => {
    const im = new Image();
    im.onload = () => { trailKeep.push(im); (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => res(src)); };
    im.onerror = () => res(null);
    im.src = src;
  });
  const addTrail = src => { if (src && !trailReady.includes(src)) trailReady.push(src); return src; };
  async function findTrail() {
    try {
      const r = await fetch(TRAIL_DIR + 'trail.json', { cache: 'no-cache' });
      if (r.ok) {
        const list = [].concat(await r.json()).filter(f => typeof f === 'string' && /\.(jpe?g|png|webp|avif|gif)$/i.test(f));
        if (list.length) {
          // small batches: the first images are ready almost instantly, the rest stream in
          for (let i = 0; i < list.length; i += 6)
            await Promise.all(list.slice(i, i + 6).map(f => loadImg(TRAIL_DIR + encodeURI(f)).then(addTrail)));
          return;
        }
      }
    } catch {}
    const probe = async i => {
      for (const ext of TRAIL_EXT) { const s = await loadImg(`${TRAIL_DIR}t${i}.${ext}`); if (s) return addTrail(s); }
      return null;
    };
    for (let i = 0; i < 400; i += 8) {
      const found = (await Promise.all(Array.from({ length: 8 }, (_, k) => probe(i + k)))).filter(Boolean);
      if (!found.length) break; // a whole batch missing = end of the folder
    }
  }
  findTrail(); // starts right away, not after the whole page has loaded

  // a fixed pool of image elements, reused, so nothing is created or destroyed while animating
  const POOL = 16, pool = [];
  for (let i = 0; i < POOL; i++) {
    const el = new Image(); el.alt = ''; el.className = 'trail-image'; el.decoding = 'async';
    trail.appendChild(el); pool.push(el);
  }
  let trailHalf = { w: 75, h: 100 };
  const measureTrail = () => { trailHalf = { w: pool[0].offsetWidth / 2 || 75, h: pool[0].offsetHeight / 2 || 100 }; };
  measureTrail(); addEventListener('resize', measureTrail);

  // shuffled deck: every image shows once before any repeats, then it reshuffles
  let poolI = 0, deck = [], lastSrc = null;
  const nextSrc = () => {
    if (!trailReady.length) return null;
    if (!deck.length) {
      deck = [...trailReady];
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
      if (deck.length > 1 && deck[deck.length - 1] === lastSrc) [deck[0], deck[deck.length - 1]] = [deck[deck.length - 1], deck[0]];
    }
    return (lastSrc = deck.pop());
  };
  function spawn(x, y) {
    const src = nextSrc(); if (!src) return;
    const el = pool[poolI++ % POOL];
    el.getAnimations().forEach(a => a.cancel());
    el.src = src;
    trail.appendChild(el); // newest on top
    const at = `translate3d(${(x - trailHalf.w).toFixed(1)}px,${(y - trailHalf.h).toFixed(1)}px,0) rotate(${((Math.random() - .5) * 10).toFixed(1)}deg)`;
    el.animate([
      { opacity: 0, transform: `${at} scale(.6)` },
      { opacity: 1, transform: `${at} scale(1)`, offset: .25 },
      { opacity: 1, transform: `${at} scale(1)`, offset: .6 },
      { opacity: 0, transform: `${at} scale(.85)` }
    ], { duration: 1400, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' });
  }
  const SPACING = 90;
  let lastPt = null, lastMove = 0, heroVisible = true;
  const local = e => { const r = hero.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  hero.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    lastMove = performance.now();
    const p = local(e);
    if (lastPt && Math.hypot(p.x - lastPt.x, p.y - lastPt.y) < SPACING) return;
    lastPt = p; spawn(p.x, p.y);
  });
  hero.addEventListener('pointerleave', () => { lastPt = null; });
  hero.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    lastMove = performance.now(); const p = local(e); spawn(p.x, p.y);
  });
  new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }).observe(hero);

  // autoplay: when the mouse is still (or on phones), the trail draws a slow, wandering path
  const ap = { t: Math.random() * 100, last: 0, pt: null };
  function trailAuto(now) {
    const dt = Math.min((now - (ap.last || now)) / 1000, .05); ap.last = now;
    if (heroVisible && !document.hidden && now - lastMove > 1500 && trailReady.length) {
      ap.t += dt;
      const w = hero.clientWidth, h = hero.clientHeight;
      const x = w * (.5 + .38 * Math.sin(ap.t * .55) * Math.cos(ap.t * .21));
      const y = h * (.48 + .3 * Math.sin(ap.t * .83 + 1.3));
      if (!ap.pt || Math.hypot(x - ap.pt.x, y - ap.pt.y) >= SPACING) { ap.pt = { x, y }; spawn(x, y); }
    } else ap.pt = null;
    requestAnimationFrame(trailAuto);
  }
  if (!reduceMotion) requestAnimationFrame(trailAuto);

  /* ================= reels ================= */
  // Video files live in assets/placeholder/ as reel-01.mp4, reel-02.mp4 …
  // handle: the client's Instagram username, shown in the popup (leave '' to hide it)
  // blurb:  one or two lines about the client / what we did (leave '' to hide it)
  // url: null = no Instagram link (offline reel). file: reuse another reel's video.
  const REELS = [
    { n: '01', client: 'Sakina Hatim',     handle: '@sakinaandhatim', blurb: '', url: 'https://www.instagram.com/reel/DWBprWIAEdl/' },
    { n: '02', client: 'Yazad',            handle: '@yazadpavri', blurb: 'Financial expert', url: 'https://www.instagram.com/p/DfUfIoRI-L2/' },
    { n: '03', client: 'Crystal',          handle: '@crystalincalifornia', blurb: 'Real estate agent in California.', url: 'https://www.instagram.com/p/DbYXN2Zzsct/' },
    { n: '04', client: 'Harleen',          handle: '@harleentalksfinance', blurb: 'Finance creator. 7K+ followers and weekly consultation sign-ups in 3 months.', url: 'https://www.instagram.com/reel/DTStdrCDZdn/' },
    { n: '05', client: 'Dom',              handle: '@dom.duncan_realtor', blurb: 'Real estate agent', url: 'https://www.instagram.com/p/Deht-AwScQi/' },
    { n: '06', client: 'Selene',           handle: '@selene_hanna', blurb: 'Realtor. 10K+ followers and 3× reach vs. high-production content.', url: 'https://www.instagram.com/reel/Dd9BZ8Jy_Lw/' },
    { n: '07', client: 'Gurleen',          handle: '@simrannnchawla', blurb: 'Lawyer turned pastry chef.', url: 'https://www.instagram.com/reel/DTL24ZnkRRu/' },
    { n: '08', client: 'PotatoHead Media', handle: '@potatoheadmedia', blurb: 'Our own channel: a look behind the scenes of how we work.', url: 'https://www.instagram.com/reel/De_JgCbzcyP/' },
    { n: '09', client: 'Bishoy',           handle: '@bishoyfamlaw', blurb: 'Lawyer', url: 'https://www.instagram.com/bishoyfamlaw/' },
    { n: '10', client: 'PotatoHead Media', handle: '@potatoheadmedia', blurb: 'Our own channel: a look behind the scenes of how we work.', url: 'https://www.instagram.com/reel/DeHXB8Pz5f3/' },
    { n: '11', client: 'Lemonade India',   handle: '@lemonade.india', blurb: 'Organic content outperforming paid ads.', url: 'https://www.instagram.com/reel/DTu1-uYkyRx/' },
    { n: '12', client: 'Pranav Ahuja',     handle: '@pranavvahuja', blurb: 'Kettlebell Expert.', url: 'https://www.instagram.com/p/DehTFIwBoU2/', file: '06' },
    { n: '13', client: 'Selene',           handle: '@selene_hanna', blurb: 'Realtor. 10K+ followers and 3× reach vs. high-production content.', url: 'https://www.instagram.com/reel/Df7WmokM_fR/' },
    { n: '14', client: 'Yazad',            handle: '', blurb: '', url: 'https://www.instagram.com/p/DfwOKkQoaE1/' },
    { n: '15', client: 'Gurleen',          handle: '', blurb: '', url: 'https://www.instagram.com/p/De4Iy2xydtZ/' },
    { n: '16', client: 'Sakina Hatim',     handle: '', blurb: '', url: 'https://www.instagram.com/p/DYXNreIhFGb/' },
    { n: '17', client: 'Yazad',            handle: '', blurb: '', url: 'https://www.instagram.com/p/DgFuADzs3Jk/' },
    { n: '18', client: 'PotatoHead Media', handle: '@potatoheadmedia', blurb: 'Our own channel: a look behind the scenes of how we work.', url: 'https://www.instagram.com/p/DfpLulJMvRR/' }
  ];

  const SERVICES = {
    sv1: { name: 'Branding & Positioning',  reels: ['01', '02', '03'] },
    sv2: { name: 'Scripting & Research',    reels: ['04', '05', '06'] },
    sv3: { name: 'Pre-Production',          reels: ['07', '08', '09'] },
    sv4: { name: 'Post-Production & Edits', reels: ['10', '11', '12'] },
    sv5: { name: 'Distribution',            reels: ['13', '14', '15'] },
    sv6: { name: 'Full Agency Support',     reels: ['16', '17', '18'] }
  };

  const byN = Object.fromEntries(REELS.map(r => [r.n, r]));
  REELS.forEach((r, i) => { r.i = i; r.video = `assets/placeholder/reel-${r.file || r.n}.mp4`; });
  Object.values(SERVICES).forEach(s => s.reels.forEach(n => { byN[n].service = s.name; }));

  const reelBox = (r, cls, inner) => r.url
    ? `<a class="${cls}" data-i="${r.i}" data-name="${r.client}" href="${r.url}" target="_blank" rel="noopener" aria-label="Watch ${r.client}'s reel on Instagram (opens in a new tab)">${inner}</a>`
    : `<div class="${cls}" data-i="${r.i}" data-name="${r.client}" role="group" aria-label="${r.client}'s reel">${inner}</div>`;

  // no "autoplay" attribute: only reels on screen play, so the page doesn't stutter on load
  const reelGroup = $('reel-group');
  REELS.filter(r => !r.file).forEach(r => {
    const fig = document.createElement('figure'); fig.className = 'reel';
    fig.innerHTML =
      reelBox(r, 'reel-btn', `<video src="${r.video}#t=0.1" muted loop playsinline preload="metadata"></video>`) +
      `<figcaption><span>${r.service}</span><strong>${r.client}</strong></figcaption>`;
    reelGroup.appendChild(fig);
  });

  Object.entries(SERVICES).forEach(([id, s]) => {
    const box = document.querySelector(`#${id} .thumbs`); if (!box) return;
    box.innerHTML = s.reels.map(n => {
      const r = byN[n];
      return reelBox(r, 'thumb', `<video src="${r.video}#t=0.1" muted loop playsinline preload="metadata"></video>${r.url ? '<span>▶ watch</span>' : ''}`);
    }).join('');
  });

  /* ================= moving strips: reels, logo rows, carousel wall =================
     One loop drives all of them. Scroll down = normal direction, scroll up = reversed.
     Speed eases in and out, so pausing, resuming and reversing never jump. */
  const loops = [];
  function addLoop({ box, mover, a, b, axis, speed, dir }) {
    const L = { box, mover, a, b, axis, speed, dir, pos: 0, vel: 0, period: 0, visible: false, hover: false, holdUntil: 0, onMove: null };
    L.measure = () => { L.period = axis === 'x' ? b.offsetLeft - a.offsetLeft : b.offsetTop - a.offsetTop; };
    L.measure();
    new ResizeObserver(L.measure).observe(mover); // re-measures as images/videos load or the window resizes
    new IntersectionObserver(([en]) => { L.visible = en.isIntersecting; }).observe(box);
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') L.hover = true; });
    box.addEventListener('pointerleave', () => { L.hover = false; });
    loops.push(L); return L;
  }
  function setPos(L, p) {
    const h = L.period || 1;
    L.pos = ((p % h) + h) % h; // seamless wrap
    const v = (-L.pos).toFixed(2);
    L.mover.style.transform = L.axis === 'x' ? `translate3d(${v}px,0,0)` : `translate3d(0,${v}px,0)`;
    if (L.onMove) L.onMove();
  }

  // horizontal marquees: duplicate the group once so the loop has no seam
  let reelLoop = null;
  document.querySelectorAll('.marquee').forEach(m => {
    const a = m.querySelector('.group'), b = a.cloneNode(true);
    b.removeAttribute('id'); b.setAttribute('aria-hidden', 'true');
    b.querySelectorAll('button, a').forEach(x => { x.tabIndex = -1; });
    b.querySelectorAll('img').forEach(i => { i.alt = ''; });
    a.parentNode.appendChild(b);
    const L = addLoop({ box: m, mover: m.querySelector('.track'), a, b, axis: 'x', speed: Number(m.dataset.pps) || 45, dir: m.classList.contains('rev') ? -1 : 1 });
    if (m.id === 'marquee') reelLoop = L;
  });

  // reels: scrubber + sideways trackpad swipe
  const reelMarquee = $('marquee'), scrub = $('reel-scrub');
  if (reelLoop) {
    const hold = () => { reelLoop.holdUntil = performance.now() + 2500; reelLoop.vel = 0; };
    if (scrub) {
      reelLoop.onMove = () => { scrub.value = Math.round(reelLoop.pos / (reelLoop.period || 1) * 1000); };
      scrub.addEventListener('input', () => { hold(); setPos(reelLoop, scrub.value / 1000 * reelLoop.period); });
    }
    reelMarquee.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); hold(); setPos(reelLoop, reelLoop.pos + e.deltaX);
    }, { passive: false });
  }

  // carousel wall: cols 1 & 3 move down and col 2 up while scrolling down; all reverse on scroll up
  document.querySelectorAll('.wall-col').forEach((col, i) => {
    const set = col.querySelector('.wall-set'), n = set.children.length;
    const copies = [set, set.cloneNode(true), set.cloneNode(true)]; // 3 copies: no gaps on short screens
    const strip = document.createElement('div'); strip.className = 'wall-set';
    copies.forEach((s, k) => {
      if (k) {
        s.querySelectorAll('a').forEach(l => { l.tabIndex = -1; l.setAttribute('aria-hidden', 'true'); });
        s.querySelectorAll('img').forEach(im => { im.alt = ''; });
      }
      strip.append(...s.children);
    });
    set.replaceWith(strip);
    addLoop({ box: col, mover: strip, a: strip.children[0], b: strip.children[n], axis: 'y', speed: [40, 46, 34][i] || 40, dir: i === 1 ? 1 : -1 });
  });

  let loopLast = 0;
  function loopTick(now) {
    const dt = Math.min((now - (loopLast || now)) / 1000, .05); loopLast = now;
    pageScroll.boost *= Math.exp(-dt * 3);
    for (const L of loops) {
      if (!L.visible || document.hidden) { L.vel = 0; continue; }
      if (!L.period) { L.measure(); if (!L.period) continue; }
      const paused = L.hover || now < L.holdUntil || reduceMotion;
      const target = paused ? 0 : L.speed * L.dir * pageScroll.dir * (1 + pageScroll.boost);
      L.vel += (target - L.vel) * Math.min(1, dt * 4); // ease towards the target speed
      if (Math.abs(L.vel) > .01) setPos(L, L.pos + L.vel * dt);
    }
    requestAnimationFrame(loopTick);
  }
  requestAnimationFrame(loopTick);

  // play videos only while visible; if a video file is missing, show the client name instead
  const vio = new IntersectionObserver(es => es.forEach(e => {
    e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause();
  }));
  document.querySelectorAll('.reel-btn video, .thumb video').forEach(v => {
    vio.observe(v);
    v.addEventListener('error', () => v.parentElement.classList.add('no-video'), { once: true });
  });

  /* ---- hover card: pops up to the LEFT of a reel (flips right if there is no room) ---- */
  const tip = document.createElement('aside');
  tip.className = 'reel-tip'; tip.setAttribute('aria-hidden', 'true');
  tip.innerHTML = '<p class="rt-eyebrow"></p><h3 class="rt-title"></h3><p class="rt-handle"></p><p class="rt-blurb"></p><ul class="rt-tags"></ul><span class="rt-cta">Want one like this? <b>→</b></span><span class="rt-ig">click to open on Instagram ↗</span>';
  document.body.appendChild(tip);
  const tq = s => tip.querySelector(s);
  let hoverReel = false;
  function showTip(el) {
    const r = REELS[el.dataset.i]; if (!r) return;
    tq('.rt-eyebrow').textContent = r.service || '';
    tq('.rt-title').textContent = r.client;
    tq('.rt-handle').textContent = r.handle || ''; tq('.rt-handle').hidden = !r.handle;
    tq('.rt-blurb').textContent = r.blurb || ''; tq('.rt-blurb').hidden = !r.blurb;
    tq('.rt-tags').replaceChildren(...[r.service].filter(Boolean).map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
    tq('.rt-ig').hidden = !r.url;
    const b = el.getBoundingClientRect(), w = tip.offsetWidth, gap = 16;
    let left = b.left - w - gap, side = 'left';
    if (left < 12) { left = b.right + gap; side = 'right'; }
    left = Math.min(left, innerWidth - w - 12);
    const top = Math.max(12, Math.min(b.top, innerHeight - tip.offsetHeight - 12));
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
    tip.dataset.side = side; hoverReel = true; tip.classList.add('show');
  }
  const hideTip = () => { hoverReel = false; tip.classList.remove('show'); };
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest('.reel-btn, .thumb[data-i]'); el ? showTip(el) : hideTip();
  });
  document.addEventListener('pointerleave', hideTip);
  addEventListener('wheel', hideTip, { passive: true });

  /* ================= services: hover to preview, click to keep open ================= */
  const canHover = matchMedia('(hover: hover)').matches;
  let peekY = 0, lastUserScroll = 0;
  const peeking = () => !!document.querySelector('.service.peek');
  document.querySelectorAll('.service').forEach(item => {
    const btn = item.querySelector('.service-head');
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      if (!open) { item.classList.remove('peek'); item.dataset.hold = '1'; }
      open ? sfx.open() : sfx.close();
    });
    if (!canHover) return;
    btn.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || item.classList.contains('peek') || item.dataset.hold) return;
      if (btn.getAttribute('aria-expanded') === 'true') return;
      if (performance.now() - lastUserScroll < 350) return;
      document.querySelectorAll('.service.peek').forEach(s => { if (s !== item) s.classList.remove('peek'); });
      item.classList.add('peek'); peekY = scrollY;
    });
    item.addEventListener('pointerleave', () => { item.classList.remove('peek'); delete item.dataset.hold; });
  });
  addEventListener('scroll', () => {
    if (!auto.on) lastUserScroll = performance.now();
    if (Math.abs(scrollY - peekY) < 40) return;
    document.querySelectorAll('.service.peek').forEach(s => s.classList.remove('peek'));
  }, { passive: true });

  /* ================= YouTube (inline once a video ID is set via data-yt) ================= */
  document.querySelectorAll('.yt').forEach(a => a.addEventListener('click', e => {
    const id = (a.dataset.yt || '').trim(); if (!id) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = a.getAttribute('aria-label') || 'YouTube video';
    a.replaceChildren(f); a.removeAttribute('href');
  }));

  /* ================= chat widget ================= */
  const chat = $('chat'), launch = $('chat-launch');
  function setChat(open) {
    chat.hidden = !open; launch.setAttribute('aria-expanded', String(open)); open ? sfx.open() : sfx.close();
  }
  launch.addEventListener('click', () => setChat(chat.hidden));
  $('chat-close').addEventListener('click', () => { setChat(false); launch.focus({ preventScroll: true }); });
  chat.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', () => setChat(false)));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    closeMenu(); if (!chat.hidden) setChat(false);
  });

  /* ================= auto-scroll: the page scrolls itself; any input pauses it ================= */
  const autoBtn = $('auto-toggle');
  const auto = { on: false, pos: 0, last: 0, speed: 80, userOff: store.get('pmw-auto') !== 'on', timer: null };
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  const blocked = () => document.hidden || hoverReel || !chat.hidden || peeking();
  function label() { autoBtn.hidden = false; autoBtn.setAttribute('aria-pressed', String(auto.on)); autoBtn.textContent = auto.on ? 'auto-scroll on' : 'auto-scroll off'; }
  function step(t) {
    if (!auto.on) return;
    const dt = Math.min(.05, (t - auto.last) / 1000); auto.last = t;
    if (!blocked()) {
      if (Math.abs(scrollY - auto.pos) > 3) auto.pos = scrollY;
      auto.pos += auto.speed * dt;
      scrollTo({ top: auto.pos, behavior: 'instant' });
      if (auto.pos >= maxY() - 1) { stopAuto(); return; }
    } else auto.pos = scrollY;
    requestAnimationFrame(step);
  }
  function startAuto() { if (auto.on) return; clearTimeout(auto.timer); auto.on = true; auto.pos = scrollY; auto.last = performance.now(); label(); requestAnimationFrame(step); }
  function stopAuto() { auto.on = false; label(); }
  function interrupted() {
    if (!auto.on) return; stopAuto();
    if (!auto.userOff) { clearTimeout(auto.timer); auto.timer = setTimeout(() => { if (!auto.userOff && scrollY < maxY() - 4) startAuto(); }, 8000); }
  }
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, e => {
    if (e.target && e.target.closest && e.target.closest('#auto-toggle')) return;
    if (ev === 'keydown' && !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab'].includes(e.key)) return;
    interrupted();
  }, { passive: true }));
  autoBtn.addEventListener('click', () => {
    if (auto.on) { auto.userOff = true; store.set('pmw-auto', 'off'); clearTimeout(auto.timer); stopAuto(); }
    else { auto.userOff = false; store.set('pmw-auto', 'on'); if (scrollY >= maxY() - 4) scrollTo({ top: 0, behavior: 'instant' }); startAuto(); }
  });
  label();

  /* ================= scroll reveal: from below on the way down, from above on the way up ================= */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const SEL = 'section:not(.hero) .eyebrow, section .mega, .lead, .badges li, .work-bottom, .service, .process-head, .steps li, .long-grid .yt, .result-grid li, .talk-bottom, .founder, .footer-main, .footer-cols > div';
    const items = [...document.querySelectorAll(SEL)];
    items.forEach(el => {
      const p = el.parentElement;
      if (p && (/^(UL|OL)$/.test(p.tagName) || p.classList.contains('founder-grid'))) {
        el.style.setProperty('--d', Math.min([...p.children].indexOf(el), 5) * .08 + 's'); // gentle stagger
      }
      const r = el.getBoundingClientRect();
      el.classList.add('reveal');
      if (r.bottom < 0) el.classList.add('from-top');
      else if (r.top < innerHeight) el.classList.add('in'); // already on screen: no animation
    });
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      const el = e.target;
      if (e.isIntersecting) el.classList.add('in');
      else {
        // left through the top → comes back down from above; left through the bottom → rises from below
        el.classList.toggle('from-top', e.boundingClientRect.top < (e.rootBounds ? e.rootBounds.top : 0));
        el.classList.remove('in');
      }
    }), { rootMargin: '0px 0px -6% 0px' });
    items.forEach(el => io.observe(el));
  }

  $('year').textContent = String(new Date().getFullYear());
})();
