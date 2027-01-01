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
Application ID: com.alfonsogordon.quartermaster.alpha4; versionCode 7. The Alpha 5 CI debug key was temporary, so a first reinstall (after backing up previous careers if necessary) is required if the certificates differ. Alpha 6 uses a new dedicated alpha signing key. If secrets are absent, the first attempt at version 6 creates a dedicated key, encrypts its recovery archive with the public recovery certificate, and uploads only ciphertext. The owner must restore the key to GitHub Actions secrets before building again. A rerun without a key refuses to issue a new update. Subsequent versions must use the same key and increment versionCode.

Required repository Actions secrets:
- QM_ALPHA_KEYSTORE_BASE64
- QM_ALPHA_KEYSTORE_PASSWORD
- QM_ALPHA_KEY_ALIAS
- QM_ALPHA_KEY_PASSWORD

Do not commit private keys/passwords. Keep the recovered key and setup instructions in a private backup.

## Pages
The development workflow attempts deployment of a combined Pages artifact: the main branch root is copied unchanged, and the current alpha is placed in /alpha/ with its verified APK and version.json. The main branch is never modified. Existing GitHub Pages settings must allow GitHub Actions and the development branch in the github-pages environment. If deployment fails on those settings, change Settings → Pages → Source: GitHub Actions and allow the branch, then manually run the workflow after setting the signing secrets. Main updates require Pages rebuild under this arrangement.
Intended URL: https://alfonsogordon.github.io/Quartermaster/alpha/

The classic renderer fallback, lightweight launcher widget animation and dynamic weather logic are retained from Alpha 5. No formal trademark clearance has been performed.
