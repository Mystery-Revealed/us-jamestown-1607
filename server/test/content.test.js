// content.test.js — structure, single-answer-key, and historical-balance checks
// on the Jamestown content. This game has ONE path (no pick, no variant, no
// branch): six dated chapters, two graded decisions each, twelve graded actions.
// These tests guard that (a) every step has exactly one right answer so
// "all-right = 100%" holds, (b) the two "history chose wrong" beats are graded
// 'partial' with the record's own words, (c) meters are pure drama that never
// touch accuracy, and (d) the Powhatan/Starving-Time/1619 sensitivity beats are
// present in the words the student actually reads (spec §4, §10, §11).
import test from 'node:test';
import assert from 'node:assert/strict';
import game, {
  METERS, START_METERS, SIDE_KEYS,
  phasesFor, survivalScore, endingFor, debriefFor, ENDINGS, MUSTER_MIN, SURVIVOR_MIN,
} from '../src/games/usJamestown1607.js';

const steps = () => phasesFor().flatMap((p) => p.steps);
const pointsFor = (v) => (v === 'right' ? 1 : v === 'partial' ? 0.5 : 0);

test('one class group, one path (no pick / variant / branch / map)', () => {
  assert.deepEqual(game.sides, ['settler']);
  assert.deepEqual(SIDE_KEYS, ['settler']);
  assert.equal(game.soloRival, false, 'you steer one settler alone');
  assert.equal(game.id, 'us-jamestown-1607');
  assert.deepEqual(Object.keys(METERS), ['food', 'health', 'hope']);
  assert.deepEqual(START_METERS, { food: 50, health: 50, hope: 50 });
  assert.equal(game.meta.positions, undefined, 'no map layer');
});

test('six chapters, 12 decision steps, 3 choices each, all fields present', () => {
  const phases = phasesFor();
  assert.equal(phases.length, 6, 'six dated chapters');
  const expectedDates = ['1607', '1608', '1609', '1609–10', '1610–14', '1619'];
  for (const [i, p] of phases.entries()) {
    assert.ok(p.title && p.date && p.event && p.image, `chapter ${i} metadata`);
    assert.equal(p.date, expectedDates[i], `chapter ${i} dated ${expectedDates[i]}`);
    assert.equal(p.steps.length, 2, `chapter ${i}: two decisions`);
  }
  const s = steps();
  assert.equal(s.length, 12, 'twelve graded actions');
  for (const [c, st] of s.entries()) {
    assert.equal(st.kind, 'decision', `step ${c} is a decision`);
    assert.equal(st.choices.length, 3, `step ${c}: three choices`);
    for (const ch of st.choices) {
      assert.ok(ch.label?.length > 5, `step ${c} label`);
      assert.ok(['right', 'partial', 'wrong'].includes(ch.verdict), `step ${c} verdict`);
      assert.ok(ch.feedback?.length > 10, `step ${c} feedback`);
      assert.equal(typeof ch.effects, 'object', `step ${c} effects object`);
    }
  }
  assert.equal(game.totalActions, 12);
  assert.equal(game.chapterCount, 6);
});

test('exactly one right answer per step (this is what makes 100% reachable)', () => {
  for (const [c, st] of steps().entries()) {
    const rights = st.choices.filter((ch) => ch.verdict === 'right').length;
    assert.equal(rights, 1, `step ${c}: exactly one right`);
  }
});

test('the two "history chose wrong" beats are graded partial, in the record’s words', () => {
  // Step indices: Ch1.D1 = 0, Ch4.D2 = 7.
  const marsh = steps()[0].choices.find((c) => /marshy island/i.test(c.label));
  assert.equal(marsh.verdict, 'partial', '1.D1-A (the marsh island) is a partial, not a wrong');
  assert.deepEqual(marsh.effects, { health: -5 }, 'the swamp costs Health');
  assert.match(marsh.feedback, /really chose/i, 'feedback says what they really chose');

  const boats = steps()[7].choices.find((c) => /Board the boats/i.test(c.label));
  assert.equal(boats.verdict, 'partial', '4.D2-A (sail away in 1610) is a partial');
  assert.deepEqual(boats.effects, { hope: -5 });
  assert.match(boats.feedback, /really happened/i, 'feedback says what really happened');
  assert.match(boats.feedback, /relief fleet/i, 'and names the relief fleet turnaround');
});

