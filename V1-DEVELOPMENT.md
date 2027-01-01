# The Supply Corps V1 Alpha 7
Development branch only. Alpha 7 stabilises procedural vegetation identity and spacing, fades background instance recycling and removes camera-angle-dependent detail changes. Alpha 5's renderer, weather, battlefield, widget and original cuboid models are unchanged. Visible game, Android launcher and widget branding are now The Supply Corps. The existing quartermaster-career-v05 save key, settings keys, Android namespace, application ID, GitHub repository, and location/rank names are deliberately unchanged.

## Build
npm ci
npm test
npm run build
npm run test:browser
npm run android:prepare
cd android && ./gradlew assembleDebug

## Persistent Android signing
Application ID: com.alfonsogordon.quartermaster.alpha4; versionCode 7. Alpha 6 introduced the dedicated persistent alpha signing certificate. Alpha 7 is signed with the exact same certificate; updates must increment versionCode and retain that signing identity.

For fully automated CI signing, configure repository Actions secrets:
- QM_ALPHA_KEYSTORE_BASE64
- QM_ALPHA_KEYSTORE_PASSWORD
- QM_ALPHA_KEY_ALIAS
- QM_ALPHA_KEY_PASSWORD

If these are absent, CI builds an offline signing input archive (a debug-signed APK and Android SDK apksigner.jar). That APK is **not** published or for installation. Sign privately with the recovered Alpha 6 keystore. Stage the resulting public signed APK in releases/current.apk and its version in releases/version.txt on the development branch. CI verifies the certificate, package ID, versionCode and exact web assets against the build before publishing. The private key and passwords remain offline. Keep the private recovery ZIP safe. Replace the staged APK for each future version.

## Pages
The development workflow deploys a combined Pages artifact: the main branch root is copied unchanged, and the current alpha is placed in /alpha/ with its verified APK and version.json. The main branch is never modified. When offline signing is pending, the web build can update while retaining the previously verified signed APK. The manifest separately reports webVersion and Android version. Existing GitHub Pages settings must allow GitHub Actions and the development branch in the github-pages environment. If deployment fails on those settings, change Settings → Pages → Source: GitHub Actions and allow the branch, then manually run the workflow after setting the signing secrets. Main updates require Pages rebuild under this arrangement.
Intended URL: https://alfonsogordon.github.io/Quartermaster/alpha/

The classic renderer fallback, lightweight launcher widget animation and dynamic weather logic are retained from Alpha 5. No formal trademark clearance has been performed.
