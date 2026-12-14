"use client";
import type { ReactNode } from "react";
import {
  ELEMENT_COLOR,
  ELEMENT_KANJI,
  RARITY_COLOR,
  villageById,
  type Element,
  type Fusion,
  type Rarity,
  type VillageId,
} from "@/lib/game/constants";

export function Crest({ village, size = 28 }: { village: VillageId; size?: number }) {
  const v = villageById(village);
  const c = v.accent;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label={v.country} className="crest">
      <circle cx="16" cy="16" r="15" fill="#10131c" stroke={c} strokeWidth="1.5" />
      {village === "konoha" && (
        <g fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 5 C24 9 25 19 16 27 C7 19 8 9 16 5 Z" fill={c} fillOpacity="0.2" />
          <path d="M16 27 L16 12 M16 12 C19 12 20 15 17 16 C14 17 13 14 15 13" />
        </g>
      )}
      {village === "suna" && (
        <g fill={c}>
          <path d="M9 7 H23 L16 16 Z" opacity="0.9" />
          <path d="M9 25 H23 L16 16 Z" opacity="0.55" />
        </g>
      )}
      {village === "kiri" && (
        <g fill="none" stroke={c} strokeWidth="2" strokeLinecap="round">
          <path d="M7 11 q3 -3 6 0 t6 0 t6 0" />
          <path d="M7 17 q3 -3 6 0 t6 0 t6 0" />
          <path d="M7 23 q3 -3 6 0 t6 0 t6 0" />
        </g>
      )}
      {village === "kumo" && (
        <g fill={c}>
          <circle cx="12" cy="18" r="5" />
          <circle cx="19" cy="16" r="6" />
          <circle cx="23" cy="20" r="4" />
          <rect x="8" y="19" width="18" height="5" />
        </g>
      )}
      {village === "iwa" && (
        <g fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round">
          <path d="M16 5 L26 13 L22 26 L10 26 L6 13 Z" fill={c} fillOpacity="0.2" />
          <path d="M16 5 L14 16 L19 20 L16 26" />
        </g>
      )}
    </svg>
  );
}

export function ElementGlyph({ el, size = 36, dim = false }: { el: Element; size?: number; dim?: boolean }) {
  const c = ELEMENT_COLOR[el];
  return (
    <span
      className="glyph"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.58,
        color: dim ? "#5a5f70" : "#fff",
        background: dim ? "#1a1d28" : `radial-gradient(circle at 35% 30%, ${c}, #151822 130%)`,
        borderColor: dim ? "#2a2f40" : c,
        boxShadow: dim ? "none" : `0 0 ${size / 3}px ${c}66`,
      }}
    >
      {ELEMENT_KANJI[el]}
    </span>
  );
}

export function FusionGlyph({ f, size = 36, dim = false }: { f: Fusion; size?: number; dim?: boolean }) {
  return (
    <span
      className="glyph fusion"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        color: dim ? "#5a5f70" : "#fff",
        background: dim ? "#1a1d28" : `conic-gradient(from 30deg, ${f.color}, ${f.color2}, ${f.color})`,
        borderColor: dim ? "#2a2f40" : f.color,
        boxShadow: dim ? "none" : `0 0 ${size / 3}px ${f.color2}88`,
      }}
    >
      <b>{ELEMENT_KANJI[f.a]}</b>
      <b>{ELEMENT_KANJI[f.b]}</b>
    </span>
  );
}

export function KunaiIcon({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="skill-svg">
      <g transform="rotate(-45 16 16)">
        <path d="M16 3 L20 12 L16 15 L12 12 Z" fill="#e8edf6" stroke="#10131c" strokeWidth="1" />
        <rect x="14.5" y="15" width="3" height="9" fill="#3a3640" />
        <circle cx="16" cy="27" r="3" fill="none" stroke="#c4382a" strokeWidth="2" />
      </g>
    </svg>
  );
}
export function KawarimiIcon({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="skill-svg">
      <rect x="9" y="7" width="14" height="20" rx="2" fill="#7a4e2c" stroke="#10131c" />
      <ellipse cx="16" cy="7" rx="7" ry="2.5" fill="#d8a870" stroke="#10131c" />
      <path d="M12 14 h8 M12 19 h8 M12 24 h8" stroke="#4a2e18" strokeWidth="1.5" />
      <path d="M3 10 q3 -4 6 0 M23 22 q3 4 6 0" stroke="#d8dce8" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
export function PotionIcon({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="skill-svg">
      <rect x="13" y="4" width="6" height="5" fill="#b08a5a" stroke="#10131c" />
      <path d="M13 9 L8 22 a5 5 0 0 0 5 6 h6 a5 5 0 0 0 5 -6 L19 9 Z" fill="#e0364a" stroke="#10131c" />
      <path d="M10 20 h12" stroke="#ff8a98" strokeWidth="2" />
      <circle cx="14" cy="23" r="1.5" fill="#fff" opacity="0.6" />
    </svg>
  );
}

export function ItemIcon({ itemId, rarity, count, size = 44, selected, onClick, title }: {
  itemId: number;
  rarity: Rarity;
  count?: number;
  size?: number;
  selected?: boolean;
  onClick?: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      className={`item-slot${selected ? " sel" : ""}`}
      style={{ width: size + 8, height: size + 8, borderColor: RARITY_COLOR[rarity], boxShadow: `inset 0 0 10px ${RARITY_COLOR[rarity]}44` }}
      onClick={onClick}
      title={title}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/items/${itemId}.gif`} alt="" width={size} height={size} style={{ imageRendering: "pixelated", objectFit: "contain" }} draggable={false} />
      {count !== undefined && count > 1 && <span className="item-count">{count}</span>}
    </button>
  );
}

export function Bar({ value, max, kind, label }: { value: number; max: number; kind: "hp" | "ck" | "xp" | "boss"; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={`bar bar-${kind}`}>
      <div className="bar-fill" style={{ width: `${pct}%` }} />
      <div className="bar-gloss" />
      <span className="bar-text">{label ?? `${Math.ceil(value)} / ${Math.ceil(max)}`}</span>
    </div>
  );
}

export function PanelFrame({ title, onClose, children, width = 560, className = "" }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  className?: string;
}) {
  return (
    <div className={`panel ${className}`} style={{ width }} role="dialog" aria-label={title}>
      <div className="panel-head">
        <span className="panel-title">{title}</span>
        <button className="panel-x" onClick={onClose} aria-label="Fechar">
          ✕
        </button>
      </div>
      <div className="panel-body">{children}</div>
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}
