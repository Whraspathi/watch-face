# Watch faces for the Amazfit Active 3 Premium (466 x 466, round)

- `night-track/`: the still face. `watch-track-v2/`: the animated face. `toast-ace/`: the 8-bit game face, original characters only. `wide-awake/`: the living eye. `stations-53/`: the woodblock-print walk to Kyoto. Each has its own `appId` and QR code.
- A push to `main` that touches a face rebuilds `packages/*.zpk`, which the QR codes install. So `main` is live.

## Test on the firmware before changing main

1. On the `firmware-test` branch, merge `main`, make the change, and push. The "Firmware test" workflow installs each
   face on Zepp's own firmware (Active 2 simulator, the closest 466 px model) and fails on errors or a black screen.
   New faces must be added to `.github/workflows/firmware-test.yml`.
2. `test/run_scenarios.py` runs `stations-53` at several times and step counts. A fresh simulator opens on its app list, so check that
   the face itself is on screen before trusting a pass.
   Look at the screenshots too. They are in the run's log, one `IMG <name> <base64 JPEG>` line each.
3. Only then bring the face's changes to `main`, and raise `version.code` in its `app.json`.

The workflow is read-only and stays on its own branch. `test/variant.py` makes the test copy; real packages are not changed.

## What the test cannot show

- Night Track 1.1.0 went black on the real watch but runs normally in the simulator, so a pass is not a guarantee.
  Release bigger experiments as a new face with a new `appId`, so the working one stays installed.
- Weather shows `--`, colors and images are not converted as on the watch, and battery use and smoothness are not measured.
- The always-on screen is not tested.
