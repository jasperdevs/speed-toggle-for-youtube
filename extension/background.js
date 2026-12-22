// Turns the shortcuts on for other sites once the user has allowed it.
const OTHER_SITES = {
  id: 'other-sites',
  matches: ['*://*/*'],
  excludeMatches: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*'],
  js: ['shared.js', 'speed.js'],
  runAt: 'document_start',
  allFrames: true,
};

async function syncOtherSites() {
  const allowed = await chrome.permissions.contains({ origins: OTHER_SITES.matches });
  const [registered] = await chrome.scripting.getRegisteredContentScripts({ ids: [OTHER_SITES.id] });
  if (allowed && !registered) await chrome.scripting.registerContentScripts([OTHER_SITES]);
  if (!allowed && registered) await chrome.scripting.unregisterContentScripts({ ids: [OTHER_SITES.id] });
}

chrome.runtime.onInstalled.addListener(syncOtherSites);
chrome.permissions.onAdded.addListener(syncOtherSites);
chrome.permissions.onRemoved.addListener(syncOtherSites);

chrome.runtime.onMessage.addListener((message) => {
  if (message === 'open-settings') chrome.runtime.openOptionsPage();
});
