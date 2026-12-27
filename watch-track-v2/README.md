# Watch Track v2

Watch face for the Amazfit Active 3 Premium (466 x 466, round).

## Install from a phone

1. In the Zepp app, open Profile > Settings > About and tap the Zepp logo 7 times to turn on Developer Mode.
2. Open Profile > your watch > Developer Mode > Scan, and scan this code (or pick it as a saved image).

![Install QR code](../packages/watch-track-v2-install-qr.png)

3. On the watch, press and hold the current face, swipe to Watch Track v2 and tap it. Faces installed this way are not listed in the Zepp app's Developer Mode.

Every change to this folder on `main` rebuilds `packages/watch-track-v2.zpk`, so the same code always installs the latest version.

## Install from a computer

You need a computer with Node.js, and the Zepp app on your phone, paired with the watch.

1. In the Zepp app, open Profile > Settings > About and tap the Zepp icon 7 times to turn on Developer Mode.
2. On the computer, open a terminal in this folder and run:

       npm install -g @zeppos/zeus-cli
       zeus login
       zeus preview

   Log in with the same Zepp account as on your phone.
3. In the Zepp app, open Profile, choose the watch, scroll to Developer Mode, and scan the QR code from the terminal.

## Change it

- Lane colors: the three `lane(...)` lines in `watchface/default/index.js`.
- Matching number colors: `steps_*`, `kcal_*` and `batt_*` images in `assets/default/images`.
