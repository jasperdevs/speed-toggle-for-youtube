const REPO = 'https://github.com/jasperdevs/speed-toggle-for-youtube';
const DURATION = 180;
const SPEEDS = [1.25, 1.5, 1.75, 2, 2.5, 3];
const PLAY = 'M7 4.500v15l12.500-7.500z';
const PAUSE = 'M6 5h4v14H6zm8 0h4v14h-4z';

const KEYS = '<dl class="keys"><dt><kbd>`</kbd></dt><dd>Toggle speed on or off</dd><dt><kbd>]</kbd></dt><dd>Faster by 0.25</dd><dt><kbd>[</kbd></dt><dd>Slower by 0.25</dd><dt><kbd>\\</kbd></dt><dd>Back to 1x</dd></dl>';

const FEATURES = [
  { id: 'toggle', tag: 'Speed', scene: 'meadow', length: '0:01', title: 'Press ` for 2x. Press it again to go back.', note: 'Try it now, this player works',
    body: `<p>Press <kbd>\`</kbd> or click the toggle in the player above. The extension adds the same toggle to YouTube, next to autoplay.</p><p>It remembers the speed you were on, so turning it off takes you back to 1.25x if that is where you started.</p>` },
  { id: 'speed', tag: 'Speed', scene: 'sunset', length: '3x', title: 'Pick what the toggle does', note: '1.25x to 3x, or a custom speed', menu: true,
    body: '<p>Click the arrow beside the toggle to choose its speed. You can set any speed from 0.25x to 4x in settings.</p><p>Your speed can carry over to the next video, or each one can start at 1x.</p>' },
  { id: 'shortcuts', tag: 'Shortcuts', scene: 'night', length: '4 keys', title: 'Change speed without the mouse', note: 'All four keys can be changed',
    body: `<p>These work on this page too:</p>${KEYS}<p>You can change every key, and how much each press adds.</p>` },
  { id: 'settings', tag: 'Settings', scene: 'snow', length: '1 page', title: 'Settings on one simple page', note: 'Light and dark, like YouTube', image: true,
    body: '<p>Click the extension icon to set the toggle speed, shortcuts and step size. You can also hide the button or the speed shown on the video.</p>' },
  { id: 'other-sites', tag: 'Settings', scene: 'desert', length: 'Optional', title: 'Use the same keys on other sites', note: 'Off until you turn it on',
    body: '<p>Turn on <b>Use shortcuts on other sites</b> in settings to control videos elsewhere. Chrome asks for your permission first.</p><p>The toggle button itself is only for YouTube.</p>' },
  { id: 'install', tag: 'Install', scene: 'meadow', length: '4 steps', title: 'Install Speed Toggle', note: 'Chrome, Edge, Brave and Helium',
    body: `<ol><li><a href="${REPO}/archive/refs/heads/main.zip">Download the zip</a> and unzip it.</li><li>Open <code>chrome://extensions</code> and turn on <b>Developer mode</b>.</li><li>Click <b>Load unpacked</b> and choose the <code>extension</code> folder.</li><li>Reload any YouTube tabs you have open.</li></ol><p>You need Chrome 123 or later, or a browser based on it.</p>` },
];

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const state = { feature: FEATURES[0], time: 0, rate: 1, target: 2, returnTo: 1, playing: !matchMedia('(prefers-reduced-motion: reduce)').matches };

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
  drawScene(ctx, canvas.width, canvas.height, state.time, state.feature.scene, state.rate);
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

const actions = {
  toggle() {
    if (isOn()) setRate(state.returnTo === state.target ? 1 : state.returnTo);
    else {
      state.returnTo = state.rate;
      setRate(state.target);
    }
  },
  step(amount) {
    state.returnTo = 1;
    setRate(state.rate + amount);
  },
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
const toggleTheater = () => {
  $('watch').classList.toggle('theater');
};
const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : $('player').requestFullscreen?.());

