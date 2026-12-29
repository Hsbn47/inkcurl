// Mouse and keyboard. Before release they aim, and while the stone slides the same hold sweeps.
const NUDGE = 0.08, WEIGHT = 0.01, FULL_PULL = 0.42;

export function listen(stage, game, camera, act) {
  let pulling = null;
  const nudge = (dx, dy) => game.setAim({ spot: { x: game.aim.spot.x + dx, y: game.aim.spot.y + dy } });

  stage.addEventListener('pointermove', (event) => {
    if (!game.aimable) return;
    if (pulling === null) game.setAim({ spot: camera.toIce(event.clientX, event.clientY) });
    else game.setAim({ power: (pulling - event.clientX) / (window.innerWidth * FULL_PULL) });
  });
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    if (game.phase === 'slide') game.held = true;
    else if (game.aimable) { pulling = event.clientX; game.setAim({ power: 0 }); }
  });
  const lift = () => {
    game.held = false;
    if (pulling === null) return;
    pulling = null;
    if (game.aimable && game.aim.power > 0.02) game.release();
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);

  window.addEventListener('keydown', (event) => {
    if (game.phase === 'menu' || event.ctrlKey || event.metaKey) return;
    const onButton = document.activeElement instanceof HTMLButtonElement;
    if (event.code === 'Space' && game.phase === 'slide') { game.held = true; event.preventDefault(); return; }
    if ((event.code === 'Space' || event.code === 'Enter') && onButton) return;
    const small = event.shiftKey ? 0.25 : 1;
    const keys = {
      ArrowUp: () => nudge(0, -NUDGE * small), ArrowDown: () => nudge(0, NUDGE * small), KeyA: () => nudge(-NUDGE * small, 0), KeyD: () => nudge(NUDGE * small, 0),
      ArrowLeft: () => game.setAim({ power: game.aim.power - WEIGHT * small }), ArrowRight: () => game.setAim({ power: game.aim.power + WEIGHT * small }),
      KeyQ: () => game.setAim({ handle: -1 }), KeyE: () => game.setAim({ handle: 1 }),
      Enter: () => (game.phase === 'aim' && !game.byCaptain ? game.release() : act(game.reviewing && game.match ? 'review' : 'next')),
      KeyR: () => act('review'), KeyM: () => act('mute'), Escape: () => act(game.reviewing && game.match ? 'review' : 'menu'),
    };
    if (!keys[event.code]) return;
    event.preventDefault(); keys[event.code]();
  });
  window.addEventListener('keyup', (event) => { if (event.code === 'Space') { if (game.phase === 'slide') event.preventDefault(); game.held = false; } });
  window.addEventListener('blur', lift);
}
