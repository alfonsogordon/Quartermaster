# Quartermaster V1 — Cinematic renderer alpha 4

Development build; main is unchanged. All current 3D views use the new GPU renderer,
including idle staff, location inspections and the existing road, rail, water and
air transport meshes. The strategic map remains the original illustrated map.

## Alpha 4 changes
- Original web version cuboid character style: square heads, flat caps, rectangular torso, arms, and legs. Walking limbs swing from fixed joints; idle and rider poses preserve articulation.
- Alpha 3 terrain, weather, lighting and graphics engine unchanged.
- Grittier earth, damp mud, worn fabric and materials, muted colours and grey skies.
- Expanded era-inspired staff names, six skin-tone palettes, stable appearance by name and varied recruitment.
- Procedural terrain material, subtle surface relief, wet road roughness, real-time shadows,
  atmospheric clouds, distance haze, vegetation, rolling hills, rain and snow.
- Cinematic, High and Classic graphics modes. Classic fallback retains the original renderer.
- Career simulation and existing save schema untouched.

The current artwork is still stylised procedural geometry, not a complete professionally
modelled or photorealistic asset pass. Android-device frame rate is not yet benchmarked.

## Test and build
```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:browser
```
The dev branch pushes trigger the GitHub Actions Android workflow.
Download the Quartermaster-V1-Android-alpha artifact and unzip app-debug.apk.

**Alpha 4 uses the debug package suffix .alpha4**, so it can install next to earlier alpha builds
without overwriting the existing app or career. It has separate saves. Do not uninstall
Alpha 1 if you wish to preserve its career. Release signing and transferable save backups
remain release milestones.

Local Android Studio project setup:
```sh
npm ci
npm run android:prepare
npm run android:open
```
Use JDK 21 and SDK 35.

## Next art pass
Create or source properly licensed, detailed period-correct model assets, textured uniforms,
vehicles, buildings and terrain. Use the current unified world renderer and retain the
simulation, routing and save system.
