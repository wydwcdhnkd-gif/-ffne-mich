import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AVATARS, PLAYERS, TIMING } from './config';
import { Card, COMBO_NAME, RANK_NAME, describePlay } from './game/cards';
import { chooseAsk, chooseGiveBack, chooseMove } from './game/ai';
import {
  GameEvent,
  GameState,
  askForRank,
  clearTrick,
  giveBack,
  newGame,
  passTurn,
  playCards,
  startNextRound,
  topOfPile,
} from './game/engine';
import { canBeat, isCombo, playableCardIds } from './game/rules';
import { Avatar } from './components/Avatar';
import { ExchangeDialog, ExchangeLive, ExchangeSummary, QuickRules, RoundOverDialog, RulesDialog } from './components/Dialogs';
import { Hand } from './components/Hand';
import { BENCH_CENTER, HofScene } from './components/HofScene';
import { Bubble, RoleBadge, Seat, SeatPos } from './components/Seat';
import { Spotlight } from './components/Spotlight';
import { StartScreen } from './components/StartScreen';
import { StatsDialog } from './components/StatsDialog';
import { recordAsk, recordPass, recordPlay, recordRoundEnd, recordSpecial, recordTrickWon } from './stats';
import { TrickArea } from './components/TrickArea';
import { ensureMusic, getMusicVolume, isMusicOn, setMusicOn, setMusicVolume } from './music';
import { getSfxVolume, isMuted, setMuted, setSfxVolume, sfx, unlockAudio, vibrate } from './sound';

const ME = 0;
const SEATS: SeatPos[] = ['bottom', 'left', 'top', 'right'];
const looks = PLAYERS.map((p) => AVATARS[p.avatar] ?? Object.values(AVATARS)[0]);
const names = PLAYERS.map((p) => p.name);
const setup = PLAYERS.map((p) => ({ name: p.name, isHuman: p.isHuman }));
const AI_ASK_DELAY = 1100;

type Banner = Extract<GameEvent, { kind: 'banner' }>;

const avatarSelector = (id: number) => (id === ME ? '.me__avatar-wrap svg' : `.seat--${SEATS[id]} .seat__avatar`);

