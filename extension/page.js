// Runs in the page's own world. Going through YouTube's player API keeps its
// built-in speed menu in step with ours; speed.js covers rates the API rejects.
document.addEventListener('speed-toggle:set', (e) => {
  e.target.closest?.('.html5-video-player')?.setPlaybackRate?.(e.detail);
});
