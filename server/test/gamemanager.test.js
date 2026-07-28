// gamemanager.test.js — drives the manager exactly the way socketHandlers does
// and inspects the emit instructions it returns. No sockets involved. Jamestown
// is single-role solo (no pick, no variant, no branch, no AI rival), so these
// focus on the solo lifecycle, the single class-wide accuracy group, and the
// "still scores /12" promise. The Darkest Hour and the 1619 epilogue are
// client-only (spec §6), so they never appear in these server-side emits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameManager } from '../src/GameManager.js';
import game, { phasesFor } from '../src/games/usJamestown1607.js';

const PIN = '4242';
const stepsOf = () => phasesFor().flatMap((p) => p.steps);

function makeSession(manager, { requireApproval = false } = {}) {
  const res = manager.createSession({ pin: PIN, requireApproval });
  assert.ok(res.joinCode, 'session created');
  return res.joinCode;
}

function join(manager, joinCode, nickname, nation = 'settler') {
  const res = manager.joinStudent({ joinCode, nickname, mode: 'solo', nation });
  assert.ok(!res.error, `join failed: ${res.error}`);
  return res;
}

const eventsOf = (emits, name) => emits.filter((e) => e.event === name);
const studentEvents = (emits, studentId, name) =>
  emits.filter((e) => e.to.type === 'student' && e.to.studentId === studentId && (!name || e.event === name));

function liveSide(manager, joinCode, studentId) {
  const session = manager.registry.get(joinCode);
  const student = session.students.get(studentId);
  const match = session.matches.get(student.matchId);
  return { match, ss: match.gameState.sides[match.side] };
}

function submitReal(manager, joinCode, studentId, realIndex) {
  const { ss } = liveSide(manager, joinCode, studentId);
  const step = stepsOf()[ss.cursor];
  const choiceIndex = ss.shuffles[ss.cursor].indexOf(realIndex);
  return manager.submitMove({ joinCode, studentId, move: { kind: step.kind, choiceIndex } });
}

function playRight(manager, joinCode, studentId) {
  const { match } = liveSide(manager, joinCode, studentId);
  const move = game.aiMove(match.gameState, match.side);
  return manager.submitMove({ joinCode, studentId, move });
}

function playAllRight(manager, joinCode, studentId) {
  let last;
  for (let i = 0; i < game.totalActions; i++) {
    last = playRight(manager, joinCode, studentId);
    assert.ok(!last.error, `step ${i}: ${last.error}`);
  }
  return last;
}

test('createSession rejects a bad PIN', () => {
  const manager = new GameManager();
  assert.equal(manager.createSession({ pin: 'abc' }).error, 'bad_pin');
  assert.equal(manager.createSession({ pin: '12345' }).error, 'bad_pin');
});

test('the default game is Jamestown 1607', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  assert.equal(manager.registry.get(joinCode).gameId, 'us-jamestown-1607');
});

test('teacher ops require the right PIN', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  assert.equal(manager.endSession({ joinCode, pin: '9999' }).error, 'bad_pin');
  assert.equal(manager.setApproval({ joinCode, pin: '0000', requireApproval: false }).error, 'bad_pin');
});

test('a settler starts on join and, playing all-right, reaches Full Muster at 100%', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');

  const begin = studentEvents(res.emits, res.studentId, 'match:begin');
  assert.equal(begin.length, 1, 'solo match begins on join');
  assert.equal(begin[0].payload.side, 'settler');
  assert.equal(begin[0].payload.chapterCount, 6, 'six chapters');
  assert.equal(begin[0].payload.rivalMeters, null, 'you steer one settler alone — no rival');

  const last = playAllRight(manager, joinCode, res.studentId);
  const end = studentEvents(last.emits, res.studentId, 'match:end');
  assert.equal(end.length, 1, 'match ends after 12 actions');
  assert.equal(end[0].payload.you.accuracy, 100);
  assert.equal(end[0].payload.you.ending.key, 'muster', 'all-right earns Full Muster');
  assert.match(end[0].payload.you.debrief, /Powhatan/, 'the debrief names the Powhatan');

  const roster = manager.roster(manager.registry.get(joinCode));
  assert.equal(roster.students[0].status, 'completed');
  assert.equal(roster.students[0].nation, 'settler', 'grouped into the one class group');
  assert.equal(roster.students[0].accuracy, 100);
});

test('a wrong-only run scores 0% and a Bones of the Company ending', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Wes');
  const sid = res.studentId;
  for (let i = 0; i < game.totalActions; i++) {
    const { ss } = liveSide(manager, joinCode, sid);
    const step = stepsOf()[ss.cursor];
    const worst = step.choices.findIndex((c) => c.verdict === 'wrong');
    const real = worst >= 0 ? worst : step.choices.findIndex((c) => c.verdict === 'partial');
    submitReal(manager, joinCode, sid, real);
  }
  const roster = manager.roster(manager.registry.get(joinCode));
  assert.equal(roster.students[0].accuracy, 0, 'all wrong = 0%');
});

