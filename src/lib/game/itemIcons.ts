// Ícones de item em pixel art gerados proceduralmente (substituem os GIFs do Tibia.spr).
import dropTable from "@/data/drop-table.json";
import importedItems from "@/assets/sprites/wonsr-items.json";
const importedItemUrls: Record<string, string> = importedItems;
import { RARITY_COLOR, type Rarity } from "./constants";

const OL = "#10131c";
const info = new Map<number, { name: string; group: string }>();
for (const p of dropTable.pool) info.set(p.itemId, { name: p.name, group: p.group });

const BLADE: Record<Rarity, string> = { comum: "#c4ccd8", incomum: "#9fe6b0", raro: "#8cc4ff", epico: "#d6aaff", lendario: "#ffdc6a" };

type G = CanvasRenderingContext2D;
const px = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const line = (g: G, x1: number, y1: number, x2: number, y2: number, w: number, c: string, cap: CanvasLineCap = "butt") => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = cap;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
};
const poly = (g: G, pts: [number, number][], fill: string, stroke = OL) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 1;
    g.lineJoin = "round";
    g.stroke();
  }
  g.fillStyle = fill;
  g.fill();
};
const circ = (g: G, x: number, y: number, r: number, fill: string, stroke?: string, lw = 1) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
};

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function potion(g: G, liquid: string, star = false) {
  px(g, 4, 5, 8, 10, OL);
  g.clearRect(4, 5, 1, 1);
  g.clearRect(11, 5, 1, 1);
  g.clearRect(4, 14, 1, 1);
  g.clearRect(11, 14, 1, 1);
  px(g, 6, 3, 4, 3, OL);
  px(g, 7, 3, 2, 3, "#dff3ff");
  px(g, 6, 1, 4, 2, OL);
  px(g, 7, 1, 2, 2, "#b08a5a");
  px(g, 5, 7, 6, 7, liquid);
  px(g, 5, 6, 6, 1, "#dff3ff");
  px(g, 5, 12, 6, 2, "rgba(0,0,0,0.25)");
  px(g, 6, 8, 1, 3, "rgba(255,255,255,0.6)");
  if (star) {
    px(g, 8, 8, 1, 3, "#fff6b0");
    px(g, 7, 9, 3, 1, "#fff6b0");
  }
}
function food(g: G) {
  poly(g, [[8, 2], [14, 13], [2, 13]], "#f6f3ea");
  px(g, 5, 10, 6, 4, OL);
  px(g, 6, 10, 4, 3, "#1c3a2a");
  px(g, 6, 5, 1, 4, "rgba(0,0,0,0.12)");
  circ(g, 8, 6, 0.8, "#e06a6a");
}
function bandage(g: G) {
  px(g, 3, 5, 10, 7, OL);
  px(g, 4, 5, 8, 7, "#f2eee2");
  for (let x = 5; x < 12; x += 2) px(g, x, 5, 1, 7, "#d8d2c0");
  px(g, 2, 7, 3, 3, "#f2eee2");
  px(g, 2, 7, 3, 1, OL);
  px(g, 2, 9, 3, 1, OL);
  px(g, 7, 7, 2, 3, "#e0364a");
  px(g, 6, 8, 4, 1, "#e0364a");
}
function ramen(g: G) {
  px(g, 2, 7, 12, 1, OL);
  px(g, 3, 5, 10, 3, "#f0c860");
  px(g, 4, 4, 3, 2, "#f0c860");
  circ(g, 5, 6, 1.6, "#fff", OL, 0.5);
  circ(g, 5, 6, 0.6, "#e07a8a");
  px(g, 9, 4, 3, 2, "#4a9a4a");
  px(g, 8, 5, 4, 1, "#3a2a1a");
  poly(g, [[2, 8], [14, 8], [12, 14], [4, 14]], "#d83a2a");
  px(g, 3, 9, 10, 1, "#ffd0b0");
  px(g, 13, 1, 1, 6, "#d8b070");
  px(g, 11, 2, 1, 5, "#d8b070");
}
function medkit(g: G) {
  px(g, 2, 4, 12, 10, OL);
  px(g, 3, 5, 10, 8, "#f4f4f0");
  px(g, 6, 2, 4, 2, OL);
  px(g, 7, 3, 2, 1, "#aaa");
  px(g, 7, 6, 2, 6, "#e0364a");
  px(g, 5, 8, 6, 2, "#e0364a");
}
function scroll(g: G, band: string) {
  px(g, 1, 5, 14, 7, OL);
  px(g, 3, 5, 10, 7, "#efe2bc");
  px(g, 1, 4, 3, 9, "#a8794a");
  px(g, 12, 4, 3, 9, "#a8794a");
  px(g, 1, 4, 3, 1, "#d4a070");
  px(g, 12, 4, 3, 1, "#d4a070");
  px(g, 3, 8, 10, 2, band);
  px(g, 5, 6, 6, 1, "rgba(80,50,20,0.35)");
  px(g, 5, 11, 6, 1, "rgba(80,50,20,0.35)");
}
function seal(g: G, c = "#c4382a") {
  px(g, 3, 2, 10, 12, OL);
  px(g, 4, 3, 8, 10, "#f2e8c8");
  px(g, 6, 4, 4, 1, c);
  px(g, 7, 4, 2, 7, c);
  px(g, 5, 7, 6, 1, c);
  px(g, 5, 10, 6, 1, c);
  px(g, 6, 12, 1, 1, c);
  px(g, 9, 12, 1, 1, c);
}
function rope(g: G) {
  circ(g, 8, 8, 6, "#c9a070", OL, 1);
  circ(g, 8, 8, 4, "", "#8a6a40", 1);
  circ(g, 8, 8, 2, "", "#e0c090", 1);
  line(g, 11, 12, 15, 14, 1.4, "#c9a070");
}
function herb(g: G) {
  line(g, 8, 15, 8, 6, 1, "#2a6a2a");
  poly(g, [[8, 8], [3, 4], [6, 9]], "#4fae4f");
  poly(g, [[8, 6], [13, 2], [10, 8]], "#63c463");
  poly(g, [[8, 10], [13, 7], [10, 12]], "#4fae4f");
  poly(g, [[8, 5], [7, 1], [9, 1]], "#7ad87a");
}
function root(g: G) {
  line(g, 3, 13, 8, 4, 3, OL, "round");
  line(g, 3, 13, 8, 4, 1.6, "#b08050", "round");
  line(g, 8, 4, 13, 12, 3, OL, "round");
  line(g, 8, 4, 13, 12, 1.6, "#9a6a40", "round");
  line(g, 6, 9, 11, 9, 2, OL, "round");
  line(g, 6, 9, 11, 9, 1, "#c9a070", "round");
}
function ink(g: G) {
  px(g, 3, 6, 10, 8, OL);
  px(g, 4, 7, 8, 6, "#26283a");
  px(g, 5, 4, 6, 3, OL);
  px(g, 6, 5, 4, 2, "#5a5d78");
  px(g, 5, 8, 1, 3, "rgba(255,255,255,0.35)");
  line(g, 12, 3, 14, 0, 1.2, "#a8794a");
  px(g, 11, 3, 2, 2, "#111");
}
function shards(g: G) {
  poly(g, [[3, 12], [6, 5], [8, 12]], "#9aa4b4");
  poly(g, [[7, 13], [10, 3], [13, 12]], "#c4ccd8");
  poly(g, [[2, 14], [10, 14], [6, 12]], "#707a8a");
  px(g, 9, 5, 1, 4, "rgba(255,255,255,0.6)");
}
function vial(g: G, c: string) {
  px(g, 6, 2, 4, 2, OL);
  px(g, 7, 2, 2, 2, "#b08a5a");
  px(g, 5, 4, 6, 10, OL);
  px(g, 6, 4, 4, 10, "#d8ecf4");
  px(g, 6, 7, 4, 6, c);
  px(g, 6, 7, 4, 1, "rgba(255,255,255,0.4)");
  px(g, 6, 5, 1, 5, "rgba(255,255,255,0.6)");
}
function gem(g: G, c: string) {
  poly(g, [[8, 1], [14, 6], [11, 14], [5, 14], [2, 6]], c);
  poly(g, [[8, 1], [11, 6], [8, 14], [5, 6]], "rgba(255,255,255,0.25)", "");
  px(g, 5, 4, 2, 2, "rgba(255,255,255,0.7)");
}
function orb(g: G, c: string) {
  const grd = g.createRadialGradient(8, 8, 1, 8, 8, 8);
  grd.addColorStop(0, "#fff");
  grd.addColorStop(0.35, c);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 16, 16);
  circ(g, 8, 8, 4.2, c, OL, 1);
  circ(g, 8, 8, 2.2, "", "#fff", 0.8);
  px(g, 6, 6, 2, 2, "rgba(255,255,255,0.8)");
}
function kunai(g: G, blade: string) {
  line(g, 5, 11, 9, 7, 3.4, OL, "round");
  line(g, 5, 11, 9, 7, 2, "#2a2d3a");
  poly(g, [[8, 8], [13, 2], [14, 3], [9, 9]], blade);
  line(g, 9, 7, 13, 3, 1.1, blade);
  circ(g, 3.5, 12.5, 2.2, "", OL, 2.2);
  circ(g, 3.5, 12.5, 2.2, "", "#9aa4b4", 1);
}
function shuriken(g: G, c: string) {
  poly(g, [[8, 0.5], [10.2, 5.8], [15.5, 8], [10.2, 10.2], [8, 15.5], [5.8, 10.2], [0.5, 8], [5.8, 5.8]], c);
  poly(g, [[8, 2.5], [9.3, 6.7], [8, 8]], "rgba(255,255,255,0.35)", "");
  circ(g, 8, 8, 1.6, OL);
  circ(g, 8, 8, 0.7, "#555");
}
function bomb(g: G) {
  seal(g, "#d8321e");
  line(g, 8, 2, 11, 0, 1, "#d09a3a");
  px(g, 11, 0, 2, 1, "#ff9a2a");
  px(g, 12, 0, 1, 1, "#fff0a0");
}
function senbon(g: G, c: string) {
  for (const o of [-3, 0, 3]) {
    line(g, 3 + o + 3, 14, 11 + o - 1, 2, 2, OL);
    line(g, 3 + o + 3, 14, 11 + o - 1, 2, 1, c);
  }
}
function spike(g: G, c: string) {
  line(g, 2, 14, 13, 3, 3.4, OL, "round");
  line(g, 2, 14, 13, 3, 1.8, c, "round");
  line(g, 2.5, 13.5, 5.5, 10.5, 2.4, "#5a3a22");
}
function sword(g: G, blade: string, big = false) {
  const w = big ? 4.6 : 3.4;
  line(g, 4, 12, 13, 3, w, OL);
  line(g, 4, 12, 13, 3, w - 1.6, blade);
  line(g, 5, 11, 12, 4, 0.8, "rgba(255,255,255,0.7)");
  line(g, 3.2, 8.8, 7.6, 13.2, 2, OL, "round");
  line(g, 3.6, 9.2, 7.2, 12.8, 1, "#e0b84a", "round");
  line(g, 1.5, 14.5, 4.5, 11.5, 3, OL, "round");
  line(g, 1.5, 14.5, 4.5, 11.5, 1.6, "#7a4a2a", "round");
}
function glove(g: G, c: string) {
  px(g, 3, 3, 10, 8, OL);
  px(g, 4, 4, 8, 6, c);
  for (const x of [5, 7, 9]) px(g, x, 4, 1, 3, "rgba(0,0,0,0.25)");
  px(g, 3, 11, 10, 4, OL);
  px(g, 4, 11, 8, 3, "#3a4258");
  px(g, 4, 11, 8, 1, "#6a7390");
  px(g, 5, 5, 6, 1, "rgba(255,255,255,0.3)");
}
function chain(g: G, blade: string) {
  g.strokeStyle = OL;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(10, 9, 4.5, Math.PI * 1.1, Math.PI * 2.1);
  g.stroke();
  g.strokeStyle = blade;
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(10, 9, 4.5, Math.PI * 1.1, Math.PI * 2.1);
  g.stroke();
  line(g, 3, 14, 6, 10, 2.4, "#7a4a2a", "round");
  for (let i = 0; i < 4; i++) px(g, 2 + i, 3 + (i % 2), 1, 1, "#aab");
  circ(g, 2, 3, 1.5, "", "#c4ccd8", 1);
}
function vest(g: G, c: string, trim: string, cloud = false) {
  poly(g, [[3, 2], [6, 2], [8, 4], [10, 2], [13, 2], [15, 6], [12.5, 8], [12.5, 14], [3.5, 14], [3.5, 8], [1, 6]], c);
  line(g, 8, 4, 8, 14, 1, trim);
  px(g, 4, 10, 3, 3, "rgba(0,0,0,0.25)");
  px(g, 9, 10, 3, 3, "rgba(0,0,0,0.25)");
  px(g, 3, 2, 3, 1, "rgba(255,255,255,0.25)");
  if (cloud) {
    circ(g, 5.5, 11, 1.2, "#e0364a");
    circ(g, 10.5, 11, 1.2, "#e0364a");
  }
}
function cloak(g: G, c: string, trim: string) {
  poly(g, [[5, 2], [11, 2], [13, 5], [15, 14], [1, 14], [3, 5]], c);
  poly(g, [[5, 2], [11, 2], [8, 7]], trim);
  line(g, 8, 7, 8, 14, 1, "rgba(0,0,0,0.3)");
  px(g, 7, 7, 2, 1, "#e0b84a");
}
function boots(g: G, c: string) {
  poly(g, [[2, 4], [6, 4], [6, 11], [8, 12], [8, 14], [2, 14]], c);
  poly(g, [[9, 3], [13, 3], [13, 10], [15, 11], [15, 13], [9, 13]], c);
  px(g, 2, 13, 6, 1, "rgba(0,0,0,0.35)");
  px(g, 9, 12, 6, 1, "rgba(0,0,0,0.35)");
  px(g, 2, 5, 4, 1, "#dfe6f0");
  px(g, 9, 4, 4, 1, "#dfe6f0");
}
function headband(g: G, cloth: string, plate: string) {
  px(g, 0, 6, 16, 4, OL);
  px(g, 0, 7, 16, 2, cloth);
  poly(g, [[3, 4], [13, 4], [13, 12], [3, 12]], plate);
  px(g, 4, 5, 8, 1, "rgba(255,255,255,0.5)");
  g.strokeStyle = OL;
  g.lineWidth = 0.9;
  g.beginPath();
  g.arc(8, 8, 2.2, 0, Math.PI * 1.6);
  g.stroke();
  px(g, 8, 8, 1, 1, OL);
  line(g, 13, 10, 15, 14, 1.5, cloth);
  line(g, 12, 10, 13, 15, 1.5, cloth);
}
function ring(g: G, band: string, gemc: string) {
  circ(g, 8, 9, 5, "", OL, 3);
  circ(g, 8, 9, 5, "", band, 1.4);
  poly(g, [[8, 1], [11, 4], [8, 6], [5, 4]], gemc);
  px(g, 7, 2, 1, 2, "rgba(255,255,255,0.8)");
}
function bracelet(g: G, c: string, trim: string) {
  g.save();
  g.translate(8, 8);
  g.scale(1, 0.8);
  circ(g, 0, 0, 6, "", OL, 4);
  circ(g, 0, 0, 6, "", c, 2.2);
  g.restore();
  px(g, 7, 2, 3, 2, trim);
  px(g, 7, 2, 3, 1, "rgba(255,255,255,0.5)");
}
function necklace(g: G, c: string, pend: string) {
  g.strokeStyle = c;
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(2, 2);
  g.quadraticCurveTo(8, 12, 14, 2);
  g.stroke();
  poly(g, [[8, 8], [11, 11], [8, 15], [5, 11]], pend);
  px(g, 7, 10, 1, 2, "rgba(255,255,255,0.7)");
}
function belt(g: G, c: string) {
  px(g, 0, 6, 16, 4, OL);
  px(g, 0, 7, 16, 2, c);
  px(g, 6, 5, 4, 6, OL);
  px(g, 7, 6, 2, 4, "#e0b84a");
  px(g, 8, 8, 1, 1, OL);
  px(g, 2, 9, 1, 1, "rgba(0,0,0,0.3)");
}
function badge(g: G, c: string) {
  circ(g, 8, 8, 7, c, OL, 1.2);
  circ(g, 8, 8, 5, "", "rgba(255,255,255,0.6)", 0.8);
  g.strokeStyle = OL;
  g.lineWidth = 1;
  g.beginPath();
  g.arc(8, 8, 2.6, 0, Math.PI * 1.7);
  g.stroke();
  px(g, 8, 8, 1, 1, OL);
}
function mask(g: G) {
  poly(g, [[3, 2], [13, 2], [14, 8], [11, 14], [5, 14], [2, 8]], "#f4f0e6");
  px(g, 4, 6, 3, 2, OL);
  px(g, 9, 6, 3, 2, OL);
  px(g, 3, 4, 3, 1, "#d8321e");
  px(g, 10, 4, 3, 1, "#d8321e");
  px(g, 7, 9, 2, 2, "rgba(0,0,0,0.25)");
  px(g, 6, 12, 4, 1, "#d8321e");
}
function sealStamp(g: G, c: string) {
  circ(g, 8, 8, 7, "#2a2030", OL, 1.2);
  circ(g, 8, 8, 6, c);
  px(g, 5, 5, 6, 1, "#fff");
  px(g, 7, 5, 2, 7, "#fff");
  px(g, 5, 8, 6, 1, "#fff");
  px(g, 5, 11, 6, 1, "#fff");
}
function statue(g: G, c: string) {
  poly(g, [[3, 14], [3, 5], [5, 2], [11, 2], [13, 5], [13, 14]], c);
  px(g, 4, 6, 3, 2, OL);
  px(g, 9, 6, 3, 2, OL);
  px(g, 5, 6, 1, 1, "#c07aff");
  px(g, 10, 6, 1, 1, "#c07aff");
  px(g, 6, 10, 4, 1, OL);
  px(g, 3, 13, 10, 1, "rgba(0,0,0,0.3)");
}

