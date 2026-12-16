import { useState } from 'react';
import type { AvatarLook } from '../config';
import { ASK_PHRASE, Card, RANK_NAME, RANK_ORDER, Rank, sortHand } from '../game/cards';
import { ExchangeRecord, ExchangeStep, GameState, Player, canAsk, giveBackError } from '../game/engine';
import { Avatar } from './Avatar';
import { PlayingCard } from './PlayingCard';
import { RoleBadge } from './Seat';

const RANK_SHORT: Record<Rank, string> = { '7': '7', '8': '8', '9': '9', J: 'B', Q: 'D', K: 'K', '10': '10', A: 'A' };

// ---------------------------------------------------------------------------
// Kartentausch, wenn DU fragst (King bzw. Vize-King) – du siehst die Karten des Gegners NICHT.

export function ExchangeDialog({
  state,
  step,
  looks,
  onAsk,
  onGive,
}: {
  state: GameState;
  step: ExchangeStep;
  looks: AvatarLook[];
  onAsk: (rank: Rank) => void;
  onGive: (given: Card[]) => void;
}) {
  const giver = state.players[step.giver];
  const me = state.players[step.taker];
  const [given, setGiven] = useState<Card[]>([]);
  const taken = state.exchangeTaken;
  const asks = state.exchangeAsks;
  const last = asks[asks.length - 1];
  const done = taken.length >= step.count;
  const missed = new Set(asks.filter((a) => !a.hit).map((a) => a.rank));
  const aceLocked = step.aceLimit && taken.some((c) => c.rank === 'A');

  const toggleGive = (c: Card) => {
    if (given.some((t) => t.id === c.id)) return setGiven(given.filter((t) => t.id !== c.id));
    if (given.length >= step.count) return;
    setGiven([...given, c]);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal modal--exchange">
        <div className="xchg__head">
          <div className="xchg__who">
            <Avatar look={looks[me.id]} size={52} />
            <small>{me.name}</small>
          </div>
          <div className="xchg__title">
            <h2>Kartentausch</h2>
            <p>
              Du fragst {giver.name} nach {step.count} Karte{step.count > 1 ? 'n' : ''}.
            </p>
          </div>
          <div className="xchg__who">
            <Avatar look={looks[giver.id]} size={52} />
            <small>{giver.name}</small>
          </div>
        </div>

        {!done ? (
          <>
            <div className="xchg__fan" aria-label={`${giver.name} hat ${giver.hand.length} verdeckte Karten`}>
              {giver.hand.map((_, i) => (
                <PlayingCard
                  key={i}
                  faceDown
                  size="sm"
                  style={{ transform: `rotate(${(i - (giver.hand.length - 1) / 2) * 7}deg)`, marginLeft: i ? -16 : 0 }}
                />
              ))}
            </div>
            <div className={`xchg__answer ${last ? (last.hit ? 'xchg__answer--hit' : 'xchg__answer--miss') : ''}`} key={asks.length}>
              {last ? (
                last.hit ? (
                  <>
                    <b>„Ja … hier.“</b> {giver.name} muss dir {last.rank === 'A' ? 'ein Ass' : `eine Karte ${RANK_NAME[last.rank]}`} geben.
                  </>
                ) : (
                  <>
                    <b>„Hab ich nicht!“</b> Frag nach etwas anderem.
                  </>
                )
              ) : (
                <>Du siehst seine Karten nicht. Frag nach einem Wert. Hat er ihn, <b>muss</b> er ihn rausrücken.</>
              )}
            </div>
            <h3>
              Hast du …?{' '}
              <span className="counter">
                {taken.length}/{step.count}
              </span>
            </h3>
            <div className="ask-grid">
              {[...RANK_ORDER].reverse().map((r) => {
                const isMiss = missed.has(r);
                const locked = r === 'A' && aceLocked;
                const disabled = !canAsk(state, r) || isMiss;
                return (
                  <button
                    key={r}
                    className={`ask-btn ${isMiss ? 'ask-btn--miss' : ''} ${locked ? 'ask-btn--locked' : ''}`}
                    disabled={disabled}
                    onClick={() => onAsk(r)}
                    title={ASK_PHRASE[r]}
                  >
                    <span className="ask-btn__rank">{RANK_SHORT[r]}</span>
                    <span className="ask-btn__name">{locked ? '🔒 Limit' : isMiss ? 'hat er nicht' : RANK_NAME[r]}</span>
                  </button>
                );
              })}
            </div>
            {step.aceLimit && <p className={`hint ${aceLocked ? 'hint--warn' : ''}`}>Als King darfst du höchstens 1 Ass bekommen.</p>}
            {taken.length > 0 && (
              <div className="mini-cards">
                <span>Bekommen:</span>
                {taken.map((c) => (
                  <PlayingCard key={c.id} card={c} size="sm" className="card--flip-in" />
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mini-cards">
              <span>Bekommen:</span>
              {taken.map((c) => (
                <PlayingCard key={c.id} card={c} size="sm" />
              ))}
            </div>
            <h3>
              Gib {giver.name} {step.count} deiner Karten{' '}
              <span className="counter">
                {given.length}/{step.count}
              </span>
            </h3>
            <div className="pick-row">
              {sortHand(me.hand).map((c) => (
                <PlayingCard key={c.id} card={c} size="md" selected={given.some((t) => t.id === c.id)} onClick={() => toggleGive(c)} />
              ))}
            </div>
            <button className="btn btn--primary btn--wide" disabled={!!giveBackError(state, given)} onClick={() => onGive(given)}>
              Tauschen
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** Laufender Tausch ohne dich als Fragenden: zeigt die Fragen und Antworten live. */
export function ExchangeLive({ state, step, me }: { state: GameState; step: ExchangeStep; me: number }) {
  const taker = state.players[step.taker];
  const giver = state.players[step.giver];
  return (
    <div className="exchange-wait">
      <div className="exchange-wait__title">{step.label}</div>
      <div className="exchange-wait__log">
        {state.exchangeAsks.length === 0 && <span className="chip">{taker.name} überlegt …</span>}
        {state.exchangeAsks.map((a, i) => (
          <span key={i} className={`chip ${a.hit ? 'chip--hit' : 'chip--miss'}`}>
            {RANK_SHORT[a.rank]} {a.hit ? '✓' : '✗'}
          </span>
        ))}
      </div>
      {step.giver === me && state.exchangeTaken.length > 0 && (
        <div className="mini-cards">
          <span>Musst du abgeben:</span>
          {state.exchangeTaken.map((c) => (
            <PlayingCard key={c.id} card={c} size="sm" />
          ))}
        </div>
      )}
      {step.giver !== me && <small>{giver.name} muss ehrlich antworten.</small>}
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
        <h2>Tausch erledigt</h2>
        {mine.map((r, i) => (
          <div key={i} className="swap">
            <p>
              {r.giver === me ? (
                <>
                  <b>{players[r.taker].name}</b> hat gefragt:
                </>
              ) : (
                <>
                  Du hast <b>{players[r.giver].name}</b> gefragt:
                </>
              )}
            </p>
            <div className="exchange-wait__log">
              {r.asks.map((a, j) => (
                <span key={j} className={`chip ${a.hit ? 'chip--hit' : 'chip--miss'}`}>
                  {RANK_SHORT[a.rank]} {a.hit ? '✓' : '✗'}
                </span>
              ))}
            </div>
            <MiniCards cards={r.giver === me ? r.taken : r.given} label="Abgegeben" />
            <MiniCards cards={r.giver === me ? r.given : r.taken} label="Bekommen" />
          </div>
        ))}
        <button className="btn btn--primary btn--wide" onClick={onClose}>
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
// Rundenende als Podium

export function RoundOverDialog({ state, looks, onNext }: { state: GameState; looks: AvatarLook[]; onNext: () => void }) {
  const order = state.finishOrder.map((id) => state.players[id]);
  const nextKing = order[0];
  const exArsch = nextKing.prevRole === 'Arschloch';
  // Podium-Reihenfolge: 2 – 1 – 3, darunter das Arschloch
  const podium = [order[1], order[0], order[2]];
  const heights = [74, 100, 54];
  return (
    <div className="modal-backdrop">
      <div className="modal modal--podium">
        <h2>Runde {state.round} vorbei</h2>
        <div className="podium">
          {podium.map((p, i) => (
            <div key={p.id} className="podium__col">
              <div className="podium__avatar">
                {i === 1 && <span className="podium__crown">👑</span>}
                <Avatar look={looks[p.id]} size={i === 1 ? 66 : 54} />
              </div>
              <b>{p.name}</b>
              <div className={`podium__block podium__block--${i}`} style={{ height: heights[i] }}>
                {i === 1 ? 1 : i === 0 ? 2 : 3}
              </div>
            </div>
          ))}
        </div>
        <div className="podium__loser">
          <Avatar look={looks[order[3].id]} size={40} />
          <span>
            <b>{order[3].name}</b> ist das Arschloch
          </span>
          <RoleBadge role={order[3].role} />
        </div>
        {exArsch && <p className="hint hint--gold">Vom Arschloch zum King! {nextKing.name} darf gleich nach 4 Karten fragen.</p>}
        <button className="btn btn--primary btn--wide" onClick={onNext}>
          Nächste Runde
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Regeln

/** Kompakter Spickzettel mit den Hausregeln (über das i-Icon). */
export function QuickRules({ onClose, onMore }: { onClose: () => void; onMore: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--quick" onClick={(e) => e.stopPropagation()}>
        <h2>Hausregeln</h2>
        <div className="quick__ranks" aria-label="Rangfolge">
          {['7', '8', '9', 'B', 'D', 'K', '10', 'A'].map((r) => (
            <span key={r} className={r === '10' || r === 'A' ? 'hot' : ''}>
              {r}
            </span>
          ))}
        </div>
        <ul className="quick__list">
          <li><b>10 &gt; König</b>, Ass ist am höchsten</li>
          <li>Gleich viele Karten, höherer Wert</li>
          <li><b>Ass</b> beendet den Stich sofort</li>
          <li>Passen = raus bis zum nächsten Stich</li>
          <li>📣 Ansage bei <b>3 Assen</b> oder <b>4 Zehnern</b></li>
          <li>Tausch blind fragen, King max. <b>1 Ass</b></li>
        </ul>
        <div className="quick__actions">
          <button className="btn btn--ghost" onClick={onMore}>Alle Regeln</button>
          <button className="btn btn--primary" onClick={onClose}>Alles klar</button>
        </div>
      </div>
    </div>
  );
}

export function RulesDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--rules" onClick={(e) => e.stopPropagation()}>
        <h2>So geht’s</h2>
        <ul>
          <li>32 Karten, 4 Spieler, je 8 Karten.</li>
          <li>
            Rangfolge: <b>7 &lt; 8 &lt; 9 &lt; Bube &lt; Dame &lt; König &lt; 10 &lt; Ass</b>. Die 10 schlägt den König!
          </li>
          <li>Runde 1 beginnt, wer die <b>♣7</b> hat. Er darf aber beliebige Karten legen. Ab Runde 2 eröffnet das Arschloch.</li>
          <li>Gelegt werden Einzelkarten, Paare, Drillinge oder Vierlinge. Wer drübergeht, legt gleich viele Karten mit höherem Wert.</li>
          <li>Passen geht immer. Dann bist du bis zum nächsten Stich raus.</li>
          <li>Der Stich endet, wenn keiner mehr drübergeht, oder sofort bei einem <b>Ass</b>. Wer ihn holt, eröffnet neu.</li>
          <li>Platz 1–4: <b>King, Vize-King, Vize-Arschloch, Arschloch</b>.</li>
          <li>
            Tausch: Der King <b>fragt</b> das Arschloch blind nach 2 Karten („Hast du ein Ass?“). Hat es die Karte, muss es sie abgeben. Lügen gilt nicht.
            Höchstens <b>1 Ass</b>. Ein Ex-Arschloch als neuer King fragt nach <b>4 Karten</b>. Vize-King fragt das Vize-Arschloch nach <b>1 Karte</b>.
            Danach gibt man gleich viele eigene Karten zurück.
          </li>
          <li>Wer <b>3 Asse</b> oder <b>4 Zehner</b> hält, auch durch den Tausch, wird automatisch angesagt.</li>
        </ul>
        <button className="btn btn--primary btn--wide" onClick={onClose}>
          Alles klar
        </button>
      </div>
    </div>
  );
}
