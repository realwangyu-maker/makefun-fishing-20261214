// fish.js — the species of Emberfin Cove, how one is hooked, and how it is drawn.
// Spots: "dock" | "reeds" | "deep".  Times: "dawn" | "day" | "dusk" | "night".
export const SPECIES = [
  { id: "minnow",   name: "Copper Minnow",   rarity: "common",    kg: [0.1, 0.4],  coinsPerKg: 22,  fight: 0.25, body: "#c98a4b", belly: "#f2d5a0", fin: "#a86a30", spots: ["dock", "reeds"],        times: ["dawn", "day", "dusk"] },
  { id: "perch",    name: "Striped Perch",   rarity: "common",    kg: [0.3, 1.1],  coinsPerKg: 30,  fight: 0.4,  body: "#7fae56", belly: "#e8efc8", fin: "#557c38", stripes: true, spots: ["dock", "reeds"], times: ["day", "dusk"] },
  { id: "bluegill", name: "Dusk Bluegill",   rarity: "common",    kg: [0.2, 0.8],  coinsPerKg: 34,  fight: 0.35, body: "#4b7fae", belly: "#f0b25e", fin: "#33597c", spots: ["reeds", "dock"],        times: ["dusk", "dawn"] },
  { id: "trout",    name: "Ember Trout",     rarity: "uncommon",  kg: [0.6, 2.4],  coinsPerKg: 52,  fight: 0.6,  body: "#b85c38", belly: "#f6c177", fin: "#8c3f22", speckles: true, spots: ["dock", "deep"], times: ["dawn", "dusk"] },
  { id: "pike",     name: "Reed Pike",       rarity: "uncommon",  kg: [1.2, 4.5],  coinsPerKg: 48,  fight: 0.75, body: "#5d7a3a", belly: "#dfe6b8", fin: "#415c28", long: true, spots: ["reeds"],              times: ["day", "dusk"] },
  { id: "catfish",  name: "Mudwhisker",      rarity: "uncommon",  kg: [1.5, 6.0],  coinsPerKg: 42,  fight: 0.85, body: "#5a5f73", belly: "#b9bcc9", fin: "#3f4356", whiskers: true, spots: ["deep", "dock"],  times: ["dusk", "night"] },
  { id: "koi",      name: "Lantern Koi",     rarity: "rare",      kg: [1.0, 3.5],  coinsPerKg: 130, fight: 0.7,  body: "#e8e3d5", belly: "#ffffff", fin: "#d96f32", patches: true, spots: ["reeds", "dock"], times: ["dawn", "day"] },
  { id: "sturgeon", name: "Old Sturgeon",    rarity: "rare",      kg: [4.0, 11.0], coinsPerKg: 95,  fight: 1.15, body: "#6b7280", belly: "#c9ced6", fin: "#4b515c", long: true, spots: ["deep"],             times: ["day", "dusk", "night"] },
  { id: "emberfin", name: "Emberfin",        rarity: "legendary", kg: [2.0, 5.0],  coinsPerKg: 320, fight: 1.3,  body: "#e2483d", belly: "#ffb35c", fin: "#ff7a2f", glow: true, spots: ["deep", "reeds"],    times: ["dusk", "dawn"] },
];

export const RARITY_COLORS = {
  common: "#cfd8dc", uncommon: "#8fd07a", rare: "#6fc3ff", legendary: "#ffb35c",
};

const RARITY_WEIGHT = { common: 100, uncommon: 42, rare: 11, legendary: 2.2 };

// Pick the fish that takes the bait. Gear and bait bend the odds toward rarity.
export function pickSpecies(rng, spot, timePhase, gear) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spot)) continue;
    let w = RARITY_WEIGHT[sp.rarity];
    if (sp.times.includes(timePhase)) w *= 2.4; else w *= 0.35;
    if (gear.baitTier >= 2 && (sp.rarity === "rare" || sp.rarity === "legendary")) w *= 1.9;
    if (gear.baitTier >= 3 && sp.rarity === "legendary") w *= 2.2;
    if (gear.luckyCharm && sp.rarity !== "common") w *= 1.45;
    pool.push({ sp, w });
  }
  let total = pool.reduce((sum, p) => sum + p.w, 0);
  let roll = rng() * total;
  for (const p of pool) { roll -= p.w; if (roll <= 0) return p.sp; }
  return pool[pool.length - 1].sp;
}

