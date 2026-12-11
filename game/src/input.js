// Ashen Spire — mouse and keyboard.
// One job: turn pointer and key events into named actions. It owns the
// hit-test (which hotspot rectangle the pointer is over) and nothing else;
// main.js decides what each action does.

export function attachInput(canvas, hooks) {
  // hooks: { click(action, data), hover(cardIndex|null), key(key) }
  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function hitTest(hotspots, x, y) {
    // Later hotspots sit on top: the hand is drawn after the background.
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const h = hotspots[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  canvas.addEventListener('click', (event) => {
    const { x, y } = toLocal(event);
    const hit = hitTest(hooks.hotspots(), x, y);
    if (hit) hooks.click(hit.action, hit.data);
  });

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toLocal(event);
    const hit = hitTest(hooks.hotspots(), x, y);
    hooks.hover(hit && hit.action === 'play-card' ? hit.data : null);
  });

  canvas.addEventListener('mouseleave', () => hooks.hover(null));

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key >= '1' && key <= '9') {
      hooks.key(`card-${Number(key) - 1}`);
      return;
    }
    const lower = key.toLowerCase();
    if (lower === 'e') hooks.key('end-turn');
    else if (lower === 'd') hooks.key('deck');
    else if (lower === 'm') hooks.key('mute');
    else if (key === 'Escape') hooks.key('escape');
    else if (key === 'Enter' || key === ' ') hooks.key('confirm');
  });
}
