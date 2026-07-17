# "Jamestown 1607: Survive the Starving Time" — Build Specification
### Unit 1 Game · 8th Grade U.S. History · Colonization

**Purpose:** A build-ready spec to paste into Claude (Fable, Opus, Sonnet): build the game, deploy on Render via GitHub, embed in Wix. Shared Socket.IO engine, Teacher Command Center, standard workflow — this spec covers what's unique.

> **Reading-level rule (everything the student sees):** 8th grade content at a **5th grade reading level**. Short sentences, common words, define hard terms on first use. Does not apply to this spec itself.

> **Data method:** the **shared Socket.IO engine, solo mode** (server-authoritative, in-memory sessions, no database). One new adapter: `usJamestown1607.js`.

> **The design's engine:** a branching survival story as an ordinary Jamestown settler, 1607–1619, tracking the real timeline. **Sometimes the real colonists chose wrong;** the key grades survival judgment against the record's lessons, and feedback always tells what really happened.

---

## 1. Game at a Glance

| Field | Value |
|---|---|
| **Title** | Jamestown 1607: Survive the Starving Time |
| **Unit** | 1 — Colonization |
| **TEKS** | 8.1B (1607), 8.2A/8.2B (reasons for English colonization; Virginia's purpose), 8.12B (cash crops, labor, arrival of slavery), 8.31B (decision-making) |
| **Pick** | None — one class group |
| **Type** | Solo choice-driven survival story — 6 chapters × 2 decisions = **12 graded actions** |
| **Playtime** | 8–10 minutes |
| **Platform / tracking** | Shared engine solo mode; Command Center; session-only data |
| **Art style** | Semi-realistic / cinematic, cool marsh light |

**One-sentence pitch:** Step off the ship in 1607 with gold on everyone's mind and no corn in the ground, and keep yourself — and the first permanent English colony — alive until tobacco and self-government change everything in 1619.

**Winning vs. accuracy.** Food, Health, and Hope carry the drama; **accuracy is the grade.** A player can limp to 1619 half-starved and still score high — knowing the history is the game.

---

## 2. Historical Content Bank

### 2.1 The timeline the game runs on
**1607:** the Virginia Company lands ~100 colonists — the first permanent English settlement. Investors sent "gentlemen and adventurers, hoping to find gold," not farmers; the marshy site has bad water and mosquitoes. **1608:** John Smith takes charge — **"He that will not work, shall not eat"**; trade with the Powhatan (the powerful nation whose land this was) keeps the colony fed. **1609:** Smith, injured, sails home; Powhatan relations sour. **1609–10:** the **Starving Time** — famine and disease; colonists eat their horses and dogs; most of the colony dies. **1610:** survivors abandon Jamestown — then meet the relief fleet coming upriver and turn back. **1612–14:** **John Rolfe** cultivates sweet tobacco, Virginia's first **cash crop**. **1619:** the **House of Burgesses**, first representative assembly in the colonies, meets in the Jamestown church — and a ship brings **the first enslaved Africans** to Virginia.

### 2.2 Vocabulary (define on first use)
**Joint-stock company** — investors pooling money, sharing profit. **Cash crop** — grown to sell, not eat. **Indentured servant** — works 4–7 years to pay off the crossing. **Burgess** — an elected representative in Virginia's assembly. **Chattel slavery** — people treated as property (epilogue only, plainly).

---

## 3. Core Mechanics

### 3.1 Meters (0–100, start 50)
**Food** 🌽 · **Health** ❤️ · **Hope** 🕯️.

### 3.2 Structure — 6 chapters × 2 decisions = 12 graded actions
Six dated chapters (titles in §4), two decisions each. Flow: scene card → decision → feedback ×2. Right = 1, partial = 0.5, wrong = 0, server-side; accuracy = points ÷ 12 × 100. Default effects: ✅ +10 lead meter, ⚠️ 0 to −5, ❌ −10 (noted where different). A meter at 0 plays a **"Darkest Hour"** interstitial — drama only; the grade is untouched.

### 3.3 Endings — multiple, all historically grounded
Meter sum picks the tier: **"Full Muster"** (you stand in the 1619 assembly crowd) / **"Survivor"** (thinner and harder) / **"Bones of the Company"** (your settler doesn't see 1619; the narrator finishes the true story — no mockery; most real colonists died). Every ending closes with the fixed **1619 epilogue** (§4) and a replay nudge.

---

## 4. Reference Content — the Answer Key (all 12 steps)

### Chapter 1 — The Landing (1607)
*Scene:* Three ships, a green river, 100 colonists — mostly gentlemen who never held a shovel.

**D1 — Where should the colony build?**
- **A) The marshy island — easy to defend; ships tie to the trees.** ⚠️ (Health −5). *"What they really chose — safe from Spanish ships, but the swamp's bad water made them pay."*
- **B) Higher ground upriver, near fresh springs.** ✅. *"Wiser than history. Clean water was worth more than a quick anchorage."*
- **C) The open beach at the river's mouth.** ❌. *"Exposed to storms, tides, and any Spanish patrol."*

