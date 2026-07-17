// usJamestown1607.js — Unit 1 U.S. History adapter: "Jamestown 1607: Survive
// the Starving Time" (SOLO, single role — NO pick, NO variant, NO branch, NO
// map). You are one ordinary settler stepping off the ship in 1607, and you
// steer yourself — and the first permanent English colony — through six dated
// chapters, 1607–1619, twelve graded decisions in all.
//
// THE ENGINE OF THE DESIGN: a branching survival story that tracks the REAL
// timeline. Sometimes the real colonists chose wrong; the key grades survival
// JUDGMENT against the record's lessons, and the feedback always tells what
// really happened. Two decisions are the moments history itself took the ⚠️
// middle road — the marsh-island landing (1.D1) and the 1610 vote to sail away
// (4.D2) — so those are graded 'partial', with feedback that says "what they
// really chose / what really happened."
//
// WINNING vs. ACCURACY: Food/Health/Hope carry the drama; ACCURACY is the grade
// (verdict-only, points ÷ 12 × 100). A player can limp to 1619 half-starved and
// still score 100% — knowing the history is the whole game. The ending TIER is
// picked by the meter sum and is pure theatre.
//
// TWO CLIENT-ONLY BEATS (spec §6 — no engine extension):
//   • "Darkest Hour" — when any meter hits 0, the client plays a dramatic
//     interstitial. It is triggered by METER STATE, never by a choice flag, so
//     (unlike Build-a-Colony's `crisis` passthrough) this adapter needs no
//     crisis field. Drama only; the grade is untouched.
//   • The fixed 1619 EPILOGUE (the arrival of the first enslaved Africans) plays
//     after every ending, ungraded, as its own somber screen. It is never a
//     player choice and never a scoreable event — some history you don't play,
//     you face (spec §11).
//
// Reading level: everything a student sees is 8th-grade content written at a
// 5th-grade reading level (short sentences, common words, hard terms defined on
// first use). TEKS 8.1B, 8.2A, 8.2B, 8.12B, 8.31B.
//
// SENSITIVITY (spec §11): the Powhatan are a sovereign nation, not scenery — the
// feedback names the land as theirs and survival as owed to their corn and
// forbearance; every raid/theft option is ❌/⚠️ with the harm named. The
// Starving Time is conveyed without spectacle (empty racks, the horses-and-dogs
// line from the record) — no bodies, no cannibalism, no gore. A settler's death
// in the low ending is treated as the record treats it: the common fate, told
// with respect, never punishment-comedy.

import { createStepGame } from './_stepGame.js';

// ---------------------------------------------------------------------------
// Side + meters (shipped to clients at match:begin — display info only). One
// class group: every player is a Jamestown settler. No pick, so `sides` has a
// single member and the whole class rolls up into one accuracy group.
// ---------------------------------------------------------------------------

export const SIDE_KEYS = ['settler'];
export const SIDE_LABEL = { settler: 'Jamestown' };

export const METERS = {
  food:   { name: 'Food',   icon: 'food',   blurb: 'Corn in the storehouse and settlers who are fed. An empty storehouse is how the Starving Time began.' },
  health: { name: 'Health', icon: 'health', blurb: 'Clean water, dry shelter, and bodies strong enough to work. The marsh and its fevers were the first killer.' },
  hope:   { name: 'Hope',   icon: 'hope',   blurb: 'Order, fair dealing, and the will to hold the line one more winter. When trust dies, the colony dies with it.' },
};

export const START_METERS = { food: 50, health: 50, hope: 50 };

// ---------------------------------------------------------------------------
// The single answer key. Each choice carries an explicit effects object (no
// per-region defaults — there is one key here). Verdict grades the choice:
// right = 1, partial = 0.5, wrong = 0 (server-side, verdict-only). The two
// history-chose-wrong beats (1.D1-A, 4.D2-A) are 'partial'.
// ---------------------------------------------------------------------------

const R = 'right', P = 'partial', W = 'wrong';
const choice = (label, verdict, effects, feedback) => ({ label, verdict, effects, feedback });
const decision = (prompt, choices, image = null) => ({ kind: 'decision', prompt, image, choices });

// Art (spec §7). Six chapter event images + one decision image (the Powhatan
// trade, so §11's "art shows diplomacy" gets its own frame) + the epilogue ship.
const IMG = {
  landing:   'title_hero.jpg',
  smith:     'event_smith.jpg',
  trade:     'event_trade.jpg',
  storm:     'event_storm.jpg',
  starving:  'event_starving.jpg',
  tobacco:   'event_tobacco.jpg',
  assembly:  'event_assembly.jpg',
  epilogue:  'epilogue_ship.jpg',
};

