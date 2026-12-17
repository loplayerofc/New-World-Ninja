import Wardrobe from "./Wardrobe";
import { BASIC_SLOTS, COMBO_SLOTS, comboSkill, slotKey, HOTKEYS } from "@/lib/game/combo";
import { loadClassic } from "@/lib/game/classicPlayer";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ELEMENT_COLOR,
  ELEMENT_LABEL,
  DOJUTSU_NPC_LINES,
  STORY_PROLOGUE,
  STORY_PROLOGUE_DOJUTSU,
  STORY_PROLOGUE_END,
  chapterFor,
  MONSTERS,
  NPCS,
  RANK_COLOR,
  RANK_LABEL,
  SAGA_NAMES,
  TUNE,
  fusionById,
  pointsFree,
  villageById,
  xpToNext,
  type DropTable,
  type NpcDef,
} from "@/lib/game/constants";
import { GameEngine, type GameEvent, type LogKind, type SaveData } from "@/lib/game/engine";
import { World } from "@/lib/game/world";
import { createAtlas, drawPortrait } from "@/lib/game/art";
import { kitReady, loadKit } from "@/lib/game/kit";
import { SpriteBank } from "@/lib/game/sprites";
import { Renderer, nightness } from "@/lib/game/renderer";
import { gameAudio } from "@/lib/game/audio";
import { saveCharacter } from "@/lib/client";
import dropTable from "@/data/drop-table.json";
import { Bar, Crest, ElementGlyph, FusionGlyph, KawarimiIcon, KunaiIcon, PotionIcon } from "./ui";
import { BotPanel, SettingsPanel, TouchControls, WorldMapPanel } from "./Extras";
import { DojutsuIcon, ElementIcon, Icon } from "./icons";
import { JournalPanel, StoryModal, TUTORIAL_HL, Tutorial, chapterToStory, type StoryData } from "./Story";
import { CharacterPanel, DialogBox, HelpPanel, InventoryPanel, ShopPanel, TravelPanel } from "./Panels";
import { TreePanel } from "./SkillTree";

type PanelId = "inv" | "tree" | "char" | "shop" | "travel" | "help" | "map" | "settings" | "journal" | "bot" | "wardrobe" | null;
interface LogLine { id: number; text: string; kind: LogKind }
interface Toast { id: number; title: string; sub?: string; kind: string }

const ZOOMS = [1.5, 2, 2.5, 3];