export default function App() {
  const [screen, setScreen] = useState<'home' | 'game'>('home');
  const [gameNo, setGameNo] = useState(0);
  const [game, setGame] = useState<GameState>(() => newGame(setup));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bubbles, setBubbles] = useState<Record<number, Bubble | undefined>>({});
  const [banners, setBanners] = useState<Banner[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [musicOn, setMusicState] = useState(isMusicOn());
  const [musicVol, setMusicVol] = useState(Math.round(getMusicVolume() * 100));
  const [sfxVol, setSfxVol] = useState(Math.round(getSfxVolume() * 100));
  const lastEvent = useRef(0);
  const prevPhase = useRef(game.phase);
  const phoneRef = useRef<HTMLDivElement>(null);

  const me = game.players[ME];
  const top = topOfPile(game);
  const myTurn = game.phase === 'playing' && game.current === ME;
  const paused = screen !== 'game' || rulesOpen || summaryOpen || statsOpen || quickOpen;
  const exchangeStep = game.phase === 'exchange' ? game.exchangeSteps[game.exchangeIndex] : undefined;

  // --- Events → Sprechblasen, Banner, Sounds -------------------------------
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
        if (game.phase !== 'exchange') {
          if (e.tone === 'pass') sfx('pass');
          else if (e.tone === 'win' || e.tone === 'done') sfx('win');
          else sfx('card');
        }
      } else {
        setBanners((q) => [...q, e]);
        if (e.tone === 'special') sfx('special');
      }
    }
  }, [game.events, game.phase]);

  // Ja/Nein-Sound beim blinden Fragen
  const asksLen = game.exchangeAsks.length;
  useEffect(() => {
    if (!asksLen) return;
    const last = game.exchangeAsks[asksLen - 1];
    sfx(last.hit ? 'yes' : 'no');
    if (exchangeStep?.taker === ME) recordAsk(last.hit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asksLen]);

  // --- Statistik: Stiche, Ansagen ------------------------------------------
  const trickDone = game.phase === 'playing' && game.pendingLeader !== null;
  useEffect(() => {
    if (!trickDone || game.lastPlayer !== ME) return;
    const t = topOfPile(game);
    recordTrickWon(!!t && t.cards[0].rank === 'A');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trickDone]);
  const seenSpecials = useRef<string>('');
  useEffect(() => {
    const key = `${game.round}:${me.specials.join(',')}`;
    if (key === seenSpecials.current) return;
    const prev = seenSpecials.current.startsWith(`${game.round}:`) ? seenSpecials.current.split(':')[1].split(',') : [];
    seenSpecials.current = key;
    for (const k of me.specials) if (!prev.includes(k)) recordSpecial(k);
  }, [game.round, me.specials]);

  // Du bist dran → kurzer Ton + Vibration
  useEffect(() => {
    if (myTurn) {
      sfx('turn');
      vibrate(30);
    }
  }, [myTurn]);

  // Banner-Warteschlange abarbeiten
  useEffect(() => {
    if (!banners.length) return;
    const t = window.setTimeout(() => setBanners((q) => q.slice(1)), TIMING.bannerDuration);
    return () => window.clearTimeout(t);
  }, [banners]);

  // Phasenwechsel: Tausch fertig → Zusammenfassung; Runde vorbei → Fanfare
  useEffect(() => {
    if (prevPhase.current === 'exchange' && game.phase === 'playing') {
      if (game.exchangeResults.some((r) => r.giver === ME || r.taker === ME)) setSummaryOpen(true);
    }
    if (prevPhase.current !== 'roundOver' && game.phase === 'roundOver') {
      sfx(game.finishOrder[0] === ME ? 'fanfare' : 'win');
      recordRoundEnd(game.finishOrder, game.players.map((p) => p.name), ME, game.players[ME].prevRole);
    }
    if (prevPhase.current === 'roundOver' && game.phase === 'exchange') sfx('deal');
    prevPhase.current = game.phase;
  }, [game.phase, game.exchangeResults, game.finishOrder]);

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
    if (exchangeStep && !game.players[exchangeStep.taker].isHuman) {
      const t = window.setTimeout(() => {
        setGame((g) => {
          if (g.phase !== 'exchange' || g.exchangeSteps[g.exchangeIndex] !== exchangeStep) return g;
          if (g.exchangeTaken.length < exchangeStep.count) {
            const r = chooseAsk(g);
            return r ? askForRank(g, r) : g;
          }
          return giveBack(g, chooseGiveBack(g));
        });
      }, game.exchangeAsks.length === 0 ? 1600 : AI_ASK_DELAY);
      return () => window.clearTimeout(t);
    }
  }, [game, paused, exchangeStep]);

  // Auswahl bereinigen, wenn sich die Hand ändert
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
      sfx('tap');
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
          [c, ...same.filter((h) => h.id !== c.id)].slice(0, top.cards.length).forEach((h) => sel.add(h.id));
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
    recordPlay(selCards, selCards.length === me.hand.length);
    setGame((g) => playCards(g, ME, selCards));
    setSelected(new Set());
  };
  const doPass = () => {
    if (!canPass) return;
    recordPass();
    setGame((g) => passTurn(g, ME));
    setSelected(new Set());
  };
  const startGame = () => {
    unlockAudio();
    ensureMusic();
    lastEvent.current = 0;
    setBubbles({});
    setBanners([]);
    setSelected(new Set());
    setSummaryOpen(false);
    setMenuOpen(false);
    setGame(newGame(setup));
    setGameNo((n) => n + 1);
    setScreen('game');
    window.setTimeout(() => sfx('deal'), 150);
  };
  const toggleSound = () => {
    unlockAudio();
    setMuted(!muted);
    setMutedState(!muted);
  };
  const toggleMusic = () => {
    setMusicOn(!musicOn);
    setMusicState(!musicOn);
  };

  const playHint = (() => {
    if (game.phase !== 'playing') return '';
    if (!myTurn) return game.current >= 0 ? `${game.players[game.current].name} ist dran …` : 'Stich wird abgeräumt …';
    if (me.finished) return '';
    if (!top) return 'Du eröffnest: leg, was du willst.';
    return `${COMBO_NAME[top.cards.length]} höher als ${RANK_NAME[top.cards[0].rank]} – oder passen.`;
  })();

  const placeOf = (id: number) => {
    const i = game.finishOrder.indexOf(id);
    return i >= 0 && game.phase === 'playing' ? i + 1 : undefined;
  };
  const banner = banners[0];
  const spotTarget =
    screen !== 'game'
      ? null
      : game.phase === 'playing' && game.current >= 0
        ? avatarSelector(game.current)
        : exchangeStep
          ? avatarSelector(exchangeStep.taker)
          : null;
  const iAmKing = game.phase === 'roundOver' && game.finishOrder[0] === ME;

  return (
    <div className="app">
      <div className="phone" ref={phoneRef}>
        <HofScene />

        {screen === 'home' ? (
          <StartScreen
            names={names}
            looks={looks}
            musicOn={musicOn}
            onPlay={startGame}
            onRules={() => setRulesOpen(true)}
            onStats={() => setStatsOpen(true)}
            onToggleMusic={toggleMusic}
          />
        ) : (
          <>
            <Spotlight phoneRef={phoneRef} targetSelector={spotTarget} centerYPct={BENCH_CENTER.yPct} />

            {/* Kopfzeile */}
            <header className="topbar">
              <div className="pill">
                <span className="pill__label">Runde</span>
                <b>{game.round}</b>
              </div>
              <div className="topbar__logo">Arschloch</div>
              <div className="topbar__btns">
                <button className="icon-btn icon-btn--info" onClick={() => { setQuickOpen(true); setMenuOpen(false); }} aria-label="Hausregeln">
                  i
                </button>
                <button className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menü" aria-expanded={menuOpen}>
                  ☰
                </button>
              </div>
              {menuOpen && (
                <>
                  <div className="menu-scrim" onClick={() => setMenuOpen(false)} />
                  <div className="menu">
                    <button onClick={toggleMusic}>
                      <span>Musik</span>
                      <i className={`switch ${musicOn ? 'switch--on' : ''}`} />
                    </button>
                    <VolumeSlider
                      label="Musiklautstärke"
                      value={musicVol}
                      disabled={!musicOn}
                      onChange={(v) => {
                        setMusicVol(v);
                        setMusicVolume(v / 100);
                      }}
                    />
                    <button onClick={toggleSound}>
                      <span>Soundeffekte</span>
                      <i className={`switch ${!muted ? 'switch--on' : ''}`} />
                    </button>
                    <VolumeSlider
                      label="Effektlautstärke"
                      value={sfxVol}
                      disabled={muted}
                      onChange={(v) => {
                        setSfxVol(v);
                        setSfxVolume(v / 100);
                      }}
                      onCommit={() => sfx('card')}
                    />
                    <hr />
                    <button onClick={() => { setStatsOpen(true); setMenuOpen(false); }}>Statistik</button>
                    <button onClick={() => { setRulesOpen(true); setMenuOpen(false); }}>Regeln</button>
                    <button onClick={startGame}>Neues Spiel</button>
                    <button onClick={() => { setMenuOpen(false); setScreen('home'); }}>Hauptmenü</button>
                  </div>
                </>
              )}
            </header>

            {/* KI-Gegner */}
            {[1, 2, 3].map((id) => (
              <Seat
                key={id}
                player={game.players[id]}
                look={looks[id]}
                pos={SEATS[id]}
                active={game.current === id || exchangeStep?.taker === id}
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
                  {(me.role || placeOf(ME) !== undefined) && <RoleBadge role={me.role} place={placeOf(ME)} />}
                  {me.specials.length > 0 && <span className="me__special">📣</span>}
                </div>
                <div className="me__actions">
                  <button className="btn btn--pass" disabled={!canPass} onClick={doPass}>
                    Passen
                  </button>
                  <button className="btn btn--primary" disabled={!canPlay} onClick={doPlay}>
                    Legen{selCards.length > 1 ? ` ×${selCards.length}` : ''}
                  </button>
                </div>
              </div>
              <div className="me__hint">
                {me.finished && game.phase === 'playing' ? (
                  'Du bist fertig. Lehn dich zurück.'
                ) : selCards.length > 0 ? (
                  <span className={`sel-chip ${canPlay ? 'sel-chip--ok' : ''}`} key={selCards.length}>
                    {selCards.length} {selCards.length === 1 ? 'Karte' : 'Karten'} gewählt{isCombo(selCards) ? ` · ${describePlay(selCards)}` : ' · nicht gleicher Wert'}
                    {myTurn && !canPlay && isCombo(selCards) ? ' – reicht nicht' : ''}
                  </span>
                ) : (
                  playHint
                )}
              </div>
              <Hand key={`${gameNo}-${game.round}`} cards={me.hand} selected={selected} playable={playable} onToggle={toggleCard} />
            </section>

            {/* Tausch */}
            {exchangeStep && exchangeStep.taker === ME && (
              <ExchangeDialog
                key={`${game.round}-${game.exchangeIndex}`}
                state={game}
                step={exchangeStep}
                looks={looks}
                onAsk={(r) => setGame((g) => askForRank(g, r))}
                onGive={(given) => setGame((g) => giveBack(g, given))}
              />
            )}
            {exchangeStep && exchangeStep.taker !== ME && <ExchangeLive state={game} step={exchangeStep} me={ME} />}

            {summaryOpen && (
              <ExchangeSummary records={game.exchangeResults} players={game.players} me={ME} onClose={() => setSummaryOpen(false)} />
            )}
            {iAmKing && <Confetti />}
            {game.phase === 'roundOver' && <RoundOverDialog state={game} looks={looks} onNext={() => setGame((g) => startNextRound(g))} />}
          </>
        )}
        {rulesOpen && <RulesDialog onClose={() => setRulesOpen(false)} />}
        {quickOpen && (
          <QuickRules
            onClose={() => setQuickOpen(false)}
            onMore={() => {
              setQuickOpen(false);
              setRulesOpen(true);
            }}
          />
        )}
        {statsOpen && <StatsDialog me={names[ME]} onClose={() => setStatsOpen(false)} />}
      </div>
    </div>
  );
}

function VolumeSlider({
  label,
  value,
  disabled,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (v: number) => void;
  onCommit?: () => void;
}) {
  return (
    <label className={`vol ${disabled ? 'vol--off' : ''}`}>
      <span className="vol__icon" aria-hidden>
        {value === 0 ? '🔈' : value < 50 ? '🔉' : '🔊'}
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        disabled={disabled}
        aria-label={label}
        style={{ '--fill': `${value}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
      <span className="vol__num">{value}</span>
    </label>
  );
}

const CONFETTI_COLORS = ['#f4c430', '#e76f51', '#2a9d8f', '#8ecae6', '#f4a3b5', '#fff'];
function Confetti() {
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 48 }).map((_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${(i % 12) * 0.13}s`,
            animationDuration: `${2.4 + (i % 5) * 0.35}s`,
          }}
        />
      ))}
    </div>
  );
}