// ===========================================================================
// THE SIX CHAPTERS — dated, two graded decisions each (spec §4).
// ===========================================================================

const CHAPTERS = [
  // ---- Chapter 1 — The Landing (1607) -----------------------------------
  {
    title: 'The Landing', date: '1607', image: IMG.landing,
    event:
      'Three ships, a green river, and one hundred colonists — mostly gentlemen who never held a shovel. The Virginia Company (investors who pooled their money hoping for gold) has sent you to plant the first permanent English colony. Where you stand in the next hour will decide who lives.',
    steps: [
      decision('Where should the colony build?', [
        choice('The marshy island — easy to defend; ships tie to the trees.',
          P, { health: -5 },
          'What they really chose — safe from Spanish ships, but the swamp’s bad water made them pay.'),
        choice('Higher ground upriver, near fresh springs.',
          R, { health: 10 },
          'Wiser than history. Clean water was worth more than a quick anchorage.'),
        choice('The open beach at the river’s mouth.',
          W, { health: -10 },
          'Exposed to storms, tides, and any Spanish patrol.'),
      ]),
      decision('Your first weeks ashore: where does your labor go?', [
        choice('Plant corn, dig a well, raise the palisade (the log wall around the fort).',
          R, { food: 10 },
          'Boring, sweaty, correct. Plenty died for the corn they didn’t plant.'),
        choice('Hunt for gold — it’s why the Company sent us.',
          W, { food: -10 },
          'The investors wanted gold. There was no gold. Soon, no bread either.'),
        choice('Build a strong storehouse for the treasure to come.',
          P, { food: -5 },
          'A fine roof over an empty room.'),
      ]),
    ],
  },

  // ---- Chapter 2 — Smith's Rule (1608) ----------------------------------
  {
    title: 'Smith’s Rule', date: '1608', image: IMG.smith,
    event:
      'Captain John Smith takes command of a hungry, quarreling fort. He is blunt, he is bossy, and he may be the only reason anyone sees spring.',
    steps: [
      decision('Smith posts his law: “He that will not work, shall not eat.” You…', [
        choice('Pick up an axe and take your shift.',
          R, { hope: 10 },
          'Harsh, and it worked — the fort rose, the dying slowed.'),
        choice('Protest — you’re a gentleman, not a field hand.',
          W, { hope: -10 },
          'The gentlemen’s pride nearly buried the colony once already.'),
        choice('Work just enough to be seen working.',
          P, { hope: -5 },
          'Smith counted results, not appearances.'),
      ]),
      decision('Smith sends you to the Powhatan to trade for corn. (The Powhatan are the powerful nation whose homeland this is.)', [
        choice('Trade fairly — copper and tools for corn — and keep your word.',
          R, { food: 10, hope: 5 },
          'Powhatan corn carried Jamestown’s first winters — this land was theirs; the colony lived by their patience.'),
        choice('March in armed and demand a better price.',
          P, { food: 5, hope: -5 },
          'Smith sometimes bullied his way to corn — it filled the boats and poisoned the well.'),
        choice('Slip in at night and take it.',
          W, { hope: -10 },
          'Theft made enemies of the people keeping you alive.'),
      ], IMG.trade),
    ],
  },

  // ---- Chapter 3 — The Gathering Storm (1609) ---------------------------
  {
    title: 'The Gathering Storm', date: '1609', image: IMG.storm,
    event:
      'Smith sails home hurt. The supply ships are late. Powhatan patience is gone. The drying racks are empty and the wind is turning cold.',
    steps: [
      decision('Winter is coming and the storehouse is thin.', [
        choice('Ration hard, guard the stores, fish the river daily.',
          R, { food: 10 },
          'Discipline was the only crop left.'),
        choice('Eat normally — the fleet will surely come.',
          W, { food: -15 },
          'It didn’t come in time. This is the doorway to the Starving Time.'),
        choice('Send small parties out to live off the land.',
          P, { health: -5 },
          'With relations broken, colonists who wandered rarely came back.'),
      ]),
      decision('A leader proposes seizing Powhatan food stores by force.', [
        choice('Refuse — try to rebuild trade, even now.',
          R, { hope: 5 },
          'The colony’s best survivals ran through trade, not raids.'),
        choice('Join the raid — hunger makes its own law.',
          W, { food: 5, hope: -15 },
          'Raids fed a week and fueled a war.'),
        choice('Wait inside the walls and pray.',
          P, { hope: -5 },
          'Prayer alone doesn’t fill a storehouse.'),
      ]),
    ],
  },

  // ---- Chapter 4 — The Starving Time (1609–10) --------------------------
  {
    title: 'The Starving Time', date: '1609–10', image: IMG.starving,
    event:
      'The worst winter. The fort is sealed and the war is close. A settler writes: “We have eaten our horses… and the dogs. There is nothing left.”',
    steps: [
      decision('How do you survive the siege of hunger?', [
        choice('Hold order — share fairly, keep watches, stay inside.',
          R, { hope: 10 },
          'Order was survival. Most died anyway — but the living lived because someone held the line.'),
        choice('Slip over the wall to forage alone.',
          W, { health: -15 },
          'Alone, in winter, in a war. Few who tried were seen again.'),
        choice('Take a dying neighbor’s hidden food.',
          W, { hope: -15 },
          'When trust dies, the colony dies with it.'),
      ]),
      decision('Spring 1610: the survivors vote to abandon Jamestown. You…', [
        choice('Board the boats — this place has beaten us.',
          P, { hope: -5 },
          'What really happened — they gave up and sailed, met the relief fleet at the river’s mouth, and turned back. History’s strangest almost-ending.'),
        choice('Argue to stay and rebuild, whatever comes.',
          R, { hope: 10 },
          'The stubborn were about to be proven right — relief was already on the river.'),
        choice('Burn the fort so no one can be sent back.',
          W, { hope: -10 },
          'Men really tried; they were stopped. Virginia survived by minutes.'),
      ]),
    ],
  },

  // ---- Chapter 5 — The Tobacco Gamble (1610–14) -------------------------
  {
    title: 'The Tobacco Gamble', date: '1610–14', image: IMG.tobacco,
    event:
      'New settlers, harder rules — and John Rolfe with a pouch of sweet West Indies tobacco seed. It could be a cash crop (something grown to sell, not to eat) — the first thing Virginia ever made money on.',
    steps: [
      decision('The Company asks where Virginia’s future lies.', [
        choice('Back Rolfe’s sweet tobacco.',
          R, { hope: 10 },
          'Europe wanted it, Virginia could grow it — the first cash crop.'),
        choice('More gold and silver expeditions.',
          W, { hope: -10 },
          'Seven years, zero gold. Let it go.'),
        choice('The Company’s glassworks and silk projects.',
          P, { hope: -5 },
          'They truly tried both. Both flopped. Tobacco paid.'),
      ]),
      decision('Tobacco money floods in. Your own field plan?', [
        choice('Tobacco rows AND corn rows — cash and supper.',
          R, { food: 5, hope: 5 },
          'Starving with a barn full of tobacco is still starving.'),
        choice('Every inch tobacco — buy food with the profits.',
          P, { food: -5, hope: 5 },
          'Plenty of real planters gambled this way — rich in leaf, short on bread.'),
        choice('Rip it out — smoking is a fad.',
          W, { hope: -10 },
          'The fad funded Virginia for two centuries.'),
      ]),
    ],
  },

  // ---- Chapter 6 — 1619 -------------------------------------------------
  {
    title: '1619', date: '1619', image: IMG.assembly,
    event:
      'Twelve years after the landing. A church, a meeting, and a year with two faces. What you decide here is the last of your twelve calls.',
    steps: [
      decision('Your settlement may send two burgesses (elected representatives) to the first General Assembly.', [
        choice('Attend the election and cast your voice.',
          R, { hope: 10 },
          'The first representative assembly in the colonies, meeting in a wooden church. Self-government starts this small.'),
        choice('Skip it — real laws come from London anyway.',
          P, { hope: -5 },
          'London held the charter — but the habit of voting, once started, would not stop.'),
        choice('Ask the governor to rule alone — simpler.',
          W, { hope: -10 },
          'Simpler, and exactly what colonists learned to refuse.'),
      ]),
      decision('A letter home: what should England learn from Jamestown?', [
        choice('“Send workers, not gold-hunters. Plant food first. Give settlers a voice.”',
          R, { hope: 10 },
          'Twelve years of scars, in one honest sentence.'),
        choice('“Send more gentlemen — the gold must be deeper.”',
          W, { hope: -10 },
          'Some men never learn; colonies that don’t, die.'),
        choice('“Luck decides everything; plans are useless.”',
          P, { hope: -5 },
          'Luck mattered — the relief fleet proved it. The corn rows mattered more.'),
      ]),
    ],
  },
];

