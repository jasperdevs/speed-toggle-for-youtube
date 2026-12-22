import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { launch } from '../tools/browser.js';

let context, worker, id, page;
const file = (name) => readFile(new URL(name, import.meta.url));

before(async () => {
  ({ context, worker, id } = await launch());
  const [html, clip] = await Promise.all([file('watch.html'), file('clip.webm')]);
  await context.route(/youtube\.com|example\.com/, (route) =>
    route.request().url().includes('clip.webm')
      ? route.fulfill({ body: clip, contentType: 'video/webm' })
      : route.fulfill({ body: html, contentType: 'text/html' }),
  );
});
after(() => context.close());

beforeEach(async () => {
  await page?.close();
  await worker.evaluate(() => chrome.storage.sync.clear());
  page = await context.newPage();
  await page.goto('https://www.youtube.com/watch?v=one');
  await page.waitForSelector('.spt-root');
  await page.waitForFunction(() => document.querySelector('video').readyState > 2);
});

const rate = () => page.evaluate(() => document.querySelector('video').playbackRate);
const set = async (settings) => {
  await worker.evaluate((s) => chrome.storage.sync.set(s), settings);
  await page.waitForTimeout(100);
};
const isOn = () => page.getAttribute('.spt-toggle', 'aria-checked');
const press = async (key) => {
  await page.keyboard.press(key);
  await page.waitForTimeout(50);
};

test('backquote toggles 2x and returns to the earlier speed', async () => {
  await press('Backquote');
  assert.equal(await rate(), 2);
  assert.equal(await isOn(), 'true');
  await press('Backquote');
  assert.equal(await rate(), 1);
  await press(']');
  await press('Backquote');
  await press('Backquote');
  assert.equal(await rate(), 1.25);
});

test('faster, slower and reset move by the step and stop at the limits', async () => {
  await press(']');
  await press(']');
  assert.equal(await rate(), 1.5);
  await press('[');
  assert.equal(await rate(), 1.25);
  await press('\\');
  assert.equal(await rate(), 1);
  for (let i = 0; i < 6; i++) await press('[');
  assert.equal(await rate(), 0.25);
  for (let i = 0; i < 18; i++) await press(']');
  assert.equal(await rate(), 4);
});

test('shortcuts are ignored while typing and with extra modifiers', async () => {
  await page.click('#search');
  await page.keyboard.type('`[]');
  assert.equal(await page.inputValue('#search'), '`[]');
  await page.evaluate(() => document.activeElement.blur());
  await press('Control+Backquote');
  assert.equal(await rate(), 1);
});

test('the dropdown changes the toggle speed, live when it is on', async () => {
  await page.click('.spt-toggle');
  await page.click('.spt-caret');
  await page.click('.spt-item:has-text("2.5x")');
  await page.waitForFunction(() => document.querySelector('video').playbackRate === 2.5);
  assert.equal(await page.textContent('.spt-label'), '2.5x');
  assert.equal(await isOn(), 'true');
  assert.equal(await page.isVisible('.spt-menu'), false);
});

test('speed carries over to the next video, and ads are left alone', async () => {
  await set({ target: 3 });
  await press('Backquote');
  await page.evaluate(() => playNext('two', { ad: true }));
  assert.equal(await page.evaluate(() => window.rateDuringAd), 1);
  assert.equal(await rate(), 3);
});

test('speed returns to 1x on the next video when keeping it is off', async () => {
  await set({ keepSpeed: false });
  await press('Backquote');
  await page.evaluate(() => playNext('two'));
  assert.equal(await rate(), 1);
});

test('speed changes from elsewhere are followed, not fought', async () => {
  await page.evaluate(() => (document.querySelector('video').playbackRate = 1.7));
  await page.waitForTimeout(200);
  assert.equal(await rate(), 1.7);
  await page.evaluate(() => (document.querySelector('video').playbackRate = 2));
  await page.waitForTimeout(100);
  assert.equal(await isOn(), 'true');
});

test('the player button can be hidden and shown', async () => {
  await set({ showButton: false });
  assert.equal(await page.locator('.spt-root').count(), 0);
  await set({ showButton: true });
  assert.equal(await page.locator('.spt-root').count(), 1);
});

test('settings page records a new shortcut and refuses duplicates', async () => {
  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${id}/settings.html`);
  const button = settings.locator('[data-key="toggleKey"]');
  await button.click();
  await settings.keyboard.press(']');
  assert.match(await settings.textContent('#key-note'), /already used/);
  await settings.keyboard.press('Shift+KeyG');
  await settings.waitForFunction(() => document.querySelector('[data-key="toggleKey"]').textContent === 'Shift + G');
  await settings.fill('#custom', '9');
  await settings.keyboard.press('Enter');
  await settings.waitForFunction(() => document.querySelector('#custom').value === '4');
  await settings.close();
  await press('Shift+KeyG');
  assert.equal(await rate(), 4);
});

test('other sites are untouched without permission', async () => {
  await page.goto('https://example.com/');
  await page.waitForFunction(() => document.querySelector('video').readyState > 2);
  await press('Backquote');
  assert.equal(await rate(), 1);
});