type Shape =
  | "potion" | "food" | "bandage" | "ramen" | "medkit" | "scroll" | "seal" | "rope" | "herb" | "ink" | "root" | "shards" | "vial" | "gem"
  | "orb" | "kunai" | "shuriken" | "bomb" | "senbon" | "spike" | "sword" | "bigsword" | "glove" | "chain" | "vest" | "boots" | "cloak"
  | "headband" | "ring" | "bracelet" | "necklace" | "belt" | "badge" | "mask" | "stamp" | "statue";

function shapeOf(name: string, group: string): Shape {
  const n = name.toLowerCase();
  const has = (...k: string[]) => k.some((x) => n.includes(x));
  if (group === "consumivel") {
    if (has("onigiri")) return "food";
    if (has("bandagem")) return "bandage";
    if (has("ramen")) return "ramen";
    if (has("kit medico")) return "medkit";
    return "potion";
  }
  if (group === "jutsu") return "scroll";
  if (group === "material") {
    if (has("papel", "lacre")) return "seal";
    if (has("pergaminho")) return "scroll";
    if (has("corda")) return "rope";
    if (has("erva")) return "herb";
    if (has("raiz")) return "root";
    if (has("tinta")) return "ink";
    if (has("fragmento de ferramenta")) return "shards";
    if (has("vial", "ampola")) return "vial";
    if (has("essencia")) return "orb";
    return "gem";
  }
  if (group === "ferramenta") {
    if (has("papel explosivo")) return "bomb";
    if (has("senbon")) return "senbon";
    if (has("bo shuriken", "estilete")) return "spike";
    if (has("kunai")) return "kunai";
    return "shuriken";
  }
  if (group === "arma") {
    if (has("luva")) return "glove";
    if (has("kusarigama")) return "chain";
    if (has("nuibari")) return "spike";
    if (has("nodachi", "kubikiri", "samehada", "kusanagi", "hiramekarei", "kabutowari", "shibuki")) return "bigsword";
    return "sword";
  }
  if (group === "armadura") {
    if (has("sandalia")) return "boots";
    if (has("manto", "traje", "jaqueta")) return "cloak";
    return "vest";
  }
  if (group === "acessorio") {
    if (has("bandana", "tiara", "cinta")) return "headband";
    if (has("anel")) return "ring";
    if (has("pulseira", "bracelete", "corrente")) return "bracelet";
    if (has("colar")) return "necklace";
    return "belt";
  }
  if (has("mascara")) return "mask";
  if (has("emblema", "distintivo")) return "badge";
  if (has("estatua")) return "statue";
  return "stamp";
}