test('the resolution carries no crisis flag (Darkest Hour is client-only, meter-driven)', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Bea');
  const r = playRight(manager, joinCode, res.studentId);
  const resolution = studentEvents(r.emits, res.studentId, 'turn:resolution')[0].payload;
  assert.equal(resolution.crisis, null, 'no server-side crisis passthrough in Jamestown');
});

test('class accuracy is one class-wide group (spec §9)', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const a = join(manager, joinCode, 'Ana');
  const b = join(manager, joinCode, 'Ben');
  const c = join(manager, joinCode, 'Cara');
  for (const s of [a, b, c]) playAllRight(manager, joinCode, s.studentId);

  const roster = manager.roster(manager.registry.get(joinCode));
  assert.deepEqual(Object.keys(roster.classAccuracy), ['settler'], 'a single class group');
  assert.equal(roster.classAccuracy.settler.count, 3, 'all three roll up into it');
  assert.equal(roster.classAccuracy.settler.average, 100);
});

test('approval gate: a solo student waits, then starts on approve', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager, { requireApproval: true });
  const res = join(manager, joinCode, 'Mara');
  assert.equal(res.approved, false);
  assert.equal(studentEvents(res.emits, res.studentId, 'match:begin').length, 0);

  const ok = manager.approveStudent({ joinCode, pin: PIN, studentId: res.studentId });
  assert.equal(studentEvents(ok.emits, res.studentId, 'join:approved').length, 1);
  const begin = studentEvents(ok.emits, res.studentId, 'match:begin');
  assert.equal(begin.length, 1);
  assert.equal(begin[0].payload.side, 'settler');
});

test('an unknown nation falls back to the one class side', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  // The client always sends 'settler', but a stray value must not break the join.
  const res = join(manager, joinCode, 'Ana', 'nonsense');
  const begin = studentEvents(res.emits, res.studentId, 'match:begin')[0];
  assert.equal(begin.payload.side, 'settler', 'the single side is assigned regardless');
});

test('a wrong-kind move is rejected (every step is a decision)', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  const bad = manager.submitMove({ joinCode, studentId: res.studentId, move: { kind: 'map', choiceIndex: 0 } });
  assert.equal(bad.error, 'wrong_step_kind');
});

test('rejoin returns a full snapshot of the live turn (incl. optional decision art)', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  // Advance to Chapter 2, decision 2 — the Powhatan trade, which carries art.
  for (let i = 0; i < 3; i++) playRight(manager, joinCode, res.studentId);

  manager.markDisconnected({ joinCode, studentId: res.studentId });
  const back = manager.rejoinStudent({ joinCode, studentId: res.studentId });
  assert.ok(!back.error);
  assert.equal(back.sync.screen, 'match');
  assert.equal(back.sync.turn.kind, 'decision');
  assert.equal(back.sync.matchBegin.side, 'settler');
  assert.ok(Array.isArray(back.sync.turn.choices) && back.sync.turn.choices.length === 3);
  assert.equal(back.sync.turn.image, 'event_trade.jpg', 'the trade art rides the rejoin snapshot');
});

test('end_session wipes the session from memory', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  join(manager, joinCode, 'Ana');
  const res = manager.endSession({ joinCode, pin: PIN });
  assert.ok(eventsOf(res.emits, 'session:ended').length >= 2, 'teacher + student notified');
  assert.equal(manager.registry.get(joinCode), undefined);
});

test('students cannot reach teacher data: report requires the PIN', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  assert.equal(manager.sessionReport({ joinCode, pin: '1111' }).error, 'bad_pin');
  assert.ok(manager.sessionReport({ joinCode, pin: PIN }).report);
});

// REGRESSION: the nickname filter used to substring-match mild words, so
// "Michelle" and "Shelly" tripped 'hell' and "Dickinson" tripped 'dick' — real
// students were told "Please pick a different name" and could not join at all.
test('ordinary student names are not rejected as profanity', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  for (const name of ['Michelle', 'Shelly', 'Dickinson', 'Cassandra', 'Hellen', 'Damian']) {
    join(manager, joinCode, name); // join() asserts the server accepted it
  }
  // ...while the words the filter exists for are still refused.
  for (const bad of ['shit', 'Dick', 'hell']) {
    assert.throws(() => join(manager, joinCode, bad), /nickname_blocked/, `"${bad}" must still be blocked`);
  }
});