$('play').addEventListener('click', togglePlay);
canvas.addEventListener('click', () => ($('menu').hidden ? togglePlay() : setMenu(false)));
$('toggle').addEventListener('click', actions.toggle);
$('caret').addEventListener('click', () => setMenu($('menu').hidden));
$('slower').addEventListener('click', () => actions.step(-0.25));
$('faster').addEventListener('click', () => actions.step(0.25));
$('theater').addEventListener('click', toggleTheater);
$('fullscreen').addEventListener('click', toggleFullscreen);
$('progress').addEventListener('input', (e) => {
  state.time = e.target.valueAsNumber % DURATION;
  draw();
});
document.addEventListener('pointerdown', (e) => {
  if (!$('player').contains(e.target)) setMenu(false);
});

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.target.matches('input[type="search"]')) return;
  const speedKeys = { Backquote: () => e.repeat || actions.toggle(), BracketRight: () => actions.step(0.25), BracketLeft: () => actions.step(-0.25), Backslash: actions.reset };
  const playerKeys = { KeyK: togglePlay, KeyT: toggleTheater, KeyF: toggleFullscreen, Escape: () => setMenu(false) };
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

// --- Features, shown as a list of videos ---

let filter = 'All';

for (const feature of FEATURES) {
  const card = document.createElement('a');
  card.className = 'card';
  card.href = `#${feature.id}`;
  card.innerHTML = `<span class="thumb"><canvas width="336" height="188"></canvas><span class="length">${feature.length}</span></span><span class="meta"><strong>${feature.title}</strong><span>${feature.note}</span></span>`;
  drawScene(card.querySelector('canvas').getContext('2d'), 336, 188, 20 + FEATURES.indexOf(feature) * 23, feature.scene, FEATURES.indexOf(feature) % 2 ? 1 : 2);
  feature.card = card;
  $('list').append(card);
}

for (const tag of ['All', ...new Set(FEATURES.map((f) => f.tag))]) {
  const chip = document.createElement('button');
  chip.className = 'filter';
  chip.textContent = tag;
  chip.addEventListener('click', () => {
    filter = tag;
    applyFilter();
  });
  $('chips').append(chip);
}

function applyFilter() {
  const query = $('search').value.trim().toLowerCase();
  let shown = 0;
  for (const feature of FEATURES) {
    const text = `${feature.title} ${feature.note} ${feature.tag} ${feature.body.replace(/<[^>]+>/g, ' ')}`.toLowerCase();
    const visible = (filter === 'All' || feature.tag === filter) && text.includes(query);
    feature.card.hidden = !visible;
    shown += visible;
  }
  $('empty').hidden = shown > 0;
  for (const chip of $('chips').children) chip.setAttribute('aria-pressed', chip.textContent === filter);
}

$('search').addEventListener('input', () => {
  filter = 'All';
  applyFilter();
});
document.querySelector('.search').addEventListener('submit', (e) => {
  e.preventDefault();
  FEATURES.find((f) => !f.card.hidden)?.card.click();
});

function open(feature, { scroll = true } = {}) {
  state.feature = feature;
  state.time = 0;
  $('title').textContent = feature.title;
  $('description').innerHTML = `<p class="stats">${feature.note}</p>${feature.body}`;
  $('poster').hidden = !feature.image;
  for (const { card } of FEATURES) card.toggleAttribute('aria-current', card === feature.card);
  setMenu(Boolean(feature.menu));
  draw();
  if (!scroll) return;
  // Install is something to read, so bring its steps into view.
  if (feature.id === 'install') $('title').scrollIntoView({ block: 'center' });
  else scrollTo({ top: 0 });
}

const fromHash = () => FEATURES.find((f) => `#${f.id}` === location.hash);
addEventListener('hashchange', () => open(fromHash() ?? FEATURES[0]));
// Choosing the feature already open still brings it back into view.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) open(fromHash());
});

$('share').addEventListener('click', async () => {
  const label = $('share').querySelector('span');
  await navigator.clipboard.writeText(location.href);
  label.textContent = 'Copied';
  setTimeout(() => (label.textContent = 'Share'), 1500);
});

open(fromHash() ?? FEATURES[0], { scroll: location.hash === '#install' });
applyFilter();
render();
setPlaying(state.playing);
if (state.playing) begin();
