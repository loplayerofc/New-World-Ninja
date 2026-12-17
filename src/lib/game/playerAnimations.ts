import { classicMotion } from "./classicPlayer";
import { mk, type Sheet } from "./art";

export type SkillAnimationNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type PlayerAnimation =
  | "idle"
  | "walk"
  | "run"
  | "attack"
  | `skill${SkillAnimationNumber}`
  | "dash"
  | "damage"
  | "death"
  | "victory"
  | "buff";

export interface AnimationClip {
  /** One transparent spritesheet per action; direction rows are S, W, E, N. */
  sheet: Sheet;
  frames: number;
  fps: number;
  loop: boolean;
}

export interface AnimatedPlayerSheet extends Sheet {
  /** World-space footprint in source pixels; the 64px art still occupies one 32px tile. */
  drawSize: number;
  clips: Record<PlayerAnimation, AnimationClip>;
}

interface ClipDefinition {
  id: PlayerAnimation;
  frames: number;
  fps: number;
  loop: boolean;
}

const SKILL_COLOURS = [
  "#ff7138", // 1 · fogo
  "#6bc6ff", // 2 · água
  "#b0ffe1", // 3 · vento
  "#d4a86d", // 4 · terra
  "#fff07a", // 5 · raio
  "#bd8bff", // 6 · yin
  "#fff0bd", // 7 · yang
  "#e7c46c", // 8 · fusão I
  "#cf91ff", // 9 · fusão II
  "#ff73aa", // 10 · linhagem
  "#8eeaff", // 11 · substituição
  "#91ffc1", // 12 · cura/consumível
] as const;

const DEFINITIONS: ClipDefinition[] = [
  { id: "idle", frames: 4, fps: 4, loop: true },
  { id: "walk", frames: 4, fps: 9, loop: true },
  { id: "run", frames: 6, fps: 14, loop: true },
  { id: "attack", frames: 5, fps: 16, loop: false },
  ...Array.from({ length: 12 }, (_, index) => ({
    id: `skill${index + 1}` as PlayerAnimation,
    frames: 6,
    fps: 14,
    loop: false,
  })),
  { id: "dash", frames: 5, fps: 18, loop: false },
  { id: "damage", frames: 3, fps: 12, loop: false },
  { id: "death", frames: 6, fps: 7, loop: false },
  { id: "victory", frames: 6, fps: 8, loop: false },
  { id: "buff", frames: 6, fps: 8, loop: true },
];

const SOURCE_POSES: Partial<Record<PlayerAnimation, number[]>> = {
  idle: [0, 0, 0, 0],
  walk: [0, 1, 2, 1],
  run: [1, 2, 1, 2, 1, 2],
  attack: [0, 3, 3, 2, 0],
  dash: [1, 2, 1, 2, 0],
  damage: [0, 3, 0],
  death: [0, 3, 2, 1, 1, 1],
  victory: [0, 3, 0, 3, 0, 0],
  buff: [0, 0, 0, 0, 0, 0],
};

const DIR_VECTOR: [number, number][] = [
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
];

function sourcePose(id: PlayerAnimation, frame: number): number {
  const poses = SOURCE_POSES[id] ?? [0, 3, 3, 2, 0, 0];
  return poses[frame % poses.length] ?? 0;
}

function pixel(g: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), size, size);
}

function frontPoint(dir: number, cell: number, distance: number): [number, number] {
  const [dx, dy] = DIR_VECTOR[dir];
  const center = cell / 2;
  return [center + dx * distance, center + dy * distance];
}

