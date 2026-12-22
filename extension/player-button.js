// The toggle and its dropdown inside YouTube's player controls.
(() => {
  const ST = globalThis.SpeedToggle;
  const { speed } = ST;
  const SVG = 'http://www.w3.org/2000/svg';

  let ui = null;
  let waiting = null;

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(props)) {
      if (name in node) node[name] = value;
      else node.setAttribute(name, value);
    }
    node.append(...children);
    return node;
  }

  function icon(path) {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const shape = document.createElementNS(SVG, 'path');
    shape.setAttribute('d', path);
    svg.append(shape);
    return svg;
  }

  const CHECK = 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z';
  const CARET = 'M7 14.5l5-5 5 5z';

  function build() {
    const label = el('span', { className: 'spt-label' });
    const toggle = el(
      'button',
      { className: 'spt-toggle', type: 'button', role: 'switch' },
      el('span', { className: 'spt-track' }, el('span', { className: 'spt-knob' }), label),
    );
    const caret = el(
      'button',
      { className: 'spt-caret', type: 'button', 'aria-haspopup': 'true', 'aria-label': 'Choose toggle speed', 'data-tip': 'Toggle speed' },
      icon(CARET),
    );
    const root = el('div', { className: 'spt-root' }, toggle, caret);

    const items = ST.PRESETS.map((rate) => {
      const item = el('button', { className: 'spt-item', type: 'button', role: 'menuitemradio' }, icon(CHECK), ST.format(rate));
      item.addEventListener('click', () => {
        chrome.storage.sync.set({ target: rate });
        closeMenu(true);
      });
      return { rate, item };
    });

    const now = el('span', { className: 'spt-now' });
    const slower = el('button', { className: 'spt-step', type: 'button', 'aria-label': 'Slower' }, '−');
    const faster = el('button', { className: 'spt-step', type: 'button', 'aria-label': 'Faster' }, '+');
    slower.addEventListener('click', () => speed.run('slower'));
    faster.addEventListener('click', () => speed.run('faster'));

    const more = el('button', { className: 'spt-item spt-more', type: 'button', role: 'menuitem' }, 'Settings');
    more.addEventListener('click', () => {
      chrome.runtime.sendMessage('open-settings');
      closeMenu();
    });

    const menu = el(
      'div',
      { className: 'spt-menu', role: 'menu', hidden: true, 'aria-label': 'Toggle speed' },
      el('div', { className: 'spt-title' }, 'Toggle speed'),
      ...items.map(({ item }) => item),
      el('div', { className: 'spt-row' }, el('span', { className: 'spt-row-label' }, 'Now'), slower, now, faster),
      more,
    );

    toggle.addEventListener('click', () => speed.run('toggle'));
    caret.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
    // Keep YouTube from treating clicks in the menu as clicks on the video.
    for (const type of ['click', 'dblclick', 'mousedown', 'wheel']) {
      menu.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    }
    menu.addEventListener('keydown', onMenuKey);

    return { root, toggle, label, caret, menu, items, now };
  }

  function onMenuKey(e) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      const buttons = [...ui.menu.querySelectorAll('button')];
      const next = buttons.indexOf(document.activeElement) + step;
      buttons[(next + buttons.length) % buttons.length].focus();
    } else if (e.key === 'Escape') {
      closeMenu(true);
    } else if (e.key !== 'Enter' && e.key !== ' ') {
      return;
    }
    if (step || e.key === 'Escape') e.preventDefault();
    e.stopPropagation();
  }

  function onOutsideClick(e) {
    if (!ui.menu.contains(e.target) && !ui.caret.contains(e.target)) closeMenu();
  }

  function openMenu() {
    const player = ui.root.closest('.html5-video-player');
    if (ui.menu.parentNode !== player) player.append(ui.menu);
    ui.menu.hidden = false;
    const box = player.getBoundingClientRect();
    const anchor = ui.root.getBoundingClientRect();
    const right = box.right - anchor.right;
    ui.menu.style.right = `${Math.max(12, Math.min(right, box.width - ui.menu.offsetWidth - 12))}px`;
    ui.menu.style.bottom = `${box.bottom - anchor.top + 12}px`;
    ui.menu.style.maxHeight = `${anchor.top - box.top - 24}px`;
    ui.caret.setAttribute('aria-expanded', 'true');
    (ui.items.find(({ rate }) => rate === speed.settings.target)?.item ?? ui.items[0].item).focus({ preventScroll: true });
    document.addEventListener('pointerdown', onOutsideClick, true);
  }

  function closeMenu(refocus = false) {
    ui.menu.hidden = true;
    ui.caret.setAttribute('aria-expanded', 'false');
    if (refocus) ui.caret.focus({ preventScroll: true });
    document.removeEventListener('pointerdown', onOutsideClick, true);
  }

  function render() {
    if (!speed.settings.showButton) {
      if (ui?.root.isConnected) {
        closeMenu();
        ui.root.remove();
      }
      return;
    }
    if (!ui?.root.isConnected) return mount();

    const video = ui.root.closest('.html5-video-player').querySelector('video');
    if (!video) return;
    const { target, toggleKey } = speed.settings;
    const name = ST.format(target);
    const tip = toggleKey ? `${name} speed (${ST.keyLabel(toggleKey)})` : `${name} speed`;
    ui.label.textContent = name;
    ui.toggle.setAttribute('aria-checked', String(speed.isOn(video)));
    ui.toggle.setAttribute('aria-label', tip);
    ui.toggle.setAttribute('data-tip', tip);
    ui.now.textContent = ST.format(video.playbackRate);
    for (const { rate, item } of ui.items) item.setAttribute('aria-checked', String(rate === target));
  }

  function mount() {
    if (!speed.settings.showButton || ui?.root.isConnected) return true;
    const controls = document.querySelector('#movie_player .ytp-right-controls');
    if (!controls) return false;
    // Left behind if the extension was updated while this page was open.
    document.querySelectorAll('.spt-root, .spt-menu').forEach((node) => node.remove());
    ui ??= build();
    // Newer players group the buttons; older ones keep them in one row.
    const group = controls.querySelector('.ytp-right-controls-left') ?? controls;
    const autoplay = group.querySelector(':scope > .ytp-autonav-toggle, :scope > [data-tooltip-target-id="ytp-autonav-toggle-button"]');
    group.insertBefore(ui.root, autoplay ?? group.firstChild);
    render();
    return true;
  }

  // Watch the page only until the player shows up, then stop.
  function mountWhenReady() {
    waiting?.disconnect();
    waiting = null;
    if (mount() || !/^\/(watch|live)/.test(location.pathname)) return;
    waiting = new MutationObserver(() => {
      if (mount()) {
        waiting.disconnect();
        waiting = null;
      }
    });
    waiting.observe(document, { childList: true, subtree: true });
  }

  speed.onChange = render;
  document.addEventListener('yt-navigate-finish', mountWhenReady);
  mountWhenReady();
})();
