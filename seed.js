'use strict';

const { hashPassword } = require('./db');

const GENRES = [
  'Fantasy',
  'Romance',
  'Mystery',
  'Horror',
  'Sci-Fi',
  'Thriller',
  'Adventure',
  'Drama',
];

const SEED_USERS = [
  { username: 'Kailash', email: 'kailash@test.com', password: '123456', profile_image: null },
  { username: 'ElenaVance', email: 'elena@inkverse.app', password: 'password123', profile_image: null },
  { username: 'MarcusThorn', email: 'marcus@inkverse.app', password: 'password123', profile_image: null },
  { username: 'SoraLin', email: 'sora@inkverse.app', password: 'password123', profile_image: null },
  { username: 'JulianCross', email: 'julian@inkverse.app', password: 'password123', profile_image: null },
];

const SEED_STORIES = [
  {
    author: 'ElenaVance',
    title: 'A Taste of Crimson',
    subtitle: 'A classy vampire tale that bites',
    genres: ['Horror', 'Romance'],
    cover_image: 'uploads/covers/default_cover2.png',
    status: 'published',
    reads: 4820,
    likes: 1290,
    description:
      'Behind the velvet curtains of Ravenholt Conservatory, a disgraced cellist accepts a midnight patronage—only to realize the house collects its debts in blood and melody.',
    chapters: [
      {
        number: 1,
        title: 'The Midnight Audition',
        content: `Rain hammered the wrought-iron gates of Ravenholt Conservatory as Clara wiped condensation from her cello case. The invitation had arrived sealed in plum wax, smelling faintly of clove smoke and rusted iron. No orchestra listed the address. No living patron signed the bottom.\n\nWhen the oak door parted without a footstep, warmth poured out—candlelit, impossibly fragrant with cedar and crushed roses. At the top of the marble staircase stood a woman in black silk, her wide-brimmed hat dripping a veil of dark fringe across her eyes.\n\n"You are three minutes early," the hostess murmured, descending without disturbing a single candle flame. "Punctuality is rare among mortals who think themselves desperate."\n\n"You offered to restore my mother's estate," Clara said, keeping her voice steady. "I didn't come to discuss my manners."\n\nThe hostess tilted her head, revealing the pale curve of a smile over a stemmed glass of wine too dark to catch the amber glow. "No. You came to play the Sonata in D Minor. And if the house approves, you may leave before dawn."\n\nClara lifted her bow. The first chord shivered through the hall, and high in the rafters, something ancient leaned forward to listen.`,
      },
      {
        number: 2,
        title: 'Velvet and Iron',
        content: `By the third night, Clara stopped counting the missing clocks. Every corridor breathed differently after midnight; portraits shifted subtly when her back turned, and her patron—Lady Seraphine—never once cast a shadow across the crimson carpet.\n\n"You listen like a predator," Clara said after her rehearsal ended, lowering the bow across her lap.\n\n"And you play like a woman who intends to outlive her grief," Seraphine replied, setting a small silver key beside the music stand. "This opens the east archive. If you want the truth about why your mother vanished from the conservatory roll, read the ledger bound in bone-white linen."\n\n"Why hand me the knife?"\n\n"Because loyalty earned in blindness tastes like dust," Seraphine whispered, stepping close enough that the cold radiating from her gloves startled Clara's wrist. "I prefer guests who know what waits in the dark—and choose to stay anyway."`,
      },
      {
        number: 3,
        title: 'Roses After Dusk',
        content: `The archive smelled of salt, parchment, and winter. Clara unlatched the linen ledger beneath a flickering brass lamp and traced her mother's signature across the final page—written twenty years earlier, on the exact night of the great fire.\n\nBeneath the name lay a single sentence inked in crimson: Do not let the music stop. The chord is the lock.\n\nFootsteps echoed softly behind her. Clara did not flinch. "The conservatory isn't a school," she said softly. "It's a cage."\n\nSeraphine rested a gloved hand on the open ledger, her eyes gleaming like polished garnet beneath the fringe. "No, little cellist. It is a sanctuary for what the city tried to burn. And tonight, the city remembers our name."`,
      },
    ],
  },
  {
    author: 'MarcusThorn',
    title: 'Crown of Ash and Glass',
    subtitle: 'One throne. Seven traitors. Zero mercy.',
    genres: ['Fantasy', 'Drama'],
    cover_image: 'uploads/covers/default_cover37.jpg',
    status: 'published',
    reads: 4310,
    likes: 1140,
    description:
      'When the iron-clad warden of the Sunken Cathedral marries a rebel heiress to stop a civil war, every vow they whisper at the altar becomes a loaded blade.',
    chapters: [
      {
        number: 1,
        title: 'The Cathedral Pact',
        content: `Stone saints wept gray rainwater along the nave of the Sunken Cathedral. Serin knelt beneath a vaulted ceiling fractured by siege fire, feeling the weight of a silver veil woven from her brother's surrendered banners.\n\nAcross the flagstones walked Commander Kaelen—unmasked, scarred from brow to collarbone, wearing black plate dull with soot. The nobles murmured like trapped moths. Everyone expected a slaughter; instead, they were handed a wedding.\n\n"Say the words quickly," Serin breathed as he reached the altar step.\n\n"Only if you swear to stop hiding poisons in your bouquet," Kaelen answered softly, catching her gaze. For a heartbeat, neither blinked. "Three lords in the gallery want both of us dead before the wine is poured."\n\nSerin smiled—sharp as cathedral glass. "Then let's give them a feast they'll never forget."`,
      },
      {
        number: 2,
        title: 'Ashes in the Choir',
        content: `The banquet hall hung suspended above the cliffside bay, lit by braziers that hissed whenever salt wind swept through the arches. Kaelen stood at Serin's shoulder, hand resting casually on the pommel of his broadsword while the high council toasted the peace.\n\n"Lord Varen just exchanged glasses with your cupbearer," Serin murmured behind her fan.\n\n"I know. His left ring finger is stained green." Kaelen raised his chalice high. "To lasting unity—and to the men who paid for it in silence."\n\nAcross the table, Varen's smile turned brittle. Before the guards could draw steel, Serin tapped her knife against crystal, and the cathedral bells began to toll the traitor's hour.`,
      },
    ],
  },
  {
    author: 'JulianCross',
    title: 'Endgame in Obsidian',
    subtitle: 'Every piece on the board remembers its killer.',
    genres: ['Thriller', 'Mystery'],
    cover_image: 'uploads/covers/default_cover26.jpg',
    status: 'published',
    reads: 3980,
    likes: 985,
    description:
      'A blindfolded grandmaster receives anonymous chess puzzles in the mail—each move predicting the exact location of a high-society disappearance twenty-four hours before it happens.',
    chapters: [
      {
        number: 1,
        title: 'Black King F6',
        content: `Detective Nadia Okafor hated chess. Her father had loved it, which meant she spent half her childhood watching silent men stare at wooden squares like they were deciding who deserved to live.\n\nNow a carved obsidian rook sat inside an evidence bag on her desk, beside a postcard bearing a single line of type: Qh5+. Midnight at the Meridian Bridge.\n\n"Four victims in six weeks," her partner muttered, leaning over the corkboard. "Every single one matched a square from the 1974 Reykjavik defense."\n\n"Not matched," Nadia corrected, grabbing her coat. "We're playing the wrong color. Whoever is mailing these doesn't want us to solve the crime—they want us to castle the next witness straight into their trap."`,
      },
      {
        number: 2,
        title: 'The Sacrifice',
        content: `Fog swallowed the streetlamps along Meridian Bridge until only the red glow of taillights pierced the river mist. Nadia parked thirty yards back and walked with one hand resting on her badge, the other inside her trench coat.\n\nOn the parapet sat an antique folding board. Only two pieces remained: a white queen dusted with frost, and a silver key balanced precariously on the black square.\n\nHer phone buzzed once. Unknown sender: You're two moves behind, Detective. Check the harbor ledger before dawn.`,
      },
    ],
  },
  {
    author: 'SoraLin',
    title: 'The Clockwork Ember',
    subtitle: 'Yesterday is already burning.',
    genres: ['Sci-Fi', 'Thriller'],
    cover_image: 'uploads/covers/default_cover36.jpg',
    status: 'published',
    reads: 3560,
    likes: 890,
    description:
      'In a flooded megacity powered by borrowed minutes, an illegal time-broker discovers a stolen hour that contains her own unsolved murder.',
    chapters: [
      {
        number: 1,
        title: 'Borrowed Seconds',
        content: `At the bottom of District Nine, everyone sold what they couldn't spend. Some traded memories of their first summer; others pawned clean sleep to buy ration credits. Mira sold minutes—siphoned into amber glass vials that hummed faintly against the collarbone.\n\nWhen a hooded courier slid a cracked brass pocketwatch across her counter, the hum turned deafening.\n\n"Twelve seconds," the courier rasped. "No questions. No trace."\n\nMira fitted her loupe over one eye and popped the casing. Suspended inside the amber shimmer wasn't a stolen kiss or a winning lottery draw—it was a rain-soaked alley behind her own workshop, and a silver-haired woman lowering a smoking coilgun over Mira's own body.`,
      },
      {
        number: 2,
        title: 'Twelve Seconds Left',
        content: `Mira didn't close the watch until the courier disappeared into the neon rain. She knew the alloy on that gun. Only the Chrono-Syndicate minted barrels etched with spiral numerals, and only one person inside the Syndicate owed her nothing.\n\nShe grabbed her leather satchel and cut the lamps. If her death was scheduled twelve minutes after midnight, she had exactly four hours to sell the wrong future to the highest bidder.`,
      },
    ],
  },
  {
    author: 'ElenaVance',
    title: 'Vows of Silk and Steel',
    subtitle: 'An oath forged in exile.',
    genres: ['Fantasy', 'Adventure'],
    cover_image: 'uploads/covers/default_cover20.jpg',
    status: 'published',
    reads: 3120,
    likes: 820,
    description:
      'Exiled for sparing an enemy prince, the empire’s youngest blade-keeper crosses the ashlands to recover the crimson sword before the eclipse ignites.',
    chapters: [
      {
        number: 1,
        title: 'The Ribboned Blade',
        content: `Three hundred miles past the Border Wall, steel rusted faster than rumor. Aris sharpened her short-blade beside a dying sage fire, wrapping a strip of scarlet silk tightly around the hilt so the wind wouldn't sting her palm.\n\n"You still carry the princess's seal," a gravelly voice warned from the boulders.\n\nAris didn't turn. She had tracked the bounty hunter for two leagues just to see if he'd bother disguising his boots. "And you still walk heavier on your left heel, Corvus. Did the Council send you to bring back the sword, or my head?"\n\nCorvus stepped into the firelight, tossing a canteen to her feet. "Neither. The eclipse moved up three days. If we don't reach the Glass Gorge before Friday, there won't be an empire left to pay me."`,
      },
      {
        number: 2,
        title: 'Across the Glass Gorge',
        content: `Below them, lightning crawled silently through canyons of fused obsidian. Every step across the hanging bridge sang like tuned wire.\n\nAris pressed the hilt of the crimson blade closer to her ribs as the first wind wall struck. Behind her, Corvus anchored the rope and shouted over the roar: "Remember the vow—when the gate opens, don't look back!"`,
      },
    ],
  },
  {
    author: 'SoraLin',
    title: 'Broken Mirrors of Venice',
    subtitle: 'Two halves of a lie they both chose to keep.',
    genres: ['Romance', 'Drama'],
    cover_image: 'uploads/covers/default_cover34.jpg',
    status: 'published',
    reads: 2890,
    likes: 760,
    description:
      'Five years after a catastrophic gallery heist ended their marriage, an art restorer and her elusive ex-husband are locked inside a Venetian palazzo to authenticate the same stolen painting.',
    chapters: [
      {
        number: 1,
        title: 'A Dress in Scarlet',
        content: `The invitation promised anonymity and a fee that could clear every debt on Elena's studio ledger. It did not mention Matteo standing beside the gilded doorframe in a charcoal suit, rolling a walnut coin across his knuckles like five years hadn't turned their names into tabloid ash.\n\n"You cut your hair," he said quietly, gaze flicking over the crimson silk slipping off her shoulder.\n\n"You lost your conscience," Elena replied, brushing past him toward the draped canvas. "Is the frame original, or is this another parlor trick?"\n\n"Lock the door first," Matteo murmured. "Because once the collector realizes what's painted beneath the varnish, neither of us gets to leave Venice under our own names."`,
      },
      {
        number: 2,
        title: 'Under the Varnish',
        content: `Under ultraviolet light, the sixteenth-century saint dissolved into something far sharper: a map of canal vaults marked with Matteo's father's initials. Elena swallowed hard, turning slowly toward him.\n\n"You told me the heist failed."\n\n"It did," Matteo said, leaning against the marble sill with a tired half-smile. "I walked away with nothing—except the painting I swore I'd never let you risk your life for again."`,
      },
    ],
  },
  {
    author: 'JulianCross',
    title: 'Hands Beneath the Floorboards',
    subtitle: 'Never answer when the cellar counts to three.',
    genres: ['Horror', 'Mystery'],
    cover_image: 'uploads/covers/default_cover40.jpg',
    status: 'published',
    reads: 2650,
    likes: 690,
    description:
      'An archivist hired to catalog a Victorian asylum’s submerged basement discovers every blueprint hides one extra room that should not fit inside the walls.',
    chapters: [
      {
        number: 1,
        title: 'Room Zero',
        content: `The contractor warned me about black mold, asbestos, and standing water. He never mentioned the scratch marks running upward from the bottom of the stairwell—carved cleanly into solid slate as though someone had climbed for days.\n\nI shone my headlamp across the flooded flagstones. Floating neatly beside a rusted gurney was a waterproof cassette stamped with my own handwriting: DO NOT REWIND PAST 02:14.\n\nI had never stepped foot in Blackwood before Tuesday.`,
      },
      {
        number: 2,
        title: 'Three Knocks',
        content: `At precisely 2:14 a.m., the radiator pipes shuddered. One knock. Two knocks. I held my breath, palms slick against the cold brass doorknob.\n\nSilence stretched so taut my ears rang. Then, from beneath the floorboards directly beneath my boots, a chorus of quiet voices whispered in unison: "You forgot to turn off the lantern."`,
      },
    ],
  },
  {
    author: 'MarcusThorn',
    title: 'Checkmate for the Heiress',
    subtitle: 'Fortune favors the ruthless.',
    genres: ['Thriller', 'Drama'],
    cover_image: 'uploads/covers/default_cover24.jpg',
    status: 'published',
    reads: 2490,
    likes: 640,
    description:
      'When a billionaire patriarch fakes his death and locks his heirs inside a lakeside estate for seventy-two hours, only the disowned youngest daughter realizes the will is a confession.',
    chapters: [
      {
        number: 1,
        title: 'The Shattered King',
        content: `Everyone wore black except Camille, who arrived in ivory wool carrying a battered briefcase containing three decades of erased accounting ledgers.\n\n"Father had a sense of humor," her eldest brother sneered from the library hearth. "Leaving a third of the firm to the woman who wouldn't attend his gala."\n\n"Read page twelve," Camille answered calmly, setting her coffee beside the mahogany chessboard. "He didn't leave us the firm. He left us seventy-two hours to decide which one of us goes to prison when the auditors open the vault."`,
      },
    ],
  },
  {
    author: 'ElenaVance',
    title: 'Moon of Crimson Tides',
    subtitle: 'Where love ends, the hunt begins.',
    genres: ['Romance', 'Fantasy'],
    cover_image: 'uploads/covers/default_cover19.jpg',
    status: 'published',
    reads: 2340,
    likes: 615,
    description:
      'Once every century the moon turns scarlet above the salt cliffs—binding a storm-witch and the naval captain sworn to execute her by the same impossible tide.',
    chapters: [
      {
        number: 1,
        title: 'Red Tide Rising',
        content: `The lanterns along the pier went dark before the moon cleared the lighthouse. Seline braced against the granite wall, tasting copper and ozone on the sea breeze as Captain Rowan stepped off the cutter.\n\nHe carried manacles over one shoulder, yet stopped three paces shy of touching her wrist.\n\n"The Admiralty ordered me to deliver you in chains," he said, voice barely audible over the breaking surf.\n\n"Then you're running out of excuses, Captain."\n\nRowan lifted his eyes to the blood-red horizon. "No. I'm waiting for the tide to cut the bridge so neither of us has to pretend we want to go back."`,
      },
    ],
  },
  {
    author: 'SoraLin',
    title: 'Elixir of Glass',
    subtitle: 'One drop buys the truth. Two drops erase you.',
    genres: ['Mystery', 'Fantasy'],
    cover_image: 'uploads/covers/default_cover14.jpg',
    status: 'published',
    reads: 2180,
    likes: 575,
    description:
      'A royal apothecary specializing in memory-distilling poisons receives a vial sealed with her vanished sister’s crest—and a dead prince clutching her name.',
    chapters: [
      {
        number: 1,
        title: 'The Silver Dagger Vial',
        content: `No poison smells like honeysuckle unless someone paid an emperor's ransom to make the victim smile at the end. I tilted the teardrop flask beneath the oil lamp, watching pale crimson swirl around its filigree needle.\n\n"He drank it voluntarily," the magistrate insisted.\n\n"No," I murmured, slipping the vial onto my velvet tray. "Look at the wax inside the rim. My sister only sealed flasks like this when she meant for the poisoner to stay alive and watch."`,
      },
    ],
  },
  {
    author: 'MarcusThorn',
    title: 'Wings of Smoke and Ember',
    subtitle: 'Heaven fell first.',
    genres: ['Fantasy', 'Adventure'],
    cover_image: 'uploads/covers/default_cover32.jpg',
    status: 'published',
    reads: 2050,
    likes: 540,
    description:
      'A winged sentinel stripped of her silver feathers strikes an uneasy truce with an underworld smith to rebuild the gate before the ash storm consumes both realms.',
    chapters: [
      {
        number: 1,
        title: 'The Ash Forge',
        content: `Smoke clung to the vault ceiling like hammered iron. Lyra folded her singed wings tight against her shoulders as the forge-master lowered a white-hot blade into oil, sending plumes of sparks spiraling past her chin.\n\n"You flew across the Cinder Sea for a rumor," he said without looking up.\n\n"I flew for a door," Lyra replied, laying half a shattered halo on his anvil. "And you're the only liar left alive who remembers how to weld celestial glass."`,
      },
    ],
  },
  {
    author: 'JulianCross',
    title: 'Walkers in the Mist',
    subtitle: 'Seven silhouettes entered. Six returned.',
    genres: ['Mystery', 'Thriller'],
    cover_image: 'uploads/covers/default_cover28.jpg',
    status: 'published',
    reads: 1870,
    likes: 485,
    description:
      'When an Arctic research station loses satellite contact during polar twilight, the lone meteorologist discovers fresh bootprints circling the perimeter—facing inward.',
    chapters: [
      {
        number: 1,
        title: 'Polar Twilight',
        content: `By day forty of winter darkness, everyone starts miscounting coffee mugs and footsteps in the hall. So when I checked the morning barometer and noticed a seventh parka hanging on the airlock rack, I assumed my eyes were playing tricks.\n\nThen I lifted the clipboard beside the boots. Every crew member had signed out at 06:00. One signature was written neatly in block letters I'd never seen before: DO NOT COUNT THE LAST ONE.`,
      },
    ],
  },
  {
    author: 'SoraLin',
    title: 'Drifting Through Starless Water',
    subtitle: 'The cosmos remembers what we left behind.',
    genres: ['Sci-Fi', 'Adventure'],
    cover_image: 'uploads/covers/default_cover39.jpg',
    status: 'published',
    reads: 1730,
    likes: 460,
    description:
      'A deep-ocean salvage diver pulls a humming sphere from the Marianas Trench—only to wake beneath a sky filled with two suns and unfamiliar constellations.',
    chapters: [
      {
        number: 1,
        title: 'Trench Signal',
        content: `At nine thousand meters, sound becomes weight. My suit speakers crackled with static until a gentle harmonic pulse pushed cleanly through the dark—steady as a lighthouse bell.\n\nI kicked past the rusted bow of the vanished research vessel and pressed my gloved fingers to the swirling cloud of gold-flecked silt. The water didn't feel cold anymore. It felt like stepping out of a dream someone else refused to wake from.`,
      },
    ],
  },
  {
    author: 'ElenaVance',
    title: 'Letters Burned at Dawn',
    subtitle: 'Every secret turns to smoke eventually.',
    genres: ['Drama', 'Romance'],
    cover_image: 'uploads/covers/default_cover33.jpg',
    status: 'published',
    reads: 1590,
    likes: 420,
    description:
      'Inside a crumbling coastal bookshop, a young editor uncovers thirty-four unsent love letters tucked inside returned manuscripts—each rewriting the town’s most famous tragedy.',
    chapters: [
      {
        number: 1,
        title: 'Charred Margins',
        content: `The stove had already caught the corner of the envelope before I noticed the familiar tilted script. I snatched it back, stamping sparks out against my wool sleeve, and read the single unburned line:\n\nIf you ever find this shop after the storm, tell her I stayed until the lighthouse went out.\n\nI folded the page carefully inside my notebook. Tomorrow, the auctioneer planned to clear every shelf by noon. Tonight, I had thirty-three more fires to stop.`,
      },
    ],
  },
  {
    author: 'JulianCross',
    title: 'The Marionette Waltz',
    subtitle: 'She stopped dancing years ago.',
    genres: ['Horror', 'Thriller'],
    cover_image: 'uploads/covers/default_cover16.jpg',
    status: 'published',
    reads: 1410,
    likes: 390,
    description:
      'When an abandoned opera house reopens for a single charity performance, the lead dancer realizes the rigging overhead moves a full second before her own muscles do.',
    chapters: [
      {
        number: 1,
        title: 'Strings in the Rafters',
        content: `Rosined satin hissed softly across the warped stage. The spotlights buzzed too hot, bleaching the velvet seats into monochrome shadows.\n\nI reached for the fifth position—and froze. My arms lifted anyway, graceful and trembling, drawn upward by two razor-thin threads catching faint amber glare high above the proscenium arch.`,
      },
    ],
  },
  {
    author: 'ElenaVance',
    title: 'Candlelight and Thorns',
    subtitle: 'Forbidden vows beneath crimson roses.',
    genres: ['Romance', 'Drama'],
    cover_image: 'uploads/covers/default_cover44.jpg',
    status: 'published',
    reads: 1290,
    likes: 355,
    description:
      'Two rival heirs forced to share a winter estate strike a secret bargain to ruin their parents’ merger—until midnight conversations by the hearth rewrite every plan.',
    chapters: [
      {
        number: 1,
        title: 'The Winter Truce',
        content: `The candle between us burned low enough to pool red wax across the contract. Adrian tapped his fountain pen twice against the margin.\n\n"Three months," he said softly. "Convince the board we're aligned, stall the vote until spring, and we both walk away free."\n\n"And if one of us blinks first?" I asked, glancing up through the flickering warmth.\n\n"Then we lose more than the estate."`,
      },
    ],
  },
  {
    author: 'MarcusThorn',
    title: 'Signals in Indigo',
    subtitle: 'Quiet frequencies from a vanishing world.',
    genres: ['Sci-Fi', 'Drama'],
    cover_image: 'uploads/covers/default_cover8.jpg',
    status: 'published',
    reads: 1120,
    likes: 310,
    description:
      'In a near-future archive where human memories are stored as audio tapes, a night-shift engineer starts hearing her own voice inside recordings made before she was born.',
    chapters: [
      {
        number: 1,
        title: 'Tape 408-Blue',
        content: `Blue labels always meant orphaned recordings—no donor ID, no timestamp, just forty minutes of static and rain. I slipped my headphones over one ear and tapped play.\n\nAfter twelve seconds of hiss, a voice identical to mine leaned close to the microphone and whispered: "Don't file this one under lost."`,
      },
    ],
  },
  {
    author: 'JulianCross',
    title: 'The Betrayer’s Ledger',
    subtitle: 'Trust is the most expensive currency in Prague.',
    genres: ['Thriller', 'Mystery'],
    cover_image: 'uploads/covers/default_cover41.jpg',
    status: 'published',
    reads: 980,
    likes: 270,
    description:
      'A retired cipher clerk intercepts a coded obituary announcing the death of a double agent who shouldn’t exist—and tracks the final broadcast across snowbound Europe.',
    chapters: [
      {
        number: 1,
        title: 'Obituary in Red',
        content: `Nobody printed Latin inside a Thursday newspaper unless an embassy was about to burn. I circled the third line with a red pencil and reached for the brass dial of my shortwave receiver before the ink even smudged.`,
      },
    ],
  },
];

