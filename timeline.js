const $ = id => document.getElementById(id);

/* ---------- 1. True scale ----------
   One year is always PX pixels. The whole line is about 2.8 trillion pixels,
   far taller than a browser page can be, so the page is a 6-million-pixel
   window that quietly moves along the line as you scroll. */
const PX = 200;
const AGE = 13.787e9;                       // years since the Big Bang
const KM = 0.0254 / 96 / 1000;              // one CSS pixel in km
const PAGE = 6e6, TOTAL = AGE * PX;
const now = new Date();
const yearsAgo = d => (now - new Date(d)) / 3.15576e10;

const notes = [
  [0, 'The Big Bang', ''],
  [1, 'Nothing to see yet', 'It’s too hot for atoms.'],
  [2, 'Still too hot'],
  [4, 'My work is a little further down'],
  [7, 'You’re really doing this'],
  [12, 'Atoms arrive in about 380,000 years'],
  [20, 'The buttons are right there'],
  [40, 'I respect it'],
  [100, 'A century', 'Only 137,869,999 more of these.'],
  [380000, 'The first atoms', 'Light can finally travel. You should probably go outside and see some.'],
  [1.5e8, 'The first stars, roughly'],
  [AGE - 4.6e9, 'The Sun'],
  [AGE - 4.54e9, 'Earth'],
  [AGE - 6.6e7, 'A bad day for the dinosaurs'],
  [AGE - 3e5, 'Homo sapiens'],
  [AGE, 'Today', 'You made it. I have no idea how.'],
];
const km = Math.round(TOTAL * KM / 100) * 100;
notes[0][2] = `My work, drawn to scale. One year is ${PX} pixels, so my first job is about ${km.toLocaleString('en')} km down. That’s nearly to the Moon and back.`;
document.querySelectorAll('#work li[data-from]').forEach(li =>
  notes.push([AGE - yearsAgo(li.dataset.from + '-01'), li.querySelector('h4').textContent]));

let base = 0, started = 0, lastKey = '';
const top0 = () => Math.min(innerHeight * .3, 260);   // where year 0 sits on screen
const pos = () => base + scrollY;

function row(y, year, title, text) {
  const d = document.createElement('div');
  d.className = title ? 'row note' : 'row';
  d.style.top = y + 'px';
  const s = document.createElement('span');
  s.textContent = 'Year ' + Math.floor(year).toLocaleString('en');
  d.append(s);
  if (title) { const h = document.createElement(year ? 'h2' : 'h1'); h.textContent = title; d.append(h); }
  if (text) { const p = document.createElement('p'); p.textContent = text; d.append(p); }
  return d;
}

function length(px) {
  const m = px * KM * 1000;
  return m < 1000 ? m.toFixed(m < 10 ? 1 : 0) + ' m' : (m / 1000).toFixed(1) + ' km';
}

function drawScale() {
  // move the window along when it nears either end
  if (scrollY > PAGE - 1e6) { const s = scrollY - 1.5e6; base += s; scrollTo(0, scrollY - s); }
  else if (scrollY < 5e5 && base > 0) { const s = Math.min(base, 1e6); base -= s; scrollTo(0, scrollY + s); }

  const p = pos(), first = Math.max(0, Math.floor((p - top0()) / PX) - 2), n = Math.ceil(innerHeight / PX) + 4;
  const rows = $('rows'), key = first + '/' + n;
  if (key !== lastKey) {
    lastKey = key;
    const inView = notes.filter(([y]) => y >= first && y < first + n);
    const taken = new Set(inView.map(([y]) => Math.floor(y)));
    const out = inView.map(([y, t, x]) => row((y - first) * PX, y, t, x));
    for (let i = first; i < first + n; i++) if (!taken.has(i)) out.push(row((i - first) * PX, i));
    rows.replaceChildren(...out);
  }
  rows.style.transform = `translateY(${first * PX + top0() - p}px)`;
  document.querySelector('#v-scale .line').style.top = Math.max(0, top0() - p) + 'px';

  if (p < 50) { $('hud').textContent = 'Scroll down to begin'; started = 0; return; }
  started ||= performance.now();
  const secs = (performance.now() - started) / 1000;
  let t = `You’ve scrolled ${length(p)}. ${Math.round((TOTAL - p) * KM).toLocaleString('en')} km to go.`;
  if (secs > 3) {
    const yrs = (TOTAL - p) / (p / secs) / 3.15576e7;
    t += ` At this pace, you’ll arrive in ${yrs < 2 ? 'under two' : Math.round(yrs).toLocaleString('en')} years.`;
  }
  $('hud').textContent = t;
}

/* ---------- switching ---------- */
let view, saved = 0;
function show() {
  const next = ['compact', 'normal'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'scale';
  if (view === 'scale') saved = lastScroll;
  view = next;
  document.body.dataset.view = view;
  document.querySelectorAll('.switch a').forEach(a =>
    a.dataset.to === view ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  document.body.style.height = view === 'scale' ? PAGE + 'px' : '';
  scrollTo(0, view === 'scale' ? saved : 0);
  if (view === 'scale') { lastKey = ''; drawScale(); }
}
let lastScroll = 0, queued = false;
function onMove() {
  if (view !== 'scale' || queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; if (view === 'scale') { drawScale(); lastScroll = scrollY; } });
}
history.scrollRestoration = 'manual';
addEventListener('scroll', onMove, { passive: true });
addEventListener('resize', () => { lastKey = ''; onMove(); });
addEventListener('hashchange', show);
show();
