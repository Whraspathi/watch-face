# 53 Stations

An animated watch face for the Amazfit Active 3 Premium (466 x 466, round). A traveller walks the old Tokaido road
from Nihonbashi to Kyoto, and your steps carry him there.

- The 53 stations light up around the rim. The scenery and the name slip change at each quarter of your step goal.
- The sky follows your day: dawn from 5:00, daylight from 9:30, sunset from 16:30, night from 18:30. A sun or moon crosses it, and he carries a lantern at night.
- From 18:00 to midnight it rains on him if the goal is still open.
- Reach the goal and he cheers, with falling petals by day and fireworks at night.
- Tap the traveller to startle him: his hat flies off.
- Tap the heart rate, steps or temperature to open that app.

## Install from a phone

1. In the Zepp app, turn on Developer Mode (Profile > Settings > About, tap the logo 7 times).
2. Open Profile > your watch > Developer Mode > Scan, and scan this code or pick it as a saved image.
3. On the watch, press and hold the current face, swipe to 53 Stations and tap it.

![Install QR code](../packages/stations-53-install-qr.png)

## Change it

`python3 art/render.py assets/default/images/` redraws every image (needs Playwright, numpy, opencv, Pillow); `python3 art/check.py` checks them.
Speeds, positions and particle counts are at the top of `watchface/default/index.js`; the hours are in `look()`.
