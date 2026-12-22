# Speed Toggle for YouTube

![Speed Toggle](store/images/promo-marquee-1400x560.png)

Press <kbd>`</kbd> to play a YouTube video at 2x. Press it again to go back to the speed you were on. There is also a toggle in the player, with a dropdown to pick a different speed.

![The toggle in the YouTube player](store/images/screenshot-1.png)

**[Try it on the homepage](https://jasperdevs.github.io/speed-toggle-for-youtube/)**

## Shortcuts

| Key | Action |
| --- | --- |
| <kbd>`</kbd> | Toggle speed on or off |
| <kbd>]</kbd> | Faster by 0.25 |
| <kbd>[</kbd> | Slower by 0.25 |
| <kbd>&#92;</kbd> | Back to 1x |

You can change every key, the toggle speed (0.25x to 4x) and the step size. Click the extension icon, or open **Settings** from the dropdown in the player.

## Install

1. Download this repository and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder.
4. Reload any YouTube tabs you have open.

It works in Chrome 123 or later and in other Chromium browsers, such as Helium, Edge and Brave.

## Where it works

- **Shorts and embedded videos:** the shortcuts work, but there is no toggle button. Click an embedded video first so it receives the keys.
- **Other sites:** turn on **Use shortcuts on other sites** in settings to use the keys on any page with an HTML5 video. Chrome asks for permission first. The toggle button itself is only for YouTube.
- **Other extensions:** when YouTube or another extension changes the speed, the toggle updates to match and does not change it back. If two extensions use the same key, change one of them.
- **Ads:** your speed is not applied to ads automatically. It comes back when the video starts.

## Privacy

It collects nothing and makes no network requests. Your settings are kept in Chrome's own sync storage. Read the full [privacy policy](https://jasperdevs.github.io/speed-toggle-for-youtube/privacy.html).

## Development

There is no build step. Edit the files in `extension/`, then reload it from `chrome://extensions`.

```sh
npm install
npx playwright install chromium
npm test          # runs the extension in Chromium against a player fixture
npm run images    # recaptures the store images from YouTube
npm run site      # updates file versions after editing docs/
npm run zip       # packages the last commit to dist/speed-toggle.zip
```

The homepage is in `docs/`, served by GitHub Pages.

The text for the Chrome Web Store is in [store/listing.md](store/listing.md).

Screenshots show [Big Buck Bunny](https://peach.blender.org/), © Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). This project is not affiliated with YouTube or Google.
