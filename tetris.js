/* The About page background: a real 40-line Tetris game, redrawn from the replay.
   tetris.json holds every change to the board as [milliseconds, square, value, square, value, ...].
   Squares count from the top left, 10 to a row. Values: 0 empty, 1-7 a piece, 8+ where it will land. */
(async () => {
  const canvas = document.getElementById('tetris'), button = document.getElementById('tetris-play');
  const g = canvas.getContext('2d');
  const { frames } = await fetch('tetris.json?v=2').then(r => r.json());
  const LAST = frames.at(-1)[0], HOLD = 3000;          // rest on the last board before starting again
  const board = new Uint8Array(200);
  let next = 0, time = 0, before = 0, playing = false, size = 0;

  function goTo(t) {
    if (t < time) { board.fill(0); next = 0; }
    time = t;
    let changed = false;
    for (; next < frames.length && frames[next][0] <= t; next++, changed = true) {
      const f = frames[next];
      for (let i = 1; i < f.length; i += 2) board[f[i]] = f[i + 1];
    }
    return changed;
  }

  function draw() {
    const style = getComputedStyle(canvas), fills = style.getPropertyValue('--fills').split(',');
    const s = size;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.lineWidth = Math.max(1, Math.round(devicePixelRatio));
    board.forEach((v, k) => {
      const x = k % 10 * s + .5, y = Math.floor(k / 10) * s + .5;
      if (v && v < 8) { g.fillStyle = fills[v - 1]; g.fillRect(x, y, s, s); }
      g.strokeStyle = style.getPropertyValue(v ? (v < 8 ? '--edge' : '--ghost') : '--empty');
      if (!v) g.strokeRect(x, y, s, s);
    });
    // filled squares last, so their edges sit on top of the empty grid
    board.forEach((v, k) => {
      if (!v) return;
      g.strokeStyle = style.getPropertyValue(v < 8 ? '--edge' : '--ghost');
      g.strokeRect(k % 10 * s + .5, Math.floor(k / 10) * s + .5, s, s);
    });
  }

  function fit() {
    size = Math.max(4, Math.floor(canvas.clientWidth * devicePixelRatio / 10));
    canvas.width = size * 10 + 2;
    canvas.height = size * 20 + 2;
    draw();
  }

  function tick(now) {
    if (!playing) return;
    const t = time + Math.min(now - before, 100);      // don't leap ahead after the tab was hidden
    before = now;
    if (goTo(t > LAST + HOLD ? 0 : t)) draw();
    requestAnimationFrame(tick);
  }

  function play(on) {
    playing = on;
    button.textContent = on ? 'Pause' : 'Play';
    if (on) { before = performance.now(); requestAnimationFrame(tick); }
  }

  button.addEventListener('click', () => play(!playing));
  addEventListener('resize', fit);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  goTo(still ? 15000 : 0);                             // no motion wanted: show one full board
  fit();
  document.getElementById('tetris-note').hidden = false;
  play(!still);
})();
