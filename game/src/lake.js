// lake.js — painting Emberfin Cove: sky, hills, water, dock, fisher, line.
// Everything is drawn in code; there are no image assets.
import { drawFish } from "./fish.js";

export const W = 1280;
export const H = 720;
export const HORIZON = 336;

const PALETTES = {
  dawn:  { sky: ["#2c3e63", "#8a5a7d", "#e8845c", "#ffc98a"], sun: "#ffd9a0", sunY: 300, hillFar: "#4a4a72", hillNear: "#33395c", water: ["#e8975f", "#7d5a72", "#2e3d5e"], sparkle: "rgba(255,205,150," },
  day:   { sky: ["#3d7dc4", "#79b5e0", "#bfe3f2", "#e8f6ee"], sun: "#fff6d8", sunY: 96,  hillFar: "#6f9a8a", hillNear: "#48755f", water: ["#a8d8e8", "#4f97b8", "#25607e"], sparkle: "rgba(255,255,255," },
  dusk:  { sky: ["#241f4e", "#6d3a6e", "#d95d43", "#ffb35c"], sun: "#ffb35c", sunY: 312, hillFar: "#3d3464", hillNear: "#27224a", water: ["#f09a52", "#8a4a63", "#262a52"], sparkle: "rgba(255,180,110," },
  night: { sky: ["#060b1e", "#101a38", "#1d2c52", "#2c3d63"], sun: "#e8eefc", sunY: 110, hillFar: "#16213f", hillNear: "#0d1529", water: ["#33477a", "#1b2a4d", "#0c1730"], sparkle: "rgba(200,220,255," },
};

export function paletteFor(phase) { return PALETTES[phase] || PALETTES.dawn; }

// Where the fisher stands for each spot, and where the rod tip ends up.
export function fisherSpot(spot) {
  if (spot === "reeds") return { x: 196, y: 486 };
  if (spot === "deep") return { x: 252, y: 500 };
  return { x: 232, y: 478 };
}
export function rodTip(state) {
  const f = fisherSpot(state.spot);
  const bend = state.rodBend || 0;
  return { x: f.x + 118 - bend * 26, y: f.y - 168 + bend * 44 };
}

