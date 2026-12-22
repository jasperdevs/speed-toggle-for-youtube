// The demo "footage": a toggle on wheels driving through a landscape.
// Everything is a function of time, so seeking and speed changes just work.
const PALETTES = {
  meadow: { sky: ['#4ba3e3', '#d8f0ff'], sun: '#fff4c2', hills: ['#a5d6a0', '#6dbb6a', '#3f9a4d'], road: '#4a4f57', tree: '#2c7a3c' },
  sunset: { sky: ['#4b2a7b', '#ff9a62'], sun: '#ffe08a', hills: ['#c0567a', '#8a3b6b', '#5a2856'], road: '#2f2238', tree: '#3c1a44' },
  night: { sky: ['#070b24', '#27356f'], sun: '#eef1ff', hills: ['#2b3a72', '#1d2a58', '#121c40'], road: '#0c1226', tree: '#0d1733', stars: true },
  desert: { sky: ['#f0a04b', '#ffe6bd'], sun: '#fff7de', hills: ['#e8b36f', '#d18d4c', '#b06c38'], road: '#6b4a38', tree: '#5d7a3a' },
  snow: { sky: ['#8db7d9', '#eef6fc'], sun: '#ffffff', hills: ['#dbe8f3', '#bfd4e6', '#f7fbff'], road: '#66717e', tree: '#3d6b62' },
};

function drawScene(ctx, width, height, time, paletteName, rate = 1) {
  const p = PALETTES[paletteName];
  const u = height / 100; // everything is sized in hundredths of the height
  const mod = (a, b) => ((a % b) + b) % b;
  const circle = (x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.75);
  sky.addColorStop(0, p.sky[0]);
  sky.addColorStop(1, p.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  if (p.stars) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.4 + 0.4 * Math.sin(time * 2 + i);
      circle(mod(i * 137.5 * u - time * u * 0.3, width), mod(i * 29.7, 55) * u, 0.25 * u);
    }
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = p.sun;
  circle(width * 0.76, 24 * u, 8 * u);

  p.hills.forEach((color, i) => {
    const shift = time * u * [2, 6, 14][i];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 8; x += 8) {
      const s = (x + shift) / u;
      const y = 54 + i * 10 + Math.sin(s / (26 - i * 4)) * (7 - i * 1.5) + Math.sin(s / 11 + i * 2) * 1.8;
      ctx.lineTo(x, y * u);
    }
    ctx.lineTo(width, height);
    ctx.fill();
  });

  const travel = time * u * 46;
  const gap = 38 * u;
  for (let i = -1; i < width / gap + 2; i++) {
    const n = Math.floor(travel / gap) + i;
    const size = (9 + mod(n * 7.3, 6)) * u;
    const x = i * gap - mod(travel, gap) + mod(n * 13.7, 14) * u;
    ctx.fillStyle = p.tree;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.42, 83 * u);
    ctx.lineTo(x, 83 * u - size * 1.7);
    ctx.lineTo(x + size * 0.42, 83 * u);
    ctx.fill();
  }

  ctx.fillStyle = p.road;
  ctx.fillRect(0, 82 * u, width, 18 * u);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let x = -mod(travel, 16 * u); x < width; x += 16 * u) ctx.fillRect(x, 90 * u, 8 * u, 0.9 * u);

  // The car: the extension's toggle, on wheels.
  const cx = width * 0.4;
  const cy = 75 * u + Math.sin(time * 9) * 0.35 * u;
  if (rate > 1) {
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    for (let i = 0; i < 4; i++) {
      const length = (6 + mod(time * 30 + i * 7, 9)) * u * Math.min(rate - 0.5, 2.2);
      ctx.fillRect(cx - 18 * u - length, cy - 6 * u + i * 3.6 * u, length, 0.7 * u);
    }
  }
  ctx.fillStyle = '#f03';
  ctx.beginPath();
  ctx.roundRect(cx - 17 * u, cy - 10 * u, 34 * u, 19 * u, 7 * u);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(cx - 13 * u, cy - 6.5 * u, 26 * u, 12 * u, 6 * u);
  ctx.fill();
  ctx.fillStyle = '#0f0f0f';
  circle(cx + (rate > 1 ? 7 : -7) * u, cy - 0.5 * u, 4.6 * u);
  for (const x of [cx - 9 * u, cx + 9 * u]) {
    ctx.fillStyle = '#0f0f0f';
    circle(x, cy + 10 * u, 4.4 * u);
    ctx.fillStyle = '#ddd';
    circle(x, cy + 10 * u, 1.9 * u);
    const spin = time * 11;
    ctx.fillStyle = '#0f0f0f';
    circle(x + Math.cos(spin) * 1.1 * u, cy + 10 * u + Math.sin(spin) * 1.1 * u, 0.6 * u);
  }
}
