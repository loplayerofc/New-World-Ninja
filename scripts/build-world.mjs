// Converte o mapa bruto do Narutibia (z7.bin + objetos + paleta) em um arquivo
// semântico compacto (public/world/world.bin) usado pelo renderizador procedural.
//
// uso: node scripts/build-world.mjs <pasta-web/idle do repositório original>
//
// Formato (little-endian):
//   "NTW1" | u32 w | u32 h | u32 x0 | u32 y0 | w*h*2 bytes
//   byte0: família(4 bits) | sombra(2 bits)<<4 | andável<<6 | temObjeto<<7
//   byte1: sólido(4 bits)  | variação(2 bits)<<4
import fs from "node:fs";
import path from "node:path";

const src = process.argv[2];
if (!src) throw new Error("informe a pasta web/idle do repositório original");

const pal = JSON.parse(fs.readFileSync(path.join(src, "data/palette.json"), "utf8"));
const bin = fs.readFileSync(path.join(src, "data/world/z7.bin"));
const obin = fs.readFileSync(path.join(src, "data/world/z7.objects.bin"));
const csv = fs.readFileSync(path.join(src, "data/tiles-referencia-visual.csv"), "utf8").split(/\r?\n/);

const W = bin.readUInt32LE(8);
const H = bin.readUInt32LE(12);
const X0 = bin.readUInt32LE(0);
const Y0 = bin.readUInt32LE(4);

// famílias de chão
const F = { VOID: 0, GRASS: 1, DIRT: 2, STONE: 3, WATER: 4, SAND: 5, SNOW: 6, WOOD: 7, BRICK: 8, LAVA: 9 };
// sólidos
const S = { NONE: 0, TREE: 1, HOUSE: 2, ROCK: 3, ROOF_CLAY: 4, ROOF_SLATE: 5, SANDSTONE: 6 };

const TREE_CIDS = new Set([15061, 3615, 3619, 3682, 15066, 5095, 9097, 15062]);
const WALL_CIDS = new Set([10612, 10613, 10614, 10610, 10709, 10710, 10711, 10935, 10936, 15401, 15402, 15404, 11693, 16934, 16935, 16263]);
const URBAN = { x0: 336, y0: 312, x1: 486, y1: 466 };

