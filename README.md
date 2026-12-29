# DartVision
Free local-first darts PWA for iOS and Android.

## v0.1
501/301, Around the World (1–20), multiple players, automatic turn change after three recorded darts, bust and checkout, previous-turn correction, local game persistence, optional voice announcements, camera preview and four-point perspective calibration. Tap the dart tip in the calibrated preview to record it. Automatic computer vision is not implemented yet. No external runtime services or paid APIs.

## Run
Enable GitHub Pages from main / root, or serve this directory over HTTPS (localhost also works for development). Camera permission is needed. On iOS add the site to the Home Screen from Safari. Offline use after caching is supported; device testing pending.

## Next
Integrate and validate a freely licensed local dart-tip detection model, distinguish new darts from old ones, wait for board clearing, handle missed darts, and test on real devices. No paid services.

## v0.3
Experimental automatic red/green ring detection at 4 Hz, ellipse fitting, framing and brightness feedback, stable-position gating. No manual calibration clicks. Assumes an upright camera and a standard upright board; number orientation and exact perspective are not independently detected. Synthetic ring test passed and blank image rejected. Real board/iOS testing pending. Automatic dart-tip detection remains unimplemented.