function drawSkillMotif(g: CanvasRenderingContext2D, id: PlayerAnimation, dir: number, frame: number, cell: number) {
  const match = id.match(/^skill(\d+)$/);
  if (!match) return;
  const skill = Number(match[1]);
  const phase = frame / 5;
  const scale = cell / 64;
  const [dx, dy] = DIR_VECTOR[dir];
  const [fx, fy] = frontPoint(dir, cell, cell * (0.19 + phase * 0.14));
  const colour = SKILL_COLOURS[skill - 1] ?? "#ffffff";
  const bright = "#fff9e8";
  const s = Math.max(1, Math.round(2 * scale));
  const trail = Math.max(1, Math.round(3 * scale));
  const spread = Math.round((frame % 3) * 2 * scale);

  g.save();
  g.globalAlpha = frame === 1 ? 0.72 : frame === 3 ? 1 : 0.82;

  switch (skill) {
    case 1: // kunai: metal glint moving out from the throwing hand
      pixel(g, fx, fy, s, bright);
      pixel(g, fx - dy * trail, fy + dx * trail, s, "#aebbd0");
      pixel(g, fx - dx * trail, fy - dy * trail, s, "#d8e2f2");
      break;
    case 2: // fire: layered ember cluster
      pixel(g, fx, fy, trail, "#fff1a8");
      pixel(g, fx - dx * s, fy - dy * s, trail, colour);
      pixel(g, fx + dy * (s + spread), fy - dx * (s + spread), s, "#ffb044");
      break;
    case 3: // water: droplets and a crisp ring
      pixel(g, fx, fy, trail, bright);
      pixel(g, fx - dx * trail, fy - dy * trail, s, colour);
      pixel(g, fx + dy * (s + spread), fy - dx * (s + spread), s, "#bdeeff");
      break;
    case 4: // wind: directional cutting streak
      pixel(g, fx, fy, trail * 2, bright);
      pixel(g, fx - dx * trail, fy - dy * trail, s, colour);
      pixel(g, fx + dy * trail, fy - dx * trail, s, colour);
      break;
    case 5: // earth: rising stone fragments
      pixel(g, fx, fy, trail, colour);
      pixel(g, fx - dx * trail, fy - dy * trail, trail, "#8a6942");
      pixel(g, fx + dy * (s + spread), fy - dx * (s + spread), s, "#e0c18a");
      break;
    case 6: // lightning: jagged fork
      pixel(g, fx, fy, s, bright);
      pixel(g, fx + dy * trail, fy - dx * trail, trail, colour);
      pixel(g, fx + dx * s + dy * trail, fy + dy * s - dx * trail, s, bright);
      break;
    case 7: // yin: dark core with violet edge
      pixel(g, fx, fy, trail, "#392352");
      pixel(g, fx - dx * s, fy - dy * s, s, colour);
      pixel(g, fx + dy * trail, fy - dx * trail, s, "#eee0ff");
      break;
    case 8: // yang: focused healing light
      pixel(g, fx, fy, trail, bright);
      pixel(g, fx - dx * trail, fy - dy * trail, s, colour);
      pixel(g, fx + dy * trail, fy - dx * trail, s, "#ffffff");
      break;
    case 9: // mokuton: leaf and living branch
      pixel(g, fx, fy, trail, "#416c3f");
      pixel(g, fx + dy * trail, fy - dx * trail, trail, colour);
      pixel(g, fx - dy * trail, fy + dx * trail, s, "#d4f0a1");
      break;
    case 10: // dojutsu: iris-like highlight
      pixel(g, fx, fy, trail, "#27172e");
      pixel(g, fx - dx * trail, fy - dy * trail, s, colour);
      pixel(g, fx + dy * s, fy - dx * s, s, "#fff2f6");
      break;
    case 11: // kawarimi: leaves and substitution flash
      pixel(g, fx, fy, trail, bright);
      pixel(g, fx - dx * trail, fy - dy * trail, s, colour);
      pixel(g, fx + dy * (s + spread), fy - dx * (s + spread), trail, "#5b9c59");
      break;
    case 12: // restorative technique / tonic
      pixel(g, fx, fy, trail, bright);
      pixel(g, fx - dx * s, fy - dy * s, s, colour);
      pixel(g, fx + dy * trail, fy - dx * trail, s, "#d9ffe8");
      break;
  }
  g.restore();
}

