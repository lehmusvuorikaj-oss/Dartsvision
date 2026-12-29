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

## v0.4
DeviceOrientation beta/gamma estimate physical up, corrected for screen rotation and ellipse normalization. Camera start requests orientation permission where required. Green setup requires fresh orientation readings; overlay marks expected 20 direction. Assumes board mounted with 20 physically up; actual camera-frame alignment and iOS permission behavior require device tests. Five mathematical rotation cases passed.

## v0.5 beta
Automatic experimental dart-tip estimation from stable frame differences; automatic wait for return to empty-board reference after turns. Start with empty board and fixed phone. MISS is manual. Auto toggle and empty-board reset are recovery controls. Synthetic detector test (dart appearance and removal) passed; real-board accuracy, Safari camera orientation and deployment still need verification. No external model or paid API used.
