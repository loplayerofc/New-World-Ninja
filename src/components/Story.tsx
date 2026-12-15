import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MONSTERS, STORY_CHAPTERS, TUNE, chapterFor, missionAt, NPCS, SAGA_NAMES, type StoryChapter } from "@/lib/game/constants";
import type { GameEngine } from "@/lib/game/engine";
import { Icon } from "./icons";
import { PanelFrame } from "./ui";

// ----------------------------------------------------------------------------- cartão de história
export interface StoryData {
  title: string;
  subtitle: string;
  paragraphs: string[];
  tip?: string;
  onClose?: () => void;
}

export function StoryModal({ data, onClose }: { data: StoryData; onClose: () => void }) {
  const [i, setI] = useState(0);
  const n = data.paragraphs.length;
  const last = i >= n - 1;
  const stateRef = useRef({ i, last });
  stateRef.current = { i, last };

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Enter" || e.key === " " || e.key.toLowerCase() === "e") {
        e.preventDefault();
        e.stopPropagation();
        if (stateRef.current.last) onClose();
        else setI((v) => v + 1);
      }
    }
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);

  return (
    <div className="story-overlay" role="dialog" aria-label={data.title}>
      <div className="story-card">
        <div className="story-head">
          <Icon name="book" size={18} />
          <span>{data.subtitle}</span>
        </div>
        <h2>{data.title}</h2>
        <div className="story-body">
          {data.paragraphs.slice(0, i + 1).map((p, k) => (
            <p key={k} className={k === i ? "new" : ""}>
              {p}
            </p>
          ))}
        </div>
        {last && data.tip && <p className="story-tip">{data.tip}</p>}
        <div className="story-foot">
          <span className="story-dots">
            {data.paragraphs.map((_, k) => (
              <i key={k} className={k <= i ? "on" : ""} />
            ))}
          </span>
          <button className="btn btn-fire" onClick={() => (last ? onClose() : setI(i + 1))}>
            {last ? "Continuar" : "Próximo ▸"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function chapterToStory(ch: StoryChapter, idx: number): StoryData {
  return { title: ch.title, subtitle: `${ch.speaker} • Capítulo ${idx + 1}`, paragraphs: ch.paragraphs, tip: ch.tip };
}

// ----------------------------------------------------------------------------- diário
export function JournalPanel({
  eng,
  onClose,
  onTutorial,
  onPrologue,
  onChapter,
}: {
  eng: GameEngine;
  onClose: () => void;
  onTutorial: () => void;
  onPrologue: () => void;
  onChapter: (i: number) => void;
}) {
  const s = eng.save;
  const seen = new Set(s.story ?? []);
  const total = Math.max(STORY_CHAPTERS.length, (s.story ?? []).reduce((a, b) => Math.max(a, b + 1), 0));
  const m = missionAt(s.run);
  const npc = NPCS.find((x) => x.id === m.npc);
  const objective =
    m.type === "kill"
      ? `Derrote ${m.need}: ${m.monsters?.map((x) => MONSTERS[x].plural.toLowerCase()).join(" ou ")} (${s.run.count}/${m.need})`
      : `Fale com ${npc?.name ?? "um NPC"} na praça (tecla E).`;
  return (
    <PanelFrame title="Diário Ninja" onClose={onClose} width={620}>
      <div className="journal">
        <div className="journal-now">
          <small>Objetivo atual — {SAGA_NAMES[s.run.sagaIndex % SAGA_NAMES.length]}, etapa {m.number}/{TUNE.MISSIONS_PER_SAGA}</small>
          <b>{objective}</b>
        </div>
        <h4>História</h4>
        <ul className="chapter-list">
          {Array.from({ length: total }, (_, i) => {
            const ch = chapterFor(i);
            const open = seen.has(i);
            return (
              <li key={i} className={open ? "open" : "locked"}>
                <button disabled={!open} onClick={() => onChapter(i)}>
                  <Icon name={open ? "book" : "leaf"} size={18} />
                  <span>
                    <b>{open ? ch.title : `Capítulo ${i + 1} — ???`}</b>
                    <small>{open ? `Narrado por ${ch.speaker}` : `Conclua a Saga ${i + 1} para revelar.`}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="btn-row">
          <button className="btn" onClick={onPrologue}>Rever prólogo</button>
          <button className="btn" onClick={onTutorial}>Rever tutorial</button>
        </div>
      </div>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- tutorial guiado
interface Base {
  moved: number;
  talks: number;
  travels: number;
  casts: number;
  kills: number;
}
interface Step {
  title: string;
  body: ReactNode;
  kind: "info" | "action";
  hl: string | null;
  goal?: string;
  check?: (e: GameEngine, b: Base) => boolean;
  progress?: (e: GameEngine, b: Base) => string;
}

export const TUTORIAL_HL: (string | null)[] = [null, null, null, "quest", "menu", "bar", "bar", "menu", "menu", null];

let stepBase: { eng: GameEngine; step: number; base: Base } | null = null;

function baseFor(eng: GameEngine, step: number): Base {
  if (!stepBase || stepBase.eng !== eng || stepBase.step !== step) {
    stepBase = { eng, step, base: { moved: eng.moved, talks: eng.talks, travels: eng.travels, casts: eng.casts, kills: eng.save.kills } };
  }
  return stepBase.base;
}

function buildSteps(eng: GameEngine, touch: boolean): Step[] {
  const dj = eng.dj;
  const name = eng.save.name;
  return [
    {
      title: `Bem-vindo, ${name}!`,
      kind: "info",
      hl: null,
      body: (
        <>
          <p>Você é um aprendiz de Konoha. Este guia rápido mostra <b>como jogar</b>, <b>os sistemas do jogo</b> e <b>como evoluir</b>. Leva menos de 2 minutos — e dá para pular quando quiser.</p>
          <p className="muted">O progresso é salvo sozinho neste navegador.</p>
        </>
      ),
    },
    {
      title: "1. Mova-se",
      kind: "action",
      hl: null,
      body: <p>{touch ? "Use o joystick à esquerda ou toque no chão para andar." : <>Use <b>W A S D</b> / setas, ou clique no chão para ir até lá.</>}</p>,
      goal: "Ande alguns passos",
      check: (e, b) => e.moved - b.moved >= 6,
      progress: (e, b) => `${Math.min(6, e.moved - b.moved)}/6 passos`,
    },
    {
      title: "2. Fale com um NPC",
      kind: "action",
      hl: null,
      body: (
        <p>
          Os NPCs da praça dão missões. O <b className="yellow">!</b> amarelo marca quem você precisa visitar; o <b style={{ color: "#7be0ff" }}>¥</b> azul é a loja do Teuchi (poções e comida). Chegue perto e aperte <b>E</b>{touch ? " (botão de fala)" : ""}.
        </p>
      ),
      goal: "Converse com qualquer NPC",
      check: (e, b) => e.talks > b.talks,
    },
    {
      title: "3. Missões, sagas e ranks",
      kind: "info",
      hl: "quest",
      body: (
        <ul>
          <li>O <b>pergaminho</b> à esquerda mostra a missão atual.</li>
          <li><b>5 missões = 1 saga</b> (a última é falar com um NPC). <b>3 sagas = 1 rank</b>: Aluno → Genin → Chunin → Jounin.</li>
          <li>Cada saga concluída revela um <b>capítulo da história</b> (reveja no Diário, <b>J</b>).</li>
        </ul>
      ),
    },
    {
      title: "4. Vá caçar",
      kind: "action",
      hl: "menu",
      body: <p>Abra a <b>Viagem rápida</b> (tecla <b>B</b> ou o ícone do portal) e escolha <b>Arredores de Konoha</b>: lá há ratos e lobos, ideais para começar.</p>,
      goal: "Use a viagem rápida",
      check: (e, b) => e.travels > b.travels,
    },
    {
      title: "5. Combate",
      kind: "action",
      hl: "bar",
      body: (
        <p>
          {touch ? "Toque num inimigo" : <>Clique num inimigo (ou <b>Tab</b>)</>} para mirar: o <b>kunai</b> é lançado sozinho. Use os jutsus <b>2</b> e <b>3</b> (gastam chakra), <b>6</b> Kawarimi, <b>7</b> poção e <b>8</b> seu dojutsu. Se ficar difícil, aperte <b>H</b> para a caça automática.
        </p>
      ),
      goal: "Derrote um inimigo",
      check: (e, b) => e.save.kills > b.kills,
    },
    {
      title: `6. Seu poder: ${dj.name}`,
      kind: "info",
      hl: "bar",
      body: (
        <ul>
          <li><b>Chakra</b> (barra azul) paga os jutsus e regenera com o tempo. <b>Vida</b> (vermelha) regenera fora de combate.</li>
          <li>Slot <b>8</b>: <b>{dj.active.name}</b> — {dj.active.desc}</li>
          <li><b>Shunshin</b> (Shift/Q): avanço rápido com esquiva. Inimigos <b>★ Elite</b> dão loot raro.</li>
        </ul>
      ),
    },
    {
      title: "7. Como evoluir",
      kind: "info",
      hl: "menu",
      body: (
        <ul>
          <li><b>XP e nível</b>: cada abate dá XP e aumenta vida, chakra e ataque. Abates em sequência dão <b>combo</b> (até +50% de XP).</li>
          <li><b>Pontos shuriken</b> (missões e ranks) → <b>Árvore Shuriken (T)</b>: eleve elementos até <b>Mestre</b>.</li>
          <li><b>Kekkei Genkai</b>: 2 elementos em Mestre liberam uma fusão. <b>Kekkei Tōta</b>: 3 elementos, rank Chunin+.</li>
          <li><b>Equipamentos</b> (mochila, <b>I</b>): arma, armadura e acessório vêm de loot. Venda o que sobrar ao Teuchi.</li>
          <li>Ao subir de <b>rank</b>, seu dojutsu evolui.</li>
        </ul>
      ),
    },
    {
      title: "8. Outros sistemas",
      kind: "info",
      hl: "menu",
      body: (
        <ul>
          <li><b>N</b> mapa-múndi · <b>J</b> diário (história e tutorial) · <b>C</b> ficha do shinobi · <b>O</b> configurações e backup.</li>
          <li><b>B</b> viagem rápida (não funciona em combate). <b>H</b> caça automática. <b>M</b> som.</li>
          <li>As regiões mudam o clima: chuva, neve, areia e névoa — e o perigo cresce longe da vila.</li>
        </ul>
      ),
    },
    {
      title: "Tudo pronto!",
      kind: "info",
      hl: null,
      body: <p>Seu primeiro objetivo: concluir a <b>Saga da Vila</b>. Boa sorte, {name}!</p>,
    },
  ];
}

export function Tutorial({ eng, step, touch, onStep, onFinish }: { eng: GameEngine; step: number; touch: boolean; onStep: (n: number) => void; onFinish: () => void }) {
  const steps = useMemo(() => buildSteps(eng, touch), [eng, touch]);
  const st = steps[Math.min(step, steps.length - 1)];
  const last = step >= steps.length - 1;
  const base = useRef<Base>({ moved: 0, talks: 0, travels: 0, casts: 0, kills: 0 });
  const [done, setDone] = useState(false);
  const [, force] = useState(0);

  useEffect(() => {
    base.current = baseFor(eng, step);
    setDone(false);
  }, [step, eng]);

  useEffect(() => {
    const t = setInterval(() => {
      force((n) => n + 1);
      if (st.kind === "action" && st.check && !done && st.check(eng, base.current)) {
        setDone(true);
        setTimeout(() => onStep(step + 1), 1100);
      }
    }, 250);
    return () => clearInterval(t);
  }, [st, done, eng, step, onStep]);

  return (
    <div className="tutorial" role="dialog" aria-label="Tutorial">
      <div className="tut-top">
        <span className="tut-count">Tutorial {Math.min(step + 1, steps.length)}/{steps.length}</span>
        <button className="tut-skip" onClick={onFinish}>Pular tutorial ✕</button>
      </div>
      <h3>{st.title}</h3>
      <div className="tut-body">{st.body}</div>
      {st.kind === "action" && (
        <div className={`tut-goal${done ? " done" : ""}`}>
          <span>{done ? "✓" : "◎"}</span>
          <b>{st.goal}</b>
          {!done && st.progress && <small>{st.progress(eng, base.current)}</small>}
        </div>
      )}
      <div className="tut-foot">
        <span className="tut-dots">
          {steps.map((_, k) => (
            <i key={k} className={k < step ? "past" : k === step ? "cur" : ""} />
          ))}
        </span>
        <span className="tut-btns">
          {st.kind === "action" && !done && <button className="btn btn-ghost" onClick={() => onStep(step + 1)}>Pular passo</button>}
          {step > 0 && <button className="btn btn-ghost" onClick={() => onStep(step - 1)}>◂</button>}
          {(st.kind === "info" || done) && (
            <button className="btn btn-fire" onClick={() => (last ? onFinish() : onStep(step + 1))}>
              {last ? "Começar!" : "Próximo ▸"}
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

