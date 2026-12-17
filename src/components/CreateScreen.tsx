import { useEffect, useMemo, useRef, useState } from "react";
import {
  DOJUTSUS,
  DOJUTSU_LIST,
  ELEMENTS,
  ELEMENT_COLOR,
  ELEMENT_JUTSU,
  ELEMENT_LABEL,
  HAIR_COLORS,
  HAIR_STYLES,
  RANKS,
  RANK_LABEL,
  type Rank,
  SKIN_TONES,
  VILLAGES,
  lineageKind,
  startElements,
  type DojutsuId,
  type Element,
  type Look,
} from "@/lib/game/constants";
import type { Sheet } from "@/lib/game/art";
import { classicPlayer, loadClassic } from "@/lib/game/classicPlayer";
import { animationFrame, bakePlayerAnimationClip, type PlayerAnimation } from "@/lib/game/playerAnimations";
import { createCharacter } from "@/lib/client";
import { newSave, type SaveData } from "@/lib/game/engine";
import { Crest, ElementGlyph } from "./ui";
import { DojutsuIcon, ElementIcon, Icon } from "./icons";

const STEPS = ["Aparência", "Linhagem", "Elementos"];

function PlayerPreviewCanvas({
  sheet,
  action,
  dir,
  restartToken,
}: {
  sheet: Sheet | null;
  action: PlayerAnimation;
  dir: number;
  restartToken: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sheet) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const clip = bakePlayerAnimationClip(sheet, action);
    const startedAt = performance.now();
    let request = 0;
    let lastFrame = -1;
    context.imageSmoothingEnabled = false;

    const draw = (now: number) => {
      const frame = animationFrame(clip, now - startedAt);
      if (frame !== lastFrame) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(
          clip.sheet.canvas,
          frame * clip.sheet.cell,
          dir * clip.sheet.cell,
          clip.sheet.cell,
          clip.sheet.cell,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        lastFrame = frame;
      }
      if (clip.loop || frame < clip.frames - 1) request = requestAnimationFrame(draw);
    };

    request = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(request);
  }, [sheet, action, dir, restartToken]);

  return <canvas ref={canvasRef} width={224} height={224} className="pixel" aria-label={`Prévia animada: ${action}`} />;
}

