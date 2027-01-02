# Watch faces for the Amazfit Active 3 Premium (466 x 466, round)

- `night-track/`: the still face. `watch-track-v2/`: the animated face. `toast-ace/`: the 8-bit game face, original characters only. `wide-awake/`: the living eye. `stations-53/`: the woodblock-print walk to Kyoto. `midnight-calendar/`: the formal calendar dial. `arcade/`: 8-bit numbers with moving color. Each has its own `appId` and QR code.
- A push to `main` that touches a face rebuilds `packages/*.zpk`, which the QR codes install. So `main` is live.

## Test on the firmware before changing main

The tests live on the `firmware-test` branch only. `test/watch.py` runs a face on Zepp's own firmware (Active 2 simulator,
the closest 466 px model) at six moments of a day, including the goal, a tap and waking up, and through midnight on New Year.

1. Test where you work, in about two minutes per face:
   `git worktree add ../fwtest origin/firmware-test`, `bash ../fwtest/test/setup.sh` (once, one minute), then
   `python3 ../fwtest/test/watch.py <face folder>`. Add `--only day,poke` for a faster look while designing.
   It needs network access to upload-cdn.zepp.com and upload-cdn.huami.com. Without it, use step 3 only.
2. Open the sheet it writes to `/tmp/watch-test/`. A pass only means the face ran, was on screen and moved, not that it looks right.
   Design against these sheets from the first draft, rather than testing at the end.
3. For a second opinion, merge `main` into `firmware-test`, add the change and push. GitHub tests only the faces that differ
   from `main` (all of them if only the test changed). Its screenshots are in the run's log, one `IMG <name> <base64 JPEG>` line each.
4. Only then bring the face's changes to `main`, and raise `version.code` in its `app.json`.
   A new face also goes in the list and paths of `.github/workflows/build.yml`.

The workflow is read-only. `test/variant.py` makes the test copy; real packages are not changed.

## What the test cannot show

- Night Track 1.1.0 went black on the real watch but runs normally in the simulator, so a pass is not a guarantee.
  Release bigger experiments as a new face with a new `appId`, so the working one stays installed.
- Weather shows `--`, colors and images are not converted as on the watch, and battery use and smoothness are not measured.
- The always-on screen is not tested.
