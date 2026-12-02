const mod = await import('./film.js');
const draw = await mod.setup(document.getElementById('c'));
window.render = t => draw(t);
const q = new URLSearchParams(location.search);
render(q.get('t') ? +q.get('t') : 12); window.READY = true;
