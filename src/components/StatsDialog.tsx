import { useEffect, useState } from 'react';
import { RANK_NAME } from '../game/cards';
import { averagePlace, favoritePlays, favoriteRank, getStats, isCloudSynced, resetStats, subscribeStats } from '../stats';

const PLACE_LABEL = ['👑 King', '🥈 Vize-King', '🥉 Vize-Arsch', '💩 Arschloch'];
const PLACE_CLASS = ['p1', 'p2', 'p3', 'p4'];
const COMBO_LABEL = ['Einzeln', 'Paare', 'Drillinge', 'Vierlinge'];

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function Bar({ label, value, max, text, cls }: { label: string; value: number; max: number; text: string; cls?: string }) {
  return (
    <div className="sbar">
      <span className="sbar__label">{label}</span>
      <span className="sbar__track">
        <span className={`sbar__fill ${cls ?? ''}`} style={{ width: `${max && value ? Math.max(3, (value / max) * 100) : 0}%` }} />
      </span>
      <span className="sbar__val">{text}</span>
    </div>
  );
}

function Tile({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="stile">
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}

export function StatsDialog({ me, onClose }: { me: string; onClose: () => void }) {
  const [s, setS] = useState(getStats());
  const [confirm, setConfirm] = useState(false);
  useEffect(() => subscribeStats(() => setS({ ...getStats() })), []);

  const avg = averagePlace(s);
  const favs = favoritePlays(s);
  const favRank = favoriteRank(s);
  const maxPlace = Math.max(...s.places);
  const maxCombo = Math.max(...s.combos);
  const crowns = Object.entries(s.crowns).sort((a, b) => b[1] - a[1]);
  const maxCrown = crowns[0]?.[1] ?? 0;
  const versus = Object.entries(s.versus);
  const specials = (s.specials.aces3 ?? 0) + (s.specials.aces4 ?? 0) + (s.specials.tens4 ?? 0);
  const decisions = s.movesPlayed + s.passes;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--stats" onClick={(e) => e.stopPropagation()}>
        <h2>Deine Statistik</h2>
        {s.rounds === 0 && s.movesPlayed === 0 ? (
          <p className="stats__empty">Noch keine Daten. Spiel ein paar Runden, dann füllt sich das hier.</p>
        ) : (
          <>
            <div className="stiles">
              <Tile value={s.rounds} label="Runden" />
              <Tile value={avg ? avg.toFixed(1).replace('.', ',') : '–'} label="Ø Platz" />
              <Tile value={`${pct(s.places[0], s.rounds)}%`} label="King-Quote" />
            </div>

            <h3>Platzierungen</h3>
            {s.places.map((n, i) => (
              <Bar key={i} label={PLACE_LABEL[i]} value={n} max={maxPlace} text={`${n}× · ${pct(n, s.rounds)}%`} cls={PLACE_CLASS[i]} />
            ))}
            {s.history.length > 0 && (
              <div className="shist" aria-label="Letzte Platzierungen">
                <span>Verlauf</span>
                {s.history.slice(-20).map((p, i) => (
                  <i key={i} className={`dot ${PLACE_CLASS[p - 1]}`} title={`Platz ${p}`}>
                    {p}
                  </i>
                ))}
              </div>
            )}

            <div className="stiles">
              <Tile value={s.bestKingStreak} label="Längste King-Serie" />
              <Tile value={s.kingStreak} label="Aktuelle King-Serie" />
              <Tile value={s.fromArschToKing} label="Vom Arschloch zum King" />
            </div>

            <h3>Lieblings-Züge</h3>
            {favs.length ? (
              <ol className="sfav">
                {favs.map((f, i) => (
                  <li key={i}>
                    <span className="sfav__medal">{['🥇', '🥈', '🥉'][i]}</span>
                    <span>{f.label}</span>
                    <b>{f.count}×</b>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="stats__empty">Noch nichts gelegt.</p>
            )}
            {COMBO_LABEL.map((l, i) => (
              <Bar key={l} label={l} value={s.combos[i]} max={maxCombo} text={`${s.combos[i]}`} />
            ))}
            {favRank && (
              <p className="stats__note">
                Lieblingskarte: <b>{RANK_NAME[favRank.rank]}</b> ({favRank.count} Karten gelegt)
              </p>
            )}

            <h3>Spielweise</h3>
            <div className="stiles stiles--4">
              <Tile value={s.cardsPlayed} label="Karten gelegt" />
              <Tile value={s.tricksWon} label="Stiche geholt" />
              <Tile value={s.aceTricks} label="Stiche per Ass" />
              <Tile value={`${pct(s.passes, decisions)}%`} label="Pass-Quote" />
            </div>
            <div className="stiles stiles--4">
              <Tile value={s.asks ? `${pct(s.askHits, s.asks)}%` : '–'} label="Treffer beim Fragen" />
              <Tile value={s.asks} label="Fragen gestellt" />
              <Tile value={specials} label="Ansagen" />
              <Tile value={s.finishedWithAce} label="Mit Ass fertig" />
            </div>

            {versus.length > 0 && (
              <>
                <h3>Du gegen die Crew</h3>
                {versus.map(([name, v]) => (
                  <Bar
                    key={name}
                    label={`vs. ${name}`}
                    value={v.ahead}
                    max={v.total}
                    text={`${pct(v.ahead, v.total)}% vorne`}
                    cls={v.ahead * 2 >= v.total ? 'good' : 'bad'}
                  />
                ))}
              </>
            )}

            {crowns.length > 0 && (
              <>
                <h3>Wer war am öftesten King?</h3>
                {crowns.map(([name, n]) => (
                  <Bar key={name} label={name === me ? `${name} (du)` : name} value={n} max={maxCrown} text={`${n}× 👑`} cls="p1" />
                ))}
              </>
            )}
            <p className="stats__foot">Gezählt seit {s.since} · {isCloudSynced() ? 'in deinem Claude-Konto gesichert ☁️' : 'nur auf diesem Gerät gespeichert'}</p>
          </>
        )}

        <div className="stats__actions">
          {s.rounds > 0 || s.movesPlayed > 0 ? (
            <button
              className={`btn btn--danger ${confirm ? 'btn--armed' : ''}`}
              onClick={() => {
                if (confirm) {
                  resetStats();
                  setConfirm(false);
                } else setConfirm(true);
              }}
            >
              {confirm ? 'Wirklich löschen?' : 'Zurücksetzen'}
            </button>
          ) : null}
          <button className="btn btn--primary" onClick={onClose}>
            Fertig
          </button>
        </div>
      </div>
    </div>
  );
}
