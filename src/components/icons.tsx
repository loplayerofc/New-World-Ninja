import type { ReactNode } from "react";
import { ELEMENT_COLOR, type DojutsuId, type Element } from "@/lib/game/constants";

// ---------------------------------------------------------------------------------------------
// Ícones SVG próprios (sem kanji). Cada elemento tem sua arte; a interface usa um set de traço.
// ---------------------------------------------------------------------------------------------

const EL_GRAD: Record<Element, [string, string, string]> = {
  fogo: ["#fff0a0", "#ff7a1e", "#c4281a"],
  agua: ["#e6fbff", "#3aa0ff", "#1c4fb0"],
  vento: ["#f2fff8", "#8de8c0", "#2f9a8a"],
  terra: ["#f2dcae", "#c49556", "#6a4422"],
  raio: ["#ffffe0", "#ffe14a", "#e08a00"],
  yin: ["#ecdcff", "#a070ff", "#3a1a70"],
  yang: ["#ffffff", "#ffe9a0", "#e0a020"],
};

export function ElementIcon({ el, size = 32 }: { el: Element; size?: number }) {
  const [c0, c1, c2] = EL_GRAD[el];
  const id = `eg-${el}`;
  const stroke = "#150a06";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="el-icon">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c0} />
          <stop offset="0.45" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </linearGradient>
      </defs>
      {el === "fogo" && (
        <g>
          <path d="M16 2.5 C17.5 9 25 11 25 19.5 C25 25.5 21 29.5 16 29.5 C11 29.5 7 25.5 7 19.5 C7 15.5 9.5 13.5 10.5 10 C12 12 13 13 14.2 13 C14 9 15 6 16 2.5Z" fill={`url(#${id})`} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M16 16.5 C18.2 19.5 20.5 21 20.5 24 C20.5 26.6 18.5 28.2 16 28.2 C13.5 28.2 11.5 26.6 11.5 24 C11.5 21 14.6 19.8 16 16.5Z" fill="#fff2b0" opacity="0.95" />
        </g>
      )}
      {el === "agua" && (
        <g>
          <path d="M16 2.5 C20.5 9.5 26 13.5 26 20 A10 10 0 0 1 6 20 C6 13.5 11.5 9.5 16 2.5Z" fill={`url(#${id})`} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M9.5 20.5 q3.2 -3.2 6.5 0 t6.5 0" fill="none" stroke="#e8fbff" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M11 25 q2.6 -2.2 5 0 t5 0" fill="none" stroke="#bfe8ff" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
          <ellipse cx="11.6" cy="15.6" rx="1.5" ry="3.2" fill="#fff" opacity="0.55" transform="rotate(22 11.6 15.6)" />
        </g>
      )}
      {el === "vento" && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <g stroke={stroke} strokeWidth="5">
            <path d="M4 11 H19 a4.2 4.2 0 1 0 -4.2 -4.2" />
            <path d="M3 18 H24 a4.2 4.2 0 1 1 -4.2 4.2" />
            <path d="M8 25 H15" />
          </g>
          <g stroke={`url(#${id})`} strokeWidth="2.8">
            <path d="M4 11 H19 a4.2 4.2 0 1 0 -4.2 -4.2" />
            <path d="M3 18 H24 a4.2 4.2 0 1 1 -4.2 4.2" />
            <path d="M8 25 H15" />
          </g>
        </g>
      )}
      {el === "terra" && (
        <g>
          <path d="M3.5 28 L8.5 13 L12.5 20 L17 4.5 L22 19 L25.5 12.5 L29 28 Z" fill={`url(#${id})`} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M17 4.5 L14.6 19 L19.4 19 Z" fill="#fff0c8" opacity="0.5" />
          <path d="M8.5 13 L7 28 M25.5 12.5 L24 28" stroke="#3a2210" strokeWidth="0.9" opacity="0.5" />
        </g>
      )}
      {el === "yin" && (
        <g>
          <circle cx="16" cy="16" r="12.8" fill={`url(#${id})`} stroke={stroke} strokeWidth="1.3" />
          <path d="M16 3.2 A12.8 12.8 0 0 1 16 28.8 A6.4 6.4 0 0 1 16 16 A6.4 6.4 0 0 0 16 3.2Z" fill="#120824" />
          <circle cx="16" cy="9.6" r="2" fill="#ecdcff" />
          <circle cx="16" cy="22.4" r="2" fill="#120824" stroke="#a070ff" strokeWidth="0.8" />
          <path d="M8 8 q3 -4 8 -4" fill="none" stroke="#fff" strokeWidth="1" opacity="0.5" strokeLinecap="round" />
        </g>
      )}
      {el === "yang" && (
        <g>
          <g stroke="#7a4a00" strokeWidth="3.4" strokeLinecap="round">
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} transform={`rotate(${i * 45} 16 16)`} d="M16 2.4 V6.2" />
            ))}
          </g>
          <g stroke={`url(#${id})`} strokeWidth="1.8" strokeLinecap="round">
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} transform={`rotate(${i * 45} 16 16)`} d="M16 2.4 V6.2" />
            ))}
          </g>
          <circle cx="16" cy="16" r="8.6" fill={`url(#${id})`} stroke={stroke} strokeWidth="1.3" />
          <path d="M16 7.4 A8.6 8.6 0 0 1 16 24.6 A4.3 4.3 0 0 1 16 16 A4.3 4.3 0 0 0 16 7.4Z" fill="#fff" opacity="0.55" />
          <circle cx="16" cy="11.7" r="1.3" fill="#e0a020" />
        </g>
      )}
      {el === "raio" && (
        <g>
          <path d="M19.5 1.8 L6.5 18 H14 L10.8 30.2 L25.5 11.8 H17.6 Z" fill={`url(#${id})`} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M18.6 5.6 L11.4 16.2 H15.6" fill="none" stroke="#fffff0" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
        </g>
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------
// Dojutsus
// ---------------------------------------------------------------------------------------------
const Tomoe = ({ r = 0 }: { r?: number }) => (
  <g transform={`rotate(${r})`} fill="#0a0406">
    <circle cx="0" cy="-6.6" r="2.1" />
    <path d="M-2 -6.4 Q-4.8 -3.4 -1.6 -2.4 Q-2.6 -4.2 -0.9 -5.4 Z" />
  </g>
);

export function DojutsuIcon({ id, stage = 0, size = 32, active = false }: { id: DojutsuId; stage?: number; size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={`dj-icon${active ? " on" : ""}`}>
      <defs>
        <radialGradient id="dj-sh" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#ff5a4a" />
          <stop offset="0.7" stopColor="#c4101e" />
          <stop offset="1" stopColor="#6a0610" />
        </radialGradient>
        <radialGradient id="dj-rn" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#e8dcff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#6a50a8" stopOpacity="0.55" />
        </radialGradient>
        <radialGradient id="dj-tn" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#bfe8ff" />
          <stop offset="1" stopColor="#6aa8e8" />
        </radialGradient>
        <radialGradient id="dj-jg" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#d0fff8" />
          <stop offset="0.7" stopColor="#5ae0d0" />
          <stop offset="1" stopColor="#1a8a80" />
        </radialGradient>
        <radialGradient id="dj-by" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.75" stopColor="#dcdcf4" />
          <stop offset="1" stopColor="#a8a8d8" />
        </radialGradient>
      </defs>
      {(id === "sharingan" || id === "mangekyou") && (
        <g transform="translate(16 16)">
          <circle r="14.2" fill="url(#dj-sh)" stroke="#10040a" strokeWidth="1.4" />
          <circle r="9" fill="none" stroke="#10040a" strokeWidth="0.9" opacity="0.85" />
          {stage >= 3 || id === "mangekyou" ? (
            <g fill="#0a0406">
              <circle r="2.4" />
              {[0, 120, 240].map((a) => (
                <path key={a} transform={`rotate(${a})`} d="M0 -2.6 C5 -4 7.6 -8.6 3 -12.2 C4.6 -8 1.6 -6 0 -2.6Z" />
              ))}
            </g>
          ) : (
            <g>
              <circle r="2.2" fill="#0a0406" />
              {Array.from({ length: Math.max(1, stage + 1) }, (_, i) => (
                <Tomoe key={i} r={i * 120} />
              ))}
            </g>
          )}
        </g>
      )}
      {id === "byakugan" && (
        <g transform="translate(16 16)">
          <path d="M-15 0 Q0 -12.5 15 0 Q0 12.5 -15 0Z" fill="#14121e" opacity="0.5" />
          <circle r="12" fill="url(#dj-by)" stroke="#5a5a8a" strokeWidth="1.3" />
          <g stroke="#7c7cb4" strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.9">
            <path d="M-11 -2 L-6 -1 M-11 3 L-6 1.6 M11 -2 L6 -1 M11 3 L6 1.6" />
            <path d="M-8 -8 L-4.6 -4.6 M8 -8 L4.6 -4.6 M-8 8 L-4.6 4.6 M8 8 L4.6 4.6" />
          </g>
          <circle r="2.2" fill="#6a6aa0" opacity="0.7" />
          <circle r="0.9" fill="#2a2a50" />
        </g>
      )}
      {id === "ketsuryugan" && (
        <g transform="translate(16 16)">
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 45})`} d="M-2 -12.6 L0 -16 L2 -12.6Z" fill="#5a0a1a" />
          ))}
          <circle r="13" fill="#d0203c" stroke="#2a0610" strokeWidth="1.3" />
          <circle r="13" fill="url(#dj-sh)" opacity="0.7" />
          <path d="M0 -10 L3 0 L0 10 L-3 0Z" fill="#0a0206" />
          <circle r="1" fill="#ff8a98" />
        </g>
      )}
      {id === "senju" && (
        <g transform="translate(16 16)">
          <circle r="14" fill="#173a22" stroke="#0a1a10" strokeWidth="1.3" />
          <path d="M0 11 V0 M0 4 L-4 0 M0 6 L4 2" stroke="#8a5a2a" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="0" cy="-5" r="6.6" fill="#6ad07a" stroke="#1a5a2a" strokeWidth="1" />
          <circle cx="-3" cy="-7" r="2.4" fill="#a8f0b0" opacity="0.8" />
          <circle cx="4" cy="-3" r="2" fill="#3aa04a" />
        </g>
      )}
      {id === "yuki" && (
        <g transform="translate(16 16)">
          <circle r="14" fill="#1c4a78" stroke="#0a1a30" strokeWidth="1.3" />
          <g stroke="#e8faff" strokeWidth="1.8" strokeLinecap="round" fill="none">
            {[0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d="M0 -10 V10" />
                <path d="M0 -6 L-3 -9 M0 -6 L3 -9 M0 6 L-3 9 M0 6 L3 9" strokeWidth="1.3" />
              </g>
            ))}
          </g>
        </g>
      )}
      {id === "kaguya" && (
        <g transform="translate(16 16)">
          <circle r="14" fill="#3a3426" stroke="#14100a" strokeWidth="1.3" />
          {[-7, 0, 7].map((x, i) => (
            <path key={x} d={`M${x - 2.6} ${9} L${x} ${i === 1 ? -11 : -7} L${x + 2.6} 9Z`} fill="#f0eadc" stroke="#8a7a5a" strokeWidth="0.9" strokeLinejoin="round" />
          ))}
        </g>
      )}
      {id === "uzumaki" && (
        <g transform="translate(16 16)">
          <circle r="14" fill="#8a2a1a" stroke="#2a0a06" strokeWidth="1.3" />
          <path d="M0 0 C2 -3 6 -2 6 2 C6 8 -2 9 -7 4 C-11 -1 -8 -9 0 -10 C8 -11 13 -4 12 3" fill="none" stroke="#ffb08a" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
      {id === "rinnegan" && (
        <g transform="translate(16 16)">
          <circle r="14.2" fill="#b8a0e0" stroke="#10061e" strokeWidth="1.4" />
          <circle r="14.2" fill="url(#dj-rn)" />
          {[11.2, 8.4, 5.6, 2.9].map((r, i) => (
            <circle key={r} r={r} fill="none" stroke="#1a0c34" strokeWidth={i % 2 ? 0.8 : 1.3} />
          ))}
          <circle r="1.1" fill="#1a0c34" />
        </g>
      )}
      {id === "tenseigan" && (
        <g transform="translate(16 16)">
          <circle r="14.4" fill="url(#dj-tn)" stroke="#1a3a6a" strokeWidth="1.4" />
          <circle r="10.2" fill="none" stroke="#2a5aa0" strokeWidth="0.9" />
          <circle r="2.4" fill="#0a1a3a" />
          {[0, 120, 240].map((a) => (
            <g key={a} transform={`rotate(${a})`} fill="#2a5aa0">
              <circle cx="0" cy="-6.6" r="2" />
              <path d="M-2 -6.4 Q-4.4 -3.8 -1.6 -2.6 Q-2.4 -4.4 -0.9 -5.4Z" />
            </g>
          ))}
        </g>
      )}
      {id === "jougan" && (
        <g transform="translate(16 16)">
          <path d="M-15 0 Q0 -12 15 0 Q0 12 -15 0Z" fill="#0a1a1a" opacity="0.5" />
          <circle r="12.4" fill="url(#dj-jg)" stroke="#0a3a36" strokeWidth="1.3" />
          <path d="M0 -9.4 L3.2 0 L0 9.4 L-3.2 0Z" fill="#06201e" />
          <path d="M-12 0 H12" stroke="#06201e" strokeWidth="0.8" opacity="0.7" />
          <circle r="1.1" fill="#8ad8d0" />
        </g>
      )}
      {id === "nenhum" && (
        <g transform="translate(16 16)">
          <rect x="-14" y="-6" width="28" height="12" rx="2" fill="#2a4a9a" stroke="#10131c" strokeWidth="1.2" />
          <rect x="-9" y="-7.5" width="18" height="15" rx="2" fill="#c8d0e0" stroke="#10131c" strokeWidth="1.2" />
          <path d="M0 -4.6 C4 -2.4 4 3 0 5 C-4 3 -4 -2.4 0 -4.6Z" fill="none" stroke="#10131c" strokeWidth="1.1" />
          <path d="M0 5 V-1 M0 -1 c1.6 0 1.6 1.6 0 1.6" fill="none" stroke="#10131c" strokeWidth="1" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------
// Ícones de interface (traço)
// ---------------------------------------------------------------------------------------------
export type IconName =
  | "bag" | "shuriken" | "ninja" | "gate" | "map" | "gear" | "help" | "sound" | "mute" | "exit" | "menu"
  | "blade" | "dash" | "talk" | "auto" | "leaf" | "eye" | "book";

const PATHS: Record<IconName, ReactNode> = {
  bag: (
    <>
      <path d="M7.5 9.5 a4.5 4.5 0 0 1 9 0" />
      <path d="M6 9.5 h12 a1.5 1.5 0 0 1 1.5 1.5 v8 a2 2 0 0 1 -2 2 h-11 a2 2 0 0 1 -2 -2 v-8 A1.5 1.5 0 0 1 6 9.5Z" />
      <path d="M9 15 h6" />
      <path d="M12 6.4 V4.5" />
    </>
  ),
  shuriken: (
    <>
      <path d="M12 2.5 L14.2 9.8 L21.5 12 L14.2 14.2 L12 21.5 L9.8 14.2 L2.5 12 L9.8 9.8Z" />
      <circle cx="12" cy="12" r="1.8" />
    </>
  ),
  ninja: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M3.8 9.4 h16.4 v3.4 H3.8Z" fill="currentColor" fillOpacity="0.25" />
      <path d="M8.6 15.6 h.01 M15.4 15.6 h.01" strokeWidth="2.6" />
    </>
  ),
  gate: (
    <>
      <path d="M2.8 6.6 Q12 9 21.2 6.6" />
      <path d="M4.8 10.2 H19.2" />
      <path d="M7 10.2 V21 M17 10.2 V21" />
      <path d="M12 7.8 V10.2" />
    </>
  ),
  map: (
    <>
      <path d="M3 6.5 l6 -2 6 2 6 -2 v13 l-6 2 -6 -2 -6 2Z" />
      <path d="M9 4.5 v13 M15 6.5 v13" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.1" />
      <circle cx="12" cy="12" r="6.6" />
      <path d="M12 2.6 v3 M12 18.4 v3 M2.6 12 h3 M18.4 12 h3 M5.4 5.4 l2.1 2.1 M16.5 16.5 l2.1 2.1 M5.4 18.6 l2.1 -2.1 M16.5 7.5 l2.1 -2.1" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.4 9.6 a2.6 2.6 0 1 1 3.6 2.4 c-.9 .45 -1.1 1 -1.1 1.9" />
      <path d="M12 17.2 h.01" strokeWidth="2.4" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5 h3.5 L12 5.5 v13 L7.5 14.5 H4Z" />
      <path d="M15.2 9 a4.4 4.4 0 0 1 0 6 M17.6 6.4 a8 8 0 0 1 0 11.2" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5 h3.5 L12 5.5 v13 L7.5 14.5 H4Z" />
      <path d="M15.5 9.5 l5 5 M20.5 9.5 l-5 5" />
    </>
  ),
  exit: (
    <>
      <path d="M10 4 H5.5 a1 1 0 0 0 -1 1 v14 a1 1 0 0 0 1 1 H10" />
      <path d="M9.5 12 h11 M16.6 8 l4 4 -4 4" />
    </>
  ),
  menu: <path d="M4 7 h16 M4 12 h16 M4 17 h16" />,
  blade: (
    <>
      <path d="M20.5 3.5 L12.4 11.6 L10.4 9.6 Z" fill="currentColor" fillOpacity="0.3" />
      <path d="M10.4 9.6 L6.8 13.2" />
      <path d="M12.4 11.6 L8.8 15.2" />
      <circle cx="5" cy="19" r="2.6" />
      <path d="M13.5 6.5 L17.5 10.5" />
    </>
  ),
  dash: (
    <>
      <path d="M5 6.5 l6 5.5 -6 5.5" />
      <path d="M12.5 6.5 l6 5.5 -6 5.5" />
      <path d="M2 12 h2.2" />
    </>
  ),
  talk: (
    <>
      <path d="M4 5.5 h16 v10.5 h-8.2 l-4.2 3.8 V16 H4Z" />
      <path d="M8 9.5 h8 M8 12.5 h5" />
    </>
  ),
  auto: (
    <>
      <path d="M20 12 a8 8 0 1 1 -2.9 -6.2" />
      <path d="M20.2 3.8 v5.2 h-5.2" />
      <path d="M10 9.4 L15 12 L10 14.6Z" fill="currentColor" />
    </>
  ),
  leaf: (
    <>
      <path d="M12 3 C19 7 19 16 12 21 C5 16 5 7 12 3Z" />
      <path d="M12 21 V10 M12 10 c2.6 0 2.6 2.8 0 2.8 s-1.8 -1.8 0 -1.8" />
    </>
  ),
  book: (
    <>
      <path d="M5 4.5 h10.5 a2.5 2.5 0 0 1 2.5 2.5 v12.5 H8 a3 3 0 0 1 -3 -3Z" />
      <path d="M8 19.5 a3 3 0 0 1 -3 -3" />
      <path d="M9 8.6 h6 M9 11.8 h6" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12 Q12 4 21.5 12 Q12 20 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};

export function Icon({ name, size = 22, className = "", stroke = 1.8 }: { name: IconName; size?: number; className?: string; stroke?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`ui-icon ${className}`}
      aria-hidden
    >
      {PATHS[name]}
    </svg>
  );
}

export function elementColor(el: Element): string {
  return ELEMENT_COLOR[el];
}
