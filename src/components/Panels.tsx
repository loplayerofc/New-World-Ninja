"use client";
import { useEffect, useRef, useState } from "react";
import {
  ELEMENTS,
  ELEMENT_COLOR,
  ELEMENT_JUTSU,
  ELEMENT_LABEL,
  EQUIP_SLOTS,
  FUSIONS,
  GROUP_LABEL,
  MASTERY_MAX,
  RANK_COLOR,
  RANK_LABEL,
  RARITY_COLOR,
  RARITY_LABEL,
  RESPEC_COST,
  SHOP_STOCK,
  STAGE_LABEL,
  consumableEffect,
  equipBonus,
  pointsFree,
  pointsTotal,
  villageById,
  xpToNext,
  type EquipSlot,
  type NpcDef,
} from "@/lib/game/constants";
import type { GameEngine } from "@/lib/game/engine";
import { drawPortrait } from "@/lib/game/art";
import type { SpriteBank } from "@/lib/game/sprites";
import { fmtTime } from "@/lib/client";
import { Bar, Crest, ElementGlyph, FusionGlyph, ItemIcon, Kbd, PanelFrame } from "./ui";

// ----------------------------------------------------------------------------- mochila
export function InventoryPanel({ eng, onClose, shop }: { eng: GameEngine; onClose: () => void; shop: boolean }) {
  const [sel, setSel] = useState<number | null>(null);
  const s = eng.save;
  const st = sel !== null ? s.inventory[sel] : null;
  const info = st ? eng.itemInfo(st.itemId) : undefined;

  let effect = "";
  if (st && info) {
    if (info.group === "consumivel") {
      const e = consumableEffect(info.name, st.rarity);
      effect = [e.hp ? `+${e.hp} vida` : "", e.chakra ? `+${e.chakra} chakra` : ""].filter(Boolean).join(" · ");
    } else if (info.group === "arma" || info.group === "armadura" || info.group === "acessorio") {
      const b = equipBonus(info.group as EquipSlot, st.rarity);
      effect = [b.atk ? `+${b.atk} ataque` : "", b.hp ? `+${b.hp} vida` : "", b.chakra ? `+${b.chakra} chakra` : ""].filter(Boolean).join(" · ");
    } else if (info.group === "jutsu") {
      effect = `Estudar: +${90 * (["comum", "incomum", "raro", "epico", "lendario"].indexOf(st.rarity) + 1)} XP`;
    } else effect = "Item de coleção / venda";
  }

  return (
    <PanelFrame title="Mochila" onClose={onClose} width={640}>
      <div className="inv-layout">
        <div>
          <div className="inv-grid">
            {s.inventory.map((it, i) => (
              <div key={i} className="inv-cell">
                {it ? (
                  <ItemIcon
                    itemId={it.itemId}
                    rarity={it.rarity}
                    count={it.count}
                    selected={sel === i}
                    onClick={() => setSel(i)}
                    title={eng.itemInfo(it.itemId)?.name}
                  />
                ) : (
                  <button className="item-slot empty" style={{ width: 52, height: 52 }} onClick={() => setSel(null)} aria-label="vazio" />
                )}
              </div>
            ))}
          </div>
          <p className="hint">Clique num item para ver detalhes. Atalho: <Kbd>7</Kbd> usa a melhor poção.</p>
        </div>

        <div className="inv-side">
          <h4>Equipamento</h4>
          <div className="equip-row">
            {EQUIP_SLOTS.map((slot) => {
              const it = s.equipment[slot];
              return (
                <div key={slot} className="equip-slot">
                  <small>{GROUP_LABEL[slot]}</small>
                  {it ? (
                    <ItemIcon itemId={it.itemId} rarity={it.rarity} onClick={() => eng.unequip(slot)} title="Clique para desequipar" />
                  ) : (
                    <span className="item-slot empty" style={{ width: 52, height: 52 }} />
                  )}
                </div>
              );
            })}
          </div>

          <h4>Detalhes</h4>
          {st && info ? (
            <div className="item-detail">
              <strong style={{ color: RARITY_COLOR[st.rarity] }}>{info.name}</strong>
              <small>{RARITY_LABEL[st.rarity]} · {GROUP_LABEL[info.group] ?? info.group}</small>
              <p>{effect}</p>
              <p className="muted">Venda: {eng.sellPrice(st)} ryo cada</p>
              <div className="btn-row">
                {(info.group === "consumivel" || info.group === "jutsu") && <button className="btn" onClick={() => eng.useItem(sel!)}>Usar</button>}
                {["arma", "armadura", "acessorio"].includes(info.group) && <button className="btn" onClick={() => { eng.equip(sel!); setSel(null); }}>Equipar</button>}
                {shop && <button className="btn btn-fire" onClick={() => { eng.sell(sel!); setSel(null); }}>Vender</button>}
                <button className="btn btn-ghost" onClick={() => { eng.discard(sel!); setSel(null); }}>Descartar</button>
              </div>
            </div>
          ) : (
            <p className="muted">Nenhum item selecionado.</p>
          )}
          <div className="ryo-line">¥ {s.ryo.toLocaleString("pt-BR")} ryo</div>
        </div>
      </div>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- árvore shuriken
export function TreePanel({ eng, onClose }: { eng: GameEngine; onClose: () => void }) {
  const t = eng.save.tree;
  const free = pointsFree(t);
  const W = 460;
  const H = 400;
  const cx = W / 2;
  const cy = H / 2 + 4;
  const R = 150;
  const pos = ELEMENTS.map((_, i) => {
    const a = (-90 + i * 72) * (Math.PI / 180);
    return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R };
  });
  const idx = (e: string) => ELEMENTS.indexOf(e as (typeof ELEMENTS)[number]);

  return (
    <PanelFrame title="Árvore Shuriken" onClose={onClose} width={780}>
      <div className="tree-top">
        <div className="points">
          <b>{free}</b>
          <span>pontos livres</span>
          <small>
            {t.etapas} etapas + 2×{t.sagas} sagas + 2×{t.ranks} ranks = {pointsTotal(t)}
          </small>
        </div>
        <button className="btn btn-ghost" onClick={() => eng.respec()} title="Devolve todos os pontos gastos">
          Redistribuir ({RESPEC_COST} ryo)
        </button>
      </div>

      <div className="tree-layout">
        <div className="tree-board" style={{ width: W, height: H }}>
          <svg width={W} height={H} className="tree-svg">
            <defs>
              <radialGradient id="tg" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffb04a" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#ffb04a" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx={cx} cy={cy} r={R + 20} fill="url(#tg)" />
            <circle cx={cx} cy={cy} r={R} fill="none" stroke="#2a3048" strokeWidth="2" strokeDasharray="4 6" />
            {/* shuriken central */}
            <g transform={`translate(${cx} ${cy})`} opacity="0.9">
              <path d="M0 -46 L10 -10 L46 0 L10 10 L0 46 L-10 10 L-46 0 L-10 -10 Z" fill="#161a28" stroke="#c8d0e0" strokeWidth="2" />
              <circle r="9" fill="#0b0d14" stroke="#c8d0e0" strokeWidth="2" />
            </g>
            {FUSIONS.map((f) => {
              const a = pos[idx(f.a)];
              const b = pos[idx(f.b)];
              const unlocked = t.fusions.includes(f.id);
              const can = eng.canUnlockFusion(f);
              return (
                <line
                  key={f.id}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={unlocked ? f.color : can ? "#ffd23a" : "#2a3048"}
                  strokeWidth={unlocked ? 3 : can ? 2 : 1.2}
                  strokeDasharray={unlocked ? undefined : "3 5"}
                  opacity={unlocked ? 0.95 : 0.8}
                />
              );
            })}
          </svg>
          {ELEMENTS.map((el, i) => {
            const m = t.mastery[el];
            return (
              <div key={el} className="tree-node" style={{ left: pos[i].x - 50, top: pos[i].y - 42 }}>
                <button className="node-btn" onClick={() => eng.upgradeMastery(el)} disabled={free < 1 || m >= MASTERY_MAX} title={ELEMENT_JUTSU[el].desc}>
                  <ElementGlyph el={el} size={56} dim={m < 1} />
                </button>
                <b style={{ color: ELEMENT_COLOR[el] }}>{ELEMENT_LABEL[el]}</b>
                <div className="pips">
                  {Array.from({ length: MASTERY_MAX }, (_, k) => (
                    <i key={k} className={k < m ? "on" : ""} style={k < m ? { background: ELEMENT_COLOR[el] } : undefined} />
                  ))}
                </div>
                <small>{STAGE_LABEL[m]}</small>
                {m >= 1 && (
                  <div className="bind">
                    {[0, 1].map((slot) => (
                      <button key={slot} className={eng.save.hotbar[slot] === el ? "on" : ""} onClick={() => eng.setHotbarElement(slot as 0 | 1, el)} title={`Atalho ${slot + 2}`}>
                        {slot + 2}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="fusion-list">
          <h4>Fusões</h4>
          <p className="hint">Dois elementos em <b>Mestre</b> liberam a fusão (1 ponto). Equipe até 2 ativas (F1/F2) e 1 passiva (+10% de ataque).</p>
          <div className="fusion-scroll">
            {FUSIONS.map((f) => {
              const unlocked = t.fusions.includes(f.id);
              const can = eng.canUnlockFusion(f);
              const act = t.equipped.ativa.includes(f.id);
              const pas = t.equipped.passiva.includes(f.id);
              return (
                <div key={f.id} className={`fusion-card${unlocked ? " on" : ""}`}>
                  <FusionGlyph f={f} size={42} dim={!unlocked} />
                  <div className="fusion-info">
                    <strong>{f.name}</strong>
                    <small>{f.jutsu}</small>
                    <small className="muted">{ELEMENT_LABEL[f.a]} + {ELEMENT_LABEL[f.b]}</small>
                  </div>
                  {!unlocked ? (
                    <button className="btn" disabled={!can} onClick={() => eng.unlockFusion(f)}>
                      {can ? "Liberar" : "Bloqueada"}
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
      </div>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- personagem
export function CharacterPanel({ eng, sprites, onClose }: { eng: GameEngine; sprites: SpriteBank; onClose: () => void }) {
  const s = eng.save;
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (cv.current) drawPortrait(cv.current, sprites.player(s.look, s.rank), 6);
  }, [sprites, s.look, s.rank]);
  const v = villageById(s.look.village);
  const m = eng.mission;
  return (
    <PanelFrame title="Shinobi" onClose={onClose} width={620}>
      <div className="char-layout">
        <div className="char-art">
          <div className="portrait-frame" style={{ borderColor: RANK_COLOR[s.rank] }}>
            <canvas ref={cv} width={160} height={150} className="pixel" />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="rank-art" src={`/ui/rank-${s.rank}.png`} alt={RANK_LABEL[s.rank]} style={{ borderColor: RANK_COLOR[s.rank] }} />
        </div>
        <div className="char-stats">
          <h3>{s.name}</h3>
          <p className="rank-line" style={{ color: RANK_COLOR[s.rank] }}>
            {RANK_LABEL[s.rank]} · Nível {s.level}
          </p>
          <p className="muted village-line"><Crest village={v.id} size={22} /> {v.name} — {v.country}</p>
          <Bar kind="xp" value={s.xp} max={xpToNext(s.level)} label={`XP ${s.xp} / ${xpToNext(s.level)}`} />
          <table className="stat-table">
            <tbody>
              <tr><td>Ataque</td><td>{Math.round(eng.stats.atk)}</td></tr>
              <tr><td>Vida máx.</td><td>{eng.stats.hpMax}</td></tr>
              <tr><td>Chakra máx.</td><td>{eng.stats.chakraMax}</td></tr>
              <tr><td>Elementos</td><td>{s.elements.map((e) => ELEMENT_LABEL[e]).join(" + ")}</td></tr>
              <tr><td>Abates</td><td>{s.kills}</td></tr>
              <tr><td>Etapas / Sagas / Ranks</td><td>{s.tree.etapas} / {s.tree.sagas} / {s.tree.ranks}</td></tr>
              <tr><td>Tempo de jogo</td><td>{fmtTime(s.playSeconds)}</td></tr>
            </tbody>
          </table>
          <h4>Missão atual</h4>
          <p>
            {m.type === "kill"
              ? `Saga ${m.saga} · Etapa ${m.number}/5 — derrotar ${m.need} (${m.monsters?.join(" / ")}): ${m.progress}/${m.need}`
              : `Saga ${m.saga} · Etapa ${m.number}/5 — falar com ${m.npc}`}
          </p>
        </div>
      </div>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- loja
export function ShopPanel({ eng, onClose }: { eng: GameEngine; onClose: () => void }) {
  const s = eng.save;
  return (
    <PanelFrame title="Ichiraku Ramen" onClose={onClose} width={640} className="shop">
      <div className="shop-layout">
        <div>
          <h4>Cardápio</h4>
          {SHOP_STOCK.map((it, i) => {
            const info = eng.itemInfo(it.itemId);
            const e = consumableEffect(info?.name ?? "", it.rarity);
            return (
              <div key={i} className="shop-row">
                <ItemIcon itemId={it.itemId} rarity={it.rarity} />
                <div className="shop-name">
                  <strong>{info?.name ?? `Item ${it.itemId}`}</strong>
                  <small>{[e.hp ? `+${e.hp} vida` : "", e.chakra ? `+${e.chakra} chakra` : ""].filter(Boolean).join(" · ")}</small>
                </div>
                <button className="btn btn-fire" disabled={s.ryo < it.price} onClick={() => eng.buy(i)}>
                  ¥ {it.price}
                </button>
              </div>
            );
          })}
          <div className="ryo-line">¥ {s.ryo.toLocaleString("pt-BR")} ryo</div>
        </div>
        <div>
          <h4>Vender (40%)</h4>
          <div className="sell-grid">
            {s.inventory.map((it, i) =>
              it ? (
                <div key={i} className="sell-item">
                  <ItemIcon itemId={it.itemId} rarity={it.rarity} count={it.count} size={36} onClick={() => eng.sell(i)} title={`${eng.itemInfo(it.itemId)?.name} — vender por ${eng.sellPrice(it) * it.count} ryo`} />
                </div>
              ) : null,
            )}
          </div>
          <p className="hint">Clique no item para vender a pilha inteira.</p>
        </div>
      </div>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- viagem
export function TravelPanel({ eng, onClose }: { eng: GameEngine; onClose: () => void }) {
  const cd = Math.max(0, Math.ceil((eng.travelCdUntil - eng.now) / 1000));
  return (
    <PanelFrame title="Viagem rápida (Shunshin)" onClose={onClose} width={520}>
      <p className="hint">O mundo é enorme. Use o Shunshin para chegar às zonas de caça. Não funciona em combate.</p>
      <div className="travel-list">
        {eng.travelDests.map((d) => (
          <button key={d.id} className="travel-btn" onClick={() => { if (eng.travel(d.id)) onClose(); }}>
            <strong>{d.label}</strong>
            <small>{d.hint}</small>
          </button>
        ))}
      </div>
      {cd > 0 && <p className="muted">Recarga: {cd}s</p>}
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- ajuda
export function HelpPanel({ onClose }: { onClose: () => void }) {
  return (
    <PanelFrame title="Como jogar" onClose={onClose} width={560}>
      <ul className="help-list">
        <li><Kbd>WASD</Kbd> / setas — andar · clique no chão — ir até lá</li>
        <li>Clique num inimigo ou <Kbd>Tab</Kbd> — mirar. Com alvo, você lança kunais sozinho.</li>
        <li><Kbd>1</Kbd> kunai · <Kbd>2</Kbd>/<Kbd>3</Kbd> jutsus elementais · <Kbd>4</Kbd>/<Kbd>5</Kbd> (<Kbd>F1</Kbd>/<Kbd>F2</Kbd>) fusões · <Kbd>6</Kbd> Kawarimi · <Kbd>7</Kbd> poção</li>
        <li><Kbd>H</Kbd> — caça automática (mata os alvos da missão e usa jutsus)</li>
        <li><Kbd>E</Kbd> — conversar com NPCs. O <b>!</b> amarelo indica quem você precisa visitar.</li>
        <li><Kbd>I</Kbd> mochila · <Kbd>T</Kbd> árvore shuriken · <Kbd>C</Kbd> shinobi · <Kbd>B</Kbd> viagem rápida · <Kbd>M</Kbd> som · <Kbd>+</Kbd>/<Kbd>-</Kbd> zoom</li>
        <li>Missões: 5 etapas = 1 saga; 3 sagas = 1 rank. Cada etapa dá +1 ponto shuriken, cada saga +2, cada rank +2.</li>
        <li>O jogo salva sozinho. Morrer não custa nada: você volta à Praça de Konoha.</li>
      </ul>
    </PanelFrame>
  );
}

// ----------------------------------------------------------------------------- diálogo
export function DialogBox({ npc, sprites, onClose }: { npc: NpcDef; sprites: SpriteBank; onClose: () => void }) {
  const [i, setI] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (cv.current) drawPortrait(cv.current, sprites.npc(npc.id), 5);
  }, [npc, sprites]);
  const last = i >= npc.lines.length - 1;
  function next() {
    if (last) onClose();
    else setI(i + 1);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Enter" || e.key === " " || e.key.toLowerCase() === "e") {
        e.preventDefault();
        e.stopPropagation();
        next();
      }
    }
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });
  return (
    <div className="dialog" onClick={next}>
      <div className="dialog-portrait">
        <canvas ref={cv} width={120} height={116} className="pixel" />
      </div>
      <div className="dialog-text">
        <strong>{npc.name} <small>{npc.title}</small></strong>
        <p>{npc.lines[i]}</p>
        <span className="dialog-next">{last ? "Fechar ▸ [E]" : "Continuar ▸ [E]"}</span>
      </div>
    </div>
  );
}
