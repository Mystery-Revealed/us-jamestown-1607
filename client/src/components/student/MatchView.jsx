// MatchView.jsx — one chapter beat at a time: dated event card → decision →
// verdict flash + feedback. Single-role solo, so it's always your turn. No
// branch, no map, no pick — every player faces the same twelve prompts. A
// meter that hits 0 fires a client-only "Darkest Hour" interstitial (crimson-
// trimmed navy, spec §5.3) — pure drama, watched off the live meter values,
// never a server flag, and it never touches the grade.

import { useState } from 'react';
import { emitAck, errorText } from '../../services/socket.js';
import { Art } from '../../services/assets.jsx';
import MetersBar from '../shared/MetersBar.jsx';

const survivalScore = (m) => (m ? (m.food || 0) + (m.health || 0) + (m.hope || 0) : 0);

const DARKEST_HOUR_COPY = {
  food: {
    title: 'The Storehouse Is Empty',
    text: 'There is nothing left to ration. This is the hollow feeling real colonists wrote about in the winter of 1609 — the last of the corn gone, and the cold not finished with you. This moment is drama, not your grade: it never changes your score.',
  },
  health: {
    title: 'Too Weak to Stand',
    text: 'Fever and hunger have worn you down close to nothing. Bad water and a marsh summer filled Jamestown’s graveyard faster than any war ever did. This moment is drama, not your grade: it never changes your score.',
  },
  hope: {
    title: 'The Fire Is Going Out',
    text: 'Order is breaking down. Neighbors stop trusting neighbors — the surest way a colony truly dies, faster than hunger or cold. This moment is drama, not your grade: it never changes your score.',
  },
};

export default function MatchView({ state, dispatch }) {
  const { match } = state;
  const { begin, eventCard, turn, feedback, darkestHour } = match;
  const meta = begin.meta;

  const phase = eventCard?.chapter || turn?.chapter;
  const lowMeter = Object.entries(match.meters || {}).find(([, v]) => v <= 15);

  return (
    <div className="match">
      <header className="match-header">
        <div className="nation-chip settler">Jamestown, 1607</div>
        <div className="hold-chip" title="Your three meters added up (max 300)">
          Survival Score <b>{survivalScore(match.meters)}</b><span className="muted"> / 300</span>
        </div>
        {phase && (
          <div className="chapter-chip">
            Chapter {phase.index + 1} of {phase.count} · {phase.date}
          </div>
        )}
      </header>

      <div className="meters-row solo">
        <MetersBar meters={match.meters} meta={meta} title="Your Settler" />
      </div>

      {lowMeter && !feedback && !darkestHour && (
        <div className="banner danger" role="alert">
          ⚠️ Your {meta.meters[lowMeter[0]]?.name || lowMeter[0]} is running very low.
        </div>
      )}

      <div className="match-body single">
        <section className="action-panel" aria-live="polite">
          {darkestHour ? (
            <DarkestHourPanel
              meterKey={darkestHour}
              matchEnded={!!state.matchEnd}
              onContinue={() => dispatch({ type: 'dismiss-darkest-hour' })}
            />
          ) : feedback ? (
            <FeedbackPanel
              feedback={feedback}
              meta={meta}
              matchEnded={!!state.matchEnd}
              onContinue={() => dispatch({ type: 'dismiss-feedback' })}
            />
          ) : eventCard ? (
            <EventCard eventCard={eventCard} meta={meta} onContinue={() => dispatch({ type: 'dismiss-event' })} />
          ) : turn?.yourTurn && turn.kind === 'decision' ? (
            <DecisionPanel turn={turn} />
          ) : (
            <div className="waiting-panel"><div className="pulse-dot" aria-hidden="true" /><p>Steady…</p></div>
          )}
        </section>
      </div>
    </div>
  );
}

/* -------- panels -------- */

function EventCard({ eventCard, meta, onContinue }) {
  const ch = eventCard.chapter;
  return (
    <div className="event-card">
      <div className="event-kicker">Chapter {ch.index + 1} of {ch.count} · {ch.date}</div>
      <h2>{ch.title}</h2>
      <Art name={ch.image} alt={ch.title} className="event-art" />
      <p className="event-text">{eventCard.text}</p>
      {eventCard.eventEffects && (
        <div className="effects-row">
          {Object.entries(eventCard.eventEffects).map(([k, v]) => (
            <span key={k} className={`effect-chip ${v > 0 ? 'up' : 'down'}`}>
              {meta.meters[k]?.name} {v > 0 ? `+${v}` : v}
            </span>
          ))}
        </div>
      )}
      <button className="btn big" onClick={onContinue}>Face it</button>
    </div>
  );
}

function DecisionPanel({ turn }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function choose(choiceIndex) {
    if (busy) return;
    setBusy(true);
    const res = await emitAck('student:submit_move', { move: { kind: 'decision', choiceIndex } });
    if (!res.ok) { setErr(errorText(res.error)); setBusy(false); }
  }

  return (
    <div className="move-panel">
      <h2>🤔 Your decision</h2>
      {turn.image && <Art name={turn.image} alt="" className="event-art" />}
      <p className="prompt">{turn.prompt}</p>
      {turn.hint && <p className="hint">💡 {turn.hint}</p>}
      <div className="choice-list">
        {(turn.choices || []).map((label, i) => (
          <button key={i} className="choice-btn" disabled={busy} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </div>
      <p className="err" role="alert">{err}</p>
    </div>
  );
}

const VERDICT_UI = {
  right: { label: 'A choice that helped', className: 'right', icon: '✓' },
  partial: { label: 'A middle path', className: 'partial', icon: '≈' },
  wrong: { label: 'Not the wise move', className: 'wrong', icon: '✗' },
};

function FeedbackPanel({ feedback, meta, matchEnded, onContinue }) {
  const v = VERDICT_UI[feedback.verdict] || VERDICT_UI.partial;
  return (
    <div className="feedback-panel">
      <div className={`verdict-badge ${v.className} flash`}>
        <span aria-hidden="true">{v.icon}</span> {v.label}
      </div>
      <p className="feedback-text">{feedback.feedback}</p>
      <div className="effects-row">
        {Object.entries(feedback.effects || {}).map(([k, val]) => (
          <span key={k} className={`effect-chip ${val > 0 ? 'up' : 'down'}`}>
            {meta.meters[k]?.name} {val > 0 ? `+${val}` : val}
          </span>
        ))}
      </div>
      <button className="btn big" onClick={onContinue}>
        {matchEnded ? 'See how it ends' : 'Continue'}
      </button>
    </div>
  );
}

/* -------- Darkest Hour interstitial (spec §5.3, §6: drama only, never graded) -------- */

function DarkestHourPanel({ meterKey, matchEnded, onContinue }) {
  const copy = DARKEST_HOUR_COPY[meterKey] || { title: 'Darkest Hour', text: '' };
  return (
    <div className="crisis-panel">
      <div className="crisis-kicker">⚠️ Darkest Hour — never graded</div>
      <h2 className="crisis-title">{copy.title}</h2>
      <p className="crisis-text">{copy.text}</p>
      <button className="btn big crisis-btn" onClick={onContinue}>
        {matchEnded ? 'See how it ends' : 'Hold on'}
      </button>
    </div>
  );
}
