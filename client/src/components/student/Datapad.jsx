// Datapad.jsx — the student game. A small state machine over socket pushes:
// title → how to play → join → (approval) → briefing → match (6 chapters, 12
// decisions) → result. Single-role solo, no pick: every player is the same
// Jamestown settler. The server owns all truth; this component only renders
// what it's told — plus two purely client-side beats (spec §6):
//   • the "Darkest Hour" interstitial, fired the first time any meter hits 0
//     (never graded — pure drama, tracked locally as `shownZero`/`pendingDarkestHour`)
//   • the fixed 1619 epilogue, which always plays after the ending tier and
//     before the accuracy screen (owned entirely by ResultScreen.jsx)

import { useEffect, useReducer, useRef, useState } from 'react';
import { getSocket, emitAck, errorText } from '../../services/socket.js';
import { Art } from '../../services/assets.jsx';
import MatchView from './MatchView.jsx';
import ResultScreen from './ResultScreen.jsx';

const initialState = {
  screen: 'title', // title | how | join | waiting_approval | briefing | match | result | ended
  joinCode: '',
  name: '',
  studentId: null,
  error: '',
  endedMessage: '',
  match: null,
  matchEnd: null,
};

function freshMatch(begin) {
  return {
    begin,
    meters: begin.meters,
    eventCard: null,
    turn: null,
    feedback: null,
    darkestHour: null,        // the meter key currently showing its interstitial
    pendingDarkestHour: [],   // meter keys that hit 0 and are waiting their turn
    shownZero: [],            // meter keys already shown once this playthrough
  };
}

// Merge live payloads (chapter:event, turn:begin, turn:resolution) into the match.
function mergeLive(match, payload) {
  const next = { ...match };
  if (payload.meters) next.meters = payload.meters;
  return next;
}

function reducer(state, action) {
  switch (action.type) {
    case 'ui':
      return { ...state, ...action.patch };
    case 'joined':
      return {
        ...state,
        studentId: action.studentId,
        error: '',
        screen: action.approved ? 'briefing' : 'waiting_approval',
      };
    case 'approved':
      return { ...state, screen: state.screen === 'waiting_approval' ? 'briefing' : state.screen };
    case 'match:begin':
      return { ...state, screen: 'match', matchEnd: null, match: freshMatch(action.payload) };
    case 'chapter:event': {
      if (!state.match) return state;
      const match = mergeLive(state.match, action.payload);
      return { ...state, match: { ...match, eventCard: action.payload } };
    }
    case 'turn:begin': {
      if (!state.match) return state;
      const match = mergeLive(state.match, action.payload);
      return { ...state, match: { ...match, turn: action.payload } };
    }
    case 'turn:resolution': {
      if (!state.match) return state;
      const match = mergeLive(state.match, action.payload);
      // A meter that just hit 0 for the first time queues a Darkest Hour beat.
      // This is watched client-side, off the live meter values — never a server flag.
      const shownZero = match.shownZero || [];
      const newZeros = Object.entries(action.payload.meters || {})
        .filter(([k, v]) => v === 0 && !shownZero.includes(k))
        .map(([k]) => k);
      return {
        ...state,
        match: {
          ...match,
          feedback: action.payload,
          pendingDarkestHour: [...(match.pendingDarkestHour || []), ...newZeros],
        },
      };
    }
    case 'match:end': {
      // Hold the result until pending feedback/Darkest Hour beats are dismissed.
      const m = state.match;
      const hasPending = !!m?.feedback || !!m?.darkestHour || (m?.pendingDarkestHour?.length > 0);
      return { ...state, matchEnd: action.payload, screen: hasPending ? state.screen : 'result' };
    }
    case 'dismiss-feedback': {
      if (!state.match) return state;
      const match = state.match;
      if (match.pendingDarkestHour && match.pendingDarkestHour.length) {
        const [meterKey, ...rest] = match.pendingDarkestHour;
        const shownZero = [...(match.shownZero || []), meterKey];
        return { ...state, match: { ...match, feedback: null, darkestHour: meterKey, pendingDarkestHour: rest, shownZero } };
      }
      if (state.matchEnd) return { ...state, screen: 'result', match: { ...match, feedback: null } };
      return { ...state, match: { ...match, feedback: null } };
    }
    case 'dismiss-darkest-hour': {
      if (!state.match) return state;
      const match = { ...state.match, darkestHour: null };
      if (state.matchEnd) return { ...state, screen: 'result', match };
      return { ...state, match };
    }
    case 'dismiss-event':
      return state.match ? { ...state, match: { ...state.match, eventCard: null } } : state;
    case 'sync': {
      const s = action.sync;
      if (s.screen === 'waiting_approval') return { ...state, screen: 'waiting_approval' };
      if (s.screen === 'lobby') return { ...state, screen: 'briefing' };
      if (s.screen === 'result') return { ...state, screen: 'result', matchEnd: s.matchEnd };
      if (s.screen === 'match') {
        const match = freshMatch(s.matchBegin);
        return {
          ...state,
          screen: 'match',
          matchEnd: null,
          match: { ...match, eventCard: s.chapterEvent, turn: s.turn },
        };
      }
      return state;
    }
    case 'removed':
      return { ...initialState, screen: 'join', joinCode: state.joinCode, name: '', error: 'Your teacher removed you from the session. You can join again.' };
    case 'ended':
      return { ...initialState, screen: 'ended', endedMessage: 'Your teacher ended this session. Your settler’s story is told.' };
    case 'play-again':
      return { ...initialState, screen: 'join', joinCode: state.joinCode, name: state.name };
    default:
      return state;
  }
}

