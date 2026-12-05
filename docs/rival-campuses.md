# Named rival campuses

Ten regular computer opponents use the approved campus-inspired layouts and university material palettes. They join Find a Rival, including offline play and online computer turns. The campaign and hand-built tutorial remain separate.

## Generation and scope

Matchmaking still chooses the enemy DMC, strength and trophy stakes. A separate seeded draw can select a named campus, subject to the existing no-consecutive-layout rule. Every named layout uses the full defense/storage roster allowed at that DMC; upgrade levels follow the existing strength rules. Walls, gates and other building counts remain DMC-limited. All ten layouts are deterministic and retain legal deployment ground at DMC 1–8.

The campus ID travels with the finished base in the raid setup and replay. The renderer accepts only the ten known theme IDs and uses a separate sprite cache entry for each theme. It does not mutate the shared Cedarville palette. Other bases have no campus ID and keep their original materials. Natural water, vegetation, stored coffee, skin and warm light are preserved. Shapes and building levels retain the normal game art; these are stylized campus-inspired adaptations rather than geographic reconstructions or new landmark models.

No third-party images, logos, fonts or dependencies are included. Material shades are game adaptations of the referenced color families, not a claim of exact official brand hex values. No save migration or raid simulation version change is needed: the complete base is already included in every replay and the combat rules are unchanged.

## Defensive roles and university references

| Campus | Mascot | Defensive purpose | Color family |
|---|---|---|---|
| Central State University | Marauders | Trophy defense | Maroon · gold |
| Mount Vernon Nazarene University | Cougars | Loot protection | Blue · white · heritage green |
| Malone University | Pioneers | Hybrid | Pioneer red · Malone blue · white |
| Ohio Northern University | Polar Bears | Anti-three-star | Orange · black · white |
| University of Findlay | Oilers | Trophy defense | Oiler orange · black · white |
| Ashland University | Eagles | Hybrid | Purple · gold |
| Indiana Wesleyan University | Wildcats | Anti-three-star | Red · gray · white |
| Hillsdale College | Chargers | Trophy defense | Navy blue · white |
| Taylor University | Trojans | Loot protection | Taylor purple · iron gray · legacy gold |
| Liberty University | Flames | Anti-three-star | Red · navy · white · gray · light blue |

## References and design choices

### 1. Central State University

Inspiration: Clock tower and central campus axis.

Design: Central core, crossfire wings and staggered entry compartments.