**D2 — Your first weeks ashore: where does your labor go?**
- **A) Plant corn, dig a well, raise the palisade.** ✅ (Food +10). *"Boring, sweaty, correct. Plenty died for the corn they didn't plant."*
- **B) Hunt for gold — it's why the Company sent us.** ❌ (Food −10). *"The investors wanted gold. There was no gold. Soon, no bread either."*
- **C) Build a strong storehouse for the treasure to come.** ⚠️. *"A fine roof over an empty room."*

### Chapter 2 — Smith's Rule (1608)
*Scene:* Captain John Smith takes command of a hungry, quarreling fort.

**D1 — Smith posts his law: "He that will not work, shall not eat." You…**
- **A) Pick up an axe and take your shift.** ✅ (Hope +10). *"Harsh, and it worked — the fort rose, the dying slowed."*
- **B) Protest — you're a gentleman, not a field hand.** ❌. *"The gentlemen's pride nearly buried the colony once already."*
- **C) Work just enough to be seen working.** ⚠️. *"Smith counted results, not appearances."*

**D2 — Smith sends you to the Powhatan to trade for corn.**
- **A) Trade fairly — copper and tools for corn — and keep your word.** ✅ (Food +10, Hope +5). *"Powhatan corn carried Jamestown's first winters — this land was theirs; the colony lived by their patience."*
- **B) March in armed and demand a better price.** ⚠️ (Food +5, Hope −5). *"Smith sometimes bullied his way to corn — it filled the boats and poisoned the well."*
- **C) Slip in at night and take it.** ❌ (Hope −10). *"Theft made enemies of the people keeping you alive."*

### Chapter 3 — The Gathering Storm (1609)
*Scene:* Smith sails home hurt. The supply ships are late. Powhatan patience is gone.

**D1 — Winter is coming and the storehouse is thin.**
- **A) Ration hard, guard the stores, fish the river daily.** ✅ (Food +10). *"Discipline was the only crop left."*
- **B) Eat normally — the fleet will surely come.** ❌ (Food −15). *"It didn't come in time. This is the doorway to the Starving Time."*
- **C) Send small parties out to live off the land.** ⚠️ (Health −5). *"With relations broken, colonists who wandered rarely came back."*

**D2 — A leader proposes seizing Powhatan food stores by force.**
- **A) Refuse — try to rebuild trade, even now.** ✅ (Hope +5). *"The colony's best survivals ran through trade, not raids."*
- **B) Join the raid — hunger makes its own law.** ❌ (Food +5, Hope −15). *"Raids fed a week and fueled a war."*
- **C) Wait inside the walls and pray.** ⚠️. *"Prayer alone doesn't fill a storehouse."*

### Chapter 4 — The Starving Time (1609–10)
*Scene:* The worst winter. The fort is sealed. "We have eaten our horses… and the dogs. There is nothing left."