// Roll a concrete catch: weight, coin value, fight strength.
export function rollCatch(rng, species, gear) {
  const [lo, hi] = species.kg;
  const sizeRoll = Math.pow(rng(), 1.35); // big ones are uncommon
  const kg = lo + (hi - lo) * sizeRoll * (gear.rodTier >= 2 ? 1.12 : 1);
  const trophy = sizeRoll > 0.9;
  const value = Math.max(3, Math.round(kg * species.coinsPerKg * (trophy ? 1.6 : 1)));
  return {
    species, kg: Math.round(kg * 10) / 10, value, trophy,
    strength: species.fight * (0.7 + sizeRoll * 0.7),
  };
}

// Draw one fish centred on (x, y), facing `dir` (+1 right, -1 left), `size` px long.
// `wiggle` bends the tail; used for the jump, the underwater shadow and the card.
export function drawFish(ctx, species, x, y, size, dir, wiggle, alpha) {
  const L = size;
  const H = L * (species.long ? 0.22 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  if (species.glow) { ctx.shadowColor = "#ff8c3a"; ctx.shadowBlur = 26; }
  const bend = Math.sin(wiggle) * H * 0.35;
  // Tail fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.3, -H * 0.2 + bend * 0.3);
  ctx.lineTo(-L * 0.56, -H * 0.72 + bend);
  ctx.lineTo(-L * 0.48, bend);
  ctx.lineTo(-L * 0.56, H * 0.72 + bend);
  ctx.lineTo(-L * 0.3, H * 0.2 + bend * 0.3);
  ctx.closePath(); ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.65, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.18, -H * 0.62, -L * 0.22, -H * 0.34 + bend * 0.3);
  ctx.quadraticCurveTo(-L * 0.44, bend * 0.5, -L * 0.22, H * 0.34 + bend * 0.3);
  ctx.quadraticCurveTo(L * 0.18, H * 0.62, L * 0.5, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Dorsal fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.05, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.08, -H * 0.85, L * 0.22, -H * 0.4);
  ctx.closePath(); ctx.fill();
  // Pectoral fin
  ctx.beginPath();
  ctx.moveTo(L * 0.18, H * 0.12);
  ctx.quadraticCurveTo(L * 0.02, H * 0.55, -L * 0.1, H * 0.3);
  ctx.closePath(); ctx.fill();
  // Markings
  if (species.stripes) {
    ctx.fillStyle = "rgba(38,66,30,0.55)";
    for (let i = 0; i < 4; i++) {
      const sx = L * (0.28 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(sx, 0, L * 0.035, H * 0.42, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (species.speckles) {
    ctx.fillStyle = "rgba(255,214,150,0.8)";
    const dots = [[0.3, -0.15], [0.12, 0.08], [-0.02, -0.2], [-0.16, 0.05], [0.2, 0.22], [-0.28, -0.08]];
    for (const [dx, dy] of dots) {
      ctx.beginPath(); ctx.arc(L * dx, H * dy + bend * 0.2, L * 0.028, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (species.patches) {
    ctx.fillStyle = "#d96f32";
    const blobs = [[0.24, -0.12, 0.13], [-0.08, 0.1, 0.16], [-0.3, -0.06, 0.1]];
    for (const [dx, dy, r] of blobs) {
      ctx.beginPath(); ctx.ellipse(L * dx, H * dy, L * r, H * r * 1.5, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (species.whiskers) {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.5, L * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, H * 0.08 * s);
      ctx.quadraticCurveTo(L * 0.62, H * 0.3 * s, L * 0.72, H * 0.18 * s);
      ctx.stroke();
    }
  }
  // Gill curve and eye
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = Math.max(1.5, L * 0.016);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.14, Math.min(9, L * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14202b";
  ctx.beginPath(); ctx.arc(L * 0.375, -H * 0.14, Math.min(5, L * 0.024), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