[Official campus / landmark reference](https://www.centralstate.edu/admissions-aid/tour-campus) · [University color reference](https://www.centralstate.edu/about)

### 2. Mount Vernon Nazarene University

Inspiration: Hodges Chapel, Eternal Flame and Reflection Pond.

Design: Twin storage vaults behind a pond flank; offset chapel core baits an early star.

[Official campus / landmark reference](https://mvnu.edu/campus-map/) · [University color reference](https://mvnu.edu/mvnu-brings-fresh-face-to-cougar-athletic-brand/)

### 3. Malone University

Inspiration: Hoover Courtyard and the residence quads.

Design: Courtyard boxes separate storages and cover each other through short lanes.

[Official campus / landmark reference](https://www.malone.edu/wp-content/uploads/2025/02/campus-map-11-x-17-223-1.pdf) · [University color reference](https://jics.malone.edu/ICS/icsfs/Malone_Visual_Identity_FAQ.pdf?target=ab13ed3a-9fe0-4c00-8ae1-30eee0e09c2d)

### 4. Ohio Northern University

Inspiration: The long Tundra green between academic and residential campus.

Design: Two defended banks around a deliberately empty lawn split troop paths.

[Official campus / landmark reference](https://www.onu.edu/admissions-aid/accepted-students) · [University color reference](https://www.onu.edu/about)

### 5. University of Findlay

Inspiration: Old Main and the Griffith Memorial Arch approach.

Design: An axial entrance leads into layered walls; the core is covered from both wings.

[Official campus / landmark reference](https://www.findlay.edu/about/history/) · [University color reference](https://www.findlay.edu/about/history/historical-timeline/)

### 6. Ashland University

Inspiration: Founders Hall, Miller Chapel and the academic campus.

Design: Separate chapel and academic strongholds protect an alternating chain of storages.

[Official campus / landmark reference](https://www.ashland.edu/campus-map) · [University color reference](https://www.ashland.edu/sites/default/files/2025-12/Ashland%20University%20Orientation%20Guidebook_SP26%20Admits.pdf)

### 7. Indiana Wesleyan University

Inspiration: Goodman Lawn, Chapel Auditorium and Barnes Student Center.

Design: A defended ring around the lawn pulls armies away from the offset core.

[Official campus / landmark reference](https://indwes.edu/admissions/campus/visit-campus) · [University color reference](https://www.indwes.edu/about/student-consumer-information/Annual-EADA-Report-2025-26.pdf)

### 8. Hillsdale College

Inspiration: Central Hall and the chapel-centered historic campus.

Design: A rear Central Hall core is backed by several independent defense terraces.

[Official campus / landmark reference](https://www.hillsdale.edu/map-detail/) · [University color reference](https://www.hillsdale.edu/hillsdale-blog/athletics/what-is-a-charger2/)

### 9. Taylor University

Inspiration: Vayhinger Loop, the academic center and Taylor Lake.

Design: Loop compartments protect split storages; the southern lake bends the approach.

[Official campus / landmark reference](https://www.taylor.edu/_docs/wayfinding-map.pdf) · [University color reference](https://www.taylor.edu/about/brand/colors-fonts)

### 10. Liberty University

Inspiration: DeMoss Hall and Freedom Tower, with a separate athletics district.

Design: Separated academic and athletic bastions stagger heavy defenses and trap the transfer lanes.

[Official campus / landmark reference](https://www.liberty.edu/police/campus-maps/) · [University color reference](https://catalog.liberty.edu/undergraduate/about-liberty/general-information/)

## Balance evidence and limits

The approved prototype comparison used 160 automated DMC 8 attacks: 80 on the original archetypes and 80 on these campuses. Two armies attacked from four cardinal directions, with the same research, spells and seeds on both sides and no heroes. Mean stars fell from 0.750 to 0.700 and three-star wipes from 5/80 to 2/80, while mean looted resources rose from 40.9% to 44.2%. Results vary by campus. These limited bot results do not establish that every campus is harder or better at its intended role; farming performance in particular merits more playtesting. The layouts and palettes preserve the reviewed proofs rather than silently changing them after approval.

The role labels describe design goals, not guaranteed outcomes. No hidden combat-stat buffs, impossible building levels or blocked deployment borders are used.

## Online scouting order

Find a Rival exhausts available real campuses at the attacker’s DMC before entering a mixed phase: another eligible real campus, then a computer campus, repeating. Trophy proximity ranks candidates within the eligible pool. Shields, active-raid locks and real campuses scouted within the past hour are excluded. The server checks the advanced saved campus level, including completed upgrades, rather than trusting the cached DMC column. No fixed candidate prefix can hide eligible campuses.

The real-player floor is `max(1, attacker DMC - 2)` with no upper ceiling. A DMC 8 attacker can encounter DMC 6–8 players; a DMC 2 attacker can encounter DMC 8 players. The floor also applies to revenge. Computer opponents retain their existing trophy/DMC scaling.

Skipping or closing an unstarted scout retains server-owned search progress across tabs or restarts. A deployed attack, a DMC change, an intervening non-scout raid or an hour away starts a fresh same-DMC phase; recent targets remain excluded independently. A computer fallback keeps the next real turn pending when no eligible player exists. New equal-level players appearing during the mixed phase do not interrupt a pending computer turn.

The selection-time attacker DMC is recorded for new real raids. Old open raids targeting players below the allowed floor are voided under the existing cancellation/refund path; an attacker upgrading after a legal selection cannot use that upgrade to void a new raid. No database migration, simulation version change or client-controlled search cursor is needed.

Fourteen server integration tests cover the requested sequence, candidate pools larger than twelve, stale cached DMCs, upward attacks, persistence, fallbacks, resets, revenge, legacy open raids, selection-time snapshots, fees and automatic settlement of skipped scouts.
