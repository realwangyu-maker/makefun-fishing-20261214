// catch-log.js — HUD, the day's catch log, quests, meters and cards.
// This is where the player reads what the day was worth.
import { RARITY_COLORS, drawFish } from "./fish.js";
import { PANEL, roundRect, rodName, baitName } from "./tackle-shop.js";

export const SPOT_NAMES = { dock: "Old Dock", reeds: "Reedbed", deep: "Deep Drop" };
export const PHASE_NAMES = { dawn: "Dawn", day: "Day", dusk: "Dusk", night: "Night" };

export function clockText(state) {
  const h = Math.floor(state.clock);
  const m = Math.floor((state.clock - h) * 60);
  return h + ":" + String(m).padStart(2, "0");
}

export function drawHud(ctx, state) {
  ctx.fillStyle = "rgba(10,16,30,0.72)";
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillStyle = "#ffb35c";
  ctx.font = "900 26px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("EMBERFIN COVE", 18, 37);
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.fillStyle = "rgba(220,232,245,0.8)";
  ctx.fillText("one day · one lake · one legend", 18, 52);
  const stats = [
    ["CAUGHT", String(state.caught), "#8fd07a"],
    ["COINS", String(state.coins), "#ffd23e"],
    ["DAY WORTH", state.dayWorth + "c", "#ffb35c"],
    ["TIME", clockText(state) + " " + PHASE_NAMES[state.phase], "#bfe3f2"],
    ["SPOT", SPOT_NAMES[state.spot], "#e8e3d5"],
  ];
  let x = 356;
  for (const [label, value, color] of stats) {
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(200,214,230,0.75)";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.fillText(label, x, 20);
    ctx.fillStyle = color;
    ctx.font = "800 23px system-ui, sans-serif";
    ctx.fillText(value, x, 45);
    x += label === "DAY WORTH" ? 158 : label === "TIME" ? 168 : label === "SPOT" ? 150 : 118;
  }
  if (state.weather !== "clear") {
    ctx.textAlign = "left";
    ctx.fillStyle = "#bfe3f2";
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.fillText(state.weather === "rain" ? "· rain" : "· breeze", 1052, 45);
  }
}

// The side panel: catch log on top, shop below (drawn by tackle-shop.js).
export function drawSidePanel(ctx, state) {
  ctx.fillStyle = "rgba(10,16,30,0.78)";
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,179,92,0.45)";
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16); ctx.stroke();
  drawCatchLog(ctx, state);
}

export function drawCatchLog(ctx, state) {
  ctx.fillStyle = "rgba(143,208,122,0.16)";
  roundRect(ctx, PANEL.x + 10, PANEL.y + 10, PANEL.w - 20, 30, 8); ctx.fill();
  ctx.fillStyle = "#8fd07a";
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("CATCH LOG", PANEL.x + 20, PANEL.y + 32);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffe1ae";
  ctx.fillText(state.caught + " fish · " + state.dayWorth + "c", PANEL.x + PANEL.w - 20, PANEL.y + 32);
  const rows = state.log.slice(-6).reverse();
  if (rows.length === 0) {
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(220,232,245,0.8)";
    ctx.font = "17px system-ui, sans-serif";
    ctx.fillText("Nothing yet — cast into the glow.", PANEL.x + 20, PANEL.y + 74);
  }
  rows.forEach((entry, i) => {
    const y = PANEL.y + 46 + i * 28;
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.10)";
    roundRect(ctx, PANEL.x + 14, y, PANEL.w - 28, 24, 7); ctx.fill();
    ctx.fillStyle = RARITY_COLORS[entry.species.rarity];
    ctx.beginPath(); ctx.arc(PANEL.x + 30, y + 12, 6, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 18px system-ui, sans-serif";
    ctx.fillText(entry.species.name + (entry.trophy ? " ★" : ""), PANEL.x + 44, y + 17);
    ctx.textAlign = "right";
    ctx.fillStyle = "#cfd8dc";
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText(entry.kg.toFixed(1) + " kg", PANEL.x + PANEL.w - 98, y + 17);
    ctx.fillStyle = "#ffd23e";
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.fillText("+" + entry.value + "c", PANEL.x + PANEL.w - 24, y + 17);
  });
  // Quests for the day
  const qy = PANEL.y + 226;
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffb35c";
  ctx.font = "800 16px system-ui, sans-serif";
  ctx.fillText("TODAY'S GOALS", PANEL.x + 20, qy);
  ctx.font = "16px system-ui, sans-serif";
  state.quests.forEach((q, i) => {
    ctx.fillStyle = q.done ? "#8fd07a" : "rgba(230,238,248,0.92)";
    ctx.fillText((q.done ? "✓ " : "· ") + q.text + "  " + q.progress(state), PANEL.x + 20, qy + 19 + i * 18);
  });
  ctx.fillStyle = "rgba(200,214,230,0.8)";
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(rodName(state.gear) + " · " + baitName(state.gear) + " · worms ×" + state.gear.worms, PANEL.x + 20, qy + 73);
}