**D1 — How do you survive the siege of hunger?**
- **A) Hold order — share fairly, keep watches, stay inside.** ✅ (Hope +10). *"Order was survival. Most died anyway — but the living lived because someone held the line."*
- **B) Slip over the wall to forage alone.** ❌ (Health −15). *"Alone, in winter, in a war. Few who tried were seen again."*
- **C) Take a dying neighbor's hidden food.** ❌ (Hope −15). *"When trust dies, the colony dies with it."*

**D2 — Spring 1610: the survivors vote to abandon Jamestown. You…**
- **A) Board the boats — this place has beaten us.** ⚠️ (Hope −5). *"What really happened — they gave up and sailed, met the relief fleet at the river's mouth, and turned back. History's strangest almost-ending."*
- **B) Argue to stay and rebuild, whatever comes.** ✅ (Hope +10). *"The stubborn were about to be proven right — relief was already on the river."*
- **C) Burn the fort so no one can be sent back.** ❌. *"Men really tried; they were stopped. Virginia survived by minutes."*

### Chapter 5 — The Tobacco Gamble (1610–14)
*Scene:* New settlers, harder rules — and John Rolfe with a pouch of West Indies tobacco seed.

**D1 — The Company asks where Virginia's future lies.**
- **A) Back Rolfe's sweet tobacco.** ✅ (Hope +10). *"Europe wanted it, Virginia could grow it — the first cash crop."*
- **B) More gold and silver expeditions.** ❌. *"Seven years, zero gold. Let it go."*
- **C) The Company's glassworks and silk projects.** ⚠️. *"They truly tried both. Both flopped. Tobacco paid."*

**D2 — Tobacco money floods in. Your own field plan?**
- **A) Tobacco rows AND corn rows — cash and supper.** ✅ (Food +5, Hope +5). *"Starving with a barn full of tobacco is still starving."*
- **B) Every inch tobacco — buy food with the profits.** ⚠️ (Food −5, Hope +5). *"Plenty of real planters gambled this way — rich in leaf, short on bread."*
- **C) Rip it out — smoking is a fad.** ❌. *"The fad funded Virginia for two centuries."*

### Chapter 6 — 1619
*Scene:* Twelve years after the landing. A church, a meeting, and a year with two faces.

**D1 — Your settlement may send two burgesses to the first General Assembly.**
- **A) Attend the election and cast your voice.** ✅ (Hope +10). *"The first representative assembly in the colonies, meeting in a wooden church. Self-government starts this small."*
- **B) Skip it — real laws come from London anyway.** ⚠️. *"London held the charter — but the habit of voting, once started, would not stop."*
- **C) Ask the governor to rule alone — simpler.** ❌. *"Simpler, and exactly what colonists learned to refuse."*

**D2 — A letter home: what should England learn from Jamestown?**
- **A) "Send workers, not gold-hunters. Plant food first. Give settlers a voice."** ✅. *"Twelve years of scars, in one honest sentence."*
- **B) "Send more gentlemen — the gold must be deeper."** ❌. *"Some men never learn; colonies that don't, die."*
- **C) "Luck decides everything; plans are useless."** ⚠️. *"Luck mattered — the relief fleet proved it. The corn rows mattered more."*

**Fixed epilogue (every ending, ungraded, its own somber screen):** *"That same year, 1619, a ship brought about twenty captive Africans to Virginia — the first enslaved Africans in the English colonies. They had no choices in this story; that is the point. Virginia's new wealth and its new assembly grew side by side with a system of bondage — chattel slavery — that would shape America for centuries."*

---

## 5. Screens & UI Flow
1. **Title** — navy gradient (`#1B2A4A → #10203C`), three ships on a grey-green river, START. No parchment UI.
2. **Chapter loop** — year banner (steel blue `#2E74B5`) → scene card → three navy choice buttons → verdict flash (green `#2F7D4F` / gold `#C9A227` / crimson `#B23A48`) + feedback → meters animate (icons + numbers).
3. **Darkest Hour interstitial** — crimson-trimmed navy at meter-zero; pure drama.
4. **Ending** — tier card → **the 1619 epilogue screen** (dimmed UI, no music, continue only — always plays) → accuracy + replay nudge.

