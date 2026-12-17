import { useMemo, useRef, useState } from "react";
import {
  ELEMENTS,
  ELEMENT_COLOR,
  ELEMENT_JUTSU,
  ELEMENT_LABEL,
  FUSIONS,
  RESPEC_COST,
  STAGE_LABEL,
  fusionElements,
  fusionPoints,
  pointsFree,
  pointsTotal,
  rankIndex,
} from "@/lib/game/constants";
import { TREE, SHURIKEN_PATH, describeMods, nodeColor, type TreeNode } from "@/lib/game/skilltree";
import type { GameEngine } from "@/lib/game/engine";
import { ElementGlyph, FusionGlyph, PanelFrame } from "./ui";
import { ElementIcon, Icon } from "./icons";

const GW = 720;
const GH = 520;

function starPts(r: number, n: number, inner: number, rot = -Math.PI / 2): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const rr = i % 2 === 0 ? r : r * inner;
    const a = rot + (i * Math.PI) / n;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return pts.join(" ");
}
const KIND_LABEL: Record<string, string> = { origin: "Origem", mastery: "Maestria elemental", small: "Nó menor", notable: "Nó notável", keystone: "Pedra-chave", special: "Nó especial" };

export function TreePanel({ eng, onClose }: { eng: GameEngine; onClose: () => void }) {
  const t = eng.save.tree;
  const free = pointsFree(t);
  const [tab, setTab] = useState<"tree" | "fusion">("tree");
  const [view, setView] = useState({ x: 0, y: 0, k: 0.39 });
  const [hover, setHover] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [filter, setFilter] = useState<"todas" | "liberadas" | "disponiveis">("todas");
  const drag = useRef<{ px: number; py: number; vx: number; vy: number; moved: number } | null>(null);
  const alloc = new Set(t.nodes ?? []);

  const info: TreeNode | undefined = TREE.byId.get(hover ?? sel ?? "");
  const mods = eng.mods;

  const zoomAt = (factor: number, mx = GW / 2, my = GH / 2) => {
    setView((v) => {
      const k2 = Math.max(0.3, Math.min(2.2, v.k * factor));
      const wx = v.x + (mx - GW / 2) / v.k;
      const wy = v.y + (my - GH / 2) / v.k;
      return { k: k2, x: wx - (mx - GW / 2) / k2, y: wy - (my - GH / 2) / k2 };
    });
  };

  const graph = useMemo(() => {
    const avail = (n: TreeNode) => !alloc.has(n.id) && n.neighbors.some((x) => alloc.has(x));
    return (
      <>
        {TREE.edges.map(([a, b]) => {
          const A = TREE.byId.get(a)!;
          const B = TREE.byId.get(b)!;
          const both = alloc.has(a) && alloc.has(b);
          const one = alloc.has(a) || alloc.has(b);
          const col = both ? nodeColor(A.id === "origin" ? B : A) : one ? "#9aa3c0" : "#2a3048";
          return <line key={a + b} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={both ? col : "#9aaaca"} strokeWidth={both ? 3.4 : one ? 1.8 : 1.2} opacity={both ? 0.95 : one ? 0.8 : 0.55} strokeLinecap="round" />;
        })}
        {[...TREE.list].sort((a,b)=>Number(avail(a))-Number(avail(b))).map((n) => {
          const on = alloc.has(n.id);
          const av = avail(n);
          const afford = free >= n.cost;
          const col = nodeColor(n);
          const r = n.kind === "keystone" ? 24 : n.kind === "mastery" ? 19 : n.kind === "notable" ? 17 : n.kind === "special" ? 15 : n.kind === "origin" ? 22 : 10;
          const pts = n.kind === "keystone" ? starPts(r, 8, 0.55) : n.kind === "origin" ? starPts(r, 8, 0.5) : n.kind === "special" ? starPts(r, 4, 0.42, -Math.PI / 4) : starPts(r, 4, 0.42);
          return (
            <g
              key={n.id}
              transform={`translate(${n.x} ${n.y})`}
              className={`tnode${on ? " on" : ""}${av ? (afford ? " avail" : " avail poor") : ""}${sel === n.id ? " sel" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={n.name}
              onFocus={() => setHover(n.id)}
              onBlur={() => setHover(null)}
              onKeyDown={(e) => {
                if(e.key==="Enter" || e.key===" "){e.preventDefault();e.stopPropagation();setSel(n.id);if(av&&afford)eng.allocNode(n.id);}
              }}
              onPointerEnter={() => setHover(n.id)}
              onPointerLeave={() => setHover(null)}
              onClick={() => {
                if (drag.current && drag.current.moved > 5) return;
                setSel(n.id);
                if (av && afford) eng.allocNode(n.id);
              }}
              style={{ cursor: av && afford ? "pointer" : "default" }}
            >
              <circle r={r + 2} fill="transparent" />
              {(on || av) && <circle r={r + 3} pointerEvents="none" fill={col} opacity={on ? 0.18 : 0.1} />}
              <polygon points={pts} fill={on ? col : "#141826"} fillOpacity={on ? 0.95 : 1} stroke={on ? "#fff8e0" : av ? "#ffffff" : col} strokeOpacity={on ? 0.9 : av ? 0.95 : 0.4} strokeWidth={n.kind === "keystone" ? 2.4 : 1.6} strokeLinejoin="round" />
              {n.kind === "mastery" && n.el && (
                <g transform={`translate(${-11} ${-11})`} opacity={on ? 1 : 0.55}>
                  <ElementIcon el={n.el} size={22} />
                </g>
              )}
              {n.kind === "origin" && <circle r="5" fill="#0b0d14" stroke="#e8eefc" strokeWidth="1.6" />}
              {(n.kind === "notable" || n.kind === "special" || n.kind === "keystone") && <circle r={r * 0.28} fill={on ? "#0b0d14" : col} opacity={on ? 0.7 : 0.8} />}
              {(n.kind === "keystone" || n.kind === "notable" || n.kind === "special") && view.k >= 0.7 && (
                <text y={r + 14} textAnchor="middle" fontSize="11" fill={on ? "#f4ead0" : "#8d93aa"} stroke="#05060a" strokeWidth="3" paintOrder="stroke">
                  {n.name}
                </text>
              )}
            </g>
          );
        })}
      </>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.nodes?.join("|"), free, sel, view.k >= 0.7]);

  const shown = FUSIONS.filter((f) => {
    const unlocked = t.fusions.includes(f.id);
    if (filter === "liberadas") return unlocked;
    if (filter === "disponiveis") return !unlocked && eng.canUnlockFusion(f);
    return true;
  });

  return (
    <PanelFrame title="Árvore Shuriken" onClose={onClose} width={1060}>
      <div className="tree-top">
        <div className="points">
          <b>{free}</b>
          <span>pontos livres</span>
          <small>
            {t.etapas} etapas + 2×{t.sagas} sagas + 2×{t.ranks} ranks = {pointsTotal(t)}
          </small>
        </div>
        <div className="tree-tabs">
          <button className={tab === "tree" ? "on" : ""} onClick={() => setTab("tree")}><Icon name="shuriken" size={16} /> Árvore</button>
          <button className={tab === "fusion" ? "on" : ""} onClick={() => setTab("fusion")}><Icon name="leaf" size={16} /> Fusões ({t.fusions.length}/{FUSIONS.length})</button>
        </div>
        <button className="btn btn-ghost" onClick={() => eng.respec()} title="Devolve todos os pontos gastos">
          Redistribuir ({RESPEC_COST} ryo)
        </button>
      </div>

      {tab === "tree" && (
        <div className="stree">
          <div className="stree-view">
            <svg
              viewBox={`0 0 ${GW} ${GH}`}
              className="stree-svg"
              onPointerDown={(e) => {
                if ((e.target as Element).closest(".tnode")) return;
                (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
                drag.current = { px: e.clientX, py: e.clientY, vx: view.x, vy: view.y, moved: 0 };
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                const sc = GW / (e.currentTarget as SVGSVGElement).getBoundingClientRect().width;
                const dx = (e.clientX - d.px) * sc;
                const dy = (e.clientY - d.py) * sc;
                d.moved = Math.max(d.moved, Math.hypot(dx, dy));
                setView((v) => ({ ...v, x: d.vx - dx / v.k, y: d.vy - dy / v.k }));
              }}
              onPointerUp={() => setTimeout(() => (drag.current = null), 0)}
              onPointerCancel={() => (drag.current = null)}
              onWheel={(e) => {
                e.stopPropagation();
                const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
                const sc = GW / r.width;
                zoomAt(e.deltaY < 0 ? 1.12 : 0.89, (e.clientX - r.left) * sc, (e.clientY - r.top) * sc);
              }}
            >
              <defs>
                <radialGradient id="stbg" cx="50%" cy="50%" r="60%">
                  <stop offset="0" stopColor="#1c2036" />
                  <stop offset="1" stopColor="#07080f" />
                </radialGradient>
              </defs>
              <rect width={GW} height={GH} fill="url(#stbg)" />
              <g transform={`translate(${GW / 2 - view.x * view.k} ${GH / 2 - view.y * view.k}) scale(${view.k})`}>
                <defs>
                  <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#64728c"/><stop offset=".36" stopColor="#323e55"/><stop offset="1" stopColor="#101725"/></linearGradient>
                  <linearGradient id="edge" x2="0" y2="1"><stop stopColor="#c1cbdd"/><stop offset="1" stopColor="#35425e"/></linearGradient>
                </defs>
                <g opacity=".83">
                  <path d={SHURIKEN_PATH} fill="url(#steel)" stroke="#9ba9bc" strokeWidth="8" strokeLinejoin="round"/>
                  <path d={SHURIKEN_PATH} fill="none" stroke="#263144" strokeWidth="17" transform="scale(.95)"/>
                  <circle r="125" fill="url(#steel)" stroke="#5a6988" strokeWidth="4"/>
                  <circle r="42" fill="#080d19" stroke="#91a2bf" strokeWidth="7"/>
                </g>
                {graph}
              </g>
            </svg>
            <div className="stree-ctrl">
              <button onClick={() => zoomAt(1.2)} aria-label="Aproximar">+</button>
              <button onClick={() => zoomAt(0.83)} aria-label="Afastar">−</button>
              <button onClick={() => setView({ x: 0, y: 0, k: 0.39 })} title="Centralizar" aria-label="Centralizar"><Icon name="shuriken" size={14} /></button>
            </div>
            <p className="stree-hint">Arraste para mover · roda do mouse para zoom · clique num nó brilhante para adquirir</p>
          </div>

          <aside className="stree-side">
            <div className="node-info">
              {info ? (
                <>
                  <h4 style={{ color: nodeColor(info) }}>{info.name}</h4>
                  <small className="muted">{KIND_LABEL[info.kind]} · custo {info.cost} {info.cost === 1 ? "ponto" : "pontos"}</small>
                  {info.kind === "mastery" && info.el && <p>{ELEMENT_JUTSU[info.el].name}: {STAGE_LABEL[info.level ?? 1]}. {ELEMENT_JUTSU[info.el].desc}</p>}
                  {info.desc && info.kind !== "mastery" && <p>{info.desc}</p>}
                  {info.mods && (
                    <ul>
                      {describeMods(info.mods).map((l) => (
                        <li key={l} className={l.startsWith("-") ? "neg" : "pos"}>{l}</li>
                      ))}
                    </ul>
                  )}
                  <p className="state">
                    {alloc.has(info.id) ? "✓ Adquirido" : eng.canAlloc(info.id) ? "Clique para adquirir" : info.neighbors.some((x) => alloc.has(x)) ? "Pontos insuficientes" : "Conecte-se a um nó adquirido"}
                  </p>
                </>
              ) : (
                <p className="muted">Passe o mouse sobre um nó para ver os detalhes. Nós de maestria elevam seus elementos; pedras-chave dão grandes bônus <b>com desvantagem</b>.</p>
              )}
            </div>
            <div className="node-info">
              <h4>Bônus totais</h4>
              {describeMods(mods).length ? (
                <ul>
                  {describeMods(mods).map((l) => (
                    <li key={l} className={l.startsWith("-") ? "neg" : "pos"}>{l}</li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Nenhum ainda.</p>
              )}
            </div>
            <div className="node-info">
              <h4>Afinidades do combo (5 / 6)</h4>
              <div className="bind-list">
                {ELEMENTS.filter((el) => t.mastery[el] >= 1).map((el) => (
                  <div key={el} className="bind-row">
                    <ElementGlyph el={el} size={26} />
                    <b style={{ color: ELEMENT_COLOR[el] }}>{ELEMENT_LABEL[el]}</b>
                    {[0, 1].map((slot) => (
                      <button key={slot} className={eng.save.hotbar[slot] === el ? "on" : ""} onClick={() => eng.setHotbarElement(slot as 0 | 1, el)}>{slot + 5}</button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {tab === "fusion" && (
        <div className="fusion-list wide">
          <div className="fusion-head">
            <p className="hint">
              <b>Kekkei Genkai</b>: 2 elementos em <b>Mestre</b> (1 ponto). <b>Kekkei Tōta</b>: 3 elementos em Mestre, rank <b>Chunin+</b> e 2 pontos. Equipe até 2 ativas (F1/F2) e 1 passiva (+10% de ataque).
            </p>
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="sel">
              <option value="todas">Todas</option>
              <option value="liberadas">Liberadas</option>
              <option value="disponiveis">Disponíveis agora</option>
            </select>
          </div>
          <div className="fusion-scroll grid">
            {shown.map((f) => {
              const unlocked = t.fusions.includes(f.id);
              const can = eng.canUnlockFusion(f);
              const act = t.equipped.ativa.includes(f.id);
              const pas = t.equipped.passiva.includes(f.id);
              const needRank = f.tier === 3 && rankIndex(eng.save.rank) < 2;
              return (
                <div key={f.id} className={`fusion-card${unlocked ? " on" : ""}${f.tier === 3 ? " tier3" : ""}`} title={f.lore}>
                  <FusionGlyph f={f} size={42} dim={!unlocked} />
                  <div className="fusion-info">
                    <strong>
                      {f.name}
                      {f.tier === 3 && <em className="tier-tag">Tōta</em>}
                    </strong>
                    <small>{f.jutsu}</small>
                    <small className="muted">{fusionElements(f).map((e) => ELEMENT_LABEL[e]).join(" + ")}</small>
                  </div>
                  {!unlocked ? (
                    <button className="btn" disabled={!can} onClick={() => eng.unlockFusion(f)} title={needRank ? "Requer rank Chunin" : undefined}>
                      {can ? `Liberar (${fusionPoints(f)})` : needRank ? "Chunin+" : "Bloqueada"}
                    </button>
                  ) : (
                    <div className="btn-col">
                      <button className={`btn${act ? " btn-fire" : ""}`} onClick={() => (act ? eng.unequipFusion(f.id) : eng.equipFusion(f.id, "ativa"))}>
                        {act ? `Ativa F${t.equipped.ativa.indexOf(f.id) + 1}` : "Ativa"}
                      </button>
                      <button className={`btn${pas ? " btn-fire" : ""}`} onClick={() => (pas ? eng.unequipFusion(f.id) : eng.equipFusion(f.id, "passiva"))}>
                        {pas ? "Passiva ✓" : "Passiva"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </PanelFrame>
  );
}