// Drafts belonging to Kailash so My Drafts works immediately out of the box
const SEED_DRAFTS = [
  {
    author: 'Kailash',
    title: 'Echoes of the Black Rose',
    subtitle: 'Unfinished prologue',
    genres: ['Mystery', 'Romance'],
    cover_image: 'uploads/covers/default_cover29.jpg',
    status: 'draft',
    description:
      'A midnight courier discovers a pressed black rose hidden inside a forgotten Victorian novel, leading her to an underground society of story-keepers.',
    content: `Chapter 1 — Draft\n\nThe parcel smelled of rain and old linen. Inside lay a hardcover edition of a book that had vanished from every public library in 1923, pressed shut by a single black rose whose petals refused to crumble.\n\nNotes for next scene: introduce the keeper of the lower reading room and hint that the ink changes after midnight.`,
  },
  {
    author: 'Kailash',
    title: 'Pawn to Queen Four',
    subtitle: 'First sketch — heist thriller',
    genres: ['Thriller'],
    cover_image: 'uploads/covers/default_cover25.jpg',
    status: 'draft',
    description:
      'Working outline for a high-stakes gala heist told backwards from the getaway train.',
    content: `Outline:\n\n1. Open on the silver pawn slipping across the velvet tablecloth.\n2. Cut back 48 hours to the vault blueprint briefing.\n3. Reveal the inside informant is the auctioneer's estranged sister.`,
  },
];

