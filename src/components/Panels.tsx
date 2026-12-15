import { useEffect, useRef, useState } from "react";
import {

  ELEMENT_LABEL,
  EQUIP_SLOTS,
  GROUP_LABEL,
  RANK_COLOR,
  RANK_LABEL,
  RARITY_COLOR,
  RARITY_LABEL,
  SHOP_STOCK,
  consumableEffect,
  equipBonus,
  villageById,
  xpToNext,
  type EquipSlot,
  type NpcDef,
  DOJUTSUS,
  rankIndex,
  MONSTERS,
} from "@/lib/game/constants";
import type { GameEngine } from "@/lib/game/engine";
import { drawPortrait } from "@/lib/game/art";
import type { SpriteBank } from "@/lib/game/sprites";
import { fmtTime } from "@/lib/client";
import { DojutsuIcon } from "./icons";
import { Bar, Crest, ItemIcon, Kbd, PanelFrame, RankEmblem } from "./ui";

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

// ----------------------------------------------------------------------------- personagem
export function CharacterPanel({ eng, sprites, onClose }: { eng: GameEngine; sprites: SpriteBank; onClose: () => void }) {
  const s = eng.save;
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (cv.current) drawPortrait(cv.current, sprites.player(s.look, s.rank, s.dojutsu ?? "nenhum"), 6);
  }, [sprites, s.look, s.rank, s.dojutsu]);
  const v = villageById(s.look.village);
  const m = eng.mission;
  return (
    <PanelFrame title="Shinobi" onClose={onClose} width={620}>
      <div className="char-layout">
        <div className="char-art">
          <div className="portrait-frame" style={{ borderColor: RANK_COLOR[s.rank] }}>
            <canvas ref={cv} width={160} height={150} className="pixel" />
          </div>
          <RankEmblem rank={s.rank} size={72} />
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
              <tr>
                <td>Linhagem</td>
                <td>
                  <span className="dj-row"><DojutsuIcon id={s.dojutsu ?? "nenhum"} stage={rankIndex(s.rank)} size={20} /> {DOJUTSUS[s.dojutsu ?? "nenhum"].stages[rankIndex(s.rank)]}</span>
                </td>
              </tr>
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
  const lvl = eng.save.level;
  const groups = Array.from(new Set(eng.travelDests.map((d) => d.group)));
  const rec = (lv?: [number, number]) => {
    if (!lv) return null;
    if (lvl < lv[0] - 4) return { t: "perigoso", c: "#ff7a7a" };
    if (lvl > lv[1] + 8) return { t: "fácil", c: "#8d93aa" };
    if (lvl >= lv[0] - 2) return { t: "recomendado", c: "#7be08a" };
    return { t: "desafiador", c: "#ffb04a" };
  };
  return (
    <PanelFrame title="Viagem rápida (Shunshin)" onClose={onClose} width={620}>
      <p className="hint">Vilas são zonas seguras. Zonas de caça mostram o nível sugerido. Não funciona em combate. Também dá para viajar pelo mapa (N).</p>
      <div className="travel-scroll">
        {groups.map((g) => (
          <div key={g} className="travel-group">
            <h4>{g}</h4>
            <div className="travel-list">
              {eng.travelDests.filter((d) => d.group === g).map((d) => {
                const r = rec(d.lv);
                return (
                  <button key={d.id} className="travel-btn" onClick={() => { if (eng.travel(d.id)) onClose(); }}>
                    <span className="tb-head">
                      {d.kind === "vila" && d.crest && <Crest village={d.crest} size={18} />}
                      <strong>{d.label}</strong>
                      {d.lv && <em className="tb-lv">Nv {d.lv[0]}-{d.lv[1]}</em>}
                      {r && <em className="tb-rec" style={{ color: r.c, borderColor: r.c }}>{r.t}</em>}
                    </span>
                    <small>{d.hint}{d.mobs ? ` · ${[...new Set(d.mobs)].map((m) => MONSTERS[m].plural).join(", ")}` : ""}</small>
                  </button>
                );
              })}
            </div>
          </div>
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
        <li><Kbd>Shift</Kbd> / <Kbd>Q</Kbd> — <b>Shunshin</b>: avanço relâmpago de 4 tiles com esquiva (12 chakra, recarga 3 s)</li>
        <li><b>Combo</b>: abates em sequência (janela de 9 s) dão até +50% de XP. <b className="yellow">★ Elite</b> (aura dourada) tem 2,6× vida, mas solta loot raro garantido e 3× recompensas.</li>
        <li><Kbd>N</Kbd> — mapa do mundo · <Kbd>O</Kbd> — configurações (volume, backup, controles touch)</li>
        <li><Kbd>J</Kbd> — <b>Diário</b>: objetivo atual, capítulos da história e <b>rever o tutorial</b>. Cada saga concluída revela um capítulo.</li>
        <li><Kbd>8</Kbd> / <Kbd>V</Kbd> — habilidade do seu <b>dojutsu</b> (Sharingan, Byakugan, Rinnegan, Tenseigan, Jōgan) ou Foco Shinobi.</li>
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
