# Quartermaster V1 Alpha 5
Development branch only. Alpha 4 cuboid models and career key retained.

- Depth-tested world-space rain and ground splash particles in Cinematic/High; Classic remains the original fallback.
- Prefiltered sky reflection on wet mud, terrain, vehicles, clothing, roofs and scenery. Screen-space reflections are not used.
- Continuous battlefield damage from nearest moving front marker, with thinned grass, broken trees, crater rims, muddy pools, trench-like earthworks and wire. The terrain remains a stylised surface mesh (earthworks are not navigable trenches).
- Android 2x2 dispatch widget: active-job selection, approximate four-frame illustrated animation, progress snapshot, countdown and tap-to-follow. The OS controls refresh; pending job completion and rewards still reconcile when the game resumes. No persistent background WebGL or foreground service.
- APK link, current version, update check and changelog in Career → Settings.

## Build
npm ci
npm test
npm run build
npm run test:browser
npm run android:prepare
cd android && ./gradlew assembleDebug

## Signing and updates
Alpha 5 retains applicationId com.alfonsogordon.quartermaster.alpha4, versionCode 5.
Android requires the same signing certificate as the installed APK. Alpha 4 used a temporary CI debug key. An exact copy of that key is needed to upgrade Alpha 4 directly; an APK does not contain its private key.

Set repository Actions secrets QM_ALPHA_KEYSTORE_BASE64, QM_ALPHA_KEYSTORE_PASSWORD, QM_ALPHA_KEY_ALIAS, QM_ALPHA_KEY_PASSWORD using a backed-up, dedicated alpha keystore. For the old debug keystore the usual alias is androiddebugkey; use its actual password. Never commit a keystore or password. A new key requires one reinstall; thereafter keep the same key and increment versionCode. Without secrets CI creates an explicitly temporary debug-signed artifact; do not claim install-over compatibility. Back up saves before uninstalling.

## Publishing
The workflow builds web and APK artifacts and verifies APK package and signature. The existing Pages site is not reconfigured automatically. To publish, configure repository Settings → Pages → Source: GitHub Actions, then manually run Quartermaster V1 Android with publish enabled from development/v1-graphics-android. It copies the main branch root into the Pages artifact unchanged and adds /alpha/ with the built web version, APK and version.json. Future main changes need a Pages rebuild (this intentionally does not modify main).
URL after successful deployment: https://alfonsogordon.github.io/Quartermaster/alpha/
