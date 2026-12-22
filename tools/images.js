// Captures the extension running on YouTube, then lays out the store images.
// Footage: Big Buck Bunny, (c) Blender Foundation, CC BY 3.0.
import { mkdir } from 'node:fs/promises';
import { launch, root } from './browser.js';

const out = `${root}store/images/`;
await mkdir(out, { recursive: true });
const { context, id } = await launch({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 2, colorScheme: 'dark' });
const uri = (buffer) => `data:image/png;base64,${buffer.toString('base64')}`;

// Each scene loads at its own timestamp: seeking stalls in automated browsers.
async function capturePlayer(seconds, act) {
  const page = await context.newPage();
  await page.goto(`https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=${seconds}`);
  await page.waitForSelector('.spt-root', { state: 'attached' });
  await page.waitForFunction(
    (start) => {
      const player = document.querySelector('#movie_player');
      const video = player.querySelector('video');
      return !player.classList.contains('ad-showing') && video.readyState > 2 && video.currentTime > start + 1;
    },
    seconds,
    { timeout: 40000 },
  );
  // Let the page finish moving around the player; blend in whatever is left.
  await page.addStyleTag({ content: 'html, body, ytd-app, #page-manager { background: #0f0f0f !important }' });
  await page.waitForTimeout(3000);
  const player = page.locator('#movie_player');
  const box = await player.boundingBox();
  await page.mouse.move(box.x + 200, box.y + 200);
  await page.mouse.move(box.x + 240, box.y + 220, { steps: 4 });
  await act(page);
  await page.waitForTimeout(250);
  return uri(await player.screenshot());
}

async function captureSettings(colorScheme) {
  const page = await context.newPage();
  await page.emulateMedia({ colorScheme });
  await page.setViewportSize({ width: 360, height: 600 });
  await page.goto(`chrome-extension://${id}/settings.html`);
  await page.waitForTimeout(300);
  return uri(await page.screenshot({ fullPage: true }));
}

const [on, menu, stepped, dark, light] = await Promise.all([
  capturePlayer(80, async (page) => {
    await page.addStyleTag({ content: '[role="status"][style*="2147483647"] { visibility: hidden }' });
    await page.keyboard.press('Backquote');
    await page.hover('.spt-toggle');
  }),
  capturePlayer(150, async (page) => {
    await page.keyboard.press('Backquote');
    await page.hover('.spt-caret');
    await page.click('.spt-caret');
    await page.hover('.spt-item[aria-checked="true"]');
    await page.waitForTimeout(900);
  }),
  capturePlayer(205, async (page) => {
    // The readout fades quickly, so hold it for the capture.
    await page.addStyleTag({ content: '[role="status"][style*="2147483647"] { opacity: 1 !important }' });
    await page.keyboard.press(']');
    await page.keyboard.press(']');
    await page.hover('.ytp-time-display');
  }),
  captureSettings('dark'),
  captureSettings('light'),
]);
await context.close();

const css = `
  * { box-sizing: border-box; margin: 0 }
  body { background: #0f0f0f; color: #f1f1f1; font-family: Roboto, "Segoe UI", Arial, sans-serif; overflow: hidden; position: relative }
  h1 { font-size: 52px; line-height: 60px; font-weight: 700; letter-spacing: -1px }
  p { font-size: 24px; line-height: 34px; color: #aaa }
  kbd { display: inline-grid; place-items: center; width: 60px; height: 56px; margin: 0 6px; border-radius: 12px; background: #272727; border-bottom: 5px solid #3f3f3f; font: inherit; line-height: 1 }
  .top { height: 176px; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 6px }
  .player { display: block; width: 1050px; margin: 0 auto; border-radius: 16px }
  .key { display: grid; place-items: center; width: 132px; height: 132px; border-radius: 24px; background: #272727; border-bottom: 8px solid #3f3f3f; font-size: 56px; font-weight: 700; color: #fff }
  .switch { position: relative; border-radius: 999px; background: #fff; color: #0f0f0f; font-weight: 800; display: flex; align-items: center }
  .switch::after { content: ''; position: absolute; border-radius: 50%; background: #0f0f0f; aspect-ratio: 1; top: 8%; bottom: 8%; right: 3.5% }
  .promo { background: #f03; color: #fff }
`;

const slides = {
  'screenshot-1': [1280, 800, `<div class="top"><h1>Press <kbd>\`</kbd> for 2x. Press again to go back.</h1><p>A speed toggle, right in the YouTube player</p></div><img class="player" src="${on}">`],
  'screenshot-2': [1280, 800, `<div style="position:absolute;left:72px;top:250px;width:400px"><h1>Pick your toggle speed</h1><p style="margin-top:20px">Open the arrow beside the toggle. Choose a speed, or nudge the one playing now.</p></div>
    <div style="position:absolute;left:530px;top:0;width:750px;height:800px;background:url(${menu}) right bottom / 1600px auto"></div>`],
  'screenshot-3': [1280, 800, `<div class="top" style="height:260px;padding-top:110px;margin-bottom:64px"><h1>Every speed is one key away</h1><p>Change any of these in settings</p></div>
    <div style="display:flex;justify-content:center;gap:72px;text-align:center">${[['`', '2x on or off'], ['[', 'Slower by 0.25'], [']', 'Faster by 0.25'], ['\\', 'Back to 1x']]
      .map(([k, t]) => `<div style="width:200px"><div class="key" style="margin:0 auto 24px">${k}</div><p style="color:#f1f1f1">${t}</p></div>`).join('')}</div>`],
  'screenshot-4': [1280, 800, `<div style="position:absolute;left:72px;top:260px;width:380px"><h1>Simple settings</h1><p style="margin-top:20px">Set the speed, the shortcuts and the step size. Light and dark, like YouTube.</p></div>
    <img src="${dark}" style="position:absolute;left:510px;top:28px;height:744px;border-radius:16px;outline:1px solid #3f3f3f"><img src="${light}" style="position:absolute;left:884px;top:28px;height:744px;border-radius:16px">`],
  'screenshot-5': [1280, 800, `<div class="top"><h1>See the speed as you change it</h1><p>Works in fullscreen, theater mode and Shorts</p></div><img class="player" src="${stepped}">`],
  'promo-small-440x280': [440, 280, `<div style="height:280px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px"><div class="switch" style="width:210px;height:96px;font-size:46px;padding-left:28px">2x</div><h1 style="font-size:36px;line-height:40px">Speed Toggle</h1></div>`, 'promo'],
  'promo-marquee-1400x560': [1400, 560, `<div style="position:absolute;left:100px;top:166px;width:620px"><h1 style="font-size:84px;line-height:92px;letter-spacing:-2px">Speed Toggle</h1><p style="color:#fff;font-size:34px;line-height:46px;margin-top:20px">2x on YouTube with one key</p></div>
    <div class="switch" style="position:absolute;right:100px;top:170px;width:480px;height:220px;font-size:108px;padding-left:64px">2x</div>`, 'promo'],
};

const plain = await (await import('playwright')).chromium.launch();
await Promise.all(
  Object.entries(slides).map(async ([name, [width, height, html, theme = '']]) => {
    const page = await plain.newPage({ viewport: { width, height } });
    await page.setContent(`<style>${css}</style><body class="${theme}" style="width:${width}px;height:${height}px">${html}`);
    await page.screenshot({ path: `${out}${name}.png` });
  }),
);
await plain.close();