export default function GameScreen({ charId, save, onExit }: { charId: string; save: SaveData; onExit: () => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const portraitRef = useRef<HTMLCanvasElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const engRef = useRef<GameEngine | null>(null);
  const rendRef = useRef<Renderer | null>(null);
  const spritesRef = useRef<SpriteBank | null>(null);
  const panelRef = useRef<PanelId>(null);
  const dialogRef = useRef<NpcDef | null>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errMsg, setErrMsg] = useState("");
  const [, setTick] = useState(0);
  const [panel, setPanelState] = useState<PanelId>(null);
  const [dialog, setDialogState] = useState<NpcDef | null>(null);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [muted, setMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [story, setStory] = useState<StoryData | null>(null);
  const [tutStep, setTutStep] = useState<number | null>(null);
  const modalRef = useRef(false);
  const [touch, setTouch] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches);
  const [saveState, setSaveState] = useState<"ok" | "saving" | "err">("ok");
  const idRef = useRef(1);

  const setPanel = useCallback((p: PanelId) => {
    panelRef.current = p;
    setPanelState(p);
  }, []);
  const setDialog = useCallback((d: NpcDef | null) => {
    dialogRef.current = d;
    setDialogState(d);
  }, []);

  const showStory = useCallback((d: StoryData) => {
    modalRef.current = true;
    setStory(d);
  }, []);
  const openPrologue = useCallback(
    (first: boolean) => {
      const e = engRef.current;
      if (!e) return;
      showStory({
        title: "Prólogo — O Novo Mundo Ninja",
        subtitle: `${e.dj.name} • ${e.save.name}`,
        paragraphs: [...STORY_PROLOGUE, STORY_PROLOGUE_DOJUTSU[e.save.dojutsu ?? "nenhum"], STORY_PROLOGUE_END],
        onClose: () => {
          if (!first) return;
          e.save.prologueSeen = true;
          if (!e.save.tutorialDone) setTutStep(0);
        },
      });
    },
    [showStory],
  );
  const closeStory = () => {
    const d = story;
    modalRef.current = false;
    setStory(null);
    d?.onClose?.();
  };
  const doSave = useCallback(
    async (keepalive = false) => {
      const eng = engRef.current;
      if (!eng) return;
      setSaveState("saving");
      const ok = await saveCharacter(charId, eng.serialize(), keepalive);
      setSaveState(ok ? "ok" : "err");
    },
    [charId],
  );
  const finishTutorial = useCallback(() => {
    const e = engRef.current;
    if (e) e.save.tutorialDone = true;
    setTutStep(null);
    void doSave();
  }, [doSave]);
  const stepTutorial = useCallback(
    (n: number) => {
      if (n >= TUTORIAL_HL.length) finishTutorial();
      else setTutStep(Math.max(0, n));
    },
    [finishTutorial],
  );

  // ------------------------------------------------------------------ boot do jogo
  useEffect(() => {
    let raf = 0;
    let stop = false;
    let unsub: (() => void) | null = null;
    let miniAt = 0;
    const timers: ReturnType<typeof setInterval>[] = [];

    (async () => {
      try {
        // dá um respiro ao navegador para pintar a tela de carregamento antes de gerar o mundo
        await new Promise((r) => setTimeout(r, 30));
        const [world] = await Promise.all([World.load(), loadKit(), loadClassic()]);
        const drops = dropTable as unknown as DropTable;
        if (stop) return;
        const atlas = createAtlas();
        const sprites = new SpriteBank();
        const eng = new GameEngine(world, drops, structuredClone(save));
        const canvas = canvasRef.current!;
        const rend = new Renderer(canvas, eng, atlas, sprites);
        const wrap = wrapRef.current!;
        rend.resize(wrap.clientWidth, wrap.clientHeight);
        rend.setZoom(wrap.clientWidth > 1900 ? 2.5 : wrap.clientWidth < 900 ? 1.5 : 2);
        engRef.current = eng;
        (window as unknown as { __nto?: GameEngine }).__nto = eng;
        rendRef.current = rend;
        spritesRef.current = sprites;
        gameAudio.init();

        unsub = eng.on((e: GameEvent) => {
          if (e.t === "log") {
            setLogs((l) => [...l.slice(-59), { id: idRef.current++, text: e.text, kind: e.kind }]);
          } else if (e.t === "toast") {
            const id = idRef.current++;
            setToasts((t) => [...t.slice(-2), { id, title: e.title, sub: e.sub, kind: e.kind }]);
            setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
            if (e.kind === "rank" || e.kind === "level" || e.kind === "saga") void doSaveLater();
          } else if (e.t === "sfx") gameAudio.sfx(e.name);
          else if (e.t === "story") {
            setPanel(null);
            showStory(chapterToStory(chapterFor(e.chapter), e.chapter));
          }
        });
        const doSaveLater = async () => {
          setSaveState("saving");
          const ok = await saveCharacter(charId, eng.serialize());
          setSaveState(ok ? "ok" : "err");
        };

        eng.log(`Bem-vindo a Konoha, ${eng.save.name}! Fale com os NPCs marcados com ! e caminhe até as zonas de caça (B).`, "system");
        setStatus("ready");

        let last = performance.now();
        const frame = (t: number) => {
          if (stop) return;
          const dt = t - last;
          last = t;
          eng.update(dt);
          if (eng.talkRequested) {
            const id = eng.talkRequested;
            eng.talkRequested = null;
            const def = NPCS.find((n) => n.id === id);
            if (def && !dialogRef.current) {
              setPanel(null);
              const extra = DOJUTSU_NPC_LINES[eng.save.dojutsu ?? "nenhum"]?.[def.id];
              setDialog(extra ? { ...def, lines: [...def.lines, extra] } : def);
              gameAudio.sfx("click");
            }
          }
          rend.render(t);
          if (t - miniAt > 110 && miniRef.current) {
            miniAt = t;
            rend.drawMinimap(miniRef.current, 36, t);
          }
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);

        timers.push(setInterval(() => setTick((n) => n + 1), 110));
        timers.push(setInterval(() => void doSaveLater(), 20000));
        timers.push(setInterval(() => gameAudio.setNight(nightness(eng.dayPhase)), 4000));
      } catch (e) {
        console.error(e);
        setErrMsg(e instanceof Error ? e.message : "erro desconhecido");
        setStatus("error");
      }
    })();

    const onResize = () => {
      const wrap = wrapRef.current;
      if (wrap && rendRef.current) rendRef.current.resize(wrap.clientWidth, wrap.clientHeight);
    };
    const ro = new ResizeObserver(onResize);
    if (wrapRef.current) ro.observe(wrapRef.current);
    const onHide = () => {
      if (document.visibilityState === "hidden") void doSave(true);
    };
    const onUnload = () => void doSave(true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onUnload);

    return () => {
      stop = true;
      cancelAnimationFrame(raf);
      unsub?.();
      timers.forEach(clearInterval);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onUnload);
      void doSave(true);
      gameAudio.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // prólogo + tutorial na primeira entrada
  useEffect(() => {
    if (status !== "ready") return;
    const e = engRef.current;
    if (!e) return;
    if (e.save.prologueSeen === undefined && (e.save.kills > 0 || e.save.tree.etapas > 0)) {
      e.save.prologueSeen = true; // shinobi antigo: não repete a introdução
      e.save.tutorialDone = true;
    }
    if (!e.save.prologueSeen) openPrologue(true);
    else if (!e.save.tutorialDone) setTutStep(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // ------------------------------------------------------------------ teclado
  useEffect(() => {
    const down: string[] = [];
    const sync = () => {
      const eng = engRef.current;
      if (!eng) return;
      const last = down[down.length - 1];
      let dx = 0;
      let dy = 0;
      if (last === "a" || last === "arrowleft") dx = -1;
      else if (last === "d" || last === "arrowright") dx = 1;
      else if (last === "w" || last === "arrowup") dy = -1;
      else if (last === "s" || last === "arrowdown") dy = 1;
      eng.setHeld(dx, dy);
    };
    const MOVE = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"];
    const toggle = (p: PanelId) => setPanel(panelRef.current === p ? null : p);
    const zoom = (d: number) => {
      const r = rendRef.current;
      if (!r) return;
      const i = ZOOMS.reduce((best, z, k) => (Math.abs(z - r.zoom) < Math.abs(ZOOMS[best] - r.zoom) ? k : best), 0);
      r.setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + d))]);
    };
    const onKey = (e: KeyboardEvent) => {
      const eng = engRef.current;
      if (!eng || dialogRef.current || modalRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
      gameAudio.init();
      const k = e.key.toLowerCase();
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (panelRef.current) {
        if(k==="escape"){e.preventDefault();setPanel(null);}
        return;
      }
      if (MOVE.includes(k)) {
        e.preventDefault();
        if (!down.includes(k)) down.push(k);
        sync();
        return;
      }
      if (e.repeat && k !== " ") return;
      if (HOTKEYS[k] !== undefined && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault(); eng.castSlot(HOTKEYS[k]); return;
      }
      switch (k) {
        case "f1": e.preventDefault(); eng.castSlot(3); break;
        case "f2": e.preventDefault(); eng.castSlot(4); break;
        case "tab": e.preventDefault(); eng.cycleTarget(); break;
        case " ": e.preventDefault(); if (!eng.target) eng.cycleTarget(); else eng.castSlot(8); break;
        case "e": eng.interact(); break;
        case "h": eng.toggleAuto(); break;
        case "v": eng.castSlot(7); break;
        case "shift": case "q": e.preventDefault(); eng.dash(); break;
        case "n": toggle("map"); break;
        case "j": toggle("journal"); break;
        case "k": toggle("bot"); break;
        case "o": toggle("settings"); break;
        case "u": toggle("wardrobe"); break;
        case "i": toggle("inv"); break;
        case "t": toggle("tree"); break;
        case "c": toggle("char"); break;
        case "b": toggle("travel"); break;
        case "?": case "/": toggle("help"); break;
        case "m": { const m = !gameAudio.muted; gameAudio.setMuted(m); setMuted(m); break; }
        case "+": case "=": zoom(1); break;
        case "-": case "_": zoom(-1); break;
        case "escape": if (panelRef.current) setPanel(null); else eng.target = null; break;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const i = down.indexOf(k);
      if (i >= 0) {
        down.splice(i, 1);
        sync();
      }
    };
    const onBlur = () => {
      down.length = 0;
      sync();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [setPanel]);

  // retrato do HUD
  const eng = engRef.current;
  const rank = eng?.save.rank;
  useEffect(() => {
    const draw = () => {
      const e = engRef.current;
      const sp = spritesRef.current;
      if (e && sp && portraitRef.current) drawPortrait(portraitRef.current, sp.player(e.save.look, e.save.rank, e.save.dojutsu ?? "nenhum"), 4);
    };
    draw();
    if (!kitReady()) void loadKit().then((ok) => ok && draw());
  }, [status, rank, eng?.save.look.hair, eng?.save.look.hairColor, eng?.save.look.accessory]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  const onCanvasDown = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const e = engRef.current;
    const r = rendRef.current;
    if (!e || !r || ev.button !== 0) return;
    gameAudio.init();
    const rect = ev.currentTarget.getBoundingClientRect();
    const t = r.screenToTile(ev.clientX - rect.left, ev.clientY - rect.top);
    e.clickTile(t.x, t.y);
  };
  const onWheel = (ev: React.WheelEvent) => {
    const r = rendRef.current;
    if (!r) return;
    const i = ZOOMS.reduce((best, z, k) => (Math.abs(z - r.zoom) < Math.abs(ZOOMS[best] - r.zoom) ? k : best), 0);
    r.setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + (ev.deltaY < 0 ? 1 : -1)))]);
  };

  const closeDialog = () => {
    const d = dialogRef.current;
    const e = engRef.current;
    setDialog(null);
    if (d && e) {
      e.finishTalk(d.id);
      if (d.shop) setPanel("shop");
    }
  };

  if (status === "error") {
    return (
      <div className="loading-root">
        <p className="err">Falha ao carregar o mundo: {errMsg}</p>
        <button className="btn" onClick={onExit}>Voltar</button>
      </div>
    );
  }

  const s = eng?.save;
  const village = s ? villageById(s.look.village) : null;
  const mission = eng?.mission;
  const phaseNight = eng ? nightness(eng.dayPhase) : 0;
  const clock = eng?.clock;

  const slotView = (i: number) => {
    if (!eng || !s) return null;
    let icon: React.ReactNode = null;
    let name = "";
    let cost = 0;
    let locked = false;
    const key = slotKey(i);
    let color = "#8a93a6";
    let active = false;
    const skill=comboSkill(i,s.hotbar);
    if (i===0||i===8||i===9) {
      icon=i===0?<KunaiIcon size={28}/>:<Icon name="shuriken" size={28}/>;
      name=i===0?"Kunai · corpo a corpo":i===8?"Throw Shuriken · distância":"Shuriken em leque · área";
      cost=eng.slotCost(i);
    } else if(skill){
      const f=(i===3||i===4)?fusionById(s.tree.equipped.ativa[i-3]):undefined;
      name=f?f.name+": "+f.jutsu:skill.name+" · "+skill.desc+" · "+skill.cd/1000+"s";
      icon=f?<FusionGlyph f={f} size={30}/>:<ElementGlyph el={skill.el} size={30}/>;
      cost=eng.slotCost(i);color=f?.color2??ELEMENT_COLOR[skill.el];
    } else if (i === 5) { icon = <KawarimiIcon size={28} />; name = "Kawarimi no Jutsu"; cost = 10; color = "#d8a870"; }
    else if (i === 7) {
      const d = eng.dj;
      icon = <DojutsuIcon id={d.id} stage={eng.djStage} size={30} active={eng.djActive} />;
      name = `${d.stages[eng.djStage]} — ${d.active.name}`;
      cost = d.active.cost;
      color = d.color;
      active = eng.djActive;
    } else {
      const n = s.inventory.reduce((a, it) => (it && eng.itemInfo(it.itemId)?.group === "consumivel" ? a + it.count : a), 0);
      icon = <PotionIcon size={28} />;
      name = `Poção rápida (${n})`;
      locked = n === 0;
      color = "#e0364a";
    }
    const individual = eng.cdRemaining(i);
    const shared = i === 6 ? 0 : Math.max(0, eng.gcdUntil - eng.now);
    const rem = Math.max(individual, shared);
    const frac = rem > 0 ? Math.min(1, rem / (individual >= shared ? eng.cdMax[i] : 650)) : 0;
    const noChakra = cost > 0 && s.chakra < cost;
    return (
      <button
        key={i}
        aria-label={name}
        className={`slot${locked ? " locked" : ""}${noChakra ? " nochakra" : ""}${active ? " active" : ""}${rem > 0 ? " oncd" : ""}`}
        style={{ ["--slot-c" as string]: color }}
        onClick={() => eng.castSlot(i)}
        title={`${name}${cost ? ` — ${cost} chakra` : ""}`}
      >
        <span className="slot-icon">{icon}</span>
        <span className="slot-key">{key}</span>
        <span className="skill-title">{name.split(" · ")[0]}</span>
        {cost > 0 && <span className="slot-cost">{cost}</span>}
        {frac > 0 && <span className="slot-cd" style={{ height: "100%", background: `conic-gradient(rgba(4,6,12,0.78) ${frac * 360}deg, transparent 0)` }} />}
        {rem > 0 && <span className="slot-cd-t">{(rem / 1000).toFixed(rem > 9950 ? 0 : 1)}</span>}
        {active && <span className="slot-dur">{Math.ceil(eng.djRemaining / 1000)}s</span>}
      </button>
    );
  };

  return (
    <div className={`game-root${touch ? " touch" : ""}`} ref={wrapRef} onWheel={onWheel} data-tut={tutStep !== null ? TUTORIAL_HL[tutStep] ?? undefined : undefined}>
      <canvas ref={canvasRef} className="game-canvas" onPointerDown={onCanvasDown} onContextMenu={(e) => e.preventDefault()} />

      {status === "loading" && (
        <div className="loading-root cover">
          <div className="loading-leaf"><ElementIcon el="fogo" size={72} /></div>
          <p>Montando Konoha…</p>
        </div>
      )}

      {status === "ready" && eng && s && village && mission && (
        <>
          {/* ------------------------------------------------ jogador */}
          <div className="hud hud-player">
            <div className="portrait" style={{ borderColor: RANK_COLOR[s.rank], color: RANK_COLOR[s.rank] }}>
              <canvas ref={portraitRef} width={104} height={96} className="pixel" />
              <span className="lvl">{s.level}</span>
            </div>
            <div className="hud-player-info">
              <div className="name-line">
                <Crest village={s.look.village} size={20} />
                {s.dojutsu && s.dojutsu !== "nenhum" && <DojutsuIcon id={s.dojutsu} stage={eng.djStage} size={20} active={eng.djActive} />}
                <b>{s.name}</b>
                <em style={{ color: RANK_COLOR[s.rank] }}>{RANK_LABEL[s.rank]}</em>
              </div>
              <Bar kind="hp" value={s.hp} max={eng.stats.hpMax} />
              <Bar kind="ck" value={s.chakra} max={eng.stats.chakraMax} />
              <Bar kind="xp" value={s.xp} max={xpToNext(s.level)} label={`XP ${Math.floor((s.xp / xpToNext(s.level)) * 100)}%`} />
            </div>
            <div className="ryo">¥ {s.ryo.toLocaleString("pt-BR")}</div>
          </div>

          {eng.djActive && (
            <div className="hud hud-dj" style={{ ["--c" as string]: eng.dj.color }}>
              <DojutsuIcon id={eng.dj.id} stage={eng.djStage} size={26} active />
              <b>{eng.dj.stages[eng.djStage]}</b>
              <span>{Math.ceil(eng.djRemaining / 1000)}s</span>
            </div>
          )}

          {/* ------------------------------------------------ alvo */}
          {eng.target && !eng.target.dying && (
            <div className="hud hud-target">
              <b className={eng.target.elite ? "elite-name" : ""}>{eng.target.elite ? "★ " : ""}{eng.target.def.name}</b>
              <Bar kind="boss" value={eng.target.hp} max={eng.target.hpMax} />
            </div>
          )}

          {/* ------------------------------------------------ minimapa */}
          <div className="hud hud-mini">
            <div className="mini-frame" onClick={() => setPanel(panel === "map" ? null : "map")} title="Abrir mapa (N)" style={{ cursor: "pointer" }}>
              <canvas ref={miniRef} width={168} height={168} className="pixel" />
              <span className="mini-n">N</span>
            </div>
            <div className="mini-info">
              <span>{eng.zone || eng.world.zoneAt(eng.p.x, eng.p.y)}</span>
              <span className="coords">{eng.p.x}, {eng.p.y}</span>
              <span className="clock">{phaseNight > 0.45 ? "☾" : "☀"} {String(clock!.h).padStart(2, "0")}:{String(clock!.m).padStart(2, "0")}</span>
            </div>
          </div>

          {/* ------------------------------------------------ missão */}
          <div className="hud hud-quest">
            <div className="quest-head">
              <b>{SAGA_NAMES[s.run.sagaIndex % SAGA_NAMES.length]}</b>
              <small>Saga {mission.saga}</small>
            </div>
            <div className="quest-pips">
              {Array.from({ length: TUNE.MISSIONS_PER_SAGA }, (_, i) => (
                <i key={i} className={i < s.run.missionIndex ? "done" : i === s.run.missionIndex ? "cur" : ""} />
              ))}
            </div>
            {mission.type === "kill" ? (
              <>
                <p>Derrote <b>{mission.need}</b>: {mission.monsters?.map((m) => MONSTERS[m].plural).join(" ou ")}</p>
                <Bar kind="xp" value={mission.progress} max={mission.need} label={`${mission.progress} / ${mission.need}`} />
              </>
            ) : (
              <p>Fale com <b>{NPCS.find((n) => n.id === mission.npc)?.name}</b> (tecla <kbd className="kbd">E</kbd>) — procure o <b className="yellow">!</b></p>
            )}
            {mission.type === "kill" && (() => {
              const z = eng.zoneForMonsters(mission.monsters ?? []);
              return z ? (
                <p className="quest-zone">
                  <Icon name="gate" size={13} /> <b>{z.label}</b>
                  {z.lv && <small> Nv {z.lv[0]}-{z.lv[1]}</small>}
                  <button className="btn-mini" onClick={() => eng.travel(z.id)} title="Viajar para a zona desta missão">Ir</button>
                </p>
              ) : null;
            })()}
            <small className="quest-foot">Etapa {mission.number}/{TUNE.MISSIONS_PER_SAGA} · {pointsFree(s.tree)} pontos shuriken</small>
          </div>

          {/* ------------------------------------------------ log */}
          <div className="hud hud-log">
            <div className="log-lines" ref={logRef}>
              {logs.map((l) => (
                <p key={l.id} className={`log-${l.kind}`}>{l.text}</p>
              ))}
            </div>
          </div>

          {/* ------------------------------------------------ barra de skills */}
          <div className="hud hud-bar">
            <div className="combat-hud"><div><div className="skill-group-title">Técnicas básicas</div><div className="slots basic-slots">{BASIC_SLOTS.map(slotView)}</div></div><div><div className="skill-group-title">Combo elemental <strong>{eng.now<eng.comboUntil?eng.comboCount:0}/8</strong></div><progress className="combo-timer" aria-label="Tempo restante do combo" max={4500} value={Math.max(0,eng.comboUntil-eng.now)}/><div className="slots combo-slots">{COMBO_SLOTS.map(slotView)}</div></div><div><div className="skill-group-title">Suporte</div><div className="slots utility-slots">{[6,7].map(slotView)}</div></div></div>
            <div className="bar-row">
              <button className={`btn-mini${eng.autoHunt ? " on" : ""}`} onClick={() => eng.toggleAuto()}>
                <b>H</b> Caça automática {eng.autoHunt ? "ligada" : ""}
              </button>
              <button className={`btn-mini${eng.dashRemaining > 0 ? " cd" : ""}`} onClick={() => eng.dash()} title="Shunshin: avanço relâmpago (12 chakra)">
                <b>⇧</b> Shunshin{eng.dashRemaining > 0 ? ` ${(eng.dashRemaining / 1000).toFixed(1)}s` : ""}
              </button>
              <button className="btn-mini" onClick={() => setPanel(panel === "bot" ? null : "bot")} title="Configurar o bot de caça"><b>K</b> Bot</button>
              <button className="btn-mini" onClick={() => eng.cycleTarget()}><b>Tab</b> Alvo</button>
              <button className="btn-mini" onClick={() => eng.interact()}><b>E</b> Falar</button>
            </div>
          </div>

          {/* ------------------------------------------------ menu */}
          <div className={`hud hud-menu${menuOpen ? " open" : ""}`} onClick={() => setMenuOpen(false)}>
            <button className="menu-btn menu-toggle" onClick={(e) => { e.stopPropagation(); setMenuOpen((o) => !o); }} title="Menu"><Icon name="menu" size={24} /></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "wardrobe" ? null : "wardrobe")} title="Guarda-roupa (U)"><Icon name="ninja" size={22}/><small>U</small></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "inv" ? null : "inv")} title="Mochila (I)"><Icon name="bag" size={22} /><small>I</small></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "tree" ? null : "tree")} title="Árvore Shuriken (T)">
              <Icon name="shuriken" size={22} /><small>T</small>
              {pointsFree(s.tree) > 0 && <span className="badge">{pointsFree(s.tree)}</span>}
            </button>
            <button className="menu-btn" onClick={() => setPanel(panel === "char" ? null : "char")} title="Shinobi (C)"><Icon name="ninja" size={22} /><small>C</small></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "travel" ? null : "travel")} title="Viagem rápida (B)"><Icon name="gate" size={22} /><small>B</small></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "map" ? null : "map")} title="Mapa (N)"><Icon name="map" size={22} /><small>N</small></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "journal" ? null : "journal")} title="Diário (J)"><Icon name="book" size={22} /><small>J</small></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "bot" ? null : "bot")} title="Bot de caça (K)"><Icon name="auto" size={22} /><small>K</small></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "settings" ? null : "settings")} title="Configurações (O)"><Icon name="gear" size={22} /><small>O</small></button>
            <button className="menu-btn" onClick={() => setPanel(panel === "help" ? null : "help")} title="Ajuda (?)"><Icon name="help" size={22} /><small>?</small></button>
            <button className="menu-btn" onClick={() => { const m = !gameAudio.muted; gameAudio.setMuted(m); setMuted(m); gameAudio.init(); }} title="Som (M)"><Icon name={muted ? "mute" : "sound"} size={22} /><small>M</small></button>
            <button className="menu-btn" onClick={async () => { await doSave(); onExit(); }} title="Salvar e sair"><Icon name="exit" size={22} /><small>Sair</small></button>
            <span className={`save-dot ${saveState}`} title={saveState === "ok" ? "Progresso salvo" : saveState === "saving" ? "Salvando…" : "Falha ao salvar"} />
          </div>

          {/* ------------------------------------------------ avisos */}
          <div className="toasts">
            {toasts.map((t) => (
              <div key={t.id} className={`toast toast-${t.kind}`}>
                <b>{t.title}</b>
                {t.sub && <span>{t.sub}</span>}
              </div>
            ))}
          </div>

          {/* ------------------------------------------------ painéis */}
          {panel && (
            <div className="panel-layer">
              {panel === "wardrobe" && <Wardrobe eng={eng} onClose={() => setPanel(null)} onSave={() => {void doSave();}} />}
              {panel === "inv" && <InventoryPanel eng={eng} onClose={() => setPanel(null)} shop={false} />}
              {panel === "tree" && <TreePanel eng={eng} onClose={() => setPanel(null)} />}
              {panel === "char" && spritesRef.current && <CharacterPanel eng={eng} sprites={spritesRef.current} onClose={() => setPanel(null)} />}
              {panel === "shop" && <ShopPanel eng={eng} onClose={() => setPanel(null)} />}
              {panel === "travel" && <TravelPanel eng={eng} onClose={() => setPanel(null)} />}
              {panel === "help" && <HelpPanel onClose={() => setPanel(null)} />}
              {panel === "bot" && <BotPanel eng={eng} onClose={() => setPanel(null)} />}
              {panel === "journal" && (
                <JournalPanel
                  eng={eng}
                  onClose={() => setPanel(null)}
                  onTutorial={() => { setPanel(null); setTutStep(0); }}
                  onPrologue={() => { setPanel(null); openPrologue(false); }}
                  onChapter={(i) => { setPanel(null); showStory(chapterToStory(chapterFor(i), i)); }}
                />
              )}
              {panel === "map" && rendRef.current && <WorldMapPanel eng={eng} rend={rendRef.current} onClose={() => setPanel(null)} />}
              {panel === "settings" && rendRef.current && <SettingsPanel eng={eng} rend={rendRef.current} touch={touch} onTouch={setTouch} onClose={() => setPanel(null)} />}
            </div>
          )}
          {touch && !dialog && !panel && !story && !eng.p.dead && <TouchControls eng={eng} />}
          {story && <StoryModal data={story} onClose={closeStory} />}
          {tutStep !== null && !story && !dialog && (
            <Tutorial eng={eng} step={tutStep} touch={touch} onStep={stepTutorial} onFinish={finishTutorial} />
          )}
          {dialog && spritesRef.current && <DialogBox npc={dialog} sprites={spritesRef.current} onClose={closeDialog} />}

          {eng.p.dead && (
            <div className="death">
              <h2>Derrotado</h2>
              <p>Você acordará na Praça de Konoha…</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// evita aviso de import não usado em builds estritos
void ELEMENT_LABEL;
