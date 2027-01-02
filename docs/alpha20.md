# Alpha 20 release and rollback
Baseline: 31f89b82b59ac42c32a433c479489890cfd51b53 (Alpha 19).
- Verified tag: alpha19-before-alpha20.
- Immutable baseline branch: backup/alpha19-before-alpha20.
- Exact web/APK archives and checksums: https://github.com/alfonsogordon/Quartermaster/releases/tag/alpha19-before-alpha20
- Development: development/alpha20-polish; only development/v1-graphics-android can deploy Pages.
- Rollback: rollback/alpha19-as-alpha21, containing Alpha 19 gameplay with version code 21. This is an **upgrade** to Android, not a downgrade: install over version 20, do not uninstall. Package identity and career storage key are unchanged.
- Both the release and rollback workflows must verify the original Alpha 19 signing certificate and match the embedded web assets. Never install a debug- or differently-signed APK.
- To restore web and APK together, on the release branch create a normal commit whose tree is the tested rollback branch, then push (not a forced ref reset):
  ```sh
  git fetch origin
  git switch development/v1-graphics-android
  git pull --ff-only
  git restore --source origin/rollback/alpha19-as-alpha21 --staged --worktree :/
  git commit -m "Restore Alpha 19 gameplay with Android version 21"
  git push origin development/v1-graphics-android
  ```
  Run only from a clean checkout. The existing release workflow publishes after tests, and the in-app updater offers version 21. The next normal Alpha must use version code 22 or higher after rollback.
- No main merge, career schema, journey duration, or transport unlock changes.