function rgb(hex) {
  const h = (hex || "#000000").replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function famFromColor(hex) {
  const [r, g, b] = rgb(hex);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const sat = mx - mn;
  const lum = (r + g + b) / 3;
  if (lum < 14) return F.VOID;
  if (lum > 190 && sat < 50) return F.SNOW;
  if (b > r + 25 && b >= g) return F.WATER;
  if (r > 150 && g < 110 && b < 90) return F.LAVA;
  if (g > r + 8 && g >= b + 15) return F.GRASS;
  if (r > 170 && g > 150 && b < 150 && sat > 30) return F.SAND;
  if (sat < 26) return F.STONE;
  return F.DIRT;
}

// overrides pela revisão visual (tiles-referencia-visual.csv)
const override = new Map();
for (const line of csv.slice(1)) {
  if (!line.trim()) continue;
  const cells = line.split(",");
  const cid = Number(cells[0]);
  const fam = (cells[5] || "").toLowerCase();
  if (!cid || !fam) continue;
  let f = null;
  if (fam.includes("agua")) f = F.WATER;
  else if (fam.includes("madeira")) f = F.WOOD;
  else if (fam.includes("tijolo")) f = F.BRICK;
  else if (fam.includes("pedra")) f = F.STONE;
  else if (fam.includes("areia")) f = F.SAND;
  else if (fam.includes("neve") || fam.includes("gelo")) f = F.SNOW;
  else if (fam.includes("lava")) f = F.LAVA;
  else if (fam.includes("grama") || fam.includes("musgo")) f = F.GRASS;
  else if (fam.includes("terra") || fam.includes("caminho")) f = F.DIRT;
  if (f !== null) override.set(cid, f);
}

// objetos por tile
const ocount = obin.readUInt32LE(24);
const objsAt = new Map();
for (let i = 0; i < ocount; i++) {
  const o = 28 + i * 10;
  const ti = obin.readUInt32LE(o);
  const cid = obin.readUInt16LE(o + 6);
  const fl = obin.readUInt16LE(o + 8);
  let a = objsAt.get(ti);
  if (!a) objsAt.set(ti, (a = []));
  a.push({ cid, fl });
}

function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

// 1ª passada: família + luminância por tile para calcular quartis de sombra por família
const fam = new Uint8Array(W * H);
const lum = new Float32Array(W * H);
const cids = new Uint16Array(W * H);
for (let i = 0; i < W * H; i++) {
  const o = 16 + i * 3;
  const cid = bin[o] | (bin[o + 1] << 8);
  cids[i] = cid;
  if (!cid) { fam[i] = F.VOID; continue; }
  const hex = pal[cid];
  const f = override.has(cid) ? override.get(cid) : famFromColor(hex);
  fam[i] = f;
  const c = rgb(hex);
  lum[i] = (c[0] + c[1] + c[2]) / 3;
}
const quart = {};
for (let f = 0; f < 10; f++) {
  const arr = [];
  for (let i = 0; i < W * H; i += 3) if (fam[i] === f && cids[i]) arr.push(lum[i]);
  arr.sort((a, b) => a - b);
  quart[f] = arr.length ? [arr[Math.floor(arr.length * 0.25)], arr[Math.floor(arr.length * 0.5)], arr[Math.floor(arr.length * 0.75)]] : [0, 0, 0];
}

const out = Buffer.alloc(20 + W * H * 2);
out.write("NTW1", 0, "ascii");
out.writeUInt32LE(W, 4);
out.writeUInt32LE(H, 8);
out.writeUInt32LE(X0, 12);
out.writeUInt32LE(Y0, 16);

const stats = { walk: 0, tree: 0, house: 0, rock: 0, roof: 0 };
for (let i = 0; i < W * H; i++) {
  const x = i % W, y = (i / W) | 0;
  const o = 16 + i * 3;
  const gfl = bin[o + 2];
  let f = fam[i];
  const objs = objsAt.get(i) || [];
  const blockObj = objs.filter((q) => q.fl & 1);
  const blocked = !cids[i] || (gfl & 1) !== 0 || blockObj.length > 0;
  let solid = S.NONE;
  const urban = x >= URBAN.x0 && x <= URBAN.x1 && y >= URBAN.y0 && y <= URBAN.y1;

  if (blocked && cids[i]) {
    // cor de referência: objeto bloqueante, senão chão
    const ref = blockObj.length ? blockObj[0].cid : cids[i];
    const hex = pal[ref] || pal[cids[i]];
    const [r, g, b] = rgb(hex);
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const isTree = TREE_CIDS.has(ref);
    const isWall = WALL_CIDS.has(ref);
    if (b > r + 25 && b >= g) {
      // água bloqueada (oceano, rios, bordas de água)
      f = F.WATER;
    } else if (f === F.WATER) {
      // chão d'água sem objeto: continua água
    } else if (sat < 28) {
      solid = S.ROCK;
    } else if (r > g + 22) {
      solid = S.ROOF_CLAY;
    } else if (b > g + 12 && r > g + 12) {
      solid = S.ROOF_SLATE;
    } else if (r > 170 && g > 150 && sat > 30) {
      solid = S.SANDSTONE;
    } else if (f === F.STONE || f === F.BRICK) {
      solid = urban ? S.HOUSE : S.ROCK;
    } else if (isTree) {
      solid = S.TREE;
    } else if (isWall || urban) {
      solid = S.HOUSE;
    } else if (f === F.SNOW) {
      solid = S.ROCK;
    } else {
      solid = S.TREE;
    }
  }

  // buracos do mapa (cid 0) viram paredão de rocha em vez de vazio preto
  if (!cids[i]) { solid = S.ROCK; f = F.STONE; }
  const walkable = !blocked && f !== F.VOID && f !== F.WATER && f !== F.LAVA;
  const q = quart[f];
  const L = lum[i];
  const shade = L < q[0] ? 0 : L < q[1] ? 1 : L < q[2] ? 2 : 3;
  const hasObj = objs.length > 0 && !blockObj.length ? 1 : 0;
  const v = hash(x, y) & 3;
  out[20 + i * 2] = (f & 15) | (shade << 4) | ((walkable ? 1 : 0) << 6) | (hasObj << 7);
  out[20 + i * 2 + 1] = (solid & 15) | (v << 4);
  if (walkable) stats.walk++;
  if (solid === S.TREE) stats.tree++;
  else if (solid === S.HOUSE) stats.house++;
  else if (solid === S.ROCK) stats.rock++;
  else if (solid) stats.roof++;
}

fs.mkdirSync("public/world", { recursive: true });
fs.writeFileSync("public/world/world.bin", out);
console.log("world.bin", out.length, stats, "quartis", JSON.stringify(quart));
