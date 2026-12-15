import { useState } from 'react';
import { Card, cardLabel, sortHand } from '../game/cards';
import { ExchangeRecord, ExchangeStep, GameState, Player, validateExchange } from '../game/engine';
import { PlayingCard } from './PlayingCard';
import { RoleBadge } from './Seat';

// ---------------------------------------------------------------------------
// Kartentausch, wenn DU auswählst (King bzw. Vize-King)

export function ExchangeDialog({
  state,
  step,
  onConfirm,
}: {
  state: GameState;
  step: ExchangeStep;
  onConfirm: (taken: Card[], given: Card[]) => void;
}) {
  const giver = state.players[step.giver];
  const me = state.players[step.taker];
  const [taken, setTaken] = useState<Card[]>([]);
  const [given, setGiven] = useState<Card[]>([]);
  const [phase, setPhase] = useState<'take' | 'give'>('take');
  const takenAces = taken.filter((c) => c.rank === 'A').length;

  const toggleTake = (c: Card) => {
    if (taken.some((t) => t.id === c.id)) return setTaken(taken.filter((t) => t.id !== c.id));
    if (taken.length >= step.count) return;
    if (step.aceLimit && c.rank === 'A' && takenAces >= 1) return;
    setTaken([...taken, c]);
  };
  const toggleGive = (c: Card) => {
    if (given.some((t) => t.id === c.id)) return setGiven(given.filter((t) => t.id !== c.id));
    if (given.length >= step.count) return;
    setGiven([...given, c]);
  };
  const error = phase === 'give' ? validateExchange(state, step, taken, given) : null;

  return (
    <div className="modal-backdrop">
      <div className="modal modal--exchange">
        <h2>🔄 Kartentausch</h2>
        <p className="modal__lead">{step.label}</p>
        {phase === 'take' ? (
          <>
            <h3>
              Wähle {step.count} Karte{step.count > 1 ? 'n' : ''} von {giver.name}{' '}
              <span className="counter">
                {taken.length}/{step.count}
              </span>
            </h3>
            {step.aceLimit && (
              <p className={`hint ${takenAces >= 1 ? 'hint--warn' : ''}`}>
                ⚠️ Ass-Limit: Der King darf maximal <b>1 Ass</b> nehmen.
              </p>
            )}
            <div className="pick-row">
              {sortHand(giver.hand).map((c) => {
                const sel = taken.some((t) => t.id === c.id);
                const locked = !sel && step.aceLimit && c.rank === 'A' && takenAces >= 1;
                return (
                  <div key={c.id} className="pick-slot">
                    <PlayingCard card={c} size="md" selected={sel} dimmed={locked} disabled={locked} onClick={() => toggleTake(c)} />
                    {locked && <span className="lock">🔒</span>}
                  </div>
                );
              })}
            </div>
            <button className="btn btn--primary" disabled={taken.length !== step.count} onClick={() => setPhase('give')}>
              Weiter: Karten abgeben →
            </button>
          </>
        ) : (
          <>
            <h3>
              Gib {step.count} deiner Karten an {giver.name}{' '}
              <span className="counter">
                {given.length}/{step.count}
              </span>
            </h3>
            <p className="hint">Du bekommst: {taken.map(cardLabel).join('  ')}</p>
            <div className="pick-row">
              {sortHand(me.hand).map((c) => (
                <PlayingCard key={c.id} card={c} size="md" selected={given.some((t) => t.id === c.id)} onClick={() => toggleGive(c)} />
              ))}
            </div>
            <div className="btn-row">
              <button className="btn" onClick={() => { setPhase('take'); setGiven([]); }}>
                ← Zurück
              </button>
              <button className="btn btn--primary" disabled={!!error} onClick={() => onConfirm(taken, given)}>
                Tauschen ✓
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Zusammenfassung eines Tauschs, an dem du beteiligt warst

export function ExchangeSummary({ records, players, me, onClose }: { records: ExchangeRecord[]; players: Player[]; me: number; onClose: () => void }) {
  const mine = records.filter((r) => r.giver === me || r.taker === me);
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>🔄 Tausch erledigt</h2>
        {mine.map((r, i) => (
          <div key={i} className="swap">
            {r.giver === me ? (
              <>
                <p>
                  <b>{players[r.taker].name}</b> hat sich deine Karten ausgesucht:
                </p>
                <MiniCards cards={r.taken} label="Abgegeben" />
                <MiniCards cards={r.given} label="Bekommen" />
              </>
            ) : (
              <>
                <p>
                  Du hast mit <b>{players[r.giver].name}</b> getauscht:
                </p>
                <MiniCards cards={r.taken} label="Bekommen" />
                <MiniCards cards={r.given} label="Abgegeben" />
              </>
            )}
          </div>
        ))}
        {mine.length === 0 && <p>Du warst diesmal nicht am Tausch beteiligt.</p>}
        <button className="btn btn--primary" onClick={onClose}>
          Weiter spielen
        </button>
      </div>
    </div>
  );
}

function MiniCards({ cards, label }: { cards: Card[]; label: string }) {
  return (
    <div className="mini-cards">
      <span>{label}:</span>
      {cards.map((c) => (
        <PlayingCard key={c.id} card={c} size="sm" />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rundenende

export function RoundOverDialog({ state, onNext }: { state: GameState; onNext: () => void }) {
  const order = state.finishOrder.map((id) => state.players[id]);
  const nextKing = order[0];
  const exArsch = nextKing.prevRole === 'Arschloch';
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>🏁 Runde {state.round} vorbei</h2>
        <ul className="ranking">
          {order.map((p, i) => (
            <li key={p.id}>
              <span>
                {i + 1}. {p.name}
              </span>
              <RoleBadge role={p.role} />
            </li>
          ))}
        </ul>
        {exArsch && <p className="hint hint--gold">🔥 Vom Arschloch zum King! {nextKing.name} darf sich gleich 4 Karten aussuchen.</p>}
        <button className="btn btn--primary" onClick={onNext}>
          Nächste Runde → Kartentausch
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Regeln

export function RulesDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--rules" onClick={(e) => e.stopPropagation()}>
        <h2>📜 Kurzregeln „Arschloch“</h2>
        <ul>
          <li>32 Karten, 4 Spieler, je 8 Karten.</li>
          <li>
            Rangfolge: <b>7 &lt; 8 &lt; 9 &lt; Bube &lt; Dame &lt; König &lt; 10 &lt; Ass</b> (die 10 schlägt den König!).
          </li>
          <li>Runde 1 beginnt, wer die <b>♣7</b> hat – er darf aber beliebige Karten legen. Ab Runde 2 eröffnet das Arschloch.</li>
          <li>Gelegt werden Einzelkarten, Paare, Drillinge oder Vierlinge. Wer nachlegt, muss gleich viele Karten mit höherem Wert legen.</li>
          <li>Passen ist jederzeit erlaubt – du bist dann bis zum nächsten Stich raus.</li>
          <li>Der Stich endet, wenn keiner mehr drüber geht, oder sofort bei einem <b>Ass</b>. Der Gewinner eröffnet neu.</li>
          <li>Platz 1–4: <b>King, Vize-King, Vize-Arschloch, Arschloch</b>.</li>
          <li>
            Tausch: King sucht sich <b>2 Karten</b> vom Arschloch aus (max. <b>1 Ass</b>) und gibt 2 zurück. Ex-Arschloch als neuer King: <b>4 Karten</b>.
            Vize-King ↔ Vize-Arschloch: <b>1 Karte</b>.
          </li>
          <li>Wer <b>3 Asse</b> oder <b>4 Zehner</b> hält (auch durch den Tausch), wird automatisch angekündigt.</li>
        </ul>
        <button className="btn btn--primary" onClick={onClose}>
          Alles klar
        </button>
      </div>
    </div>
  );
}

