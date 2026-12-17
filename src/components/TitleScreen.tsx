import { useEffect, useState } from "react";
import { RANK_COLOR, RANK_LABEL, villageById } from "@/lib/game/constants";
import { deleteCharacter, fmtTime, importCharacter, listCharacters, loadRanking, type CharSummary, type RankingRow } from "@/lib/client";
import { Crest, Kbd } from "./ui";
import { ElementIcon, Icon } from "./icons";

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

  async function onImport(file: File | undefined) {
    if (!file) return;
    try {
      await importCharacter(await file.text());
      setChars(await listCharacters());
      setErr("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Falha ao importar o backup.");
    }
  }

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
          <span className="logo-kanji"><ElementIcon el="fogo" size={20} /> Vontade do Fogo <ElementIcon el="fogo" size={20} /></span>
          <h1>
            <small>NEW WORLD</small>
            NIN<span>JA</span>
          </h1>
          <p>Narutibia · RPG ninja no navegador</p>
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
              <Icon name="gate" size={22} /> Novo shinobi
            </button>
            <div className="btn-row">
              <label className="btn btn-ghost import-btn">
                ⬆ Importar backup
                <input type="file" accept=".json,application/json" hidden onChange={(e) => { void onImport(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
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
            <div><Kbd>1</Kbd>–<Kbd>4</Kbd> básicas · <Kbd>5</Kbd>–<Kbd>0</Kbd>, <Kbd>R</Kbd>/<Kbd>F</Kbd> combo</div>
            <div><Kbd>E</Kbd> — falar com NPC · <Kbd>H</Kbd> — caça automática</div>
            <div><Kbd>I</Kbd> mochila · <Kbd>T</Kbd> árvore shuriken · <Kbd>C</Kbd> personagem · <Kbd>B</Kbd> viagem</div>
            <div><Kbd>Shift</Kbd> — Shunshin · <Kbd>V</Kbd> dojutsu · <Kbd>U</Kbd> guarda-roupa · <Kbd>N</Kbd> mapa · <Kbd>J</Kbd> diário · <Kbd>O</Kbd> configurações</div>
            <div><Kbd>M</Kbd> som · <Kbd>+</Kbd>/<Kbd>-</Kbd> zoom · seu progresso é salvo automaticamente · no celular use o joystick</div>
          </div>
        )}
      </section>

      <footer className="title-foot">New World Ninja · pixel art procedural · mundo gerado · progresso salvo no navegador</footer>
    </main>
  );
}
