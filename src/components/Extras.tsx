import { useEffect, useRef, useState } from "react";
import type { GameEngine } from "@/lib/game/engine";
import type { Renderer } from "@/lib/game/renderer";
import { gameAudio } from "@/lib/game/audio";
import { fmtTime } from "@/lib/client";
import { DEFAULT_BOT, ELEMENT_LABEL, MONSTERS, type BotConfig } from "@/lib/game/constants";
import { PanelFrame } from "./ui";
import { Icon } from "./icons";

// ----------------------------------------------------------------------------- mapa-múndi
const MW = 800;
const MH = 540;
export function WorldMapPanel({ eng, rend, onClose }: { eng: GameEngine; rend: Renderer; onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const view = useRef({ x: eng.p.x, y: eng.p.y, k: 1.1 });
  const drag = useRef<{ px: number; py: number; vx: number; vy: number; moved: number } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const selRef = useRef<string | null>(null);
  selRef.current = sel;
  const [, bump] = useState(0);
  const d = eng.travelDests.find((x) => x.id === sel) ?? null;

  useEffect(() => {
    let raf = 0;
    const loop = (t: number) => {
      if (cv.current) rend.drawWorldMap(cv.current, t, view.current, selRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [rend]);

  const zoom = (f: number, mx = MW / 2, my = MH / 2) => {
    const v = view.current;
    const k2 = Math.max(0.8, Math.min(7, v.k * f));
    const wx = v.x + (mx - MW / 2) / v.k;
    const wy = v.y + (my - MH / 2) / v.k;
    view.current = { k: k2, x: wx - (mx - MW / 2) / k2, y: wy - (my - MH / 2) / k2 };
  };
  const canvasPos = (e: { clientX: number; clientY: number }) => {
    const r = cv.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * MW, y: ((e.clientY - r.top) / r.height) * MH };
  };

  return (
    <PanelFrame title={`Mapa — ${eng.zone || "Konoha"}`} onClose={onClose} width={MW + 36}>
      <div className="wmap">
        <canvas
          ref={cv}
          width={MW}
          height={MH}
          className="worldmap"
          onPointerDown={(e) => {
            (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
            drag.current = { px: e.clientX, py: e.clientY, vx: view.current.x, vy: view.current.y, moved: 0 };
          }}
          onPointerMove={(e) => {
            const dr = drag.current;
            if (!dr) return;
            const r = cv.current!.getBoundingClientRect();
            const sc = MW / r.width;
            const dx = (e.clientX - dr.px) * sc;
            const dy = (e.clientY - dr.py) * sc;
            dr.moved = Math.max(dr.moved, Math.hypot(dx, dy));
            view.current = { ...view.current, x: dr.vx - dx / view.current.k, y: dr.vy - dy / view.current.k };
          }}
          onPointerUp={(e) => {
            const dr = drag.current;
            drag.current = null;
            if (!dr || dr.moved > 5) return;
            const m = canvasPos(e);
            const v = view.current;
            let best: string | null = null;
            let bd = 18;
            for (const t of eng.travelDests) {
              const dd = Math.hypot((t.x - v.x) * v.k + MW / 2 - m.x, (t.y - v.y) * v.k + MH / 2 - m.y);
              if (dd < bd) {
                bd = dd;
                best = t.id;
              }
            }
            setSel(best);
          }}
          onWheel={(e) => {
            e.stopPropagation();
            const m = canvasPos(e);
            zoom(e.deltaY < 0 ? 1.15 : 0.87, m.x, m.y);
          }}
        />
        <div className="wmap-ctrl">
          <button onClick={() => zoom(1.25)} aria-label="Aproximar">+</button>
          <button onClick={() => zoom(0.8)} aria-label="Afastar">−</button>
          <button onClick={() => { view.current = { x: eng.p.x, y: eng.p.y, k: view.current.k }; }} title="Centralizar em você" aria-label="Centralizar"><Icon name="eye" size={16} /></button>
          <button onClick={() => { view.current = { x: 400, y: 400, k: 0.8 }; }} title="Ver mundo todo" aria-label="Mundo"><Icon name="map" size={16} /></button>
        </div>
      </div>
      <div className="wmap-foot">
        {d ? (
          <>
            <div className="wmap-dest">
              <b>{d.id === "plaza" ? "Konohagakure" : d.label}</b>
              <small>{d.kind === "vila" ? `Vila · zona segura${d.lv ? " · arredores nv. "+d.lv.join("–") : ""}` : `Zona de caça · nível ${d.lv?.[0]}-${d.lv?.[1]}`} · {d.group}</small>
              <small>{d.hint}{d.mobs ? ` · ${[...new Set(d.mobs)].map((m) => MONSTERS[m].plural).join(", ")}` : ""}</small>
            </div>
            <button
              className="btn btn-fire"
              onClick={() => {
                if (eng.travel(d.id)) onClose();
                else bump((n) => n + 1);
              }}
            >
              Viajar{eng.travelCdUntil > eng.now ? ` (${Math.ceil((eng.travelCdUntil - eng.now) / 1000)}s)` : ""}
            </button>
          </>
        ) : (
          <p className="hint">Arraste o mapa · roda do mouse = zoom · clique num ponto (<span className="legend-dot" style={{ background: "#ffd23a" }} /> vila, <span className="legend-dot dia" /> zona) para viajar.</p>
        )}
      </div>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- bot de caça
const ORDER_LABEL: Record<string, string> = { f1: "Finalizador / fusão (R)", f2: "Finalizador / fusão (F)", e1: "Combo inicial (5)", e2: "Combo inicial (6)" };

export function BotPanel({ eng, onClose }: { eng: GameEngine; onClose: () => void }) {
  const [, bump] = useState(0);
  const c = eng.bot;
  const set = (p: Partial<BotConfig>) => {
    eng.setBot(p);
    bump((n) => n + 1);
  };
  const move = (i: number, d: number) => {
    const o = [...c.order];
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    set({ order: o });
  };
  const Slider = ({ k, label, min, max, step = 5, off = "desligado", suffix = "%" }: { k: keyof BotConfig; label: string; min: number; max: number; step?: number; off?: string; suffix?: string }) => (
    <label className="set-row">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={c[k] as number} onChange={(e) => set({ [k]: Number(e.target.value) } as Partial<BotConfig>)} />
      <b>{(c[k] as number) === 0 && min === 0 ? off : `${c[k]}${suffix}`}</b>
    </label>
  );
  const Select = ({ k, label, opts }: { k: keyof BotConfig; label: string; opts: [string, string][] }) => (
    <label className="set-row">
      <span>{label}</span>
      <select className="sel" value={c[k] as string} onChange={(e) => set({ [k]: e.target.value } as Partial<BotConfig>)}>
        {opts.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      <span />
    </label>
  );
  const Check = ({ k, label }: { k: keyof BotConfig; label: string }) => (
    <label className="set-row">
      <span>{label}</span>
      <input type="checkbox" checked={c[k] as boolean} onChange={(e) => set({ [k]: e.target.checked } as Partial<BotConfig>)} />
      <b>{c[k] ? "sim" : "não"}</b>
    </label>
  );
  const nameOf = (key: string) => {
    if (key === "f1") return eng.fusionAt(3)?.name ?? "—";
    if (key === "f2") return eng.fusionAt(4)?.name ?? "—";
    return ELEMENT_LABEL[eng.save.hotbar[key === "e1" ? 0 : 1]];
  };

  return (
    <PanelFrame title="Bot de caça automática" onClose={onClose} width={620}>
      <div className="settings botpanel">
        <div className="bot-head">
          <button className={`btn ${eng.autoHunt ? "btn-fire" : ""}`} onClick={() => { eng.toggleAuto(); bump((n) => n + 1); }}>
            {eng.autoHunt ? "■ Desligar bot (H)" : "▶ Ligar bot (H)"}
          </button>
          <button className="btn btn-ghost" onClick={() => set({ ...DEFAULT_BOT })}>Restaurar padrão</button>
        </div>

        <h4>Sobrevivência</h4>
        <Slider k="potHp" label="Poção de vida abaixo de" min={0} max={90} />
        <Slider k="potCk" label="Poção de chakra abaixo de" min={0} max={90} />
        <Slider k="healHp" label="Jutsu de cura abaixo de" min={0} max={90} />
        <Slider k="kawarimiHp" label="Kawarimi abaixo de" min={0} max={90} />
        <Check k="returnLow" label="Voltar à Praça sem poções e com vida baixa" />

        <h4>Ataque</h4>
        <div className="order-list">
          <span className="muted">Ordem de prioridade das skills</span>
          {c.order.map((key, i) => (
            <div key={key} className="order-row">
              <b>{i + 1}</b>
              <span>{ORDER_LABEL[key]} — <i>{nameOf(key)}</i></span>
              <button onClick={() => move(i, -1)} disabled={i === 0}>▲</button>
              <button onClick={() => move(i, 1)} disabled={i === c.order.length - 1}>▼</button>
            </div>
          ))}
        </div>
        <Select k="fusion" label="Fusões" opts={[["off", "Nunca usar"], ["group", "Só contra grupos / elites"], ["always", "Sempre que possível"]]} />
        <Select k="dojutsu" label="Dojutsu / linhagem" opts={[["off", "Nunca usar"], ["elite", "Só contra elites"], ["group", "Elites ou 3+ inimigos"], ["always", "Sempre que possível"]]} />
        <Slider k="reserveCk" label="Reserva de chakra" min={0} max={60} step={5} off="sem reserva" />

        <h4>Caça local e alvos</h4>
        <Select k="prefer" label="Prioridade de alvo" opts={[["mission", "Alvos da missão"], ["nearest", "Mais próximo"], ["elite", "Elites primeiro"], ["weak", "Mais fracos primeiro"]]} />
        <Check k="ignoreElite" label="Ignorar monstros Elite ★" />
        <Slider k="range" label="Raio de busca" min={8} max={40} step={2} suffix=" tiles" />
        <p className="hint">A caça só procura, persegue e ataca monstros da região atual ({eng.zone || "carregando"}); a missão apenas prioriza alvos locais. O retorno à Praça por vida baixa, se ativado acima, é uma ação de segurança separada. Configurações salvas no seu shinobi.</p>
      </div>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- configurações
export function SettingsPanel({
  eng,
  rend,
  touch,
  onTouch,
  onClose,
}: {
  eng: GameEngine;
  rend: Renderer;
  touch: boolean;
  onTouch: (v: boolean) => void;
  onClose: () => void;
}) {
  const [vol, setVol] = useState(Math.round(gameAudio.volume * 100));
  const [zoom, setZoomState] = useState(rend.zoom);
  const s = eng.save;

  function exportSave() {
    const data = JSON.stringify({ nwn: 2, character: eng.serialize() });
    const blob = new Blob([data], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `shinobi-${s.name.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}-nv${s.level}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    eng.log("Backup do shinobi exportado. Importe-o na tela inicial.", "system");
  }

  return (
    <PanelFrame title="Configurações" onClose={onClose} width={480}>
      <div className="settings">
        <label className="set-row">
          <span>Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={vol}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVol(v);
              gameAudio.setVolume(v / 100);
              gameAudio.init();
            }}
          />
          <b>{vol}%</b>
        </label>
        <label className="set-row">
          <span>Zoom</span>
          <input
            type="range"
            min={1.5}
            max={3}
            step={0.5}
            value={zoom}
            onChange={(e) => {
              const z = Number(e.target.value);
              rend.setZoom(z);
              setZoomState(z);
            }}
          />
          <b>{zoom}x</b>
        </label>
        <label className="set-row">
          <span>Controles touch</span>
          <input type="checkbox" checked={touch} onChange={(e) => onTouch(e.target.checked)} />
          <b>{touch ? "ligados" : "desligados"}</b>
        </label>
        <div className="set-stats">
          <div><span>Abates</span><b>{s.kills}</b></div>
          <div><span>Tempo de jogo</span><b>{fmtTime(s.playSeconds)}</b></div>
          <div><span>Caça automática</span><b>{eng.autoHunt ? "ligada" : "desligada"}</b></div>
          <div><span>Região</span><b>{eng.zone || "—"}</b></div>
        </div>
        <div className="btn-row">
          <button className="btn" onClick={exportSave}>⬇ Exportar backup (.json)</button>
        </div>
        <p className="hint">O progresso fica salvo neste navegador (autosave a cada 20 s). Exporte um backup para levar seu shinobi para outro dispositivo.</p>
      </div>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- controles touch
export function TouchControls({ eng }: { eng: GameEngine }) {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);

  const update = (cx: number, cy: number) => {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const ox = r.left + r.width / 2;
    const oy = r.top + r.height / 2;
    let dx = cx - ox;
    let dy = cy - oy;
    const max = r.width / 2;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
    const dead = max * 0.3;
    if (Math.hypot(dx, dy) < dead) eng.setHeld(0, 0);
    else if (Math.abs(dx) > Math.abs(dy)) eng.setHeld(dx < 0 ? -1 : 1, 0);
    else eng.setHeld(0, dy < 0 ? -1 : 1);
  };
  const release = () => {
    active.current = null;
    if (knob.current) knob.current.style.transform = "translate(0,0)";
    eng.setHeld(0, 0);
  };

  const attack = () => {
    if (!eng.target) eng.cycleTarget();
    else eng.castSlot(0);
  };

  return (
    <div className="touch-layer">
      <div
        ref={base}
        className="joy"
        onPointerDown={(e) => {
          gameAudio.init();
          active.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          update(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (active.current === e.pointerId) update(e.clientX, e.clientY);
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div ref={knob} className="joy-knob" />
      </div>
      <div className="touch-actions">
        <button className="tbtn big" onPointerDown={attack} aria-label="Atacar / mirar"><Icon name="blade" size={34} /></button>
        <button className="tbtn" onPointerDown={() => eng.dash()} aria-label="Shunshin"><Icon name="dash" size={26} /></button>
        <button className="tbtn" onPointerDown={() => eng.interact()} aria-label="Falar"><Icon name="talk" size={26} /></button>
        <button className="tbtn" onPointerDown={() => eng.toggleAuto()} aria-label="Caça automática"><Icon name="auto" size={26} /></button>
      </div>
    </div>
  );
}
