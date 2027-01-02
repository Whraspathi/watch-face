# Midnight Calendar

A formal watch face for the Amazfit Active 3 Premium (466 x 466, round), in the style of a 1940s calendar watch: near-black blue, gold and ivory.

- Day and month sit in two windows, and a crescent on the rim holds the date.
- The moon shows its real phase, with the small seconds around it.
- Gold markers climb the left scale to your step goal and the right scale to a full battery. Heart rate is at the top.
- Tap the heart rate, steps or battery to open that app.
- Always-on: white hands, the hours, the date and the moon on black.

## Install from a phone

1. In the Zepp app, turn on Developer Mode (Profile > Settings > About, tap the logo 7 times).
2. Open Profile > your watch > Developer Mode > Scan, and scan this code or pick it as a saved image.
3. On the watch, press and hold the current face, swipe to Midnight Calendar and tap it.

![Install QR code](../packages/midnight-calendar-install-qr.png)

## Change it

`node art/bake.mjs /tmp/big 4 && python3 art/shrink.py /tmp/big assets/default/images` redraws every image except `preview.png` (needs `@sparticuz/chromium`, `puppeteer-core`, numpy, Pillow). The dial's colors are in the third part of `art/family.js`. The text is set in Gilda Display from Google Fonts.
