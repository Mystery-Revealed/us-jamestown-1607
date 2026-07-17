# Jamestown 1607: Survive the Starving Time

**Unit 1 · 8th Grade U.S. History · TEKS 8.1B, 8.2A, 8.2B, 8.12B, 8.31B**

It's 1607 and your ship has just dropped anchor. You are an ordinary
Jamestown settler with gold on everyone's mind and no corn in the ground.
Live six dated chapters — 1607 to 1619 — and twelve real colonial choices:
where to build, how to survive Smith's rule, how to treat the Powhatan,
whether to hold on through the Starving Time, whether to bet on tobacco, and
how to answer for it all in 1619. **Sometimes the real colonists chose
wrong** — the game grades your survival judgment against the record, and the
feedback always tells you what really happened.

Built on the shared Texas/U.S. History Socket.IO engine (server-authoritative,
solo mode). Single-role solo — no pick, no variant, no branch, no map — so
this is the simplest adapter in the family, with two client-only additions
(spec §6):

- **The Darkest Hour interstitial** — the first time any meter (Food,
  Health, Hope) hits 0, the client plays a crimson-trimmed navy interstitial.
  It is watched off the live meter *state*, not a server-side flag, and it
  never touches the score.
- **The fixed 1619 epilogue** — the arrival of the first enslaved Africans in
  Virginia. It always plays, after every ending, as its own dimmed,
  continue-only screen. It is never a player choice and never a scoreable
  event.

## Run it

```bash
npm install        # installs server/ and client/ via postinstall
npm test           # server test suite (answer key + engine, 33 tests)
npm run build      # builds the React client into client/dist
npm start           # serves game + Teacher Command Center on :4000
```

- Student game: `http://localhost:4000`
- Teacher Command Center: `http://localhost:4000/#teacher`

## What's specific to this game

- **Adapter:** `server/src/games/usJamestown1607.js` — one settler, one
  answer key, six chapters × two decisions = twelve graded actions. Meters:
  Food 🌽 · Health ❤️ · Hope 🕯️, start at 50.
- **No pick, no branch, no map** — every student plays the same settler
  through the same story. Class accuracy rolls up into a single group
  ("Jamestown — N students — X% average").
- **Two "history chose wrong" beats, graded `partial`:** the marsh-island
  landing (Ch.1, D1) and the 1610 vote to sail away and turn back at the
  relief fleet (Ch.4, D2) — the moments the real colonists' choice was itself
  a mixed bag, and the feedback says so in the record's own words.
- **All-right = 100% accuracy** and the Full Muster ending; all-wrong = 0%
  and Bones of the Company. Meters never enter the accuracy math — a
  perfectly-answered run can still finish thin on Health, by design (spec
  §2.1: "limp to 1619 half-starved and still score high").
- **Endings:** Full Muster (≥200) / Survivor (120–199) / Bones of the Company
  (<120) — Survival Score = Food + Health + Hope, pure theatre. Every ending
  is followed by the fixed 1619 epilogue, then the accuracy screen and a
  debrief naming the honest arc of the real Jamestown.
- **Dashboard:** one class-wide accuracy group; PDF has the roster (no
  region/nation column — there's only one path) plus the class average.
- **Sensitivity (spec §11):** the Powhatan are named as the sovereign nation
  whose land this was; every raid/theft choice is ❌/⚠️ with the harm named
  in the feedback. The Starving Time is conveyed without spectacle — empty
  racks, the horses-and-dogs line from the record, no bodies, no
  cannibalism, no gore. The low ending treats a settler's death as the
  record does: the common fate, told with respect. The 1619 epilogue is
  never gameplay — some history you don't play, you face.

Session data lives in server memory only; the teacher's PDF is the only
record that survives. Deploy shape: one Render web service (see
`render.yaml`), embedded in Wix — same workflow as the companion U.S.
History games.

*Companion to Build-a-Colony, Colony Sort: Region Rush, Mutiny on the
Mayflower, and the Unit 1 apps.*
