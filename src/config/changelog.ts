// "What's new" notes, newest first. To announce an update, add an entry at the top with the
// next `v`. Players see the popup once, the first time they load a build with a higher `v`
// than they have seen; the full list stays available in Settings.
export interface ChangeEntry {
  v: number;
  date: string;
  title: string;
  items: string[];
}

export const CHANGELOG: ChangeEntry[] = [
  {
    v: 72,
    date: 'Dec 8, 2026',
    title: 'Clearer scouting and multi-finger deployment',
    items: ['Removed floating rival-search and base-layout tips from scouting. The opponent panel now keeps just the campus name, DMC level and campus joke above the raid stakes and loot. The scouting and attack timer stays visible.', 'Deploy troops with multiple fingers at separate positions, including hold-to-deploy for each finger. Move two fingers together as they touch down to pan or pinch instead.'],
  },
  {
    v: 71,
    date: 'Dec 4, 2026',
    title: 'Cleaner scouting transitions',
    items: ['Next Base now keeps the current scout onscreen while finding the next opponent, without flashing your home village. Names and raid tips are cleared when leaving a scout, so messages no longer stack across bases.', 'Stinger Statues on the ten university-themed enemy campuses now display their own campus name instead of Cedarville.'],
  },
  {
    v: 70,
    date: 'Dec 4, 2026',
    title: 'New rival campuses and smarter scouting',
    items: ['Online scouting now shows all available real campuses at your DMC first, then alternates real and computer opponents. Real targets can be no more than two DMC levels below you; higher DMC targets remain available. Protected or recently scouted campuses are skipped.', 'Ten additional enemy campuses can now appear in Find a Rival, each with its own campus-inspired defensive layout and university color theme. Face storage vaults, protected trophy cores, split strongholds and ring defenses. Each school shows its mascot, and building levels and counts follow the matched DMC.'],
  },
  {
    v: 69,
    date: 'Dec 4, 2026',
    title: 'Campus Campaign, responsive raid cards and daily loot',
    items: ['Explore ten single-player campuses on the Campus Campaign map. Earn at least one star to unlock the next campus, improve your best stars on replays, and collect a finite pool of Tuition and Coffee from each campus.', 'Campaign star achievements award 15, 40, 70, 150 and 300 Chapel Credits at 3, 9, 18, 24 and 30 stars. Rewards are awarded automatically; storage limits apply.', 'Troop selection and hero abilities no longer lose clicks during hero health updates.', 'Your first successful Daily Challenge clear now awards the Tuition and Coffee you looted, alongside Chapel Credits. Failed attempts keep the reward available; subsequent clears are practice only. Storage limits still apply.'],
  },
  {
    v: 68,
    date: 'Dec 3, 2026',
    title: 'Founder’s Hall finds its footing',
    items: ['Founder’s Hall is now centered on its 3×3 lot. The base and walkway follow the game grid while the building keeps its original proportions.'],
  },
  {
    v: 67,
    date: 'Dec 3, 2026',
    title: 'A familiar face for Founder’s Hall',
    items: ['Founder’s Hall now follows its Cedarville inspiration more closely, with red brickwork, tall white-framed windows, a stepped center facade and a white cupola beneath a copper-brown roof.'],
  },

  {
    v: 66,
    date: 'Dec 2, 2026',
    title: 'Meet the Chemistry Lab',
    items: ['The Student Center Brew Lab is now the Chemistry Lab. It still brews the same spells at the same levels, costs and times.'],
  },
  {
    v: 65,
    date: 'Dec 2, 2026',
    title: 'One home for campus heroes',
    items: ["Founder's Hall replaces the Faculty Office and President’s House. Level 1 unlocks Bible Prof at DMC 3; upgrade to level 2 at DMC 5 for The President.", 'Manage both heroes from one roster. Existing hero levels, recovery and upgrades carry over, and the old second building frees its tiles.'],
  },
  {
    v: 64,
    date: 'Dec 1, 2026',
    title: 'Next Base and bigger Elephant Runs',
    items: ['Elephant Run now lends 30 Freshmen per DMC level, from 30 at DMC 1 to 240 at DMC 8. The target campus already scales with your DMC, and your regular army is not consumed.', 'Use Next Base while scouting a normal rival to browse another opponent without returning to the Attack menu. Each search costs the usual Tuition scouting fee.', 'Skipping uses no troops, spells or hero health and changes no trophies. Next Base disappears once you deploy; campaign, daily challenges, revenge and replays keep their existing flow.'],
  },
  {
    v: 63,
    date: 'Dec 1, 2026',
    title: 'Midnight Honors for the level 8 DMC',
    items: ['The level 8 DMC joins the Midnight Honors theme with a softened charcoal finish, platinum trim and restrained lavender accents. Its recognizable building shape remains, and other DMC levels and buildings are unchanged.'],
  },
  {
    v: 62,
    date: 'Nov 23, 2026',
    title: 'Midnight Honors for selected flagship buildings',
    items: ['Thirteen selected building upgrades gain the approved charcoal, platinum and lavender architectural treatment, including stronger corner frames and roof details.', 'The new artwork applies only to the approved maximum level of each selected building. Lower levels and all other building artwork keep their existing designs.', 'Building stats, costs, timers, footprints and unlock requirements are unchanged.'],
  },
  {
    v: 61,
    date: 'Nov 23, 2026',
    title: 'Cheaper armies, faster training and fewer interruptions',
    items: ['The Registrar’s Office is now called the Cashier’s Office in menus, building details and storage messages.', 'Campus Construction has been retired: random fences no longer appear, and existing event fences are cleared from saved campuses.', 'Campus Safety no longer issues automatic tickets or deducts Tuition for an idle army. The Campus Safety Cart still defends your campus.', 'Every troop now costs half as much to recruit and trains in half the time. Research and spells keep their existing costs and timers.', 'The gold building tier now has silver trim. Level 5 walls keep gold bodies, cap surfaces and ornaments, with a silver middle band and silver cap edging.', 'Your Tuition storage, building levels, regular construction, already-earned rewards and saved progress stay the same.'],
  },
  {
    v: 60,
    date: 'Nov 23, 2026',
    title: 'Rooftop gold and a giant coffee globe',
    items: ['The Tuition storage building has a new bank-inspired design with a navy gabled roof, a stone entrance, a Cashier’s Office sign and larger rooftop gold stacks that extend to the front of the roof.', 'Rinnova’s two silos are replaced by one large clear sphere. Its coffee level rises and falls with your stored coffee.', 'Both storage buildings keep their existing levels, capacities, costs and footprint.'],
  },
  {
    v: 59,
    date: 'Nov 21, 2026',
    title: 'Clear rivers and woodland ponds',
    items: ['Smaller mountain ranges stay fully clear of rivers, streams and their banks.', 'More trees, shrubs, flowers and terrain details fill the open landscape around campus.', 'Free stream ends now open into little blue ponds with sandy banks and gentle ripples.'],
  },
  {
    v: 58,
    date: 'Nov 21, 2026',
    title: 'Refined landscape and finished header edges',
    items: ['The landscape now follows the approved scene more closely, with an S-shaped river, smaller forest groves, rolling hills and a connected rocky ridge.', 'Rocks stay fully on dry land, clear of rivers and streams.', 'The light-blue highlights on menu headers now reach the black divider on desktop, mobile and the League Ladder.'],
  },
  {
    v: 57,
    date: 'Nov 21, 2026',
    title: 'A living landscape beyond campus',
    items: ['The open green space around campus now has forests, winding rivers and streams, grassy hills, mountain outcrops, rocks and wildflowers—including the space right beyond the perimeter trees.', 'The landscape stays fixed as you pan and zoom. Scenery is decorative, so your building area and troop paths stay the same.'],
  },
  {
    v: 56,
    date: 'Nov 21, 2026',
    title: 'A matching look across campus menus',
    items: ['Menus now share the League Ladder’s glossy blue headers, outlined titles and red close buttons, including building details, profiles, raid results and notices.', 'Building actions have matching highlights and shadows. Train shows the familiar Army portraits, and Info has a gold-trimmed vector icon with a pressed state.'],
  },
  {
    v: 55,
    date: 'Nov 21, 2026',
    title: 'The campus Rock comes to life',
    items: ['The Rock now has the campus boulder’s broad painted torso, stone limbs and a separate head with simple blue eyes. Look for familiar WELCOME home, silver-and-blue welcome and CU FRIDAY paint jobs.', 'The League Ladder now has just one close button, which stays in place when you scroll.'],
  },
  {
    v: 54,
    date: 'Nov 20, 2026',
    title: 'Meet the campus you are visiting',
    items: ['While visiting another campus, tap its DMC and username to view that player’s profile, highest trophies and unit progression.', 'Their league button opens the League Ladder with their trophies and league highlighted.'],
  },
  {
    v: 53,
    date: 'Nov 20, 2026',
    title: 'A more polished League Ladder',
    items: ['The League Ladder has a more compact layout, shaded illustrated badges, curved gold laurels and refined lettering.', 'The campus trophy panel and player profile use the same updated league badges. Your trophies, best score and current-league highlight still update from your campus.'],
  },
  {
    v: 52,
    date: 'Nov 20, 2026',
    title: 'Wear your league colors',
    items: ['The entire campus trophy panel now matches your current League Ladder row, including the badge, trophy count and league name. Its colors update automatically as you climb or drop leagues.'],
  },
  {
    v: 51,
    date: 'Nov 20, 2026',
    title: 'Your campus profile',
    items: ['Tap your username and DMC icon above the trophy panel to open your profile, with your current league, trophies and personal best.', 'Browse every troop, spell and hero: unlocked units show their levels, and locked units appear in gray. Spells show unlocked status.', 'The trophy panel now uses your league badge and stays stable between updates so it responds reliably to clicks and keyboard input.'],
  },
  {
    v: 50,
    date: 'Nov 20, 2026',
    title: 'Daily updates and a new League Ladder',
    items: ['What’s New is grouped by day. Read More opens all updates for that date; See Less collapses them again.', 'The League Ladder has new illustrated badges and glossy league colors, with your current league highlighted in gold.', 'Army Training and Campus Shop now use the same artwork as their main campus buttons.'],
  },
  {
    v: 49,
    date: 'Nov 20, 2026',
    title: 'Your favorite armies, one tap away',
    items: ['The Army menu has a Quick Train tab. Create three named troop-and-spell presets, edit their quantities, or copy your current army. Train a full preset with one tap when you have enough room and resources.'],
  },
  {
    v: 48,
    date: 'Nov 19, 2026',
    title: 'Campus artwork refresh',
    items: ['Cedar Lake now has a fountain, a curved stone shoreline and lakeside terrace steps inspired by campus.', 'Chapel Credits have a new chapel icon, a gold-trimmed purple resource bar and matching blue-and-gold Chapel controls.', 'The RA now stands beneath the tower canopy. The existing RA sign stays the same.'],
  },
  {
    v: 47,
    date: 'Nov 19, 2026',
    title: 'A tidier campus toolbar',
    items: ['Settings and Collect all stay visible on the right. Tap the down arrow to reveal the other campus shortcuts, and tap it again to tuck them away.'],
  },
  {
    v: 46,
    date: 'Nov 19, 2026',
    title: 'A smoother campus arrival',
    items: ['The loading bar now fills steadily instead of jumping in random chunks, and respects reduced-motion preferences.'],
  },
  {
    v: 45,
    date: 'Nov 19, 2026',
    title: 'Stinger joins the Attack shield',
    items: ['The Attack button now features a small full-winged Stinger emblem in campus navy, blue and gold. Same button, same raid action.'],
  },
  {
    v: 44,
    date: 'Nov 19, 2026',
    title: 'Daily Challenge and matched rivals',
    items: [
      'New Daily Challenge (Attack or Chapel menu): one raid a day with a lent army and a single objective. Your own troops are never spent, retries are free, and clearing it pays Chapel Credits once a day.',
      'Find a Rival now matches computer campuses to your trophies. Climb the ladder and rivals get bigger and pay more; slip and they ease off. The raid screen shows the difficulty and the trophies at stake.',
      'Rival campuses come in six layouts, from the Gated Community to the Endowment Vault, and the same one never comes up twice in a row.',
      'Three new achievements: Extra Credit, Perfect Attendance and Declared a Major.',
      'Offline saves: Import in Settings, and an automatic backup. An unreadable save is set aside rather than overwritten, and the backup is restored.',
    ],
  },
  {
    v: 43,
    date: 'Nov 19, 2026',
    title: 'Smarter about walls',
    items: [
      'Troops walk to a nearby gap in a wall instead of stopping to bash it. A big group still smashes straight through.',
      'Troops breaking through pile onto the same piece of wall, and switch to a nearby piece that has been weakened, so a breach opens much sooner.',
      'When any wall falls, troops still hitting other walls check whether the new gap is quicker.',
      'Raid replays recorded before this update may play out a little differently.',
    ],
  },
  {
    v: 42,
    date: 'Nov 19, 2026',
    title: 'Cedarville Clash on your phone',
    items: [
      'Play on phones and tablets: turn your phone sideways, drag to look around and pinch to zoom.',
      'Placing a building on touch: drag the outline into place, then tap ✔. Long-press any building to pick it up and move it.',
      'Raids on touch: a ring around your finger turns green where troops can land. Drag with two fingers to look around without deploying.',
      'Raids keep going if you switch apps or lock your phone, just like a real one would.',
      'New in Settings: Add to Home Screen (opens full screen, like an app), Vibration, and Graphics (Auto, Sharp or Battery saver).',
    ],
  },
  {
    v: 41,
    date: 'Nov 18, 2026',
    title: 'Campus controls and new building projects',
    items: [
      'Attack, Army and Shop have matching campus-themed buttons. The Attack shield is blank, and Army features the actual Freshman, Athlete and Theology Major artwork.',
      'The Facilities Crew menu now lists buildings you can still add at your DMC level, alongside upgrades and research. See the price, remaining allowance and any resource or crew requirement, then choose Build to place one on campus.',
    ],
  },
  {
    v: 40,
    date: 'Nov 18, 2026',
    title: 'Quieter campus colors, clearer Stinger lettering',
    items: [
      'Building colors reveal more of their natural materials, with stronger color retained on the RA Tower and Bible Prof Tower. Walls keep the original tier colors.',
      'Upgrade artwork now matches the last DMC tier where that building level is campus max, including blue-and-gold level 6 Admissions, Rinnova and Coffee Cart.',
      'The Stinger Statue has larger, high-contrast CEDARVILLE lettering. Building levels, stats, costs and upgrade requirements are unchanged.',
    ],
  },
  {
    v: 39,
    date: 'Nov 18, 2026',
    title: 'DMC-themed upgrade artwork',
    items: ['Updated building and troop upgrade artwork with DMC-themed colors. Gameplay, stats and upgrade requirements are unchanged.'],
  },
  {
    v: 38,
    date: 'Nov 18, 2026',
    title: 'Fresh spell and hero artwork',
    items: ['Updated All-Nighter, Snow Day, Chapel Announcement and Syllabus Week icons, plus the Bible Prof and President artwork. Spell effects, costs, cooldowns and unlock requirements are unchanged.'],
  },
  {
    v: 37,
    date: 'Nov 18, 2026',
    title: 'A fresh campus arrival',
    items: ['A new navy-and-gold loading screen with centered lettering, a procedural crest and a polished progress bar. Login and gameplay are unchanged.'],
  },
  {
    v: 36,
    date: 'Nov 18, 2026',
    title: 'A campus that grows with its buildings',
    items: ['Early campus buildings begin smaller and plainer, then gain floors, glazing, landscaping and navy-and-gold accents as they upgrade. The level 1 DMC is now a modest hall. All footprints, stats and gameplay remain unchanged.'],
  },
  {
    v: 35,
    date: 'Nov 18, 2026',
    title: 'Original Stinger Statue restored',
    items: ['The Stinger Statue returns to its original appearance. Gameplay is unchanged.'],
  },
  {
    v: 34,
    date: 'Nov 18, 2026',
    title: "Chuck’s catapult kitchen detail",
    items: ['The Casserole Catapult gains a braced timber frame, rope bindings, stocked counterweight crate, silver casserole pan, serving vat and dining-hall cook. Its footprint, stats and firing timing are unchanged.'],
  },
  {
    v: 33,
    date: 'Nov 18, 2026',
    title: 'Closer campus reference details',
    items: [
      'Fourteen campus landmarks receive more reference-inspired glazing, masonry, roof shapes, cafe furniture, sculpture and vehicle detail.',
      'The Bible Prof platform and Rinnova tank gauge follow their refined artwork. Hit points, tile footprints, abilities, costs and gameplay are unchanged.',
    ],
  },
  {
    v: 32,
    date: 'Nov 18, 2026',
    title: 'More character in the campus troops',
    items: ['Refined troop portraits with rounded faces, swept hair, shaded hats, detailed uniforms and shoes. Gameplay is unchanged.'],
  },
  {
    v: 31,
    date: 'Nov 18, 2026',
    title: 'Campus colors for the troop roster',
    items: ['Ten familiar troops wear refreshed navy-and-gold campus uniforms, with a Cedarville-style GO Team van. Their stats, abilities and costs are unchanged.'],
  },
  {
    v: 30,
    date: 'Nov 18, 2026',
    title: 'Familiar campus landmarks',
    items: [
      'Business, Health Sciences, Centennial Library and Bible now have reference-inspired brick, glass and flat-roof designs.',
      'Dixon Ministry Center, Admissions, the Hive and Cedar Sprayer also receive reference-inspired visual updates.',
      'The Stinger Statue now has a polished chrome sculpture and a silver-lettered campus banner.',
      'Rinnova now has a brick cafe exterior, cream trim, warm windows and a navy-and-gold patio umbrella.',
      'The coffee cart receives wood slats, espresso equipment, a gold badge, patio tables and colorful canopy lights.',
      'Residence halls have twin glazed stair bays, cream-edged gables and red-brick facades.',
      'Bible Prof Tower gains square stone battlements, a faceted glowing inset, a ladder and a rooftop lectern.',
      'This is an appearance-only refresh: hit points, occupied tiles, costs, training and every other gameplay stat stay the same.',
    ],
  },
  {
    v: 29,
    date: 'Nov 18, 2026',
    title: 'Campus Safety gets an SUV',
    items: ['The Campus Safety Cart now sports a black security SUV, blue light bar, enclosed cabin and silver wheels. Same parking-ticket power, new look.'],
  },
  {
    v: 28,
    date: 'Nov 18, 2026',
    title: 'New troop: the Thesis Defender',
    items: [
      'A DMC at Lv8 now trains the Thesis Defender (25 housing, Coffee): a huge, slow grad student who swings a 400-page bound thesis.',
      'Citation Needed: every hit in a row on the same building lands 15% harder, up to +60%. Switch targets and the argument starts over, so point it at something big.',
      'Research it up to level 7 in the Library. The thesis picks up sticky-note tabs, a gold spine and, at last, an APPROVED stamp.',
    ],
  },
  {
    v: 27,
    date: 'Nov 18, 2026',
    title: 'New spell: Syllabus Week',
    items: [
      'The Student Center Brew Lab can go to Lv4 at DMC 8. It brews Syllabus Week and holds one more spell.',
      'Syllabus Week is the first healing spell: your troops inside the zone heal 6% of their health every second for 8 seconds. Nothing is due yet, so everyone gets some rest.',
      'A Snow Day now also freezes Parking Gate Arms, so you can sneak past one without a bonk.',
    ],
  },
  {
    v: 26,
    date: 'Nov 18, 2026',
    title: 'New troop: the Senior',
    items: [
      'Biblical Studies can now go to Lv4 at DMC 7, where it trains Seniors (12 housing, Coffee).',
      'Seniors are tough and slow, with a bad case of senioritis: they barely try when the raid starts, then hit harder and move faster every second. Two minutes in they are at +80% damage and +50% speed, and the whole campus hears about it.',
      'Research them up to level 7 in the Library. They pick up a gold stole, honor cords and, at last, a diploma.',
      "Fixed: The Rock's crash damage now keeps growing at research levels 6 and 7.",
    ],
  },
  {
    v: 25,
    date: 'Nov 18, 2026',
    title: 'Parking Gate Arm',
    items: [
      'New at DMC 8: the Parking Gate Arm, four per campus. It is a wall tile that fits into your wall lines and joins up with the walls next to it.',
      'The first raider to walk up to it gets the striped arm swung down on their head (400 to 700 damage by level) and is knocked back up to 2 tiles. Heroes fly half as far; The Rock does not budge.',
      'After its one swing the arm stays up, and it is just a very sturdy wall. A Snow Day freezes it, so raiders can sneak past without a bonk.',
    ],
  },
  {
    v: 24,
    date: 'Nov 17, 2026',
    title: "Dean's Office",
    items: [
      "New DMC 8 defense: the Dean's Office. One per campus.",
      'It sends a pink summons at the nearest raider, then the paperwork jumps on to the next raider within 3 tiles, and the next: 3, 4 or 5 jumps depending on level.',
      'Each jump hits for 75% of the one before, and nobody gets summoned twice by the same slip. Swarms beware.',
    ],
  },
  {
    v: 23,
    date: 'Nov 17, 2026',
    title: 'Fire Alarm trap',
    items: [
      'New hidden trap at DMC 7: the Fire Alarm. Two at DMC 7, three at DMC 8.',
      'When a raider gets close, the alarm goes off. Every raider nearby files out a tile or so and stands around outside for 2 to 3 seconds, depending on level.',
      'Heroes only stay out half as long, RAs know the drill and head back sooner, and The Rock is too heavy to file anywhere (it still stops).',
      'A Chapel Announcement drowns it out, the same as other traps.',
    ],
  },
  {
    v: 22,
    date: 'Nov 17, 2026',
    title: 'DMC 7 and 8: Commencement',
    items: [
      'The DMC can now be upgraded to level 7 and level 8. Reaching DMC 8 earns the new "Commencement" achievement.',
      'New top levels: Admissions, Coffee Cart, Registrar, Rinnova, RA Tower, Campus Safety Cart and Brick Walls go to Lv8; Residence Halls and the Library to Lv7; The Hive, Bible Prof Tower and the Casserole Catapult to Lv6; the Stinger Statue and Cedar Sprayer to Lv5; Yellow Jacket Nests to Lv4.',
      'Build more: an extra RA Tower, Safety Cart, Residence Hall, Facilities Crew shed, storage, collector, splash defenses, nests, lakes and 50 more walls across the two new levels.',
      'Every troop can be researched to level 7 (Library 6 and 7). The Bible Prof goes to level 7 and The President to level 5.',
      'The DMC itself stores more, and rival campuses now show up at DMC 7 and 8 with bigger loot.',
      'New looks: a clock tower and Commencement banners on the DMC, navy and white-marble walls, and navy trim and gold bollards around every top-level building.',
    ],
  },
  {
    v: 21,
    date: 'Nov 17, 2026',
    title: 'Stinger Statue buff',
    items: [
      'The Stinger Statue hits a lot harder: single-mode beam damage is up about 75% at every lock-on stage, and multi-mode beams are up about 70%.',
      'It locks on faster: the beam steps up after 1s and hits full power at 3s (was 1.5s and 4s).',
      'Range is up from 7 to 8 tiles, and it is about 35% tougher.',
    ],
  },
  {
    v: 20,
    date: 'Nov 17, 2026',
    title: 'Bigger projects, longer timelines',
    items: [
      'Building upgrades, troop research and hero upgrades now take longer, and each level takes a lot longer than the one before.',
      'Early levels still finish in a few minutes. The top upgrades now run for hours, so start them before you log off: timers keep running while you are away.',
      'Upgrades already in progress finish on their original timer.',
    ],
  },
  {
    v: 19,
    date: 'Nov 17, 2026',
    title: 'New troop: The Rock',
    items: [
      'Train it at a Residence Hall Lv4. It takes 25 housing space, so plan your army around it.',
      'The toughest troop on campus, and the slowest. It walks straight past everything else to get to defenses, soaking up fire while the rest of your army works.',
      "Too heavy to shove: a Casserole Catapult still hurts it, but can't knock it back.",
      'When it finally cracks, it crashes onto every building within 1.5 tiles, and two Pebbles roll out to finish the job.',
      'Every Rock wears a different paint job. Nobody knows who repaints it at night.',
    ],
  },
  {
    v: 18,
    date: 'Nov 17, 2026',
    title: "New defense: Chuck's Casserole Catapult",
    items: [
      'Unlocks at DMC 4 (a second one at DMC 6). Find it in the Shop under Defense.',
      "It lobs a tray of Mystery Bake up to 12 tiles at the biggest bunch of raiders. Everyone under the splash takes damage and gets knocked back, which stops them in their tracks.",
      "A red shadow shows where each tray will land. Quick troops can get out of the way before it hits.",
      "Blind spot: it can't fire at anything within 4 tiles. Cover it with other defenses, or send a tank to stand right next to it.",
    ],
  },
  {
    v: 17,
    date: 'Nov 17, 2026',
    title: 'Stinger Statue: Multi mode',
    items: [
      'Select a Stinger Statue and tap 🎯 Single / 🔱 Multi to switch its targeting. Switching is free and instant.',
      'Single mode is the classic: one beam that hits harder the longer it holds.',
      'Multi mode beams 3 raiders at once (4 at Lv2, 5 at Lv3) for steady damage that never ramps. Great against swarms, weaker against tanks and heroes.',
      'Rival campuses field both kinds. Watch for the sparks circling the stinger tip.',
    ],
  },
  {
    v: 16,
    date: 'Nov 17, 2026',
    title: 'Coffee-brewed bricks',
    items: [
      'Walls can now be upgraded with Coffee as well as Tuition, at the same price. Select a wall and pick which Upgrade button to use.',
      'The Upgrades list shows both prices on the Walls row, so leftover Coffee can go straight into your defenses.',
    ],
  },
  {
    v: 15,
    date: 'Nov 16, 2026',
    title: 'Revenge',
    items: [
      'Someone raided you? Hit ⚔️ Revenge on the "you were raided" popup or in the Raid Log to attack their campus right back.',
      'Revenge is free (no scouting cost) and works once per raid on you. Calling it off before deploying anything doesn\'t use it up.',
      "You can't take revenge through a shield, or while someone else is already raiding them.",
    ],
  },
  {
    v: 14,
    date: 'Nov 16, 2026',
    title: 'Raid replays',
    items: [
      'Watch any raid again. After a raid, press Watch replay on the results screen.',
      'Online, the new Raid Log button (🎬) lists your recent raids and the raids on your campus, each with a Watch button. The "you were raided" popup has one too, so you can see exactly how they got in.',
      'Replays can be paused (Space) and played at 1×, 2× or 4× speed.',
    ],
  },
  {
    v: 13,
    date: 'Nov 16, 2026',
    title: 'Name plates',
    items: [
      'Point at a building, or select it, to see its name and level on a plate above it. Works on your campus and when visiting others.',
      'Prefer a clean view? Turn name plates off in Settings.',
    ],
  },
  {
    v: 12,
    date: 'Nov 16, 2026',
    title: 'The Stinger Statue',
    items: [
      'New defense at DMC 4: the Stinger Statue, the chrome yellow jacket from outside the student center, now armed.',
      'It locks a blue beam onto the nearest raider and hits harder the longer it stays on one target. Great against Athletes and heroes; swarms keep resetting it.',
      'A Snow Day or a stun breaks the lock and resets the beam. Rival campuses at DMC 4 and up have them too.',
    ],
  },
  {
    v: 11,
    date: 'Nov 15, 2026',
    title: 'The rest of campus, rebuilt',
    items: [
      'Academic buildings are now flat-roofed brick blocks with glass walls. Each keeps its own colour on the roofline band and door canopy, and every building wears a navy name plaque.',
      'The ENS Building is mostly glass, the Library gains a clock, Callan a glass entrance, Rinnova a brick shop front with twin silos, and the Brew Lab a ribbed glass dome.',
      'RA Towers get a blue roof over the lookout, the Cedar Sprayer becomes a tiered fountain, The Hive lights up, and the Coffee Cart grows into a small plaza with umbrella tables.',
    ],
  },
  {
    v: 10,
    date: 'Nov 15, 2026',
    title: 'Base layouts',
    items: [
      'Save up to three campus layouts and switch between them any time with the new map button.',
      'The layout editor lets you rearrange freely: drag buildings around, or send them to the tray and place them again.',
      'Your current campus is saved as Layout 1, and moving buildings on campus keeps the active layout up to date.',
    ],
  },
  {
    v: 9,
    date: 'Nov 13, 2026',
    title: 'Campus buildings, rebuilt',
    items: [
      'The DMC has its real shape: a wide columned entrance under the Dixon Ministry Center name, a cluster of brick blocks behind it, and the brick tower with its slate cap, mast and ball.',
      'Residence Halls, the Admissions Office and the Registrar\'s Office have new designs: gabled bays, columned fronts, framed and lit windows.',
      'Every building gets paved lots, hedges and trees, cream stone trim and banner lamp posts as it levels up.',
    ],
  },
  {
    v: 8,
    date: 'Nov 13, 2026',
    title: 'Easier-to-read text',
    items: [
      'Cleaner outlines on headline text, and none at all on small text or text that sits on a panel.',
      'The League Ladder, Leaderboard, toasts, event chips and raid cards are much easier to read.',
      'Resource bars now show the amount and the maximum together, like 6,200 / 17.5K.',
    ],
  },
  {
    v: 7,
    date: 'Nov 12, 2026',
    title: 'Faster training and a reserve army',
    items: [
      'Every troop now trains in half the time.',
      'You can train a second army ahead of time. Once the Residence Halls are full, trained troops wait in the queue marked Ready.',
      'After a raid, the reserve moves into the halls straight away, and the rest of the queue keeps training.',
    ],
  },
  {
    v: 6,
    date: 'Nov 12, 2026',
    title: 'The Bible Prof gets a crossbow',
    items: [
      'The Prof is now The Bible Prof, and the red pen is gone: he fires Hebrew letters from a crossbow, aleph to tav, then starts over.',
      'Every fifth shot is a big gold letter that deals double damage.',
    ],
  },
  {
    v: 5,
    date: 'Nov 12, 2026',
    title: 'A new look for every level',
    items: [
      'Buildings now look different at each level: wood at Lv1, brick at Lv2, stone trim and awnings at Lv3, a cupola and gold trim at Lv4, banners and a gold finial at Lv5 and up.',
      'Walls change shape as well as colour, from wooden posts to gold battlements.',
      'Troops and heroes pick up new gear as you research them. Freshmen eventually graduate.',
      'In raids, small gold pips under a troop show its level.',
    ],
  },
  {
    v: 4,
    date: 'Nov 12, 2026',
    title: 'Five new troops',
    items: [
      'Business Major (School of Business, DMC 2): fast, goes straight for storages and collectors, and earns 10% bonus loot from anything it finishes off.',
      'Music Major (Bolthouse Center for Music, DMC 3): attacks from 3 tiles away, even over a wall. Every fourth hit is the chorus, for double damage.',
      'Cross Country Runner (Callan Lv2): runs over walls and across Cedar Lake, and hits harder the longer the run-up.',
      'RA (Residence Hall Lv3): slow and very tough. Towers and carts shoot the RA first, and a room check sets off hidden Yellow Jacket Nests early.',
      'GO Team (DMC Lv4): a Global Outreach van that unloads five team members at its first target.',
      'Two new buildings in the Shop to go with them. Research all five in the Library.',
    ],
  },
  {
    v: 3,
    date: 'Nov 12, 2026',
    title: 'Tougher troops, smoother training',
    items: [
      'All five troops (Freshman, Athlete, Engineering Major, Theology Major, Nursing Student) have 10% more hitpoints at every level. Chuck\'s has started serving protein.',
      'Army screen: hold a troop to keep recruiting, the queue groups troops with a count and shows the total time left, and a card tells you when the halls are full.',
      'Fixed: clicks on the Army screen could be dropped, and cancelling a troop now always refunds exactly what you paid.',
      "This What's New popup. You can reread it any time from Settings.",
    ],
  },
  {
    v: 2,
    date: 'Nov 12, 2026',
    title: 'Campus visits',
    items: [
      'Online: press Visit on the Leaderboard, or next to whoever just raided you, to look around their campus. Look, don\'t touch.',
      'Yellow Jacket Nests stay hidden from visitors. No free scouting.',
    ],
  },
  {
    v: 1,
    date: 'Nov 12, 2026',
    title: 'Upgrades list',
    items: [
      'Click the Facilities Crew counter to see every upgrade you can do, in one list, and start them from there.',
      'The red badge on the counter shows how many upgrades are ready right now.',
    ],
  },
];

export const LATEST_CHANGE = CHANGELOG.reduce((m, e) => Math.max(m, e.v), 0);