// ---------------------------------------------------------------------------
// Assembly. One key, so phasesFor ignores its argument and returns the same six
// chapters (two decisions each = 12 graded actions).
// ---------------------------------------------------------------------------

export function phasesFor() {
  return CHAPTERS.map((c) => ({
    title: c.title,
    date: c.date,
    image: c.image,
    event: c.event,
    steps: c.steps,
  }));
}

// ---------------------------------------------------------------------------
// Survival Score = food + health + hope (max 300). Tiers (spec §3.3) are pure
// theatre — the grade is accuracy, not this. An all-right run lands ~245 (Full
// Muster); worst play floors near 55 (Bones of the Company). Health only ever
// rises on one right choice, so even a knowledgeable player can reach 1619
// thin — which is exactly the point ("limp to 1619 half-starved, still score
// high"). Every ending closes with the fixed, client-side 1619 epilogue.
// ---------------------------------------------------------------------------

export const MUSTER_MIN = 200;
export const SURVIVOR_MIN = 120;

export const ENDINGS = {
  muster: {
    key: 'muster', title: 'Full Muster',
    text:
      'You lived to stand in the crowd outside the little wooden church in 1619, watching your neighbors elect the first burgesses in America. You planted food, you kept faith with the Powhatan when it counted, and you outlasted the worst winter English America ever saw. Jamestown holds — and something new, self-government, is being born in front of you.',
  },
  survivor: {
    key: 'survivor', title: 'Survivor',
    text:
      'You made it to 1619 — thinner, harder, and marked by everything you saw. Friends did not. But you did, and the colony did, and that alone was rare. Most who sailed in with you are already in the ground. You stand among the living, and the living carry Virginia forward.',
  },
  bones: {
    key: 'bones', title: 'Bones of the Company',
    text:
      'Your settler did not live to see 1619. The story finishes the way it truly went for most: the marsh water, the hunger, the winter that would not end. Of the hundreds the Virginia Company sent, most died in the first years — ordinary people, far from home. Jamestown survived, but not through you. That, too, is the real history, and it is why the colony is remembered as much for its graves as for its beginnings.',
  },
};