function seedDatabase(db) {
  const existingUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (existingUsers > 0) return;

  const insertGenre = db.prepare('INSERT OR IGNORE INTO genres (name) VALUES (?)');
  for (const name of GENRES) {
    insertGenre.run(name);
  }
  const genreRows = db.prepare('SELECT id, name FROM genres').all();
  const genreMap = Object.fromEntries(genreRows.map((g) => [g.name, g.id]));

  const insertUser = db.prepare(
    'INSERT INTO users (username, email, password, profile_image) VALUES (?, ?, ?, ?)'
  );
  const userMap = {};
  for (const u of SEED_USERS) {
    const res = insertUser.run(u.username, u.email, hashPassword(u.password), u.profile_image);
    userMap[u.username] = Number(res.lastInsertRowid);
  }

  const insertStory = db.prepare(`
    INSERT INTO stories (user_id, title, subtitle, description, content, author, genre, cover_image, status, reads, likes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
  `);
  const insertChapter = db.prepare(`
    INSERT INTO chapters (story_id, chapter_number, title, content)
    VALUES (?, ?, ?, ?)
  `);
  const insertStoryGenre = db.prepare(
    'INSERT OR IGNORE INTO story_genres (story_id, genre_id) VALUES (?, ?)'
  );

  const storyIds = [];
  SEED_STORIES.forEach((s, idx) => {
    const uid = userMap[s.author];
    const primaryGenre = s.genres[0] || '';
    const mainContent = s.chapters.map((c) => `${c.title}\n\n${c.content}`).join('\n\n---\n\n');
    const offset = `-${(SEED_STORIES.length - idx) * 2} days`;
    const res = insertStory.run(
      uid,
      s.title,
      s.subtitle,
      s.description,
      mainContent,
      s.author,
      primaryGenre,
      s.cover_image,
      s.status,
      s.reads,
      s.likes,
      offset,
      offset
    );
    const sid = Number(res.lastInsertRowid);
    storyIds.push(sid);

    for (const ch of s.chapters) {
      insertChapter.run(sid, ch.number, ch.title, ch.content);
    }
    for (const gname of s.genres) {
      if (genreMap[gname]) {
        insertStoryGenre.run(sid, genreMap[gname]);
      }
    }
  });

  // Drafts for Kailash
  for (const d of SEED_DRAFTS) {
    const uid = userMap[d.author];
    const res = insertStory.run(
      uid,
      d.title,
      d.subtitle,
      d.description,
      d.content,
      d.author,
      d.genres[0] || '',
      d.cover_image,
      'draft',
      0,
      0,
      '-1 days',
      '-1 days'
    );
    const sid = Number(res.lastInsertRowid);
    for (const gname of d.genres) {
      if (genreMap[gname]) insertStoryGenre.run(sid, genreMap[gname]);
    }
  }

  // Preferred genres for Kailash (Fantasy, Thriller, Mystery) — drives recommendations
  const kailashId = userMap['Kailash'];
  const insertUserGenre = db.prepare(
    'INSERT OR IGNORE INTO user_genres (user_id, genre_id) VALUES (?, ?)'
  );
  for (const gname of ['Fantasy', 'Thriller', 'Mystery']) {
    insertUserGenre.run(kailashId, genreMap[gname]);
  }

  // Library entries for Kailash (2 current + 3 saved)
  const insertLib = db.prepare(
    'INSERT OR IGNORE INTO library (user_id, story_id, status, last_chapter) VALUES (?, ?, ?, ?)'
  );
  insertLib.run(kailashId, storyIds[0], 'current', 1); // A Taste of Crimson
  insertLib.run(kailashId, storyIds[2], 'current', 1); // Endgame in Obsidian
  insertLib.run(kailashId, storyIds[1], 'saved', 1);   // Crown of Ash and Glass
  insertLib.run(kailashId, storyIds[3], 'saved', 1);   // The Clockwork Ember
  insertLib.run(kailashId, storyIds[4], 'saved', 1);   // Vows of Silk and Steel

  // Seed a couple of likes for Kailash
  const insertLike = db.prepare(
    'INSERT OR IGNORE INTO story_likes (user_id, story_id) VALUES (?, ?)'
  );
  insertLike.run(kailashId, storyIds[0]);
  insertLike.run(kailashId, storyIds[2]);

  console.log(`Seeded Inkverse DB: ${SEED_USERS.length} users, ${GENRES.length} genres, ${SEED_STORIES.length} published stories, ${SEED_DRAFTS.length} drafts.`);
}

module.exports = { seedDatabase, GENRES };
