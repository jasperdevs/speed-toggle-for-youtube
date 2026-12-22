const DURATION = 180;
const SPEEDS = [1.25, 1.5, 1.75, 2, 2.5, 3];
const PLAY = 'M7 4.500v15l12.500-7.500z';
const PAUSE = 'M6 5h4v14H6zm8 0h4v14h-4z';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const state = { scene: 'meadow', time: 0, rate: 1, target: 2, returnTo: 1, playing: !matchMedia('(prefers-reduced-motion: reduce)').matches };

const format = (rate) => `${Math.round(rate * 100) / 100}x`;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const isOn = () => state.rate === state.target;

// --- Player ---

let last = 0;
function frame(now) {
  const elapsed = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (state.playing) {
    state.time = (state.time + elapsed * state.rate) % DURATION;
    draw();
    requestAnimationFrame(frame);
  }
}

function draw() {
  drawScene(ctx, canvas.width, canvas.height, state.time, state.scene, state.rate);
  $('progress').value = state.time;
  $('progress').style.setProperty('--done', `${(state.time / DURATION) * 100}%`);
  const text = `${clock(state.time)} / ${clock(DURATION)}`;
  if ($('time').textContent !== text) $('time').textContent = text;
}

function setPlaying(playing) {
  const start = playing && !state.playing;
  state.playing = playing;
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  $('play').querySelector('path').setAttribute('d', playing ? PAUSE : PLAY);
  $('player').classList.toggle('paused', !playing);
  if (start) begin();
}

function begin() {
  last = performance.now();
  requestAnimationFrame(frame);
}

function setRate(rate) {
  state.rate = Math.min(4, Math.max(0.25, Math.round(rate * 100) / 100));
  render();
  draw();
}

function step(amount) {
  state.returnTo = 1;
  setRate(state.rate + amount);
}

const actions = {
  toggle() {
    if (isOn()) setRate(state.returnTo === state.target ? 1 : state.returnTo);
    else {
      state.returnTo = state.rate;
      setRate(state.target);
    }
  },
  faster: () => step(0.25),
  slower: () => step(-0.25),
  reset: () => setRate(1),
};

let readoutTimer;
function showReadout() {
  $('readout').textContent = format(state.rate);
  $('readout').classList.add('show');
  clearTimeout(readoutTimer);
  readoutTimer = setTimeout(() => $('readout').classList.remove('show'), 700);
}

function render() {
  $('label').textContent = format(state.target);
  $('toggle').setAttribute('aria-checked', isOn());
  $('toggle').setAttribute('aria-label', `${format(state.target)} speed`);
  $('now').textContent = format(state.rate);
  for (const item of $('speeds').children) item.setAttribute('aria-checked', Number(item.dataset.speed) === state.target);
}

for (const speed of SPEEDS) {
  const item = document.createElement('button');
  item.setAttribute('role', 'menuitemradio');
  item.dataset.speed = speed;
  item.innerHTML = `<svg viewBox="0 0 24 24"><path d="M9 16.200 4.800 12l-1.400 1.400L9 19 21 7l-1.400-1.400z"/></svg>${format(speed)}`;
  item.addEventListener('click', () => {
    const wasOn = isOn();
    state.target = speed;
    if (wasOn) setRate(speed);
    render();
    setMenu(false);
    $('caret').focus({ preventScroll: true });
  });
  $('speeds').append(item);
}

function setMenu(open) {
  $('menu').hidden = !open;
  $('caret').setAttribute('aria-expanded', open);
}

const togglePlay = () => setPlaying(!state.playing);
const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : $('player').requestFullscreen?.());

$('play').addEventListener('click', togglePlay);
canvas.addEventListener('click', () => ($('menu').hidden ? togglePlay() : setMenu(false)));
$('toggle').addEventListener('click', actions.toggle);
$('caret').addEventListener('click', () => setMenu($('menu').hidden));
$('slower').addEventListener('click', actions.slower);
$('faster').addEventListener('click', actions.faster);
$('fullscreen').addEventListener('click', toggleFullscreen);
$('progress').addEventListener('input', (e) => {
  state.time = e.target.valueAsNumber % DURATION;
  draw();
});
document.addEventListener('pointerdown', (e) => {
  if (!$('player').contains(e.target)) setMenu(false);
});

for (const button of document.querySelectorAll('.try')) {
  button.addEventListener('click', () => {
    actions[button.dataset.act]();
    showReadout();
  });
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  const speedKeys = { Backquote: () => e.repeat || actions.toggle(), BracketRight: actions.faster, BracketLeft: actions.slower, Backslash: actions.reset };
  const playerKeys = { KeyK: togglePlay, KeyF: toggleFullscreen, Escape: () => setMenu(false) };
  if (speedKeys[e.code]) {
    e.preventDefault();
    speedKeys[e.code]();
    showReadout();
  } else if (playerKeys[e.code] && !e.repeat) {
    playerKeys[e.code]();
  } else if (e.code === 'Space' && e.target === $('player')) {
    e.preventDefault();
    togglePlay();
  }
});

new ResizeObserver(() => {
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = canvas.clientWidth * scale;
  canvas.height = canvas.clientHeight * scale;
  draw();
}).observe(canvas);

// --- Scene picker ---

for (const scene of Object.keys(PALETTES)) {
  const chip = document.createElement('button');
  chip.className = 'filter';
  chip.textContent = scene[0].toUpperCase() + scene.slice(1);
  chip.setAttribute('aria-pressed', scene === state.scene);
  chip.addEventListener('click', () => {
    state.scene = scene;
    for (const other of $('scenes').children) other.setAttribute('aria-pressed', other === chip);
    draw();
  });
  $('scenes').append(chip);
}

// --- Feature thumbnails, which play on hover like YouTube's ---

document.querySelectorAll('[data-scene]').forEach((card, i) => {
  const thumb = document.createElement('div');
  thumb.className = 'thumb';
  thumb.setAttribute('aria-hidden', 'true');
  thumb.innerHTML = `<canvas width="640" height="360"></canvas><span class="readout show">${card.dataset.pill}</span>`;
  card.prepend(thumb);
  const thumbCtx = thumb.firstChild.getContext('2d');
  const rate = card.dataset.pill === '1x' ? 1 : 2;
  let time = 20 + i * 23;
  let previous = 0;
  const paint = () => drawScene(thumbCtx, 640, 360, time, card.dataset.scene, rate);
  const tick = (now) => {
    time += (Math.min(now - previous, 100) / 1000) * rate;
    previous = now;
    paint();
    if (card.matches(':hover')) requestAnimationFrame(tick);
  };
  card.addEventListener('mouseenter', () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    previous = performance.now();
    requestAnimationFrame(tick);
  });
  paint();
});

// Stop drawing the demo while it is off screen.
let autoPaused = false;
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting && state.playing) {
    autoPaused = true;
    setPlaying(false);
  } else if (entry.isIntersecting && autoPaused) {
    autoPaused = false;
    setPlaying(true);
  }
}).observe($('player'));

render();
draw();
setPlaying(state.playing);
if (state.playing) begin();
