// Shortcuts, speed changes and the on-screen readout. Works on any <video>.
(() => {
  const ST = globalThis.SpeedToggle;
  const onYouTube = /(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname);
  const MAIN_PLAYERS = '#movie_player, #shorts-player';

  let settings = { ...ST.DEFAULTS };
  let returnTo = 1; // speed to go back to when the toggle turns off

  // The speed each video should be at. YouTube swaps videos inside one player,
  // so all of them share a single entry there.
  const youTubeKey = {};
  const wanted = new WeakMap();
  const keyFor = (video) => (onYouTube ? youTubeKey : video);

  const isAd = (video) => Boolean(video.closest('.ad-showing'));
  // Leaves out YouTube's hover previews.
  const isTracked = (video) => !onYouTube || Boolean(video.closest(MAIN_PLAYERS));
  const videoId = (video) =>
    onYouTube
      ? new URLSearchParams(location.search).get('v') ?? location.pathname
      : video.currentSrc;

  function findVideo() {
    let best = null;
    let bestScore = 0;
    for (const video of document.querySelectorAll('video')) {
      const box = video.getBoundingClientRect();
      const width = Math.min(box.right, innerWidth) - Math.max(box.left, 0);
      const height = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
      let score = Math.max(0, width) * Math.max(0, height) + 1;
      if (!video.paused) score *= 4;
      if (onYouTube && !isTracked(video)) score /= 100;
      if (score > bestScore) [best, bestScore] = [video, score];
    }
    return best;
  }

  function setRate(video, value) {
    const rate = ST.clamp(value);
    if (isTracked(video)) wanted.set(keyFor(video), { rate, id: videoId(video) });
    if (onYouTube) {
      video.dispatchEvent(new CustomEvent('speed-toggle:set', { bubbles: true, detail: rate }));
    }
    if (!ST.same(video.playbackRate, rate)) video.playbackRate = rate;
  }

  const isOn = (video) => ST.same(video.playbackRate, settings.target);

  const actions = {
    toggle(video) {
      if (isOn(video)) {
        setRate(video, ST.same(returnTo, settings.target) ? 1 : returnTo);
      } else {
        returnTo = video.playbackRate;
        setRate(video, settings.target);
      }
    },
    faster: (video) => stepBy(video, settings.step),
    slower: (video) => stepBy(video, -settings.step),
    reset: (video) => setRate(video, 1),
  };

  function stepBy(video, amount) {
    returnTo = 1;
    setRate(video, video.playbackRate + amount);
  }

  function run(action, { overlay = false } = {}) {
    const video = findVideo();
    if (!video) return false;
    actions[action](video);
    if (overlay && settings.showOverlay) showOverlay(video);
    return true;
  }

  // --- Shortcuts ---

  function isTyping(e) {
    const el = e.composedPath()[0];
    return (
      el instanceof Element &&
      (el.isContentEditable || el.matches('textarea, select, [role="textbox"], input:not([type="range"], [type="checkbox"], [type="radio"], [type="button"])'))
    );
  }

  addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || !e.code) return;
      const combo = ST.comboOf(e);
      const action = Object.keys(actions).find((name) => settings[`${name}Key`] === combo);
      if (!action || isTyping(e)) return;
      if (e.repeat && action === 'toggle') return;
      if (run(action, { overlay: true })) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );

  // --- Staying in step with the page and other extensions ---

  // Media events don't bubble, so these listen in the capture phase.
  document.addEventListener(
    'ratechange',
    (e) => {
      const video = e.target;
      // readyState 0 means the browser reset the rate while loading a new source.
      if (video.readyState > 0 && isTracked(video) && !isAd(video)) {
        const key = keyFor(video);
        const known = wanted.get(key);
        const id = videoId(video);
        // Only trust changes made to the video already playing; a change that
        // arrives with a new video is the player resetting itself.
        if (!known || known.id === id) wanted.set(key, { rate: video.playbackRate, id });
      }
      api.onChange?.();
    },
    true,
  );

  document.addEventListener(
    'playing',
    (e) => {
      const video = e.target;
      const known = wanted.get(keyFor(video));
      if (known && isTracked(video) && !isAd(video) && !isLive(video)) {
        const isNew = known.id !== videoId(video);
        const rate = isNew && !settings.keepSpeed ? 1 : known.rate;
        if (isNew || !ST.same(video.playbackRate, rate)) setRate(video, rate);
      }
      api.onChange?.();
    },
    true,
  );

  const isLive = (video) =>
    video.duration === Infinity || Boolean(video.closest('.html5-video-player')?.querySelector('.ytp-live'));

  // --- On-screen readout ---

  let overlay;
  let overlayTimer;

  function showOverlay(video) {
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.setAttribute('role', 'status');
      overlay.style.cssText =
        'all:initial;position:fixed;z-index:2147483647;transform:translateX(-50%);padding:8px 16px;' +
        'border-radius:18px;background:rgba(0,0,0,.6);color:#fff;pointer-events:none;' +
        'font:500 18px/24px "YouTube Noto",Roboto,Arial,sans-serif;transition:opacity .15s;';
    }
    const host = document.fullscreenElement ?? document.body;
    if (overlay.parentNode !== host) host.append(overlay);
    const box = video.getBoundingClientRect();
    overlay.style.left = `${box.left + box.width / 2}px`;
    overlay.style.top = `${Math.max(box.top, 0) + Math.max(16, box.height * 0.08)}px`;
    overlay.style.opacity = '1';
    overlay.textContent = ST.format(video.playbackRate);
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(() => (overlay.style.opacity = '0'), 700);
  }

  // --- Settings ---

  function applySettings(next) {
    const video = findVideo();
    const wasOn = video && next.target !== undefined && isOn(video);
    settings = { ...settings, ...next };
    // Changing the toggle's speed while it is on moves the video with it.
    if (wasOn && !isOn(video)) setRate(video, settings.target);
    api.onChange?.();
  }

  const api = (ST.speed = {
    run,
    findVideo,
    isOn,
    get settings() {
      return settings;
    },
    onChange: null,
  });

  chrome.storage.sync.get(ST.DEFAULTS).then((stored) => {
    settings = stored;
    api.onChange?.();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    applySettings(
      Object.fromEntries(
        Object.entries(changes).map(([name, { newValue }]) => [name, newValue ?? ST.DEFAULTS[name]]),
      ),
    );
  });
})();