export default function Datapad() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const socket = getSocket();
    const on = (event, type) => {
      const fn = (payload) => dispatch({ type, payload });
      socket.on(event, fn);
      return [event, fn];
    };
    const subs = [
      on('match:begin', 'match:begin'),
      on('chapter:event', 'chapter:event'),
      on('turn:begin', 'turn:begin'),
      on('turn:resolution', 'turn:resolution'),
      on('match:end', 'match:end'),
    ];
    const approved = () => dispatch({ type: 'approved' });
    const removed = () => dispatch({ type: 'removed' });
    const ended = () => dispatch({ type: 'ended' });
    socket.on('join:approved', approved);
    socket.on('student:removed', removed);
    socket.on('session:ended', ended);

    // School wifi blip: the socket reconnects → re-attach and re-sync the screen.
    const onReconnect = async () => {
      const s = stateRef.current;
      if (!s.studentId || !s.joinCode) return;
      const res = await emitAck('student:rejoin', { joinCode: s.joinCode, studentId: s.studentId });
      if (res.ok) dispatch({ type: 'sync', sync: res.sync });
    };
    socket.io.on('reconnect', onReconnect);

    return () => {
      for (const [event, fn] of subs) socket.off(event, fn);
      socket.off('join:approved', approved);
      socket.off('student:removed', removed);
      socket.off('session:ended', ended);
      socket.io.off('reconnect', onReconnect);
    };
  }, []);

  const { screen } = state;
  return (
    <div className="app student-app">
      {screen === 'title' && <TitleScreen onStart={() => dispatch({ type: 'ui', patch: { screen: 'join' } })} onHow={() => dispatch({ type: 'ui', patch: { screen: 'how' } })} />}
      {screen === 'how' && <HowToPlay onBack={() => dispatch({ type: 'ui', patch: { screen: 'title' } })} />}
      {screen === 'join' && <JoinForm state={state} dispatch={dispatch} />}
      {screen === 'waiting_approval' && (
        <WaitCard title="Hold tight!" text="Your teacher is checking names. Your story will begin in a moment." />
      )}
      {screen === 'briefing' && (
        <WaitCard
          title="Your ship is landing."
          text="It’s 1607. You are stepping off the boat as an ordinary Jamestown settler. Your first choice is being drawn up — stand ready."
        />
      )}
      {screen === 'match' && state.match && <MatchView state={state} dispatch={dispatch} />}
      {screen === 'result' && state.matchEnd && <ResultScreen state={state} dispatch={dispatch} />}
      {screen === 'ended' && (
        <WaitCard title="Session ended" text={state.endedMessage}>
          <button className="btn" onClick={() => dispatch({ type: 'ui', patch: { ...initialState, screen: 'title' } })}>
            Back to the title screen
          </button>
        </WaitCard>
      )}
      <footer className="app-footer">Made for 8th Grade U.S. History · TEKS 8.1B, 8.2A, 8.2B, 8.12B, 8.31B</footer>
    </div>
  );
}

/* ---------------- small screens ---------------- */

