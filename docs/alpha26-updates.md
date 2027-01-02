# Alpha 26 — Seamless Updates

- Android package identity is unchanged; version code 26 uses the established
  signing certificate. Install over Alpha 25, never uninstall. The WebView
  continues to use https://localhost and career key quartermaster-career-v05.
- Career → About checks automatically on launch, downloads verified content in
  the background, shows progress and release notes, and offers Apply. A complete
  staged update is also tried at next launch. It does not need an APK install.
- The updater trusts only the fixed HTTPS release origin and a manifest signed
  with the installed APK certificate. Each of the two game files has an exact
  size and SHA-256 digest. Downloads go into a private temporary directory;
  only complete verified slots are committed. No ZIP extraction or remote
  WebView origin is used. On disk, files are reverified before activation.
- New content must acknowledge a healthy boot; a failed trial falls back to
  the prior verified slot or the bundled game. Manual rollback is available
  when downloaded content is active. A rejected release is not auto-retried.
  Neither rollback nor activation clears the career. Future save schemas must
  remain backwards compatible before being shipped as content-only updates.
- For a full rollback from Alpha 26, use the recovery APK under
  /Quartermaster/alpha/archive/alpha25/TheSupplyCorps-Alpha25-Rollback.apk
  (code 27, Alpha 25 game). Android must be allowed to install it over the
  existing app. Do not uninstall or clear data. Code 27 is reserved for this
  recovery APK; future native APKs must use code 28 or higher.
- A newer release can use the same APK (26) when it has no native changes.
  Update the HTML version and package version, then build. With the existing
  CI signing credentials, run scripts/content-release.mjs with
  QM_MIN_NATIVE=26 and QM_NATIVE_VERSION=26. Publish the generated updates/
  directory, index.html and graphics bundle alongside the unchanged APK and
  recovery archive. The web version in version.json should reflect the new
  content while its Android version must remain 26. Never reuse a content
  version or signing key, and do not issue content version 27.
- Native method or dependency changes require a newly signed APK. Set the
  manifest minimum native version to the new APK version, and publish both.
  Android's installer confirmation cannot be bypassed.