// Tension meter: keep the needle in the green while a fish fights.
export function drawTensionMeter(ctx, state) {
  if (state.mode !== "fight") return;
  const x = 330, y = 606, w = 500, h = 30;
  ctx.fillStyle = "rgba(10,16,30,0.78)";
  roundRect(ctx, x - 14, y - 42, w + 28, 112, 14); ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 20px system-ui, sans-serif";
  const fish = state.fight.catch;
  ctx.fillText(fish.species.name + "  " + fish.kg.toFixed(1) + " kg", x, y - 14);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffb35c";
  ctx.fillText(state.fight.moodText, x + w, y - 14);
  // Zones: slack (blue) · safe (green) · danger (red)
  ctx.fillStyle = "#3d7dc4"; ctx.fillRect(x, y, w * 0.22, h);
  ctx.fillStyle = "#57b84e"; ctx.fillRect(x + w * 0.22, y, w * 0.56, h);
  ctx.fillStyle = "#e2483d"; ctx.fillRect(x + w * 0.78, y, w * 0.22, h);
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const nx = x + Math.min(1, Math.max(0, state.tension)) * w;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(nx, y - 3); ctx.lineTo(nx - 8, y - 14); ctx.lineTo(nx + 8, y - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y - 4, 5, h + 8);
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(230,238,248,0.9)";
  ctx.fillText("HOLD to reel · RELEASE when it runs or jumps", x, y + h + 22);
  // Distance-to-net bar
  const frac = 1 - state.fight.distance / state.fight.startDistance;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(x, y + h + 30, w, 7);
  ctx.fillStyle = "#8fd07a";
  ctx.fillRect(x, y + h + 30, w * Math.max(0, Math.min(1, frac)), 7);
}

export function drawPowerMeter(ctx, state) {
  if (state.mode !== "charging") return;
  const x = 330, y = 606, w = 500, h = 30;
  ctx.fillStyle = "rgba(10,16,30,0.78)";
  roundRect(ctx, x - 14, y - 40, w + 28, 86, 14); ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 20px system-ui, sans-serif";
  ctx.fillText("CAST POWER — release to throw!", x, y - 14);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#57b84e"); grad.addColorStop(0.7, "#ffd23e"); grad.addColorStop(1, "#e2483d");
  ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grad; ctx.fillRect(x, y, w * state.power, h);
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.strokeRect(x, y, w, h);
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.bannerT <= 0) return;
  ctx.font = "900 40px system-ui, sans-serif";
  const w = ctx.measureText(state.banner).width + 64;
  const x = (860 - w) / 2, y = 96;
  ctx.fillStyle = "rgba(10,16,30,0.72)";
  roundRect(ctx, x, y, w, 62, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,179,92,0.6)"; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 62, 16); ctx.stroke();
  ctx.fillStyle = "#ffe1ae";
  ctx.textAlign = "center";
  ctx.fillText(state.banner, 430, y + 43);
}

export function drawCatchCard(ctx, state, t) {
  if (state.mode !== "caught" || !state.lastCatch) return;
  const c = state.lastCatch;
  const x = 250, y = 150, w = 460, h = 300;
  ctx.fillStyle = "rgba(10,16,30,0.88)";
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[c.species.rarity]; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = RARITY_COLORS[c.species.rarity];
  ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText(c.species.rarity.toUpperCase() + (c.trophy ? " · TROPHY ★" : "") + " CATCH!", x + w / 2, y + 42);
  drawFish(ctx, c.species, x + w / 2, y + 128, 252, 1, 0.7 + Math.sin(t * 5) * 0.35, 1);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px system-ui, sans-serif";
  ctx.fillText(c.species.name, x + w / 2, y + 216);
  ctx.font = "700 23px system-ui, sans-serif";
  ctx.fillStyle = "#cfd8dc";
  ctx.fillText(c.kg.toFixed(1) + " kg", x + w / 2 - 90, y + 254);
  ctx.fillStyle = "#ffd23e";
  ctx.fillText("+" + c.value + " coins", x + w / 2 + 92, y + 254);
  ctx.fillStyle = "rgba(220,232,245,0.85)";
  ctx.font = "17px system-ui, sans-serif";
  ctx.fillText("click or press Space to cast again", x + w / 2, y + 284);
}

