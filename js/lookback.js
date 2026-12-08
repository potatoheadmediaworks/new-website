(() => {
'use strict';
/* ============ YOUR CONTENT: edit this ============
   ratio = height / width (reels 1.7778, carousels 1.25)
   video = reel file; src = image (leave '' for reels)
   source = link opened from the entry (Instagram, YouTube…)  */
const DATA = {cards: [
 {slug:'sakina-hatim',title:'Sakina Hatim',date:'2026-11-20',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-01.mp4',src:'',source:'https://www.instagram.com/reel/DWBprWIAEdl/',body:'<p>@sakinaandhatim</p><p>[One or two lines: what we did for this client.]</p>',articleImages:[]},
 {slug:'yazad',title:'Yazad',date:'2026-11-05',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-02.mp4',src:'',source:'https://www.instagram.com/p/DfUfIoRI-L2/',body:'<p>@yazadpavri · Financial expert</p>',articleImages:[]},
 {slug:'crystal',title:'Crystal',date:'2026-10-18',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-03.mp4',src:'',source:'https://www.instagram.com/p/DbYXN2Zzsct/',body:'<p>@crystalincalifornia · Real estate agent in California.</p>',articleImages:[]},
 {slug:'harleen',title:'Harleen',date:'2026-10-02',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-04.mp4',src:'',source:'https://www.instagram.com/reel/DTStdrCDZdn/',body:'<p>@harleentalksfinance · Finance creator. 7K+ followers and weekly consultation sign-ups in 3 months.</p>',articleImages:[]},
 {slug:'carousel-01',title:'Carousel 01',date:'2026-09-21',tag:'Carousel',ratio:1.25,video:null,src:'assets/placeholder/carousel-01.jpg',source:'https://www.instagram.com/potatoheadmedia',body:'<p>[What this carousel teaches.]</p>',articleImages:[]},
 {slug:'selene',title:'Selene',date:'2026-09-08',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-06.mp4',src:'',source:'https://www.instagram.com/reel/Dd9BZ8Jy_Lw/',body:'<p>@selene_hanna · Realtor. 10K+ followers and 3× reach vs. high-production content.</p>',articleImages:[]},
 {slug:'carousel-02',title:'Carousel 02',date:'2026-08-24',tag:'Carousel',ratio:1.25,video:null,src:'assets/placeholder/carousel-02.jpg',source:'https://www.instagram.com/potatoheadmedia',body:'<p>[What this carousel teaches.]</p>',articleImages:[]},
 {slug:'gurleen',title:'Gurleen',date:'2026-08-09',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-07.mp4',src:'',source:'https://www.instagram.com/reel/DTL24ZnkRRu/',body:'<p>@simrannnchawla · Lawyer turned pastry chef.</p>',articleImages:[]},
 {slug:'lemonade-india',title:'Lemonade India',date:'2026-07-22',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-11.mp4',src:'',source:'https://www.instagram.com/reel/DTu1-uYkyRx/',body:'<p>@lemonade.india · Organic content outperforming paid ads.</p>',articleImages:[]},
 {slug:'carousel-03',title:'Carousel 03',date:'2026-07-04',tag:'Carousel',ratio:1.25,video:null,src:'assets/placeholder/carousel-03.jpg',source:'https://www.instagram.com/potatoheadmedia',body:'<p>[What this carousel teaches.]</p>',articleImages:[]},
 {slug:'dom',title:'Dom',date:'2026-06-15',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-05.mp4',src:'',source:'https://www.instagram.com/p/Deht-AwScQi/',body:'<p>@dom.duncan_realtor · Real estate agent.</p>',articleImages:[]},
 {slug:'carousel-04',title:'Carousel 04',date:'2026-05-30',tag:'Carousel',ratio:1.25,video:null,src:'assets/placeholder/carousel-04.jpg',source:'https://www.instagram.com/potatoheadmedia',body:'<p>[What this carousel teaches.]</p>',articleImages:[]},
 {slug:'behind-the-scenes',title:'PotatoHead Media',date:'2026-05-10',tag:'Reel',ratio:1.7778,video:'assets/placeholder/reel-08.mp4',src:'',source:'https://www.instagram.com/reel/De_JgCbzcyP/',body:'<p>Our own channel: a look behind the scenes of how we work.</p>',articleImages:[]}
]};
/* ================================================= */

const section = document.getElementById('lookback');
if (!section) return;
const el = id => document.getElementById('lb-' + id);
const stage = el('stage'), canvas = el('canvas');
if (!stage || !canvas) return;
const ctx = canvas.getContext('2d');
const small = () => innerWidth <= 700;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const cards = DATA.cards;
const safe = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const month = d => new Date(d + 'T12:00:00').toLocaleString('en', {month:'long'});
const wrap = i => ((i % cards.length) + cards.length) % cards.length;
const PREFIX = '#work/';
const rulerStep = 99;
const rulerHeight = 38;
let mode = 'timeline', active = false;
let drag = null, rulerDrag = null, target = 0, current = 0, selected = -1, suppressNextClick = false;
let width = 0, step = 0, total = 0, previousCenterOffset = 0;
let frameTime = performance.now(), initialPosition = false, opener = null;
let savedOverflow = '', entryInHistory = false, pendingFocusRestore = null;
const nodes = [], raisedCards = [], visibleVideos = new Set();
const timelineMode = () => mode === 'timeline' || mode === 'surf';

section.querySelector('[data-mode="timeline"]')?.setAttribute('aria-pressed', 'true');
section.querySelectorAll('[data-mode]:not([data-mode="timeline"])').forEach(b => b.setAttribute('aria-pressed', 'false'));

/* ---- videos play only while visible and on the timeline ---- */
function syncVideos() {
  nodes.forEach(node => {
    const v = node.querySelector('video'); if (!v) return;
    if (active && selected < 0 && timelineMode() && !motion.matches && visibleVideos.has(v)) { if (v.paused) v.play().catch(() => {}); }
    else v.pause();
  });
}
const videoObserver = new IntersectionObserver(es => {
  es.forEach(e => e.isIntersecting ? visibleVideos.add(e.target) : visibleVideos.delete(e.target));
  syncVideos();
}, {rootMargin:'25%'});
motion.addEventListener('change', syncVideos);

/* ---- reveal the lower title lines only within the projected image edges ---- */
const svgNS = 'http://www.w3.org/2000/svg';
const clip = document.createElementNS(svgNS, 'clipPath');
clip.id = 'lb-image-edges';
const defs = document.createElementNS(svgNS, 'svg');
defs.setAttribute('width', '0');
defs.setAttribute('height', '0');
defs.setAttribute('aria-hidden', 'true');
defs.style.position = 'absolute';
defs.append(clip);
const reveal = document.createElement('div');
reveal.className = 'lb-reveal';
reveal.setAttribute('aria-hidden', 'true');
const revealText = document.createElement('div');
revealText.className = 'lb-reveal-text';
const heading = section.querySelector('.lb-logo');
revealText.append(document.createElement('span'), heading.children[1].cloneNode(true), heading.children[2].cloneNode(true));
const revealYear = revealText.querySelector('#lb-year');
revealYear.removeAttribute('id');
reveal.append(revealText);
stage.after(defs, reveal);

/* ---- build cards ---- */
cards.forEach((c, index) => {
  const card = document.createElement('article');
  card.className = 'lb-card'; card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', c.title + ', ' + month(c.date) + ' ' + c.date.slice(0,4));
  card.setAttribute('aria-haspopup', 'dialog');
  card.dataset.card = index;
  card.style.setProperty('--delay', Math.min(index * .075, .7) + 's');
  const media = c.video
    ? '<video muted loop playsinline preload="metadata" src="' + safe(c.video) + '#t=0.1"></video>'
    : '<img src="' + safe(c.src) + '" alt="' + safe(c.title) + '" loading="lazy" draggable="false">';
  const aspect = c.tag === 'Reel' ? '9 / 16' : '1 / ' + c.ratio;
  card.innerHTML = '<div class="lb-card-inner"><div class="lb-label top"><span>' + (index + 1) + '</span></div><figure style="aspect-ratio:' + aspect + '">' + media +
    '</figure><div class="lb-label bottom"><span>' + safe(c.tag.toUpperCase() + ' (' + month(c.date).toUpperCase() + ' ' + c.date.slice(0,4) + ')') + '</span></div></div>';
  stage.append(card); nodes.push(card);
  if (index % 4 === 3) {
    card.classList.add('lb-card-raised');
    const polygon = document.createElementNS(svgNS, 'polygon');
    clip.append(polygon);
    const figure = card.querySelector('figure');
    const corners = [[0,0], [100,0], [100,100], [0,100]].map(([left, top]) => {
      const corner = document.createElement('span');
      corner.className = 'lb-image-corner';
      corner.style.left = left + '%';
      corner.style.top = top + '%';
      figure.append(corner);
      return corner;
    });
    raisedCards.push({card, polygon, corners});
  }
  if (c.video) videoObserver.observe(card.querySelector('video'));
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); open(index); }
  });
});

/* ---- one ruler label at the middle of each year group ---- */
const years = new Map();
cards.forEach((c, index) => {
  const year = c.date.slice(0,4);
  if (years.has(year)) { years.get(year).end = index; return; }
  const label = document.createElement('span');
  label.textContent = year;
  el('years').append(label);
  years.set(year, {start:index, end:index, label});
});
el('ruler')?.setAttribute('aria-valuemax', cards.length);

/* ---- layout + drawing ---- */
function resize() {
  const oldStep = step;
  width = parseFloat(getComputedStyle(nodes[0]).width);
  step = width + (small() ? 12 : 20);
  total = cards.length * step;
  const centerOffset = (section.clientWidth - width) / 2;
  if (!initialPosition) {
    target = current = Math.min(7, cards.length - 1) * step - centerOffset + width * .11;
    initialPosition = true;
  } else if (oldStep) {
    target = (target + previousCenterOffset) / oldStep * step - centerOffset;
    current = (current + previousCenterOffset) / oldStep * step - centerOffset;
  }
  previousCenterOffset = centerOffset;
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = section.clientWidth * dpr; canvas.height = rulerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw(); updateActive();
}
function draw() {
  const W = section.clientWidth, surf = mode === 'surf';
  const H = surf ? stage.clientHeight : 0;
  const surfSpread = Math.min(H * .19, Math.max(0, (H - width * 16 / 9) / 2 - 20));
  const tilt = surf && !small() && !motion.matches ? Math.max(-65, Math.min(65, (current - target) * .05)) : 0;
  nodes.forEach((node, index) => {
    const x = ((index * step - current + step) % total + total) % total - step;
    const visible = x > -step && x < W + step;
    // Hidden cards still size the shared grid row so the ruler stays put as cards wrap.
    node.style.visibility = visible ? 'visible' : 'hidden';
    const y = surf ? 'calc(-50% + ' + Math.sin(index * 2.1) * surfSpread + 'px)' : '0';
    node.style.transform = 'translate3d(' + x + 'px,' + y + ',0)';
    node.querySelector('.lb-card-inner').style.transform = tilt ? 'rotateY(' + tilt + 'deg)' : 'none';
  });
  if (mode === 'timeline') { drawRuler(); drawReveal(); }
  const index = wrap(Math.floor((current + W / 2) / step));
  el('ruler')?.setAttribute('aria-valuenow', index + 1);
  el('ruler')?.setAttribute('aria-valuetext', month(cards[index].date) + ' ' + cards[index].date.slice(0,4) + ', ' + cards[index].title);
  const year = cards[index].date.slice(0,4), yEl = el('year');
  if (yEl && yEl.textContent !== year) {
    for (const label of [yEl, revealYear]) {
      label.textContent = year;
      if (!motion.matches) label.animate([{opacity:0, transform:'translateY(100%)'}, {opacity:1, transform:'translateY(0)'}], {duration:750, easing:'cubic-bezier(.16,1,.3,1)'});
    }
  }
}
function drawReveal() {
  const origin = stage.getBoundingClientRect();
  for (const {card, polygon, corners} of raisedCards) {
    if (card.style.visibility === 'hidden' || getComputedStyle(card).opacity < .98) {
      polygon.removeAttribute('points');
      continue;
    }
    polygon.setAttribute('points', corners.map(corner => {
      const {left, top} = corner.getBoundingClientRect();
      return (left - origin.left) + ',' + (top - origin.top);
    }).join(' '));
  }
}
function drawRuler() {
  const W = section.clientWidth, spacing = rulerStep / 9;
  const offset = (current + previousCenterOffset) / step * rulerStep;
  const period = cards.length * rulerStep;
  const yearTicks = [];
  for (const {start, end, label} of years.values()) {
    const index = Math.round((start + end) / 2);
    const distance = index * rulerStep - offset;
    const x = W / 2 + distance - Math.round(distance / period) * period;
    label.hidden = x < -24 || x > W + 24;
    if (!label.hidden) { label.style.left = x + 'px'; yearTicks.push(x); }
  }
  ctx.clearRect(0, 0, W, rulerHeight);
  ctx.fillStyle = '#d9d6d2';
  for (let x = (W / 2 - offset) % spacing; x < W; x += spacing) {
    if (!yearTicks.some(yearX => Math.abs(x - yearX) < 3)) ctx.fillRect(Math.round(x), rulerHeight - 13, 1, 13);
  }
  ctx.fillStyle = '#aaa5a0';
  for (const x of yearTicks) ctx.fillRect(Math.round(x), rulerHeight - 21, 1, 21);
}
function loop(now) {
  const ratio = Math.min(3, (now - frameTime) / 16.667); frameTime = now;
  if (active && selected < 0 && timelineMode()) {
    current = motion.matches ? target : current + (target - current) * (1 - Math.pow(.9, ratio));
    draw();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function updateActive() {
  const b = section.getBoundingClientRect();
  const next = !document.hidden && b.top < innerHeight && b.bottom > 0;
  if (next === active) return;
  active = next;
  if (active) section.classList.add('lb-revealed');
  syncVideos();
}
addEventListener('scroll', updateActive, {passive:true});
addEventListener('resize', resize);
document.addEventListener('visibilitychange', updateActive);

/* ---- input: only SIDEWAYS wheel moves the timeline; vertical scrolls the page ---- */
section.addEventListener('wheel', e => {
  if (selected >= 0 || !timelineMode() || e.ctrlKey || e.metaKey || !e.target.closest('#lb-stage,#lb-ruler')) return;
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
  e.preventDefault();
  const m = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? section.clientWidth : 1;
  target += e.deltaX * m;
}, {passive:false});

stage.addEventListener('pointerdown', e => {
  if (selected >= 0 || !timelineMode() || !e.isPrimary || e.button !== 0) return;
  suppressNextClick = false;
  drag = {id:e.pointerId, x:e.clientX, y:e.clientY, start:target, moved:false, axis:null};
});
stage.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.axis && Math.hypot(dx, dy) > 10) {
    drag.moved = true; drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (drag.axis === 'x') stage.setPointerCapture(e.pointerId);
  }
  if (drag.axis === 'x') target = drag.start - dx * (small() ? 3.5 : 2);
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  suppressNextClick = drag.moved && e.type !== 'pointercancel'; drag = null;
}
['pointerup','pointercancel','lostpointercapture'].forEach(t => stage.addEventListener(t, endDrag));
stage.addEventListener('pointerleave', e => { if (!stage.hasPointerCapture(e.pointerId)) drag = null; });
stage.addEventListener('click', e => {
  const card = e.target.closest('[data-card]');
  if (suppressNextClick) { suppressNextClick = false; return; }
  if (card) open(+card.dataset.card);
});

const ruler = el('ruler');
if (ruler) {
  ruler.addEventListener('pointermove', e => {
    if (rulerDrag && e.pointerId === rulerDrag.id) target = rulerDrag.start - (e.clientX - rulerDrag.x) * step / rulerStep;
  });
  ruler.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    rulerDrag = {id:e.pointerId, x:e.clientX, start:target}; ruler.setPointerCapture(e.pointerId);
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(t => ruler.addEventListener(t, () => rulerDrag = null));
  ruler.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const index = wrap(Math.floor((target + section.clientWidth / 2) / step));
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? cards.length - 1 : wrap(index + (['ArrowLeft','ArrowDown'].includes(e.key) ? -1 : 1));
    target = next * step - previousCenterOffset;
  });
}

document.addEventListener('keydown', e => {
  if (e.defaultPrevented || !active || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
  if (selected >= 0) {
    if (['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); open(selected + (e.key === 'ArrowLeft' ? -1 : 1)); }
    return;
  }
  if (!timelineMode() || e.target.closest('button,a,[role="button"],[role="slider"]')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); target += (e.key === 'ArrowLeft' ? -1 : 1) * step; }
});
/* ---- entry dialog ---- */
function embed(url) {
  try {
    const p = new URL(url);
    const id = p.hostname === 'youtu.be' ? p.pathname.slice(1) :
      ['youtube.com','www.youtube.com','m.youtube.com'].includes(p.hostname) ? p.searchParams.get('v') : null;
    return id ? '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '" title="Film" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>' : '';
  } catch { return ''; }
}
function open(index, fromHistory = false) {
  const wasOpen = selected >= 0;
  if (!wasOpen) { opener = document.activeElement; savedOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
  selected = wrap(index);
  const c = cards[selected];
  target = selected * step;
  const img = el('detail-image');
  if (c.src) { img.src = c.src; img.alt = c.title; img.hidden = false; } else img.hidden = true;
  const link = el('source'); link.hidden = !c.source; if (c.source) link.href = c.source;
  el('detail-content').innerHTML =
    '<div><span class="lb-tag">' + safe(c.tag.toUpperCase()) + '</span> (' + safe(month(c.date).toUpperCase() + ' ' + c.date.slice(0,4)) + ')</div>' +
    '<h2>' + safe(c.title) + '</h2>' +
    (c.video ? '<video controls playsinline autoplay muted loop src="' + safe(c.video) + '"></video>' : '') +
    (c.body || '') + embed(c.source) +
    (c.articleImages || []).map(s => '<img src="' + safe(s) + '" alt="' + safe(c.title) + '" loading="lazy">').join('');
  el('detail').setAttribute('aria-label', c.title);
  if (!el('detail').open) el('detail').showModal();
  el('detail-content').scrollTop = 0;
  if (!wasOpen) el('close').focus({preventScroll:true});
  syncVideos();
  if (!fromHistory) {
    const url = location.pathname + location.search + PREFIX + encodeURIComponent(c.slug);
    if (wasOpen) history.replaceState(null, '', url); else { history.pushState(null, '', url); entryInHistory = true; }
  }
}
function close(fromHistory = false) {
  if (selected < 0) return;
  const returnIndex = selected;
  el('detail').close();
  el('detail-content').replaceChildren();   // stops any playing video
  document.body.style.overflow = savedOverflow;
  selected = -1; current = target; draw();
  const returnFocus = opener?.isConnected && opener.getClientRects().length ? opener : (timelineMode() ? nodes[returnIndex] : section);
  const restore = () => returnFocus.focus({preventScroll:true});
  syncVideos();
  if (!fromHistory) {
    if (entryInHistory) { pendingFocusRestore = restore; history.back(); }
    else { history.replaceState(null, '', location.pathname + location.search); restore(); }
  } else setTimeout(restore, 0);
  entryInHistory = false;
}
el('close').onclick = () => close();
el('detail').addEventListener('cancel', e => { e.preventDefault(); close(); });
el('detail').addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const items = [...el('detail').querySelectorAll('button:not([disabled]),a[href],iframe,video,[tabindex="0"]')].filter(x => x.getClientRects().length);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
el('prev').onclick = () => open(selected - 1);
el('next').onclick = () => open(selected + 1);
el('timeline-prev').onclick = () => target -= step;
el('timeline-next').onclick = () => target += step;

function syncHash() {
  if (!location.hash.startsWith(PREFIX)) { if (selected >= 0) close(true); return; }
  let slug; try { slug = decodeURIComponent(location.hash.slice(PREFIX.length)); } catch { return; }
  const index = cards.findIndex(c => c.slug === slug);
  if (index >= 0) { if (selected < 0 || cards[selected].slug !== slug) open(index, true); }
  else if (selected >= 0) close(true);
}
addEventListener('popstate', () => {
  syncHash();
  if (pendingFocusRestore) { setTimeout(pendingFocusRestore, 0); pendingFocusRestore = null; }
});
addEventListener('hashchange', syncHash);

/* ---- views: timeline / surf / index ---- */
const viewScroll = {index:0};
function setMode(next) {
  if (next === mode) return;
  if (!timelineMode()) viewScroll[mode] = el('alt').scrollTop;
  mode = next;
  section.classList.toggle('lb-browsing', !timelineMode());
  section.classList.toggle('mode-other', mode !== 'timeline');
  section.classList.toggle('lb-surf', mode === 'surf');
  section.querySelectorAll('[data-mode]').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === mode);
    b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  });
  el('alt').classList.toggle('open', !timelineMode());
  stage.hidden = !timelineMode();
  el('timeline-controls').hidden = !timelineMode();
  el('hint').hidden = !timelineMode();
  el('ruler').hidden = !timelineMode();
  if (mode === 'index') {
    el('alt').innerHTML = '<div class="lb-index">' + cards.map((c, i) => '<button data-open="' + i + '" aria-haspopup="dialog">' +
      (c.video ? '<video muted playsinline preload="metadata" src="' + safe(c.video) + '#t=0.1"></video>' : '<img loading="lazy" src="' + safe(c.src) + '" alt="">') +
      '<small>' + String(i + 1).padStart(3,'0') + ' / ' + safe(c.tag) + ' / ' + safe(month(c.date) + ' ' + c.date.slice(0,4)) + '</small>' + safe(c.title) + '</button>').join('') + '</div>';
  }
  el('alt').scrollTop = viewScroll[mode] || 0;
  resize(); syncVideos();
}
section.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
el('alt').onclick = e => { const b = e.target.closest('[data-open]'); if (b) open(+b.dataset.open); };

resize();
if (location.hash.startsWith(PREFIX)) { section.scrollIntoView({behavior:'instant'}); syncHash(); }
})();
