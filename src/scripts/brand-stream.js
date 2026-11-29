// All positions are local to the strip between the projected dial center and the K tile.
export function createBrandStream(canvas) {
  const ctx = canvas.getContext('2d');
  const glyphs = ['+', '◇', '=', '×', '∴', '/', '□', '≠', '△', '∷', '±'];
  const particleCount = 25;
  const particles = Array.from({ length: particleCount }, (_, index) => ({
    progress: (index + Math.random()) / particleCount,
    period: 17 + Math.random() * 6,
    row: Math.floor(Math.random() * 15),
    glyph: Math.floor(Math.random() * glyphs.length),
    glyphStep: 1 + Math.floor(Math.random() * (glyphs.length - 1)),
    changeInterval: 1.4 + Math.random() * 0.8,
    size: 0.12 + Math.random() * 0.10,
  }));
  let width = 0;
  let height = 0;
  let lastTime = 0;
  const columns = 10;
  const arrivals = new Float32Array(15 * columns);

  function draw(time) {
    lastTime = time;
    if (!ctx || !height) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#293fd2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const step = height / 15;
    const gridStart = width - columns * step;
    arrivals.fill(0);
    for (const p of particles) {
      const age = time / p.period + p.progress;
      const t = age % 1;
      const cycle = Math.floor(age);
      const row = (p.row + cycle * 7) % 15;
      const x = t * (width + step);
      const spread = Math.min(1, 0.18 + t * 1.6);
      const y = height / 2 + (row - 7) * step * spread;
      const approach = x / gridStart;
      const dots = Math.min(1, Math.max(0, (approach - 0.65) / 0.35));
      const opacity = Math.min(1, t * 3) * (0.23 + t * 0.66);
      if (dots < 1) {
        const phase = t * p.period / p.changeInterval;
        const blend = Math.max(0, (phase % 1 - 0.90) / 0.10);
        const index = p.glyph + cycle + Math.floor(phase) * p.glyphStep;
        const ink = Math.min(1, approach * 5) * (0.56 + 0.30 * approach) * (1 - dots);
        ctx.font = (height * p.size) + 'px monospace';
        ctx.globalAlpha = ink * (1 - blend);
        ctx.fillText(glyphs[index % glyphs.length], x, y);
        if (blend > 0) {
          ctx.globalAlpha = ink * blend;
          ctx.fillText(glyphs[(index + p.glyphStep) % glyphs.length], x, y);
        }
      }
      ctx.globalAlpha = opacity * dots;
      const depth = Math.max(0, (x - gridStart) / (width - gridStart));
      const size = step * (0.32 + 0.68 * depth);
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
      const gridX = (x - gridStart) / step - 0.5;
      for (let col = Math.max(0, Math.ceil(gridX - 1.5)); col <= Math.min(columns - 1, gridX + 1.5); col++) {
        const index = row * columns + col;
        const strength = 1 - Math.abs(gridX - col) / 1.5;
        arrivals[index] = Math.max(arrivals[index], strength * strength);
      }
    }

    // Keep the halftone in place; only cells touched by an incoming dot briefly fill out.
    for (let col = 0; col < columns - 1; col++) {
      const density = (col + 1) / columns;
      for (let row = 0; row < 15; row++) {
        if ((col * 13 + row * 7) % 17 > 3 + density * 14) continue;
        const arrival = arrivals[row * columns + col] * (1 - density);
        const size = step * (0.24 + 0.79 * density + 0.22 * arrival);
        const inset = (step - size) / 2;
        ctx.globalAlpha = 0.4 + density * 0.6 + 0.3 * arrival;
        ctx.fillRect(gridStart + col * step + inset, row * step + inset, size, size);
      }
    }
    ctx.globalAlpha = 1;
    // The last column is solid and extends underneath the wordmark.
    ctx.fillRect(width - step, 0, step, height);
  }

  new ResizeObserver(() => {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    if (!ctx || !width || !height) return;
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    draw(lastTime);
  }).observe(canvas);
  return draw;
}
