import { textures } from './engine/toon.js';
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['400 80px Oleo', '800 80px Slab', '500 40px Jost', '600 40px Jost', '700 40px Jost', '62px Amiri'].map(f => document.fonts.load(f, 'Аа')));
await document.fonts.load('62px Amiri', 'الْقُرْآنِ');
textures();
const film = await import('./film.js');
window.DUR = film.DUR(); window.EV = film.events();
window.render = t => { g.setTransform(1, 0, 0, 1, 0, 0); film.renderFilm(g, t); };
window.READY = true;
