# Toast Ace

An animated 8-bit watch face for the Amazfit Active 3 Premium (466 x 466, round). A very small mouse holds A site, 1 v 5, against angry toast.

## Install from a phone

1. In the Zepp app, turn on Developer Mode (Profile > Settings > About, tap the logo 7 times).
2. Open Profile > your watch > Developer Mode > Scan, and scan this code or pick it as a saved image.
3. On the watch, press and hold the current face, swipe to Toast Ace and tap it.

![Install QR code](../packages/toast-ace-install-qr.png)

## Reading it

Heart: heart rate. Blue orbs: calories toward your goal. Green battery: watch battery. Coin: steps. The mouse wears a crown once you reach your step goal.

## Change it

The sprites are drawn by `art/art.py` on a grid where 1 cell is 4 screen pixels: `python3 art/art.py assets/default/images/` (`preview.png` is separate).
The round's timing is at the top of `watchface/default/index.js`.