function seeded(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

export function drawSkyAndHills(ctx, state, t) {
  const pal = paletteFor(state.phase);
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON);
  pal.sky.forEach((c, i) => grad.addColorStop(i / (pal.sky.length - 1), c));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 2);
  // Stars at night / dawn
  if (state.phase === "night" || state.phase === "dawn") {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 90; i++) {
      const sx = seeded(i) * W, sy = seeded(i + 200) * 200;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.globalAlpha = tw * (state.phase === "night" ? 0.9 : 0.35);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun or moon with a soft halo
  const sunX = state.phase === "dawn" ? 880 : state.phase === "dusk" ? 760 : 980;
  const halo = ctx.createRadialGradient(sunX, pal.sunY, 8, sunX, pal.sunY, 190);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, pal.sun + "55");
  halo.addColorStop(1, pal.sun + "00");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, pal.sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, pal.sunY, state.phase === "night" ? 30 : 42, 0, Math.PI * 2); ctx.fill();
  if (state.phase === "night") {
    ctx.fillStyle = pal.sky[1];
    ctx.beginPath(); ctx.arc(sunX + 16, pal.sunY - 8, 26, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds drifting
  ctx.fillStyle = state.phase === "night" ? "rgba(30,42,78,0.85)" : "rgba(255,240,225,0.55)";
  for (let i = 0; i < 6; i++) {
    const cx = ((seeded(i + 40) * 1500 + t * (6 + i * 2)) % 1500) - 120;
    const cy = 56 + seeded(i + 60) * 130;
    const s = 46 + seeded(i + 80) * 60;
    ctx.beginPath();
    ctx.ellipse(cx, cy, s, s * 0.32, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + s * 0.55, cy + 6, s * 0.7, s * 0.26, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - s * 0.55, cy + 8, s * 0.62, s * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds at dawn and dusk
  if (state.phase === "dawn" || state.phase === "dusk") {
    ctx.strokeStyle = "rgba(30,26,48,0.8)";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const bx = 240 + i * 74 + Math.sin(t * 0.6 + i) * 12;
      const by = 120 + (i % 3) * 26 + Math.cos(t * 0.9 + i * 2) * 6;
      const flap = Math.sin(t * 7 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
  // Layered hills with pine silhouettes
  drawHillLayer(ctx, pal.hillFar, 268, 46, 3, t);
  drawHillLayer(ctx, pal.hillNear, 306, 34, 7, t);
}

function drawHillLayer(ctx, color, baseY, amp, seedOff, t) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.sin(x * 0.004 + seedOff) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, HORIZON + 2);
  ctx.closePath(); ctx.fill();
  // Pines along the ridge
  ctx.fillStyle = color;
  for (let i = 0; i < 46; i++) {
    const x = seeded(i + seedOff * 31) * W;
    const y = baseY - Math.sin(x * 0.004 + seedOff) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.4;
    const s = 13 + seeded(i + seedOff * 57) * 17;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 1.7);
    ctx.lineTo(x - s * 0.42, y);
    ctx.lineTo(x + s * 0.42, y);
    ctx.closePath(); ctx.fill();
  }
}

export function drawWater(ctx, state, t) {
  const pal = paletteFor(state.phase);
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  pal.water.forEach((c, i) => grad.addColorStop(i / (pal.water.length - 1), c));
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // Sun glitter path
  const sunX = state.phase === "dawn" ? 880 : state.phase === "dusk" ? 760 : 980;
  for (let i = 0; i < 130; i++) {
    const row = seeded(i + 500);
    const y = HORIZON + 8 + row * (H - HORIZON - 30);
    const spread = 26 + row * 190;
    const x = sunX + (seeded(i + 700) - 0.5) * 2 * spread + Math.sin(t * 2 + i * 1.3) * 7;
    const len = 8 + row * 44 * (0.5 + seeded(i + 900));
    const alpha = (0.14 + 0.5 * Math.abs(Math.sin(t * 2.6 + i * 2.1))) * (1 - row * 0.55);
    ctx.fillStyle = pal.sparkle + alpha.toFixed(3) + ")";
    ctx.fillRect(x - len / 2, y, len, 2.6);
  }
  // Gentle wave lines
  ctx.strokeStyle = "rgba(255,255,255,0.13)";
  ctx.lineWidth = 1.6;
  for (let r = 0; r < 9; r++) {
    const y = HORIZON + 26 + r * 42;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + t * 1.7 + r * 1.4) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Ripples where things touch the surface
  for (const ripple of state.ripples) {
    ctx.strokeStyle = "rgba(255,255,255," + (0.55 * (1 - ripple.age / ripple.life)).toFixed(3) + ")";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.age * 46, ripple.age * 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Fish shadows cruising under the surface
  for (const shadow of state.underFish) {
    drawFish(ctx, shadow.species, shadow.x, shadow.y, shadow.size, shadow.dir,
      t * 6 + shadow.seed, 0.3);
  }
}

export function drawShoreAndDock(ctx, state, t) {
  const pal = paletteFor(state.phase);
  // Near shore bank, bottom-left
  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 560);
  ctx.quadraticCurveTo(180, 520, 330, 566);
  ctx.quadraticCurveTo(420, 596, 430, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 640);
  ctx.quadraticCurveTo(220, 610, 430, H);
  ctx.closePath(); ctx.fill();
  if (state.spot === "deep") drawBoat(ctx, state, t);
  else drawDock(ctx, state, t);
  if (state.spot === "reeds") drawReeds(ctx, 60, 560, 26, t, pal);
  drawReeds(ctx, 404, 612, 12, t, pal);
  drawReeds(ctx, 1180, 668, 14, t, pal);
  // Lantern on a post — the cove's namesake glow
  const lx = 96, ly = 470;
  ctx.strokeStyle = "#2a2136";
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(lx, 566); ctx.lineTo(lx, ly); ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly - 14, 2, lx, ly - 14, 74);
  glow.addColorStop(0, "rgba(255,190,90,0.95)");
  glow.addColorStop(0.3, "rgba(255,160,60,0.35)");
  glow.addColorStop(1, "rgba(255,160,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 80, ly - 94, 160, 160);
  ctx.fillStyle = "#ffcf7d";
  ctx.fillRect(lx - 9, ly - 26, 18, 24);
  ctx.fillStyle = "#2a2136";
  ctx.fillRect(lx - 12, ly - 31, 24, 6);
  ctx.fillRect(lx - 12, ly - 3, 24, 5);
}

function drawDock(ctx, state, t) {
  // Planks running out over the water
  ctx.fillStyle = "#5d4630";
  ctx.fillRect(40, 482, 330, 15);
  ctx.fillStyle = "#6e5439";
  for (let i = 0; i < 9; i++) ctx.fillRect(46 + i * 37, 480, 31, 6);
  ctx.fillStyle = "#46341f";
  for (const px of [70, 190, 320]) {
    ctx.fillRect(px, 494, 13, 74);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.ellipse(px + 6, 566 + Math.sin(t * 2 + px) * 2, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#46341f";
  }
  // Tackle box and bucket on the planks
  ctx.fillStyle = "#b84a32";
  ctx.fillRect(140, 456, 46, 26);
  ctx.fillStyle = "#8c3524";
  ctx.fillRect(140, 456, 46, 8);
  ctx.strokeStyle = "#5e2417"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(163, 456, 12, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = "#7d8a96";
  ctx.beginPath();
  ctx.moveTo(300, 452); ctx.lineTo(334, 452); ctx.lineTo(328, 482); ctx.lineTo(306, 482);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a9c6d4";
  ctx.beginPath(); ctx.ellipse(317, 453, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBoat(ctx, state, t) {
  const bob = Math.sin(t * 1.6) * 4;
  ctx.save();
  ctx.translate(0, bob);
  ctx.fillStyle = "#6e3b2a";
  ctx.beginPath();
  ctx.moveTo(120, 500);
  ctx.quadraticCurveTo(260, 548, 420, 496);
  ctx.lineTo(396, 470);
  ctx.quadraticCurveTo(260, 502, 150, 472);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8a4f36";
  ctx.fillRect(196, 478, 120, 10);
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(268, 540, 170, 12, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawReeds(ctx, baseX, baseY, count, t, pal) {
  ctx.strokeStyle = pal.hillNear;
  for (let i = 0; i < count; i++) {
    const x = baseX + seeded(i * 3 + baseX) * 120;
    const hgt = 64 + seeded(i * 7 + baseX) * 74;
    const sway = Math.sin(t * 1.5 + i * 0.9) * 7;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = "#6e4a2a";
      ctx.beginPath();
      ctx.ellipse(x + sway, baseY - hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The fisher: a warm silhouette with hat, scarf and a bending rod.
export function drawFisher(ctx, state, t) {
  const f = fisherSpot(state.spot);
  const bob = state.spot === "deep" ? Math.sin(t * 1.6) * 4 : 0;
  const x = f.x, y = f.y + bob;
  const lean = (state.rodBend || 0) * 0.16 + (state.mode === "charging" ? -0.12 : 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  const coat = "#31456b", coatDark = "#24334f", skin = "#e8b48c";
  // Legs and boots
  ctx.fillStyle = coatDark;
  ctx.fillRect(-13, -58, 11, 56);
  ctx.fillRect(3, -58, 11, 56);
  ctx.fillStyle = "#1d2739";
  ctx.fillRect(-16, -6, 18, 7);
  ctx.fillRect(2, -6, 19, 7);
  // Coat body
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-19, -52);
  ctx.quadraticCurveTo(-23, -112, -8, -128);
  ctx.lineTo(14, -128);
  ctx.quadraticCurveTo(25, -104, 20, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8845c"; // scarf
  ctx.fillRect(-11, -132, 26, 11);
  ctx.fillRect(-14, -124, 9, 26 + Math.sin(t * 3) * 3);
  // Head and hat
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(3, -146, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c98a3d";
  ctx.beginPath(); ctx.ellipse(3, -156, 25, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -157, 14, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#8c5a24";
  ctx.fillRect(-11, -160, 28, 5);
  // Arms reaching to the rod grip
  ctx.strokeStyle = coat;
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(8, -118); ctx.lineTo(38, -96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -106); ctx.lineTo(30, -82); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(39, -96, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Rod, bent by the fight
  const grip = { x: x + 39, y: y - 96 };
  const tip = rodTip(state);
  const midX = (grip.x + tip.x) / 2 + 14;
  const midY = (grip.y + tip.y) / 2 - 16 + (state.rodBend || 0) * 30;
  ctx.strokeStyle = state.gear.rodTier >= 2 ? "#20242c" : "#7a5a34";
  ctx.lineWidth = 4.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 16);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  // Reel
  ctx.fillStyle = "#c7ccd4";
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 9, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a6270";
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 9, 3.4, 0, Math.PI * 2); ctx.fill();
}

// The line from rod tip to bobber or fish, taut or slack.
export function drawLine(ctx, state, t) {
  if (!state.lineTo) return;
  const tip = rodTip(state);
  const end = state.lineTo;
  const slack = state.lineSlack || 0;
  const midX = (tip.x + end.x) / 2;
  const midY = (tip.y + end.y) / 2 + slack * 90;
  ctx.strokeStyle = "rgba(245,250,255,0.92)";
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
  if (state.tension > 0.82 && state.mode === "fight") {
    ctx.strokeStyle = "rgba(255,90,70,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, end.x, end.y);
    ctx.stroke();
  }
}

export function drawBobber(ctx, state, t) {
  if (!state.bobber.visible) return;
  const b = state.bobber;
  const dip = state.mode === "bite" ? 9 : Math.sin(t * 2.6) * 2.4;
  ctx.fillStyle = "#f4f6f8";
  ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e2483d";
  ctx.beginPath(); ctx.arc(b.x, b.y + dip, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 5, 17 + Math.sin(t * 3) * 3, 4.6, 0, 0, Math.PI * 2); ctx.stroke();
  if (state.mode === "bite") {
    ctx.fillStyle = "#ffd23e";
    ctx.strokeStyle = "#7a4a00";
    ctx.lineWidth = 2;
    ctx.font = "900 54px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText("!", b.x, b.y - 34 + Math.sin(t * 18) * 3);
    ctx.fillText("!", b.x, b.y - 34 + Math.sin(t * 18) * 3);
  }
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawRain(ctx, state, t) {
  if (state.weather !== "rain") return;
  ctx.strokeStyle = "rgba(190,215,245,0.5)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (seeded(i + 1200) * (W + 200) + t * 130) % (W + 200) - 100;
    const y = (seeded(i + 1400) * H + t * 620) % H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}
