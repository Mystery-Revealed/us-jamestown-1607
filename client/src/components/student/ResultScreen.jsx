// ResultScreen.jsx — three screens, in strict order (spec §5.4):
//   1. the ENDING tier card — how your settler fared (Survival Score + Full
//      Muster / Survivor / Bones of the Company)
//   2. the FIXED 1619 EPILOGUE — the arrival of the first enslaved Africans in
//      Virginia. Always plays, every ending, dimmed and continue-only. It is
//      never a player choice and never touches the score (spec §11) — some
//      history you don't play, you face.
//   3. the ACCURACY screen — the score that matters to your teacher, then the
//      debrief naming the honest arc of the real Jamestown, then a replay nudge.

import { useState } from 'react';
import { Art } from '../../services/assets.jsx';

const TIER_CLASS = { muster: 'win', survivor: 'mid', bones: 'low' };
// Full Muster and Survivor reuse the landing hero art (a fitting bookend, twelve
// years on); Bones of the Company reuses the Starving Time frame — the game's
// 8-asset budget (spec §7) has no dedicated ending art beyond the epilogue.
const ENDING_ART = { muster: 'title_hero.jpg', survivor: 'title_hero.jpg', bones: 'event_starving.jpg' };

const EPILOGUE_TEXT =
  'That same year, 1619, a ship brought about twenty captive Africans to Virginia — the first enslaved Africans in the English colonies. They had no choices in this story; that is the point. Virginia’s new wealth and its new assembly grew side by side with a system of bondage — chattel slavery — that would shape America for centuries.';

export default function ResultScreen({ state, dispatch }) {
  const [phase, setPhase] = useState('ending'); // 'ending' | 'epilogue' | 'accuracy'
  const end = state.matchEnd;
  const meta = end.meta || state.match?.begin?.meta;
  const you = end.you;
  const ending = you.ending;
  const score = you.score ?? 0;

  if (phase === 'ending') {
    return (
      <div className="card result-screen">
        <div className="event-kicker">Jamestown, 1619</div>
        <h1 className={`result-headline ${TIER_CLASS[ending.key] || 'mid'}`}>{ending.title}</h1>

        <Art
          name={ENDING_ART[ending.key] || 'title_hero.jpg'}
          alt={ending.key === 'bones' ? 'Snow inside the palisade, one lit doorway, gaunt figures at a small fire' : 'A colonial settlement, twelve years on, under a clearing sky'}
          className="result-art"
        />

        <p className="fall-note">
          This game was never about “winning” the colony. It was about
          <b> whether your survival judgment matched what the record rewards</b> —
          and your accuracy, on the next screen, shows exactly that.
        </p>

        <div className={`ending-block ${TIER_CLASS[ending.key] || 'mid'}`}>
          <p>{ending.text}</p>
        </div>

        <div className="score-block" aria-label="Survival Score">
          <div className="score-head">
            <span className="score-title">🏚️ Survival Score</span>
            <span className="score-num">{score}<span className="muted"> / 300</span></span>
          </div>
          <span className="score-bar-track">
            <span className={`score-bar ${TIER_CLASS[ending.key] || 'mid'}`} style={{ width: `${Math.min(100, (score / 300) * 100)}%` }} />
          </span>
          <div className="meter-final-row">
            {Object.entries(you.meters || {}).map(([k, v]) => (
              <span key={k} className="meter-final">{meta?.meters?.[k]?.name || k}: <b>{v}</b></span>
            ))}
          </div>
        </div>

        <div className="btn-col">
          <button className="btn big" onClick={() => setPhase('epilogue')}>Continue</button>
        </div>
      </div>
    );
  }

  if (phase === 'epilogue') {
    return (
      <div className="card epilogue-screen">
        <div className="epilogue-kicker">1619</div>
        <Art name="epilogue_ship.jpg" alt="A ship silhouetted on a grey horizon at dusk, seen from shore" className="epilogue-art" />
        <p className="epilogue-text">{EPILOGUE_TEXT}</p>
        <button className="btn big epilogue-btn" onClick={() => setPhase('accuracy')}>Continue</button>
      </div>
    );
  }

  return (
    <div className="card result-screen">
      <div className="accuracy-block">
        <div className="accuracy-number">{you.accuracy}%</div>
        <div>
          <b>Your accuracy — the score your teacher sees.</b>
          <p>How well your 12 calls matched what real history rewarded at Jamestown. The Survival Score can tell a different story than this number — accuracy is about the choices, not the drama.</p>
        </div>
      </div>

      <div className="debrief">
        <h3>What really happened</h3>
        <p>{you.debrief}</p>
      </div>

      <div className="btn-col">
        <button className="btn big" onClick={() => dispatch({ type: 'play-again' })}>
          Play again — a new settler, the same six chapters
        </button>
      </div>
    </div>
  );
}