function drawActionMotif(g: CanvasRenderingContext2D, id: PlayerAnimation, dir: number, frame: number, cell: number) {
  const scale = cell / 64;
  const dot = Math.max(1, Math.round(2 * scale));
  const [dx, dy] = DIR_VECTOR[dir];
  const [fx, fy] = frontPoint(dir, cell, cell * (0.2 + frame * 0.025));

  if (id === "attack" && frame > 0 && frame < 4) {
    const x = fx + dx * frame * 2 * scale;
    const y = fy + dy * frame * 2 * scale;
    pixel(g, x, y, dot * 2, "#f4f5f7");
    pixel(g, x - dy * dot * 2, y + dx * dot * 2, dot, "#b9c5d8");
    pixel(g, x + dy * dot * 2, y - dx * dot * 2, dot, "#ffffff");
  } else if (id === "dash" && frame > 0 && frame < 4) {
    for (let i = 1; i <= 3; i++) {
      pixel(g, cell / 2 - dx * i * dot * 3, cell / 2 - dy * i * dot * 3, dot, i === 1 ? "#ffffff" : "#85dcff");
    }
  } else if (id === "damage" && frame === 1) {
    pixel(g, cell / 2 - dot * 5, cell / 2 - dot * 5, dot * 2, "#ff535d");
    pixel(g, cell / 2 + dot * 4, cell / 2 + dot * 2, dot, "#ffd5d6");
  } else if (id === "death" && frame >= 3) {
    pixel(g, cell / 2 - dot * 3, cell - dot * 5, dot * 6, "rgba(20,14,24,0.45)");
  } else if (id === "victory") {
    const positions = [[0, -16], [-12, -10], [12, -10], [-8, -21], [8, -21], [0, -27]] as const;
    const [x, y] = positions[frame] ?? positions[0];
    pixel(g, cell / 2 + x * scale, cell / 2 + y * scale, dot * 2, frame % 2 ? "#fff3bb" : "#e7b84e");
  } else if (id === "buff") {
    const orbit = (frame % 6) * (Math.PI / 3);
    const cx = cell / 2 + Math.round(Math.cos(orbit) * cell * 0.3);
    const cy = cell / 2 - Math.round(cell * 0.18) + Math.round(Math.sin(orbit) * cell * 0.18);
    pixel(g, cx, cy, dot * 2, frame % 2 ? "#e8fbff" : "#86dfff");
  }
}

function poseOffset(id: PlayerAnimation, frame: number, dir: number, cell: number): { x: number; y: number; angle: number; alpha: number } {
  const scale = cell / 64;
  const [dx, dy] = DIR_VECTOR[dir];
  switch (id) {
    case "idle":
      return { x: 0, y: frame === 1 ? -scale : 0, angle: 0, alpha: 1 };
    case "walk":
      return { x: Math.round(dx * (frame % 2) * scale), y: frame === 1 ? -2 * scale : frame === 3 ? -scale : 0, angle: 0, alpha: 1 };
    case "run":
      return { x: Math.round(dx * 1.5 * scale), y: [0, -2, -3, -1, 0, 1][frame] * scale, angle: dx * 0.035, alpha: 1 };
    case "attack":
      return { x: Math.round(dx * (frame === 2 ? 2 : frame === 3 ? scale : 0)), y: Math.round(dy * (frame === 2 ? 2 : 0)), angle: dx * (frame === 2 ? 0.045 : 0), alpha: 1 };
    case "dash":
      return { x: Math.round(dx * (frame - 2) * scale), y: Math.round(dy * (frame - 2) * scale), angle: dx * 0.04, alpha: 1 };
    case "damage":
      return { x: frame === 1 ? (dir % 2 ? 2 : -2) * scale : 0, y: frame === 1 ? -scale : 0, angle: 0, alpha: frame === 1 ? 0.82 : 1 };
    case "death":
      return { x: 0, y: Math.max(0, frame - 2) * 1.5 * scale, angle: frame < 3 ? 0 : (dir === 1 ? -1 : 1) * (frame - 2) * 0.12, alpha: Math.max(0.68, 1 - Math.max(0, frame - 3) * 0.1) };
    case "victory":
      return { x: 0, y: frame === 1 || frame === 2 ? -2 * scale : 0, angle: 0, alpha: 1 };
    case "buff":
      return { x: 0, y: frame % 2 ? -scale : 0, angle: 0, alpha: 1 };
    default:
      return { x: 0, y: 0, angle: 0, alpha: 1 };
  }
}

