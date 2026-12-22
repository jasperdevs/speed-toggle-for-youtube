const ST = globalThis.SpeedToggle;
const OTHER_SITES = { origins: ['*://*/*'] };
const STEPS = [0.05, 0.1, 0.25, 0.5];
const ACTIONS = { toggleKey: 'Toggle speed', fasterKey: 'Faster', slowerKey: 'Slower', resetKey: 'Back to 1x' };
// Keys YouTube already uses in its player.
const YOUTUBE_KEYS = /^(Key[KJLFTCMIO]|Digit\d|Space|Arrow\w+|Comma|Period|Slash|Home|End|Shift\+(Comma|Period|Slash|KeyN|KeyP))$/;

const $ = (selector) => document.querySelector(selector);
const keyButtons = [...document.querySelectorAll('.key')];
const switches = [...document.querySelectorAll('[data-setting]')];
const custom = $('#custom');
const note = $('#key-note');

let settings = { ...ST.DEFAULTS };
let recording = null;

if (location.hash === '#page') document.documentElement.classList.add('page');

const save = (changes) => chrome.storage.sync.set(changes);

function chips(container, values, name, label) {
  for (const value of values) {
    const chip = document.createElement('button');
    chip.setAttribute('role', 'radio');
    chip.textContent = label(value);
    chip.dataset.value = value;
    chip.addEventListener('click', () => save({ [name]: value }));
    container.append(chip);
  }
}
chips($('#target'), ST.PRESETS, 'target', ST.format);
chips($('#step'), STEPS, 'step', String);

function render() {
  for (const name of ['target', 'step']) {
    for (const chip of $(`#${name}`).children) {
      chip.setAttribute('aria-checked', String(Number(chip.dataset.value) === settings[name]));
    }
  }
  if (document.activeElement !== custom) custom.value = settings.target;
  for (const input of switches) input.checked = settings[input.dataset.setting];
  for (const button of keyButtons) {
    const name = button.dataset.key;
    const active = recording === button;
    const label = settings[name] ? ST.keyLabel(settings[name]) : 'Not set';
    button.classList.toggle('recording', active);
    button.textContent = active ? 'Press a key' : label;
    button.setAttribute('aria-label', `${ACTIONS[name]} shortcut: ${button.textContent}`);
  }
}

custom.addEventListener('change', () => {
  const value = custom.valueAsNumber;
  if (value) save({ target: ST.clamp(value) });
  custom.value = value ? ST.clamp(value) : settings.target;
});

for (const input of switches) {
  input.addEventListener('change', () => save({ [input.dataset.setting]: input.checked }));
}

// --- Recording a shortcut ---

function record(button) {
  recording = button;
  note.textContent = button ? 'Esc to cancel, Backspace to remove.' : 'Click a shortcut to change it.';
  render();
}

for (const button of keyButtons) {
  button.addEventListener('click', () => record(recording === button ? null : button));
  button.addEventListener('blur', () => recording === button && record(null));
}

addEventListener(
  'keydown',
  (e) => {
    if (!recording) return;
    if (e.key === 'Tab') return;
    e.preventDefault();
    e.stopPropagation();
    if (/^(Shift|Control|Alt|Meta)/.test(e.code) || !e.code) return;

    const name = recording.dataset.key;
    if (e.key === 'Escape') return record(null);
    if (e.key === 'Backspace') {
      save({ [name]: '' });
      return record(null);
    }

    const combo = ST.comboOf(e);
    const taken = Object.keys(ACTIONS).find((other) => other !== name && settings[other] === combo);
    if (taken) {
      note.textContent = `${ST.keyLabel(combo)} is already used for “${ACTIONS[taken]}”. Press another key.`;
      return;
    }
    save({ [name]: combo });
    record(null);
    if (YOUTUBE_KEYS.test(combo)) {
      note.textContent = `Saved. ${ST.keyLabel(combo)} is also a YouTube shortcut, and this will replace it.`;
    }
  },
  true,
);

// --- Other sites ---

const otherSites = $('#other-sites');
const showOtherSites = async () => (otherSites.checked = await chrome.permissions.contains(OTHER_SITES));
otherSites.addEventListener('change', async () => {
  await (otherSites.checked ? chrome.permissions.request(OTHER_SITES) : chrome.permissions.remove(OTHER_SITES));
  showOtherSites();
});
showOtherSites();

$('#defaults').addEventListener('click', () => save(ST.DEFAULTS));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return;
  for (const [name, { newValue }] of Object.entries(changes)) settings[name] = newValue ?? ST.DEFAULTS[name];
  render();
});
chrome.storage.sync.get(ST.DEFAULTS).then((stored) => {
  settings = stored;
  render();
});