function potionColor(n: string): string {
  if (n.includes("chakra")) return "#3a8cff";
  if (n.includes("antidoto")) return "#4ac46a";
  if (n.includes("sapo")) return "#7ad84a";
  if (n.includes("elixir") || n.includes("major")) return "#b04aff";
  return "#e0364a";
}
function scrollBand(n: string): string {
  if (n.includes("katon") || n.includes("gokakyu") || n.includes("amaterasu")) return "#e0501e";
  if (n.includes("suiton") || n.includes("suiryudan")) return "#3a8cff";
  if (n.includes("doton")) return "#a07040";
  if (n.includes("chidori")) return "#ffe14a";
  if (n.includes("rasen")) return "#4ac8ff";
  if (n.includes("kamui") || n.includes("tsukuyomi")) return "#8a3aff";
  if (n.includes("chibaku")) return "#6a6a7a";
  return "#c4382a";
}
const PALETTE = ["#3f6b4f", "#2a4a9a", "#7a2a2a", "#4a3a6a", "#6a4a2a", "#2f2f3a", "#8a8a96", "#c9722a"];

const cache = new Map<string, string>();

export function itemIconUrl(itemId: number, rarity: Rarity): string {
  // Game IDs stay unchanged: this table was resolved through the source OTB.
  const imported = importedItemUrls[String(itemId)];
  if (imported) return imported;
  const key = `${itemId}:${rarity}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const meta = info.get(itemId) ?? { name: `item ${itemId}`, group: "consumivel" };
  const n = meta.name.toLowerCase();
  const shape = shapeOf(meta.name, meta.group);
  const cv = document.createElement("canvas");
  cv.width = 32;
  cv.height = 32;
  const g = cv.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.scale(2, 2);

  // brilho de raridade ao fundo
  const rc = RARITY_COLOR[rarity];
  const bg = g.createRadialGradient(8, 9, 1, 8, 9, 9);
  bg.addColorStop(0, rc + "40");
  bg.addColorStop(1, rc + "00");
  g.fillStyle = bg;
  g.fillRect(0, 0, 16, 16);

  const blade = BLADE[rarity];
  const col = PALETTE[hashStr(meta.name) % PALETTE.length];
  switch (shape) {
    case "potion": potion(g, potionColor(n), n.includes("elixir") || n.includes("major") || n.includes("sapo")); break;
    case "food": food(g); break;
    case "bandage": bandage(g); break;
    case "ramen": ramen(g); break;
    case "medkit": medkit(g); break;
    case "scroll": scroll(g, scrollBand(n)); break;
    case "seal": seal(g, n.includes("lacre") ? "#3a6ac4" : "#c4382a"); break;
    case "rope": rope(g); break;
    case "herb": herb(g); break;
    case "ink": ink(g); break;
    case "root": root(g); break;
    case "shards": shards(g); break;
    case "vial": vial(g, n.includes("puro") ? "#b04aff" : "#4ac46a"); break;
    case "gem": gem(g, n.includes("uzumaki") ? "#e0364a" : n.includes("aficao") ? "#c07aff" : "#4ac8ff"); break;
    case "orb": orb(g, "#ff8a2a"); break;
    case "kunai": kunai(g, blade); break;
    case "shuriken": shuriken(g, blade); break;
    case "bomb": bomb(g); break;
    case "senbon": senbon(g, blade); break;
    case "spike": spike(g, blade); break;
    case "sword": sword(g, blade); break;
    case "bigsword": sword(g, blade, true); break;
    case "glove": glove(g, n.includes("treino") ? "#c98f5f" : "#8a93a8"); break;
    case "chain": chain(g, blade); break;
    case "vest": vest(g, n.includes("konoha") ? "#3f6b4f" : n.includes("anbu") ? "#6e7180" : n.includes("pesado") ? "#4a4f60" : n.includes("jonin") ? "#2f4f3a" : col, "#e8e8e8"); break;
    case "cloak":
      if (n.includes("akatsuki")) { cloak(g, "#16161e", "#2a2a36"); circ(g, 6, 12, 1.2, "#e0364a"); circ(g, 10, 11, 1.2, "#e0364a"); }
      else if (n.includes("sennin")) cloak(g, "#c9722a", "#e8d08a");
      else if (n.includes("uzumaki")) cloak(g, "#d8661e", "#2a2a36");
      else cloak(g, col, "#d8dce8");
      break;
    case "boots": boots(g, "#2a4a9a"); break;
    case "headband": headband(g, n.includes("tiara") ? "#c9a24a" : "#2a4a9a", n.includes("tiara") ? "#e8d08a" : "#c4ccd8"); break;
    case "ring": ring(g, "#e0b84a", n.includes("uchiha") ? "#e0364a" : n.includes("rinnegan") ? "#b04aff" : "#4ac8ff"); break;
    case "bracelet": bracelet(g, n.includes("aco") ? "#9aa4b4" : n.includes("selado") ? "#b04aff" : "#c9a070", "#e0b84a"); break;
    case "necklace": necklace(g, "#c9a070", n.includes("senju") ? "#4ac46a" : "#e0364a"); break;
    case "belt": belt(g, "#8a6a40"); break;
    case "badge": badge(g, n.includes("jonin") ? "#4a8a5a" : "#c4382a"); break;
    case "mask": mask(g); break;
    case "statue": statue(g, "#6a5a8a"); break;
    default: sealStamp(g, n.includes("kyuubi") ? "#ff6a2a" : "#c4382a");
  }
  if (rarity === "lendario" || rarity === "epico") {
    px(g, 13, 2, 1, 1, "#fff");
    px(g, 12, 3, 3, 1, "rgba(255,255,255,0.6)");
    px(g, 13, 4, 1, 1, "#fff");
  }
  const url = cv.toDataURL("image/png");
  cache.set(key, url);
  return url;
}