export default function CreateScreen({ onBack, onCreated }: { onBack: () => void; onCreated: (id: string, save: SaveData) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [look, setLook] = useState<Look>({ village: "konoha", hair: "espetado", sprite: "classic", hairColor: "#111318", eyeColor: "#2b1d12", skin: SKIN_TONES[1] });
  const [dojutsu, setDojutsu] = useState<DojutsuId>("nenhum");
  const [picks, setPicks] = useState<Element[]>(["fogo", "raio"]);
  const [dir, setDir] = useState(0);
  const [previewRank, setPreviewRank] = useState<Rank>("aluno");
  const [previewAction, setPreviewAction] = useState<PlayerAnimation>("idle");
  const [previewRestart, setPreviewRestart] = useState(0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [kitOn, setKitOn] = useState(false);

  const dj = DOJUTSUS[dojutsu];
  const ocular = lineageKind(dj) === "dojutsu";
  const finalLook: Look = useMemo(
    () => ({ ...look, eyeColor: dj.eye || "#2b1d12" }),
    [look, dj.eye],
  );
  const sheet = useMemo(() => kitOn ? classicPlayer(finalLook, previewRank, dojutsu) : null, [finalLook, kitOn, dojutsu, previewRank]);
  const village = VILLAGES.find((v) => v.id === look.village)!;

  useEffect(() => {
    let active = true;
    void loadClassic().then(() => {
      if (active) setKitOn(true);
    }).catch(() => {
      if (active) setErr("Falha ao carregar o personagem. Reabra a criação para tentar novamente.");
    });
    return () => {
      active = false;
    };
  }, []);
  const nameOk = /^[A-Za-zÀ-ÿ]+( [A-Za-zÀ-ÿ]+)*$/.test(name.trim()) && name.trim().length >= 3 && name.trim().length <= 20;
  const picksOk = picks.length === dj.free;
  const chosen = startElements(dojutsu, picks);
  const previewElement = chosen[0] ?? "fogo";
  const previewActions: { id: PlayerAnimation; label: string }[] = [
    { id: "idle", label: "Parado" },
    { id: "walk", label: "Andar" },
    { id: "run", label: "Correr" },
    { id: "attack", label: "Ataque" },
    { id: `skill${ELEMENTS.indexOf(previewElement) + 1}` as PlayerAnimation, label: `Jutsu: ${ELEMENT_LABEL[previewElement]}` },
    { id: "dash", label: "Shunshin" },
  ];
  const selectedPreview = previewActions.find((action) => action.id === previewAction) ?? previewActions[0];

  function pickDojutsu(id: DojutsuId) {
    const d = DOJUTSUS[id];
    setDojutsu(id);
    setPicks((cur) => cur.filter((x) => !d.forced.includes(x)).slice(0, d.free));
  }
  function toggleEl(e: Element) {
    if (dj.forced.includes(e) || dj.free === 0) return;
    setPicks((cur) => {
      if (cur.includes(e)) return cur.filter((x) => x !== e);
      if (cur.length >= dj.free) return [...cur.slice(1), e].slice(-dj.free);
      return [...cur, e];
    });
  }

  function selectPreviewAction(animation: PlayerAnimation) {
    setPreviewAction(animation);
    setPreviewRestart((token) => token + 1);
  }

  function next() {
    setErr("");
    if (step === 0 && !nameOk) return setErr("O nome precisa ter de 3 a 20 letras (só letras e espaços).");
    if (step === 1 && !ocular) return setErr("Escolha uma técnica ocular.");
    setPreviewRank("aluno");
    setStep(Math.min(2, step + 1));
  }

  async function submit() {
    setErr("");
    if (!nameOk) return setErr("O nome precisa ter de 3 a 20 letras (só letras e espaços).");
    if (!ocular || !sheet) return;
    if (!picksOk) return setErr(dj.free === 1 ? "Escolha 1 elemento além do da sua linhagem." : "Escolha exatamente 2 elementos.");
    setBusy(true);
    try {
      const save = newSave(name.trim(), finalLook, chosen, dojutsu);
      const id = await createCharacter(save);
      onCreated(id, save);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao criar o shinobi.");
      setBusy(false);
    }
  }

  return (
    <main className="create-root">
      <div className="title-bg dim" />
      <div className="title-shade" />
      <section className="wiz">
        <header className="wiz-head">
          <button className="btn btn-ghost" onClick={onBack}>← Voltar</button>
          <h2>Novo shinobi</h2>
          <ol className="wiz-steps">
            {STEPS.map((l, i) => (
              <li key={l} className={i === step ? "cur" : i < step ? "past" : ""}>
                <button onClick={() => i <= step && setStep(i)} disabled={i > step}>
                  <b>{i + 1}</b>
                  <span>{l}</span>
                </button>
              </li>
            ))}
          </ol>
        </header>

        <div className="wiz-body">
          <aside className="wiz-preview" style={{ ["--accent" as string]: dj.id === "nenhum" ? village.accent : dj.color }}>
            <div className="preview-stage">
              <PlayerPreviewCanvas sheet={sheet} action={selectedPreview.id} dir={dir} restartToken={previewRestart} />
              <div className="preview-shadow" />
            </div>
            <section className="preview-actions" aria-label="Prévia das animações do personagem">
              <div className="preview-actions-head">
                <span>Movimentos</span>
                <small>21 clipes de personagem</small>
              </div>
              <div className="preview-action-buttons" role="group" aria-label="Escolha uma animação">
                {previewActions.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    className={selectedPreview.id === action.id ? "on" : ""}
                    aria-pressed={selectedPreview.id === action.id}
                    title={`Reproduzir ${action.label.toLowerCase()}`}
                    onClick={() => selectPreviewAction(action.id)}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
              <div className="preview-action-current" aria-live="polite">
                <i />
                <span>Prévia: <b>{selectedPreview.label}</b></span>
              </div>
            </section>
            <div className="preview-dirs">
              {["↓", "←", "→", "↑"].map((a, i) => (
                <button key={i} className={dir === i ? "on" : ""} onClick={() => setDir(i)}>{a}</button>
              ))}
            </div>
            <strong className="pv-name">{name.trim() || "Seu nome"}</strong>
            <div className="pv-chips">
              <span className="chip-info"><Crest village={look.village} size={18} /> {village.country.replace("Vila da ", "").replace("Vila do ", "")}</span>
              <span className="chip-info"><DojutsuIcon id={dojutsu} stage={dojutsu === "sharingan" ? 2 : 0} size={18} /> {ocular ? dj.name : "Técnica a escolher"}</span>
              {chosen.slice(0, dj.forced.length + picks.length).map((e) => (
                <span key={e} className="chip-info" style={{ borderColor: ELEMENT_COLOR[e] }}><ElementIcon el={e} size={16} /> {ELEMENT_LABEL[e]}</span>
              ))}
            </div>
          </aside>

          <div className="wiz-step">
            {step === 0 && (
              <div className="wiz-pane">
                <label className="field">
                  <span>Nome do shinobi</span>
                  <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && next()} placeholder="Ex.: Kaito Uzumaki" spellCheck={false} autoFocus />
                </label>
                <div className="field">
                  <span>Vila</span>
                  <div className="village-row">
                    {VILLAGES.map((v) => (
                      <button key={v.id} className={`village-btn${look.village === v.id ? " on" : ""}`} onClick={() => setLook({ ...look, village: v.id })} title={v.desc}>
                        <Crest village={v.id} size={34} />
                        <small>{v.country.replace("Vila da ", "").replace("Vila do ", "")}</small>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <span>Cabelo</span>
                  <div className="chip-row">
                    {HAIR_STYLES.map((h) => (
                      <button key={h.id} className={`chip${look.hair === h.id ? " on" : ""}`} onClick={() => setLook({ ...look, hair: h.id })}>{h.label}</button>
                    ))}
                  </div>
                  <div className="swatches">
                    {HAIR_COLORS.map((c) => (
                      <button key={c} className={look.hairColor === c ? "on" : ""} style={{ background: c }} onClick={() => setLook({ ...look, hairColor: c })} aria-label={c} />
                    ))}
                  </div>
                </div>
                <div className="field">
                  <span>Prévia dos uniformes</span>
                  <div className="chip-row" style={{ flexWrap: "wrap" }}>
                    {RANKS.map((rank) => (
                      <button key={rank} aria-pressed={previewRank === rank} className={`chip${previewRank === rank ? " on" : ""}`} onClick={() => setPreviewRank(rank)}>{RANK_LABEL[rank]}</button>
                    ))}
                  </div>
                  <p className="hint">Você começa na Academia. A cada 3 sagas, recebe o próximo uniforme.</p>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="wiz-pane">
                <div className="field">
                  <span>Técnica ocular obrigatória</span>
                  <p className="hint">Escolha uma técnica para definir sua linhagem e continuar.</p>
                  <div className="dojutsu-grid">
                    {DOJUTSU_LIST.filter((d) => lineageKind(d) === "dojutsu").map((d) => (
                      <button key={d.id} aria-pressed={dojutsu === d.id} className={`dojutsu-btn${dojutsu === d.id ? " on" : ""}`} onClick={() => pickDojutsu(d.id)} style={{ ["--c" as string]: d.color }}>
                        <DojutsuIcon id={d.id} stage={d.id === "sharingan" ? 2 : 0} size={40} active={dojutsu === d.id} />
                        <b>{d.name}</b>
                        <small>{d.clan}</small>
                      </button>
                    ))}
                  </div>
                </div>
                {ocular && <div className="dojutsu-info" style={{ ["--c" as string]: dj.color }}>
                  <p className="tag">{dj.tagline}</p>
                  <ul>
                    {dj.perks.map((pk) => (
                      <li key={pk}>{pk}</li>
                    ))}
                  </ul>
                  <section className="lineage-progression">
                    <b>Evolução ocular até Jonin</b>
                    <ol>{dj.stages.map((stage) => <li key={stage}>{stage}</li>)}</ol>
                    <small>O dojutsu evolui em Genin, Chunin e Jonin. Kage mantém o estágio máximo.</small>
                  </section>
                  <p className="active-skill"><b>Tecla V — {dj.active.name}</b></p>
                </div>}
              </div>
            )}

            {step === 2 && (
              <div className="wiz-pane">
                <div className="field">
                  <span>
                    {dj.free === 0 ? "Seus elementos" : dj.free === 1 ? "Escolha mais 1 elemento" : "Escolha 2 elementos"}
                    <em> ({dj.forced.length + picks.length}/2)</em>
                  </span>
                  <div className="element-row">
                    {ELEMENTS.map((e) => {
                      const forced = dj.forced.includes(e);
                      const on = forced || picks.includes(e);
                      return (
                        <button key={e} className={`element-btn${on ? " on" : ""}${forced ? " forced" : ""}`} onClick={() => toggleEl(e)} style={{ ["--c" as string]: ELEMENT_COLOR[e] }}>
                          <ElementGlyph el={e} size={40} dim={!on} />
                          <b>{ELEMENT_LABEL[e]}</b>
                          {forced && <small className="lock">{dj.name}</small>}
                        </button>
                      );
                    })}
                  </div>
                  <p className="hint">
                    {picksOk
                      ? `${ELEMENT_JUTSU[chosen[0]].name} + ${ELEMENT_JUTSU[chosen[1]].name}. Dominando os dois, você libera a fusão deles.`
                      : "Os elementos definem seus jutsus iniciais e as fusões que você libera primeiro."}
                  </p>
                </div>
              </div>
            )}

            {err && <p className="err">{err}</p>}
            <footer className="wiz-foot">
              {step > 0 ? <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>◂ Voltar</button> : <span />}
              {step < 2 ? (
                <button className="btn btn-fire" disabled={!sheet || (step === 1 && !ocular)} onClick={next}>Próximo ▸</button>
              ) : (
                <button className="btn btn-big wiz-go" disabled={busy || !picksOk || !ocular || !sheet} onClick={submit}>
                  {busy ? "Gravando…" : <><Icon name="leaf" size={22} /> Entrar em Konoha</>}
                </button>
              )}
            </footer>
          </div>
        </div>
      </section>
    </main>
  );
}
