# Arcade

An 8-bit watch face for the Amazfit Active 3 Premium (466 x 466, round): big block numbers on plain black, with bands of aqua, blue and violet climbing through them one row of blocks at a time.

- The line under the time fills once a minute.
- Below are the date, steps, heart rate, calories and battery. Their icons change color too, and the heart flashes at your heart rate.
- The numbers appear one by one when you raise your wrist. Tap the time to make the bands race.
- Tap a figure to open its app.
- Always-on: the time in small gold dots and the date, on black.

## Install from a phone

1. In the Zepp app, turn on Developer Mode (Profile > Settings > About, tap the logo 7 times).
2. Open Profile > your watch > Developer Mode > Scan, and scan this code or pick it as a saved image.
3. On the watch, press and hold the current face, swipe to Arcade and tap it.

![Install QR code](../packages/arcade-install-qr.png)

## Change it

`python3 art/art.py` redraws every image (needs Pillow), letters included. `THEMES` in it holds two more sets of colors, `rainbow` and `ocean`; `COLORS` in `index.js` has to match. `python3 art/art.py --sheet /tmp/arcade.png` shows the face at some moments.
Speeds and positions are at the top of `watchface/default/index.js`.
