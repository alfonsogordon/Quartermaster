# Quartermaster V1 — Graphics & Android alpha 1

This is the first V1 milestone, not a release and not a replacement for main.
The existing career simulation, world map, jobs, timers, route and save key are preserved. The original Canvas renderer remains an automatic fallback.

## What to test
Start a WW1 dispatch on foot or with a backpack. Open the 3D view. The new GPU scene uses the live game route, actor position, camera, weather and clock. Tap the graphics button to cycle Balanced, High and Classic. High enables real-time shadows. The first render is deliberately limited to walking dispatches, including nearby walking staff; stations, idle scenes, other vehicles and overview map are still rendered by the existing engine. The current models and materials are procedural placeholders for the eventual detailed 3D art pass.

## Build the web edition
```sh
npm ci
npm test
npm run build
```
Serve dist/ locally. For the browser integration test install Chromium (`npx playwright install chromium`) and run `npm run test:browser`. The web artifact contains everything needed to play offline from a local web server — no CDN assets.

## Android
A push to development/v1-graphics-android launches the Quartermaster V1 Android workflow. Download the Quartermaster-V1-Android-alpha artifact from the completed Actions run, unzip it and install app-debug.apk. The Android application ID is com.alfonsogordon.quartermaster.

To prepare a local Android Studio project (JDK 21 and Android SDK 35 required to compile):
```sh
npm ci
npm run android:prepare
npm run android:open
```
Or build with `cd android && ./gradlew assembleDebug` (Windows: `gradlew.bat assembleDebug`).
The generated Android project packages the web assets, icon, splash and immersive activity. No separate game server is needed.

**Alpha signing and saves:** the GitHub runner creates a debug signing key; future runner builds may not install over an existing alpha. Do not uninstall a career you wish to keep. Browser and Android have separate local storage. A signed release/update path and explicit save import/export are next milestones. Do not publish the alpha APK as a production release.

## Next
1. Approve the art direction and build detailed period-correct character and transport models.
2. Convert all locations and vehicles, road/rail/water/air, and their animations.
3. Add terrain and scene LODs, graphics quality controls and device performance measurements.
4. Polish the gameplay UI, save backups/import/export and signed Android release builds.
