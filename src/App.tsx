import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AVATARS, PLAYERS, TIMING } from './config';
import { Card, COMBO_NAME, RANK_NAME } from './game/cards';
import { chooseExchange, chooseMove } from './game/ai';
import {
  GameEvent,
  GameState,
  applyExchange,
  clearTrick,
  newGame,
  passTurn,
  playCards,
  startNextRound,
  topOfPile,
} from './game/engine';
import { canBeat, playableCardIds } from './game/rules';
import { Avatar } from './components/Avatar';
import { ExchangeDialog, ExchangeSummary, RoundOverDialog, RulesDialog } from './components/Dialogs';
import { Hand } from './components/Hand';
import { ParkScene } from './components/ParkScene';
import { Bubble, RoleBadge, Seat, SeatPos } from './components/Seat';
import { TrickArea } from './components/TrickArea';

const ME = 0;
const SEATS: SeatPos[] = ['bottom', 'left', 'top', 'right'];
const looks = PLAYERS.map((p) => AVATARS[p.avatar] ?? Object.values(AVATARS)[0]);
const setup = PLAYERS.map((p) => ({ name: p.name, isHuman: p.isHuman }));

type Banner = Extract<GameEvent, { kind: 'banner' }>;

export default function App() {
  const [game, setGame] = useState<GameState>(() => newGame(setup));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bubbles, setBubbles] = useState<Record<number, Bubble | undefined>>({});
  const [banners, setBanners] = useState<Banner[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const lastEvent = useRef(0);
  const prevPhase = useRef(game.phase);

  const me = game.players[ME];
  const top = topOfPile(game);
  const myTurn = game.phase === 'playing' && game.current === ME;
  const paused = rulesOpen || summaryOpen;

  // --- Events → Sprechblasen & Banner -------------------------------------
  useEffect(() => {
    const fresh = game.events.filter((e) => e.id > lastEvent.current);
    if (!fresh.length) return;
    lastEvent.current = fresh[fresh.length - 1].id;
    for (const e of fresh) {
      if (e.kind === 'bubble') {
        setBubbles((b) => ({ ...b, [e.player]: { id: e.id, text: e.text, tone: e.tone } }));
        window.setTimeout(() => {
          setBubbles((b) => (b[e.player]?.id === e.id ? { ...b, [e.player]: undefined } : b));
        }, TIMING.bubbleDuration);
      } else {
        setBanners((q) => [...q, e]);
      }
    }
  }, [game.events]);

  // Banner-Warteschlange abarbeiten
  useEffect(() => {
    if (!banners.length) return;
    const t = window.setTimeout(() => setBanners((q) => q.slice(1)), TIMING.bannerDuration);
    return () => window.clearTimeout(t);
  }, [banners]);

  // Tausch-Zusammenfassung zeigen, wenn der Tausch gerade fertig wurde
  useEffect(() => {
    if (prevPhase.current === 'exchange' && game.phase === 'playing') {
      if (game.exchangeResults.some((r) => r.giver === ME || r.taker === ME)) setSummaryOpen(true);
    }
    prevPhase.current = game.phase;
  }, [game.phase, game.exchangeResults]);

  // --- Spielschleife: KI-Züge, Stich abräumen, KI-Tausch -------------------
  useEffect(() => {
    if (paused) return;
    if (game.phase === 'playing' && game.pendingLeader !== null) {
      const t = window.setTimeout(() => setGame((g) => clearTrick(g)), TIMING.trickClearDelay);
      return () => window.clearTimeout(t);
    }
    if (game.phase === 'playing' && game.current >= 0 && !game.players[game.current].isHuman) {
      const delay = TIMING.aiThinkMin + Math.random() * (TIMING.aiThinkMax - TIMING.aiThinkMin);
      const pid = game.current;
      const t = window.setTimeout(() => {
        setGame((g) => {
          if (g.current !== pid || g.phase !== 'playing') return g;
          const move = chooseMove(g, pid);
          return move.type === 'play' ? playCards(g, pid, move.cards) : passTurn(g, pid);
        });
      }, delay);
      return () => window.clearTimeout(t);
    }
    if (game.phase === 'exchange') {
      const step = game.exchangeSteps[game.exchangeIndex];
      if (step && !game.players[step.taker].isHuman) {
        const t = window.setTimeout(() => {
          setGame((g) => {
            if (g.phase !== 'exchange' || g.exchangeSteps[g.exchangeIndex] !== step) return g;
            const { taken, given } = chooseExchange(g, step);
            return applyExchange(g, taken, given);
          });
        }, 1400);
        return () => window.clearTimeout(t);
      }
    }
  }, [game, paused]);

  // Auswahl zurücksetzen, wenn sich die Hand ändert
  useEffect(() => {
    setSelected((s) => {
      const ids = new Set(me.hand.map((c) => c.id));
      const next = new Set([...s].filter((id) => ids.has(id)));
      return next.size === s.size ? s : next;
    });
  }, [me.hand]);

  // --- Aktionen des Menschen ------------------------------------------------
  const playable = useMemo(() => (myTurn ? playableCardIds(me.hand, top) : null), [myTurn, me.hand, top]);
  const selCards = me.hand.filter((c) => selected.has(c.id));
  const canPlay = myTurn && canBeat(selCards, top);
  const canPass = myTurn && !!top;

  const toggleCard = useCallback(
    (c: Card) => {
      setSelected((prev) => {
        const sel = new Set(prev);
        if (sel.has(c.id)) {
          sel.delete(c.id);
          return sel;
        }
        const selRanks = me.hand.filter((h) => sel.has(h.id)).map((h) => h.rank);
        if (selRanks.length && selRanks[0] !== c.rank) sel.clear();
        // Komfort: Liegt ein Paar/Drilling, direkt passend viele Karten markieren
        if (sel.size === 0 && top && top.cards.length > 1) {
          const same = me.hand.filter((h) => h.rank === c.rank);
          const pick = [c, ...same.filter((h) => h.id !== c.id)].slice(0, top.cards.length);
          pick.forEach((h) => sel.add(h.id));
          return sel;
        }
        sel.add(c.id);
        return sel;
      });
    },
    [me.hand, top],
  );

  const doPlay = () => {
    if (!canPlay) return;
    setGame((g) => playCards(g, ME, selCards));
    setSelected(new Set());
  };
  const doPass = () => {
    if (!canPass) return;
    setGame((g) => passTurn(g, ME));
    setSelected(new Set());
  };
  const restart = () => {
    lastEvent.current = 0;
    setBubbles({});
    setBanners([]);
    setSelected(new Set());
    setSummaryOpen(false);
    setMenuOpen(false);
    setGame(newGame(setup));
  };

  const playHint = (() => {
    if (game.phase !== 'playing') return '';
    if (!myTurn) return game.current >= 0 ? `${game.players[game.current].name} ist am Zug …` : 'Stich wird abgeräumt …';
    if (me.finished) return '';
    if (!top) return 'Du eröffnest – lege beliebige Karten.';
    return `Leg ${COMBO_NAME[top.cards.length]} höher als ${RANK_NAME[top.cards[0].rank]} – oder passe.`;
  })();

  const placeOf = (id: number) => {
    const i = game.finishOrder.indexOf(id);
    return i >= 0 && game.phase === 'playing' ? i + 1 : undefined;
  };
  const exchangeStep = game.phase === 'exchange' ? game.exchangeSteps[game.exchangeIndex] : undefined;
  const banner = banners[0];

  return (
    <div className="app">
      <div className="phone">
        <ParkScene />

        {/* Kopfzeile */}
        <header className="topbar">
          <div className="topbar__round">
            Runde {game.round}
            <small>{game.phase === 'exchange' ? 'Kartentausch' : game.phase === 'roundOver' ? 'vorbei' : 'läuft'}</small>
          </div>
          <div className="topbar__title">Arschloch</div>
          <button className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menü">
            ☰
          </button>
          {menuOpen && (
            <div className="menu" onMouseLeave={() => setMenuOpen(false)}>
              <button onClick={() => { setRulesOpen(true); setMenuOpen(false); }}>📜 Regeln</button>
              <button onClick={restart}>🔁 Neues Spiel</button>
            </div>
          )}
        </header>

        {/* KI-Gegner */}
        {[1, 2, 3].map((id) => (
          <Seat
            key={id}
            player={game.players[id]}
            look={looks[id]}
            pos={SEATS[id]}
            active={game.current === id}
            passed={game.passed[id] && game.pile.length > 0}
            place={placeOf(id)}
            bubble={bubbles[id]}
          />
        ))}

        {/* Tischmitte auf der Bank */}
        <TrickArea
          pile={game.pile}
          current={game.phase === 'playing' ? game.current : -1}
          names={game.players.map((p) => p.name)}
          clearing={game.pendingLeader !== null}
        />

        {/* Banner */}
        {banner && (
          <div key={banner.id} className={`banner banner--${banner.tone}`}>
            <strong>{banner.title}</strong>
            {banner.text && <span>{banner.text}</span>}
          </div>
        )}

        {/* Ich (unten) */}
        <section className={`me ${myTurn ? 'me--active' : ''}`}>
          <div className="me__info">
            <div className="me__avatar-wrap">
              <Avatar look={looks[ME]} size={54} />
              {bubbles[ME] && (
                <div key={bubbles[ME]!.id} className={`bubble bubble--bottom bubble--${bubbles[ME]!.tone ?? 'play'}`}>
                  {bubbles[ME]!.text}
                </div>
              )}
            </div>
            <div className="me__meta">
              <b>{me.name}</b>
              <RoleBadge role={me.role} place={placeOf(ME)} />
              {me.specials.length > 0 && <span className="me__special">📣</span>}
            </div>
            <div className="me__actions">
              <button className="btn btn--pass" disabled={!canPass} onClick={doPass}>
                Passen
              </button>
              <button className="btn btn--primary" disabled={!canPlay} onClick={doPlay}>
                Legen{selCards.length > 1 ? ` (${selCards.length})` : ''}
              </button>
            </div>
          </div>
          <div className="me__hint">{me.finished && game.phase === 'playing' ? 'Du bist fertig – lehn dich zurück 😌' : playHint}</div>
          <Hand cards={me.hand} selected={selected} playable={playable} onToggle={toggleCard} />
        </section>

        {/* Dialoge */}
        {exchangeStep && exchangeStep.taker === ME && (
          <ExchangeDialog
            key={`${game.round}-${game.exchangeIndex}`}
            state={game}
            step={exchangeStep}
            onConfirm={(taken, given) => setGame((g) => applyExchange(g, taken, given))}
          />
        )}
        {exchangeStep && exchangeStep.taker !== ME && <div className="exchange-wait">🔄 {exchangeStep.label}</div>}
        {summaryOpen && (
          <ExchangeSummary records={game.exchangeResults} players={game.players} me={ME} onClose={() => setSummaryOpen(false)} />
        )}
        {game.phase === 'roundOver' && <RoundOverDialog state={game} onNext={() => setGame((g) => startNextRound(g))} />}
        {rulesOpen && <RulesDialog onClose={() => setRulesOpen(false)} />}
      </div>
    </div>
  );
}
