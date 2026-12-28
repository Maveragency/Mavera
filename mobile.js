/* MAVERA : version téléphone (menu, films). Ne fait rien au-dessus de 820 px. */
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const petit = matchMedia('(max-width:820px)'), CALME = matchMedia('(prefers-reduced-motion: reduce)').matches, ECO = navigator.connection?.saveData, html = document.documentElement;
const header = $('header'), hero = $('#hero'), methode = $('#methode'), questions = $('#questions'), burger = $('.burger'), menu = $('#menu');

/* ---------- menu ---------- */
const fond = [$('main'), $('footer')];
function ouvre(o) { html.classList.toggle('menuouvert', o); document.body.classList.toggle('fige', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu'); menu.inert = !o; fond.forEach(x => x.inert = o); }
menu.inert = true; burger.addEventListener('click', () => ouvre(!html.classList.contains('menuouvert')));
menu.addEventListener('click', e => { if (e.target.closest('a')) ouvre(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && html.classList.contains('menuouvert')) { ouvre(false); burger.focus(); } });

/* ---------- défilement : accueil qui s'efface, couleur de la barre, repos de la 3D sous la feuille claire ---------- */
const services = $('#services'), fixe = $('#services .fixe'); let ton = '', h = -1, fin = -1;
function defile() {
  if (!petit.matches) return; const n = innerHeight, a = methode.getBoundingClientRect().top, b = questions.getBoundingClientRect().bottom;
  const k = borne(1 - scrollY / (n * .19)); if (k !== h) { h = k; hero.style.setProperty('--h', k.toFixed(3)); hero.style.visibility = k ? '' : 'hidden'; }
  const t = a <= 34 && b > 34 ? 'jour' : 'nuit'; if (t !== ton) { ton = t; header.dataset.m = t; }
  const q = borne((services.getBoundingClientRect().bottom / n - .86) / .13); if (q !== fin) { fin = q; fixe.style.opacity = q.toFixed(3); }
  window.__drap = a <= 0 && b >= n;
}
addEventListener('scroll', defile, { passive: true }); addEventListener('resize', defile);

/* ---------- films : titre au-dessus de la scène, barre d'avancement, la vidéo suit le doigt (le changement lui-même est dans couloir.js) ---------- */
let pret = false;
function films() {
  if (pret) return; pret = true; const salle = $('.salle'), podium = $('.podium'), tourne = $('.tourne'), tete = document.createElement('div'), fil = document.createElement('div');
  tete.className = 'mob rtete'; tete.innerHTML = '<h2>Nos films.</h2><p>Créés pour MAVERA. Mettez le son.</p>'; salle.before(tete); fil.className = 'mob fil'; fil.innerHTML = '<i></i>'; tourne.append(fil);
  const avance = x => { fil.firstChild.style.transform = `scaleX(${x})`; };
  for (const v of $$('.cadre video')) { v.addEventListener('timeupdate', () => { if (!v.loop && !v.muted && v.duration) avance(v.currentTime / v.duration); }); v.addEventListener('pause', () => salle.classList.toggle('pause', salle.classList.contains('joue'))); v.addEventListener('play', () => { salle.classList.remove('pause'); if (v.muted) avance(0); }); }
  let x0 = null, y0 = 0; const lache = () => { x0 = null; tourne.classList.remove('doigt'); podium.style.setProperty('--ry', '0deg'); };
  podium.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  podium.addEventListener('touchmove', e => { if (x0 === null || CALME || !petit.matches) return; const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0; if (Math.abs(dx) < Math.abs(dy)) return; tourne.classList.add('doigt'); podium.style.setProperty('--ry', borne(dx * .14, -26, 26).toFixed(1) + 'deg'); }, { passive: true });
  podium.addEventListener('touchend', lache); podium.addEventListener('touchcancel', lache);
}
function mode() { window.__mobile = petit.matches; if (petit.matches) { films(); defile(); } else { ouvre(false); window.__drap = false; hero.style.removeProperty('--h'); hero.style.visibility = fixe.style.opacity = ''; h = fin = -1; ton = ''; } }
petit.addEventListener('change', mode); mode();
})();