// --- Playthrough helper: drive the adapter directly, honoring the shuffle -----
function playRun(pick = 'right') {
  const side = 'settler';
  const state = game.initMatch({ mode: 'solo', soloSide: side });
  const order = pick === 'wrong' ? ['wrong', 'partial', 'right'] : ['right', 'partial', 'wrong'];
  for (let c = 0; c < game.totalActions; c++) {
    game.chapterEvent(state, side);
    const ss = state.sides[side];
    const step = phasesFor().flatMap((p) => p.steps)[c];
    let real = -1;
    for (const v of (pick === 'right' ? ['right'] : order)) {
      real = step.choices.findIndex((ch) => ch.verdict === v);
      if (real >= 0) break;
    }
    const choiceIndex = ss.shuffles[c].indexOf(real);
    const res = game.resolve(state, side, { kind: 'decision', choiceIndex });
    assert.ok(!res.error, `step ${c}: ${res.error}`);
  }
  return { report: game.report(state).perSide[side], state };
}

test('all-right = 100% accuracy and a Full Muster ending', () => {
  const { report } = playRun('right');
  assert.equal(report.accuracy, 100, 'all right = 100%');
  assert.equal(report.ending.key, 'muster', 'earns the Full Muster ending');
  assert.ok(report.score >= MUSTER_MIN, `score ${report.score} clears ${MUSTER_MIN}`);
  assert.equal(report.base, 'settler');
});

test('all-wrong = 0% accuracy and a Bones of the Company ending', () => {
  const { report } = playRun('wrong');
  assert.equal(report.accuracy, 0, 'all wrong = 0%');
  assert.equal(report.ending.key, 'bones', 'the low ending');
  assert.ok(report.score < SURVIVOR_MIN, `worst play (${report.score}) is below the Survivor tier`);
});

test('meters are drama, never the grade: a starved run can still score 100%', () => {
  // Play every decision RIGHT but, at each step, verify the verdict alone drives
  // accuracy — the running meters never enter the accuracy math. An all-right run
  // ends with Health only at 60 (one boost), proving you can reach 1619 thin and
  // still be graded perfect (spec §3.2 / §2.1 "limp to 1619 half-starved").
  const { report } = playRun('right');
  assert.equal(report.accuracy, 100);
  assert.ok(report.meters.health <= 70, `Health stays low on a perfect run (${report.meters.health})`);
  assert.ok(report.meters.food > 50 && report.meters.hope > 50, 'Food and Hope climb');
});

test('a meter can be driven to 0 (the Darkest Hour trigger the client watches)', () => {
  // The Darkest Hour is client-side, fired by meter STATE (any meter at 0), not by
  // a choice flag — so there is no crisis field on the server. A worst-play run
  // must actually reach 0 on some meter, or the client interstitial can never show.
  const side = 'settler';
  const state = game.initMatch({ mode: 'solo', soloSide: side });
  let hitZero = false;
  for (let c = 0; c < game.totalActions; c++) {
    game.chapterEvent(state, side);
    const ss = state.sides[side];
    const step = phasesFor().flatMap((p) => p.steps)[c];
    const worst = step.choices.findIndex((ch) => ch.verdict === 'wrong');
    const real = worst >= 0 ? worst : step.choices.findIndex((ch) => ch.verdict === 'partial');
    const res = game.resolve(state, side, { kind: 'decision', choiceIndex: ss.shuffles[c].indexOf(real) });
    if (Object.values(res.meters).some((v) => v === 0)) hitZero = true;
  }
  assert.ok(hitZero, 'worst play drives a meter to 0 so the Darkest Hour can fire');
});

test('the resolution never carries a crisis flag (Darkest Hour is meter-driven, client-only)', () => {
  const { state } = playRun('wrong');
  // Re-drive one step and confirm the resolution shape has no crisis field set.
  const fresh = game.initMatch({ mode: 'solo', soloSide: 'settler' });
  game.chapterEvent(fresh, 'settler');
  const res = game.resolve(fresh, 'settler', { kind: 'decision', choiceIndex: 0 });
  assert.equal(res.crisis, null, 'no server-side crisis passthrough in this game');
  assert.ok(state, 'sanity');
});

