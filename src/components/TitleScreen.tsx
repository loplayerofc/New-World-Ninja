"use client";
import { useEffect, useState } from "react";
import { RANK_COLOR, RANK_LABEL, villageById } from "@/lib/game/constants";
import { deleteCharacter, fmtTime, listCharacters, loadRanking, type CharSummary, type RankingRow } from "@/lib/client";
import { Crest, Kbd } from "./ui";

export default function TitleScreen({ onPlay, onCreate }: { onPlay: (c: CharSummary) => void; onCreate: () => void }) {
  const [chars, setChars] = useState<CharSummary[] | null>(null);
  const [ranking, setRanking] = useState<RankingRow[] | null>(null);
  const [tab, setTab] = useState<"play" | "rank" | "help">("play");
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    listCharacters()
      .then((c) => alive && setChars(c))
      .catch(() => alive && (setChars([]), setErr("Não foi possível carregar seus shinobis.")));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (tab !== "rank") return;
    let alive = true;
    loadRanking()
      .then((r) => alive && setRanking(r))
      .catch(() => alive && setRanking([]));
    return () => {
      alive = false;
    };
  }, [tab]);

  async function remove(c: CharSummary) {
    if (!window.confirm(`Apagar ${c.name} para sempre?`)) return;
    await deleteCharacter(c.id);
    setChars((prev) => (prev ?? []).filter((x) => x.id !== c.id));
  }

  return (
    <main className="title-root">
      <div className="title-bg" />
      <div className="title-shade" />
      <div className="title-leaves" aria-hidden>
        {Array.from({ length: 16 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 1.3) % 9}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />
        ))}
      </div>

      <section className="title-card">
        <div className="logo">
          <span className="logo-kanji">火の意志</span>
          <h1>
            NARU<span>TIBIA</span>
          </h1>
          <p>Vontade do Fogo · versão web</p>
        </div>

        <nav className="title-tabs">
          <button className={tab === "play" ? "on" : ""} onClick={() => setTab("play")}>Jogar</button>
          <button className={tab === "rank" ? "on" : ""} onClick={() => setTab("rank")}>Hall dos Shinobis</button>
          <button className={tab === "help" ? "on" : ""} onClick={() => setTab("help")}>Como jogar</button>
        </nav>

        {tab === "play" && (
          <div className="title-pane">
            {chars === null && <p className="muted">Procurando seus shinobis…</p>}
            {err && <p className="err">{err}</p>}
            {chars && chars.length > 0 && (
              <ul className="char-list">
                {chars.map((c) => (
                  <li key={c.id} className="char-card">
                    <Crest village={villageById(c.village).id} size={40} />
                    <div className="char-info">
                      <strong>{c.name}</strong>
                      <span style={{ color: RANK_COLOR[c.rank] }}>{RANK_LABEL[c.rank]}</span>
                      <small>
                        Nv {c.level} · {villageById(c.village).country} · {fmtTime(c.data.playSeconds ?? 0)}
                      </small>
                    </div>
                    <button className="btn btn-fire" onClick={() => onPlay(c)}>Entrar</button>
                    <button className="btn btn-ghost" onClick={() => remove(c)} title="Apagar">✕</button>
                  </li>
                ))}
              </ul>
            )}
            {chars && chars.length === 0 && !err && <p className="muted">Nenhum shinobi ainda. Crie o seu e entre em Konoha.</p>}
            <button className="btn btn-big" onClick={onCreate}>
              <span className="kj">門</span> Novo shinobi
            </button>
          </div>
        )}

        {tab === "rank" && (
          <div className="title-pane">
            {ranking === null && <p className="muted">Consultando o pergaminho…</p>}
            {ranking && ranking.length === 0 && <p className="muted">Ainda ninguém no Hall. Seja o primeiro!</p>}
            {ranking && ranking.length > 0 && (
              <table className="rank-table">
                <thead>
                  <tr><th>#</th><th>Shinobi</th><th>Rank</th><th>Nv</th><th>Sagas</th><th>Abates</th></tr>
                </thead>
                <tbody>
                  {ranking.map((r, i) => (
                    <tr key={r.id}>
                      <td>{i + 1}</td>
                      <td><Crest village={villageById(r.village).id} size={18} /> {r.name}</td>
                      <td style={{ color: RANK_COLOR[r.rank] }}>{RANK_LABEL[r.rank]}</td>
                      <td>{r.level}</td>
                      <td>{r.sagas}</td>
                      <td>{r.kills}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "help" && (
          <div className="title-pane help-grid">
            <div><Kbd>W</Kbd><Kbd>A</Kbd><Kbd>S</Kbd><Kbd>D</Kbd> ou setas — andar</div>
            <div>Clique no chão — andar até lá · clique num inimigo — mirar</div>
            <div><Kbd>Tab</Kbd> / <Kbd>Espaço</Kbd> — escolher alvo · ataque automático com kunai</div>
            <div><Kbd>1</Kbd>–<Kbd>7</Kbd> — jutsus (<Kbd>F1</Kbd>/<Kbd>F2</Kbd> fusões)</div>
            <div><Kbd>E</Kbd> — falar com NPC · <Kbd>H</Kbd> — caça automática</div>
            <div><Kbd>I</Kbd> mochila · <Kbd>T</Kbd> árvore shuriken · <Kbd>C</Kbd> personagem · <Kbd>B</Kbd> viagem</div>
            <div><Kbd>M</Kbd> som · <Kbd>+</Kbd>/<Kbd>-</Kbd> zoom · seu progresso é salvo automaticamente</div>
          </div>
        )}
      </section>

      <footer className="title-foot">Narutibia Web · alpha jogável · pixel art procedural · mapa real de Konoha</footer>
    </main>
  );
}
