// Loaded by the content scripts and the settings page.
globalThis.SpeedToggle = (() => {
  const MIN = 0.25;
  const MAX = 4;

  const DEFAULTS = {
    target: 2,
    step: 0.25,
    toggleKey: 'Backquote',
    fasterKey: 'BracketRight',
    slowerKey: 'BracketLeft',
    resetKey: 'Backslash',
    showButton: true,
    showOverlay: true,
    keepSpeed: true,
  };

  const PRESETS = [1.25, 1.5, 1.75, 2, 2.5, 3];

  const KEY_NAMES = {
    Backquote: '`', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
    Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
    Minus: '-', Equal: '=', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
  };

  const clamp = (rate) => Math.min(MAX, Math.max(MIN, Math.round(rate * 100) / 100));
  const same = (a, b) => Math.abs(a - b) < 0.001;
  const format = (rate) => `${Math.round(rate * 100) / 100}x`;

  // A shortcut is stored as physical key plus modifiers, e.g. "Shift+KeyS",
  // so it stays on the same key whatever the keyboard layout.
  const comboOf = (e) =>
    (e.ctrlKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') +
    (e.metaKey ? 'Meta+' : '') + (e.shiftKey ? 'Shift+' : '') + e.code;

  const keyLabel = (combo) =>
    combo
      .split('+')
      .map((part) => KEY_NAMES[part] ?? part.replace(/^(Key|Digit)/, ''))
      .join(' + ');

  return { MIN, MAX, DEFAULTS, PRESETS, clamp, same, format, comboOf, keyLabel };
})();
