// Phone and tablet controls: left thumb joystick, right side drag to look, buttons.
export function setupTouch(game, input) {
  const $ = s => document.querySelector(s);
  const canvas = $('#world'), stick = $('#stick'), knob = $('#knob');
  let move = null, look = null;
  const enable = () => { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); game.touch = true; game.renderer.maxRatio = 1.2; game.renderer.shadows = false; $('#sShadow').checked = false; game.camera.dist = 7.5; } };
  if (matchMedia('(pointer: coarse)').matches) enable();
  addEventListener('touchstart', enable, { passive: true });
  const active = () => game.started && !game.talking && !game.ui.panel;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !active()) return;
    e.preventDefault(); enable(); canvas.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * .45 && !move) {
      move = { id: e.pointerId, x: e.clientX, y: e.clientY };
      stick.style.left = `${e.clientX}px`; stick.style.top = `${e.clientY}px`; stick.classList.add('on');
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', e => {
    if (move && e.pointerId === move.id) {
      let x = (e.clientX - move.x) / 55, y = (e.clientY - move.y) / 55; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      input.stick.x = x; input.stick.y = y; input.stick.run = l > 1.55;
      knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
    } else if (look && e.pointerId === look.id) {
      game.camera.rotate((e.clientX - look.x) * 1.8, (e.clientY - look.y) * 1.4); look.x = e.clientX; look.y = e.clientY;
    }
  });
  const release = e => {
    if (move && (!e || e.pointerId === move.id)) { move = null; input.stick.x = input.stick.y = 0; input.stick.run = false; knob.style.transform = ''; stick.classList.remove('on'); }
    if (look && (!e || e.pointerId === look.id)) look = null;
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  input.releaseTouch = () => release();
  document.querySelectorAll('[data-key]').forEach(b => {
    const code = b.dataset.key;
    b.addEventListener('pointerdown', e => { e.preventDefault(); input.edges.add(code); input.held.add(code); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => input.held.delete(code));
  });
  $('#prompt').addEventListener('pointerdown', e => { e.preventDefault(); input.edges.add(game.interaction?.key === 'Q' ? 'KeyQ' : 'KeyE'); });
  document.addEventListener('contextmenu', e => e.preventDefault());
}
