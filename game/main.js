// Starts the page: one canvas, one game, one loop.
import { Camera } from './view/oblique-camera.js';
import { Game } from './game-flow.js';
import { DRILLS } from './lab/drills.js';
import { listen } from './controls.js';
import { MOMENTS, reach } from './picture-moments.js';
import { speedOf } from './physics/friction-curl.js';
import { Sound } from './sound.js';
import { Hud } from './ui/scoreboard.js';
import { Menu } from './ui/menu.js';
import { theLamps } from './solid/lamps.js';
import { paintFront, paintScene } from './view/scene.js';

const SAVED = 'inkcurl.solved';
const canvas = document.querySelector('#ice'), ctx = canvas.getContext('2d'), status = document.querySelector('#status');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = new Sound(), camera = new Camera(), hud = new Hud(document);

const game = new Game((event, detail) => {
  if (event === 'knock') sound.knock(detail);
  if (event !== 'rest') return;
  status.textContent = game.drill ? `${detail}. ${game.passed ? 'Solved' : 'Not yet'}` : detail;
  if (game.passed && !frozen) try { localStorage.setItem(SAVED, JSON.stringify([...game.solved])); } catch { /* Private windows keep progress for this visit only. */ }
});
try { game.solved = new Set(JSON.parse(localStorage.getItem(SAVED) ?? '[]').filter((id) => DRILLS.some((drill) => drill.id === id))); } catch { /* Unreadable progress starts again. */ }

const menuNode = document.querySelector('#menu');
try { theLamps(); } catch (error) { menuNode.innerHTML = '<section class="front"><h1>INKCURL</h1><p></p></section>'; menuNode.querySelector('p').textContent = error.message; throw error; }
const menu = new Menu(menuNode, {
  play({ ends, hammer, rival }) { game.startMatch({ ends, hammer, players: ['human', rival], seed: Date.now() % 1e6 }); leaveMenu(); },
  drill(index) { game.startDrill(index); leaveMenu(); },
});
function leaveMenu() { menuNode.hidden = true; document.activeElement?.blur(); }
function openMenu() { game.toMenu(); menuNode.hidden = false; menu.show(game.solved); }

function act(name, data = {}) {
  ({
    review: () => game.toggleReview(), next: () => game.next(), retry: () => game.retry(), release: () => game.release(),
    rematch: () => game.rematch(), menu: openMenu, mute: () => sound.toggle(), handle: () => game.setAim({ handle: Number(data.handle) }),
  })[name]?.();
  document.activeElement?.blur();
}
document.querySelector('#over').addEventListener('click', ({ target }) => { const pressed = target.closest('[data-act]'); if (pressed) act(pressed.dataset.act, pressed.dataset); });
for (const kind of ['pointerdown', 'keydown']) window.addEventListener(kind, () => sound.wake());
listen(canvas, game, camera, act);

/** The front page holds still, so it is painted once for each size. */
let fronted = false;
function fit() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  camera.resize(innerWidth, innerHeight);
  fronted = false;
}
addEventListener('resize', fit);
fit();

function draw(dt, cut) {
  hud.show(game);
  if (game.phase === 'menu') { if (!fronted) paintFront(ctx, camera.width, camera.height); fronted = true; return; }
  fronted = false;
  camera.follow(game, dt, cut);
  paintScene(ctx, game, camera, game.clock, game.reviewing ? hud.words() : []);
}

let then = performance.now(), frozen = false;
function frame(now) {
  const dt = Math.min(0.1, (now - then) / 1000);
  then = now;
  if (!frozen) {
    game.update(dt); draw(dt, calm);
    const sliding = game.phase === 'slide' && game.thrown.stone.moving;
    sound.follow(sliding ? speedOf(game.thrown.stone) : 0, sliding ? game.sweep ?? 0 : 0, game.clock);
  }
  requestAnimationFrame(frame);
}

const moment = MOMENTS[new URLSearchParams(location.search).get('shot')];
if (moment) {
  menuNode.hidden = true; frozen = true;
  reach(game, moment);
  // The rink is at its sharpest once the camera has held still for a frame.
  draw(0, true); if (game.phase === 'over') game.update(1.7); draw(0, true); draw(0, true);
} else openMenu();
requestAnimationFrame(frame);
window.inkReady = true;
for (const kind of ['pointermove', 'pointerdown', 'keydown']) addEventListener(kind, () => document.documentElement.classList.add('used'), { once: true });