export function survivalScore(meters) {
  return (meters.food || 0) + (meters.health || 0) + (meters.hope || 0);
}

export function endingFor(score) {
  if (score >= MUSTER_MIN) return ENDINGS.muster;
  if (score >= SURVIVOR_MIN) return ENDINGS.survivor;
  return ENDINGS.bones;
}

// ---------------------------------------------------------------------------
// Debrief (spec §3.3, §11). One path, so one debrief: the honest arc of the
// real Jamestown, naming the Powhatan as the sovereign nation the colony lived
// by, and tying survival judgment to America's habit of self-government. This
// is the "what really happened" reflection on the RESULT screen. It is NOT the
// fixed 1619 epilogue — that (the arrival of the first enslaved Africans) is a
// separate, ungraded, always-plays screen owned by the client (spec §11).
// ---------------------------------------------------------------------------

export const DEBRIEF =
  'You just lived the first twelve years of English America. The real Jamestown was founded in 1607 by the Virginia Company, which sent gentlemen hunting for gold instead of farmers to grow food — and the colony nearly died for it. John Smith’s hard rule, “He that will not work, shall not eat,” and fair trade with the powerful Powhatan nation, whose land this was, carried the first winters. Then came the Starving Time of 1609–10, when most of the colony died and the survivors nearly sailed away, turning back only because the relief fleet met them on the river. John Rolfe’s tobacco finally gave Virginia a cash crop that paid, and in 1619 the House of Burgesses met in the Jamestown church — the first representative assembly in the colonies. The judgment that kept you alive is the judgment that built America’s habit of self-government: plant food first, keep your word to your neighbors, and give people a voice.';

export function debriefFor() {
  return DEBRIEF;
}

// ---------------------------------------------------------------------------

export default createStepGame({
  id: 'us-jamestown-1607',
  title: 'Jamestown 1607: Survive the Starving Time',
  sides: SIDE_KEYS,            // one class group — no pick, no variant, no branch
  modes: ['solo'],
  soloRival: false,            // you steer one settler alone — no AI rival
  startMeters: () => ({ ...START_METERS }),
  phasesFor,
  meta: { meters: METERS },    // no map layer
  scoreMeters: survivalScore,
  endingFor,
  debriefFor,
});
