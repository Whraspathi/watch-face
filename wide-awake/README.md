# Wide Awake

An animated watch face for the Amazfit Active 3 Premium (466 x 466, round). Your watch is a living eye.

- It opens when the screen wakes, blinks, and watches a firefly that circles the rim once a minute (the seconds hand).
- The pupil beats at your latest heart rate. The iris turns gold and pink once you reach your step goal.
- Tap just above the date to poke it.

## Install from a phone

1. In the Zepp app, turn on Developer Mode (Profile > Settings > About, tap the logo 7 times).
2. Open Profile > your watch > Developer Mode > Scan, and scan this code or pick it as a saved image.
3. On the watch, press and hold the current face, swipe to Wide Awake and tap it.

![Install QR code](../packages/wide-awake-install-qr.png)

## Change it

`python3 art/art.py assets/default/images/` redraws everything except `preview.png` (needs numpy, scipy, opencv, Pillow).
Speeds, gaze and lid positions are at the top of `watchface/default/index.js`. Digits use the Antonio font (see `art/FONT-LICENSE.txt`).