test('Survival Score tiers: muster >= 200, survivor 120–199, bones < 120', () => {
  assert.equal(endingFor(300).key, 'muster');
  assert.equal(endingFor(MUSTER_MIN).key, 'muster');
  assert.equal(endingFor(MUSTER_MIN - 1).key, 'survivor');
  assert.equal(endingFor(SURVIVOR_MIN).key, 'survivor');
  assert.equal(endingFor(SURVIVOR_MIN - 1).key, 'bones');
  assert.equal(survivalScore({ ...START_METERS }), 150);
  assert.equal(ENDINGS.bones.title, 'Bones of the Company');
});

test('the low ending is factual and respectful — no mockery (spec §11)', () => {
  const bones = ENDINGS.bones.text;
  assert.match(bones, /most died|most.*ground|graves/i, 'names death as the common fate');
  assert.doesNotMatch(bones, /loser|ha[!?]|noob|stupid|dummy/i, 'no punishment-comedy');
  assert.match(bones, /ordinary people/i, 'treats the dead as ordinary people');
});

test('the required teaching + sensitivity beats are present in what the student reads', () => {
  const allText =
    steps().flatMap((s) => `${s.prompt} ` + s.choices.map((c) => `${c.label} ${c.feedback}`).join(' ')).join(' ')
    + ' ' + phasesFor().map((p) => p.event).join(' ')
    + ' ' + debriefFor();

  assert.match(allText, /Virginia Company/, 'names the Virginia Company');
  assert.match(allText, /gold/i, 'the gold-not-food mistake');
  assert.match(allText, /He that will not work, shall not eat/, 'Smith’s law, verbatim');
  assert.match(allText, /Powhatan/, 'the Powhatan nation is named');
  assert.match(allText, /this land was theirs|whose land this was|homeland/i, 'the land is named as theirs (spec §11)');
  assert.match(allText, /Starving Time/, 'names the Starving Time');
  assert.match(allText, /horses.*dogs/i, 'the horses-and-dogs line from the record');
  assert.match(allText, /relief fleet/i, 'the relief-fleet turnaround');
  assert.match(allText, /Rolfe/, 'John Rolfe');
  assert.match(allText, /cash crop/i, 'defines/uses cash crop');
  assert.match(allText, /burgess/i, 'the House of Burgesses / burgesses');
  assert.match(allText, /representative assembly/i, 'first representative assembly');
});

test('no gore / cannibalism spectacle anywhere in the student text (spec §11)', () => {
  const allText =
    steps().flatMap((s) => s.choices.map((c) => `${c.label} ${c.feedback}`)).join(' ')
    + ' ' + phasesFor().map((p) => p.event).join(' ')
    + ' ' + Object.values(ENDINGS).map((e) => e.text).join(' ');
  assert.doesNotMatch(allText, /cannibal|ate (?:his|her|the) (?:wife|body|corpse)|blood|guts/i,
    'the Starving Time is conveyed without cannibalism or gore');
});

test('debrief names the honest arc and America’s habit of self-government', () => {
  const d = debriefFor();
  assert.match(d, /Jamestown/);
  assert.match(d, /Powhatan/);
  assert.match(d, /self-government/i);
  assert.match(d, /House of Burgesses/);
});

test('currentPrompt never leaks the answer key (labels only) and carries optional art', () => {
  const state = game.initMatch({ mode: 'solo', soloSide: 'settler' });
  game.chapterEvent(state, 'settler');
  const prompt = game.currentPrompt(state, 'settler');
  assert.equal(prompt.kind, 'decision');
  assert.equal(prompt.choices.length, 3);
  for (const c of prompt.choices) assert.equal(typeof c, 'string', 'choices are plain labels');
  assert.ok(!('verdict' in prompt), 'no verdict leaks');
  assert.ok('image' in prompt, 'the prompt carries an optional image slot for the client');
});

test('the Powhatan-trade decision carries its own diplomacy art (spec §7/§11)', () => {
  // Chapter 2, decision 2 (step index 3) is the trade with the Powhatan.
  const tradeStep = steps()[3];
  assert.match(tradeStep.prompt, /Powhatan/, 'step 3 is the Powhatan trade');
  assert.equal(tradeStep.image, 'event_trade.jpg', 'it shows the trade/diplomacy frame');
});
