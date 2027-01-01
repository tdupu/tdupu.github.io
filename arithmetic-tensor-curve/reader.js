// Reader page made by html-together. License: GPL-3.0-or-later (see LICENSE).
// The notation pop-ups are adapted from PaperForge by David Roe, GPL-3.0-or-later,
// https://github.com/roed-math/paperforge (pretext-template/web-assets/detail-ui.js), changed December 2026.
const $ = id => document.getElementById(id), out = $('out'), target = l => $('l-' + l);
const boxes = () => [...out.querySelectorAll('details')];
const allLabel = () => $('all').textContent = boxes().some(d => !d.open) ? 'Expand all' : 'Collapse all';
for (const d of boxes()) d.addEventListener('toggle', allLabel);
$('all').onclick = () => { const o = boxes().some(d => !d.open); for (const d of boxes()) d.open = o };
allLabel();

/* ---------- links and knowls ---------- */
function reveal(l) {
  const g = target(l); if (!g) return;
  for (let d = g.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  const el = g.matches('details') ? g : g.closest('.blk') || g;
  el.scrollIntoView({ block: el.offsetHeight > innerHeight * .7 ? 'start' : 'center' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}
const fromHash = () => { const h = decodeURIComponent(location.hash); if (h.startsWith('#l-')) reveal(h.slice(3)) };
addEventListener('hashchange', fromHash);
function toggleKnowl(a) {
  if (a.out) { a.out.remove(); a.out = null; a.setAttribute('aria-expanded', 'false'); return }
  const src = target(a.dataset.knowl)?.closest('details,.blk'); if (!src) return;
  const o = document.createElement('div'); o.className = 'knowl-out'; o.innerHTML = src.innerHTML;
  for (const x of o.querySelectorAll('[id]')) x.removeAttribute('id');
  for (const x of o.querySelectorAll('.knowl-out,.run')) x.remove();
  for (const x of o.querySelectorAll('a.knowl')) { const f = document.createElement('span'); f.innerHTML = x.innerHTML; x.replaceWith(f) }
  const s = o.querySelector(':scope>summary');
  if (s) { const d = document.createElement('div'); d.className = 'tip'; d.innerHTML = '<b>' + s.innerHTML + '</b>'; s.replaceWith(d) }
  const near = a.closest('p,li,td,h1,h2,h3') || a;
  (near.closest('.tw') || (near.tagName === 'LI' ? near.closest('ul,ol') : near)).after(o);
  a.out = o; a.setAttribute('aria-expanded', 'true');
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (a.dataset.knowl !== undefined) { e.preventDefault(); toggleKnowl(a) }
  else if (a.dataset.go !== undefined) { pop.hidden = true; if (a.hash === location.hash) { e.preventDefault(); reveal(a.dataset.go) } }
});

/* ---------- hover a symbol to see what it means ---------- */
const pop = $('pop'), notn = JSON.parse($('notn').textContent); let hideT, showT, over = null;
const hideSoon = () => { clearTimeout(showT); hideT = setTimeout(() => pop.hidden = true, 180) };
pop.addEventListener('mouseenter', () => clearTimeout(hideT)); pop.addEventListener('mouseleave', hideSoon);
function explain(el) {
  const n = notn[el.dataset.notn]; if (!n) return;
  clearTimeout(hideT); pop.innerHTML = n; pop.hidden = false;
  const r = el.getBoundingClientRect(); // below the symbol, so that it never covers the text being read
  pop.style.left = Math.max(12, Math.min(innerWidth - pop.offsetWidth - 12, r.left)) + 'px';
  pop.style.top = (r.bottom + 6 + pop.offsetHeight > innerHeight ? r.top - pop.offsetHeight - 6 : r.bottom + 6) + 'px';
}
document.addEventListener('mouseover', e => {
  const el = e.target.closest?.('[data-notn]'); if (el === over) return;
  if (el) { over = el; clearTimeout(hideT); clearTimeout(showT); showT = setTimeout(() => explain(el), 200) }
  else if (over && !pop.contains(e.target)) { over = null; hideSoon() }
});
addEventListener('scroll', () => pop.hidden = true, { passive: true });

/* ---------- Sage cells: Sagebrush runs in the reader's browser, and loads on the first click ---------- */
let kernel = null, queue = Promise.resolve();
async function start() {
  const { WorkerKernel } = await import('./sagebrush/sagebrush-notebook.js');
  const k = new WorkerKernel({ createWorker: () => new Worker(new URL('sagebrush/sagebrush-worker.js', document.baseURI), { type: 'module' }) });
  k.start(); return k;
}
async function run(b) {
  const pre = b.closest('.run').previousElementSibling, code = pre.textContent; let o = b.closest('.run').nextElementSibling;
  if (!o?.classList.contains('out')) { o = document.createElement('pre'); o.className = 'out'; o.setAttribute('role', 'status'); b.closest('.run').after(o) }
  b.disabled = true; b.textContent = kernel ? 'Running…' : 'Loading Sagebrush…'; o.textContent = '';
  try {
    const k = await (kernel ??= start());
    await new Promise((done, fail) => k.execute(code, { mode: 'sage' }, {
      start() { b.textContent = 'Running…' }, out(t) { o.textContent += t }, interact() { }, input(p, reply) { reply('') },
      display(m) { o.textContent += (m['text/plain'] ?? '') + '\n' }, done, stopped(m) { fail(new Error(m || 'stopped')) }
    }));
    if (!o.textContent) o.textContent = '(no output)';
  } catch (e) { o.textContent += 'Sagebrush could not run this: ' + e.message; if (!o.textContent.includes('stopped')) kernel = null }
  b.disabled = false; b.textContent = 'Run';
}
for (const b of out.querySelectorAll('.run button')) b.onclick = () => queue = queue.then(() => run(b));
fromHash();