function bakeAnimationClip(base: Sheet, definition: ClipDefinition): AnimationClip {
  const cell = base.cell;
  const authored = classicMotion(base, definition.id);
  if (authored) {
    const fps = definition.id === "attack" ? 13 : definition.id === "dash" ? 12
      : definition.id.startsWith("skill") ? 10 : definition.fps;
    return { sheet: authored, frames: 4, fps, loop: definition.loop };
  }
  const [canvas, g] = mk(definition.frames * cell, 4 * cell);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingEnabled = false;

  for (let dir = 0; dir < 4; dir++) {
    for (let frame = 0; frame < definition.frames; frame++) {
      const frameX = frame * cell;
      const frameY = dir * cell;
      const pose = sourcePose(definition.id, frame);
      const offset = poseOffset(definition.id, frame, dir, cell);
      const [dx, dy] = DIR_VECTOR[dir];

      // Clip every transformed pose/effect to its own cell so neighboring
      // frames can never acquire stray pixels during rotation or overshoot.
      g.save();
      g.beginPath();
      g.rect(frameX, frameY, cell, cell);
      g.clip();
      g.save();
      g.globalAlpha = offset.alpha;
      g.translate(frameX + cell / 2 + offset.x, frameY + cell / 2 + offset.y);
      if (definition.id === "death" && frame >= 4) g.rotate(offset.angle + Math.PI / 2);
      else if (offset.angle) g.rotate(offset.angle);
      g.drawImage(base.canvas, pose * cell, dir * cell, cell, cell, -cell / 2, -cell / 2, cell, cell);
      g.restore();

      g.save();
      g.translate(frameX, frameY);
      drawSkillMotif(g, definition.id, dir, frame, cell);
      drawActionMotif(g, definition.id, dir, frame, cell);

      if (definition.id === "run" && frame % 2 === 1) {
        const s = Math.max(1, Math.round(cell / 32));
        pixel(g, cell / 2 - dx * 10 * s, cell / 2 - dy * 10 * s, s, "rgba(126,216,255,0.75)");
        pixel(g, cell / 2 - dx * 15 * s, cell / 2 - dy * 14 * s, s, "rgba(126,216,255,0.48)");
      }

      if (definition.id === "death" && frame >= 4) {
        g.globalAlpha = 0.55;
        g.fillStyle = "rgba(20,14,24,0.2)";
        g.fillRect(cell * 0.25, cell * 0.74, cell * 0.5, Math.max(1, cell * 0.035));
        g.globalAlpha = 1;
      }

      // Animação de antecipação/impacto/recuo nos doze jutsus.
      if (definition.id.startsWith("skill") && frame === 2) {
        const s = Math.max(1, Math.round(cell / 32));
        const handX = cell / 2 + dx * cell * 0.18;
        const handY = cell / 2 + dy * cell * 0.18;
        pixel(g, handX, handY, 2 * s, SKILL_COLOURS[Number(definition.id.slice(5)) - 1]);
      }
      g.restore();
      g.restore();
    }
  }

  return {
    sheet: { canvas, cell, drawSize: base.drawSize ?? 32 },
    frames: definition.frames,
    fps: definition.fps,
    loop: definition.loop,
  };
}

/** Bake only the selected clip for the creation-screen preview. */
export function bakePlayerAnimationClip(base: Sheet, animation: PlayerAnimation): AnimationClip {
  const definition = DEFINITIONS.find((clip) => clip.id === animation);
  if (!definition) throw new Error(`Unknown player animation: ${animation}`);
  return bakeAnimationClip(base, definition);
}

/**
 * Bake the full set of independently addressable transparent spritesheets for
 * gameplay. The preview can request one clip at a time with the function above.
 */
export function bakePlayerAnimationSheet(base: Sheet): AnimatedPlayerSheet {
  const clips = {} as Record<PlayerAnimation, AnimationClip>;
  for (const definition of DEFINITIONS) clips[definition.id] = bakeAnimationClip(base, definition);
  const idleSheet = clips.idle.sheet;
  return { ...idleSheet, drawSize: idleSheet.drawSize ?? 32, clips };
}

export function animationFrame(clip: AnimationClip, elapsedMs: number): number {
  const rawFrame = Math.floor(Math.max(0, elapsedMs) * clip.fps / 1000);
  if (clip.loop) return rawFrame % clip.frames;
  return Math.min(clip.frames - 1, rawFrame);
}
