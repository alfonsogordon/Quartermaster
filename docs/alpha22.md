# Alpha 22 — World, Career & Command
## Backup and rollback
- Source snapshot: 18fdea0ff63a2258aeeff7f0899def776eb5960a (the deployed Alpha 20).
- Backup branch: backup/alpha20-before-alpha22.
- Release: https://github.com/alfonsogordon/Quartermaster/releases/tag/alpha20-before-alpha22
- The release archive workflow verified the original web revision, version 20 and 23 package codes, the established signing certificate and matching production APK.
- For Android rollback, install TheSupplyCorps-Alpha20-Rollback-v23.apk **over** the installed Alpha 22, do not uninstall or clear data. Rollback code 23 is reserved; subsequent updates must be 24 or later.
- Restore the web as well using a normal commit from rollback/alpha20-as-alpha23 to development/v1-graphics-android (no main merge). Keep the backup tag immutable.
- Existing saves, package ID, active deliveries, quoted payments, company XP, staff skills and the career storage key remain intact. Rollback retains those fields; new commission state is additive. Fractional company XP credit below one point is not consumed by Alpha 20.

## Economy
The actual Alpha 20 job board normalized reward relative to the nearest and farthest currently offered destinations, giving even very short routes the full vehicle's large minimum and a high tier XP reward. This strongly rewarded repeating nearby jobs with expensive vehicles. Replace new-job rewards with absolute journey duration, cargo fill, transport productivity, and a modest outpost premium. High-priority offers and existing category experience bonuses remain. Company XP accumulates hundredths but unlocks and the displayed company total use whole points. Active jobs retain quoted rewards. Job type pools, capacities, unlocks, equipment prices and recruit fees were audited and retained; no new wages/fuel bills or random losses were imposed because the existing game does not model them. Risk premium is visual/gameplay abstraction, not real military procedure. Long-haul work pays more in absolute terms.

15 transport classes, 6 cargo categories, priority jobs, store travel, equipment handovers, offline completions and role-specific destinations remain. No passive auto-dispatch was added. Larger equipment still unlocks the map; previous equipment remains useful for local deliveries.

## Career simulations
See alpha22-career-before.json and alpha22-career-after.json. Run node scripts/career-sim.mjs [path-to-baseline-index.html]. It executes the game script under Node VM with a placeholder DOM and event-based dispatching (at most one action per staff each five minutes). Uses the actual offer generator, distance, completion, recruitment and collection mechanics, stable route-cache optimization, three scripted policies rather than human play. It does not benchmark rendering or represent priority-offer hunting. All 30 checkpoints had nonnegative cash and no invalid generated jobs.

## Staff
Manon, Steve, Nath, Gaz and JoJo enter the existing diverse recruitment pool; no player rename control. Enlisted milestones are Private, Lance Corporal, Corporal, Sergeant, Staff Sergeant, WO II and WO I. After 180 personal XP and an eight-person company cap an explicit commission allows a separate officer track from Second Lieutenant through Colonel. Existing tracked XP and completed skill records are used; bonus is 0–10 percentage points on top of transport expertise, capped at 35%. Company reputation and scope remain independent. Simplified badges/chevrons are stylized for tiny models; not a full reproduction of every date-specific ASC appointment or uniform. References: https://www.nam.ac.uk/explore/british-army-ranks and https://www.greatwar.ie/wp-content/uploads/2022/09/The-Old-Tough-issue-3-spring-2021-PDF-copy-March.pdf.

## World
Single model scale for biplanes, airships and barges, conservative bounds for all 15 types, shared frame occupancy, altitude offsets and reserved ambient paths. Crowded parking slots and site-plan solids are separated; decorative traffic yielding is visual only, not a physics simulation. Train meshes now honor the resolved rail offset. Vehicle light geometry and illumination share the chassis bob, and foot/backpack staff carry a visible lantern attached to their animated hand. Day lanterns unlit; idle actions set them down. Main remains unchanged. Full historical-scale architecture and every possible clipping case require real-device playtesting; this is a stylized world with compressed map distances.