export function drawControlsBar(ctx, state) {
  ctx.fillStyle = "rgba(10,16,30,0.78)";
  ctx.fillRect(0, 678, 1280, 42);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(235,242,250,0.95)";
  ctx.font = "700 17px system-ui, sans-serif";
  ctx.fillText("Mouse aim · HOLD+release cast · click on ! to hook · HOLD reel / release on runs", 16, 705);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffb35c";
  ctx.fillText("1/2/3 spots · L log+shop · H help · P pause · M mute", 1264, 705);
}

export function drawHelpOverlay(ctx, state) {
  if (!state.help && !state.paused) return;
  ctx.fillStyle = "rgba(6,10,20,0.72)";
  ctx.fillRect(0, 0, 1280, 720);
  const x = 300, y = 120, w = 680, h = 470;
  ctx.fillStyle = "rgba(14,22,40,0.96)";
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = "rgba(255,179,92,0.6)"; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffb35c";
  ctx.font = "900 36px system-ui, sans-serif";
  ctx.fillText(state.paused && !state.help ? "PAUSED" : "HOW TO FISH EMBERFIN COVE", 640, y + 56);
  ctx.textAlign = "left";
  ctx.fillStyle = "#eef4fb";
  ctx.font = "20px system-ui, sans-serif";
  const lines = [
    "1. Move the mouse to aim. HOLD to charge, release to cast.",
    "2. Watch the bobber. When ! flashes, click fast to hook.",
    "3. HOLD to reel the fish in. Keep tension in the GREEN.",
    "4. When it RUNS or JUMPS, release — or the line snaps!",
    "5. Sell every catch automatically; spend coins in the shop.",
    "",
    "Spots:  1 Old Dock   2 Reedbed   3 Deep Drop",
    "Dawn and dusk wake the rare fish. Rain makes them bold.",
    "The day ends at 20:00 — beat your best day worth!",
    "",
    "L log + shop · H help · P pause · M mute · R new day",
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 48, y + 108 + i * 32));
}

export function drawDaySummary(ctx, state) {
  if (state.mode !== "dayover") return;
  ctx.fillStyle = "rgba(6,10,20,0.66)";
  ctx.fillRect(0, 0, 1280, 720);
  const x = 330, y = 110, w = 620, h = 500;
  ctx.fillStyle = "rgba(14,22,40,0.97)";
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = "#ffb35c"; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 22); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffb35c";
  ctx.font = "900 42px system-ui, sans-serif";
  ctx.fillText("THE DAY IS DONE", 640, y + 64);
  ctx.fillStyle = "#eef4fb";
  ctx.font = "700 25px system-ui, sans-serif";
  const best = state.log.reduce((a, e) => (!a || e.value > a.value ? e : a), null);
  const lines = [
    "Fish caught:  " + state.caught,
    "Day worth:  " + state.dayWorth + " coins",
    "Coins in pocket:  " + state.coins,
    best ? "Best catch:  " + best.species.name + " " + best.kg.toFixed(1) + " kg (+" + best.value + "c)" : "Best catch:  —",
    "Goals done:  " + state.quests.filter((q) => q.done).length + " / " + state.quests.length,
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, y + 132 + i * 44));
  const top = state.log.slice().sort((a, b) => b.value - a.value).slice(0, 4);
  ctx.font = "19px system-ui, sans-serif";
  ctx.fillStyle = "rgba(220,232,245,0.9)";
  top.forEach((e, i) => {
    ctx.fillText(e.species.name + " · " + e.kg.toFixed(1) + " kg · +" + e.value + "c", 640, y + 372 + i * 28);
  });
  ctx.fillStyle = "#8fd07a";
  ctx.font = "800 23px system-ui, sans-serif";
  ctx.fillText("Press R or click for a new day at the cove", 640, y + h - 30);
}