function TitleScreen({ onStart, onHow }) {
  return (
    <div className="card title-screen">
      <Art name="title_hero.jpg" alt="Three small English ships anchored in a wide green river at dawn, marsh mist, 1607" className="hero-art" />
      <h1 className="game-title">Jamestown 1607</h1>
      <p className="tagline">Survive the Starving Time</p>
      <p className="title-blurb">
        Step off the ship in 1607 with gold on everyone’s mind and no corn in
        the ground, and keep yourself — and the first permanent English
        colony — alive until 1619, when tobacco and a new kind of government
        change everything.
      </p>
      <p className="title-blurb">
        <b>Winning versus accuracy.</b> Food, Health, and Hope carry the
        drama — but your grade is <b>accuracy</b>. You can limp to 1619
        half-starved and still score high. Knowing the history is the game.
      </p>
      <div className="btn-col">
        <button className="btn big" onClick={onStart}>Join your class</button>
        <button className="btn secondary" onClick={onHow}>How to play</button>
      </div>
    </div>
  );
}

function HowToPlay({ onBack }) {
  return (
    <div className="card how-screen">
      <h2>How to play</h2>
      <ol className="how-list">
        <li><b>Join with your class code</b> and your first name.</li>
        <li><b>Live six chapters</b> of Jamestown’s story, 1607–1619. Each chapter you make <b>two calls</b> — a decision with 3 choices.</li>
        <li><b>Sometimes the real colonists chose wrong.</b> Feedback always tells you what really happened.</li>
        <li><b>Your accuracy is your grade</b> — how well your calls match what history actually rewarded, not how the story ends.</li>
      </ol>
      <div className="note">
        <b>Winning versus accuracy.</b> Meters are drama. <b>Accuracy measures
        whether your survival judgment matched the record.</b> A rough
        ending can still be a perfect score.
      </div>
      <h3>Your three meters</h3>
      <ul className="how-list">
        <li>🌽 <b>Food</b> — corn in the storehouse and settlers who are fed.</li>
        <li>❤️ <b>Health</b> — clean water, dry shelter, and strength to work.</li>
        <li>🕯️ <b>Hope</b> — order, fair dealing, and the will to hold on.</li>
      </ul>
      <h3>Words to know</h3>
      <ul className="how-list">
        <li><b>Joint-stock company</b> — investors pooling money, sharing profit.</li>
        <li><b>Cash crop</b> — grown to sell, not eat.</li>
        <li><b>Indentured servant</b> — works 4–7 years to pay off the crossing.</li>
        <li><b>Burgess</b> — an elected representative in Virginia’s assembly.</li>
      </ul>
      <button className="btn" onClick={onBack}>Back</button>
    </div>
  );
}

function JoinForm({ state, dispatch }) {
  const [busy, setBusy] = useState(false);
  const set = (patch) => dispatch({ type: 'ui', patch });

  async function join() {
    if (busy) return;
    setBusy(true);
    set({ error: '' });
    const res = await emitAck('student:join', {
      joinCode: state.joinCode.trim(),
      nickname: state.name.trim(),
      mode: 'solo',
      nation: 'settler',
    });
    setBusy(false);
    if (!res.ok) return set({ error: errorText(res.error) });
    dispatch({ type: 'joined', studentId: res.studentId, approved: res.approved });
  }

  const ready = state.joinCode.length === 6 && state.name.trim().length >= 2;

  return (
    <div className="card join-screen">
      <h2>Join your class</h2>
      <label htmlFor="join-code">Class code</label>
      <input
        id="join-code" inputMode="numeric" autoComplete="off" maxLength={6}
        placeholder="6-digit code" value={state.joinCode}
        onChange={(e) => set({ joinCode: e.target.value.replace(/\D/g, '') })}
      />
      <label htmlFor="join-name">Your first name</label>
      <input
        id="join-name" maxLength={20} placeholder="e.g. Ana R." value={state.name}
        onChange={(e) => set({ name: e.target.value })}
      />

      <p className="err" role="alert">{state.error}</p>
      <div className="btn-col">
        <button className="btn big" disabled={busy || !ready} onClick={join}>
          {busy ? 'Joining…' : 'Begin the story'}
        </button>
        <button className="btn ghost" onClick={() => set({ screen: 'title', error: '' })}>Back</button>
      </div>
    </div>
  );
}

function WaitCard({ title, text, children }) {
  return (
    <div className="card wait-card">
      <div className="pulse-dot" aria-hidden="true" />
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}