## 6. Engine Integration
- **Adapter:** `server/src/games/usJamestown1607.js` via `createStepGame`; **`gameId: 'us-jamestown-1607'`**; mode **solo**; no variants; `totalActions: 12`; meters `{ food, health, hope }` start 50.
- Register in `games/index.js`; all Command Center behavior standard. Epilogue and Darkest Hour are client-side — no engine extension. **Repo:** `us-jamestown-1607` → Render.

## 7. Visual & Audio Assets (Higgsfield MCP)
**Art direction (top of every prompt):** *Semi-realistic cinematic historical illustration, Jamestown 1607–1619. Cool humid marsh light, painterly, dignified, era-accurate. No text, no logos. 16:9. No gore — hardship via weather, distance, worn faces.*

| # | Asset | Prompt sketch |
|---|---|---|
| 1 | Title / hero (also Ch. 1) | "Three small English ships anchored in a wide green river at dawn, marsh mist, 1607." |
| 2 | Ch. 2 — Smith | "A weathered soldier directing fort construction, palisade timbers rising." |
| 3 | Ch. 2 — trade | "Respectful trade meeting, Powhatan emissaries and colonists, corn baskets and copper, riverbank." |
| 4 | Ch. 3 — storm | "The fort under a heavy autumn sky, thin smoke, empty drying racks — foreboding." |
| 5 | Ch. 4 — Starving Time | "Snow inside the palisade, one lit doorway, gaunt figures in blankets at a small fire — somber, dignified." |
| 6 | Ch. 5 — tobacco | "Green tobacco field at cool morning, a planter inspecting leaves, masts beyond." |
| 7 | Ch. 6 — assembly | "Burgesses seated in a plain wooden church, summer light, 1619." |
| 8 | Epilogue card | "A ship silhouetted on a grey horizon at dusk, seen from shore — solemn, no people visible." |

## 8. Model Workflow
Standard order. **Fable-heavy:** the survival voice — tense, humane, never gleeful — across ~40 strings plus the epilogue (tone-check §11). Opus: standard adapter + the forced-epilogue ending flow. Sonnet screens; Higgsfield per §7.

## 9. Teacher Command Center
Standard, one class-wide group ("Jamestown — 26 students — 79% average"). PDF: Students (Name · Status · Accuracy %) + class accuracy. Footer: **"Made for 8th Grade U.S. History · TEKS 8.1B, 8.2A, 8.2B, 8.12B, 8.31B."**

## 10. Build Checklist & Test Plan (delta)
- [ ] All 12 steps match §4, including the two "history chose wrong" ⚠️ verdicts (1.D1-A, 4.D2-A)
- [ ] Epilogue plays after every tier; dimmed, no gamification
- [ ] All-right = 100%, all-wrong = 0%; meters never affect accuracy
- [ ] Darkest Hour never alters score or step order
- [ ] Low-tier ending: factual, respectful, no mockery
- [ ] Powhatan depicted per §11 in every string and image
- [ ] Palette check: zero tan/parchment surfaces

## 11. Teacher / Sensitivity Notes
- **The Powhatan are a sovereign nation, not scenery.** Feedback names the land as theirs and survival as owed to their corn and forbearance; raid/theft options are always ❌/⚠️ with the harm named. Art shows diplomacy, never "attackers."
- **The Starving Time without spectacle:** hunger conveyed by empty racks and the horses-and-dogs line from the record — no bodies, no cannibalism content, no gore anywhere.
- **1619 is two truths.** The assembly is graded gameplay; the arrival of the first enslaved Africans is **never a player choice or scoreable event** — it is the fixed epilogue, in plain serious language. Tell students why the game goes quiet there: some history you don't play, you face.
- **Death without punishment-comedy:** the low ending treats a settler's death as the record does — the common fate, told with respect.

---
*Companion to Build-a-Colony, Colony Sort: Region Rush, Mutiny on the Mayflower, and the Unit 1 apps. Shared engine (solo mode), Union Blue palette, same GitHub → Render → Wix workflow.*
