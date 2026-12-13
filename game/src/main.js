// main.js — Emberfin Cove: one day of fishing, dawn to dark.
// Cast with the mouse, hook on the "!", then read the fight: reel while
// the fish is calm, give line when it runs or jumps, land it, sell it,
// and spend the coins on gear that changes the next cast.
import { SPECIES, pickSpecies, rollCatch, drawFish } from "./fish.js";
import {
  W, H, drawSkyAndHills, drawWater, drawShoreAndDock, drawFisher,
  drawLine, drawBobber, drawParticles, drawRain, rodTip, fisherSpot,
} from "./lake.js";
import { drawTackleShop, shopItemAt, buyItem } from "./tackle-shop.js";
import {
  drawHud, drawSidePanel, drawTensionMeter, drawPowerMeter, drawBanner,
  drawCatchCard, drawControlsBar, drawHelpOverlay, drawDaySummary,
} from "./catch-log.js";
import { createInput } from "./input.js";
import * as sfx from "./audio.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");

// Small seeded RNG so screenshot scenes are stable; normal play reseeds.
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let rng = makeRng((Date.now() % 2147483647) || 12345);

function freshQuests() {
  return [
    { text: "Catch 6 fish", done: false, progress: (s) => Math.min(s.caught, 6) + "/6", test: (s) => s.caught >= 6 },
    { text: "Earn 350 coins today", done: false, progress: (s) => Math.min(s.dayWorth, 350) + "/350", test: (s) => s.dayWorth >= 350 },
    { text: "Land a rare fish", done: false, progress: (s) => (s.rareCaught > 0 ? "done" : "0/1"), test: (s) => s.rareCaught > 0 },
  ];
}

function freshState() {
  return {
    mode: "aim", // aim | charging | casting | waiting | bite | fight | caught | dayover
    clock: 6.2, phase: "dawn", spot: "dock", weather: "clear", weatherT: 70,
    caught: 0, coins: 60, dayWorth: 0, rareCaught: 0, log: [],
    gear: { rodTier: 0, baitTier: 1, worms: 10, luckyCharm: false },
    quests: freshQuests(),
    mouse: { x: 640, y: 460 }, aim: { x: 660, y: 472 },
    power: 0, powerDir: 1, castFrom: null, castTo: null, castT: 0,
    bobber: { x: 660, y: 472, visible: false },
    lineTo: null, lineSlack: 0.4, rodBend: 0.1, tension: 0,
    biteTimer: 0, biteWindow: 0, nibbleT: 0, pendingCatch: null,
    fight: null, lastCatch: null,
    banner: "CAST INTO THE DAWN GLOW", bannerT: 4,
    panelOpen: true, help: false, paused: false, frozen: false,
    particles: [], ripples: [], underFish: [], reelClickT: 0,
  };
}
let S = freshState();

function phaseForClock(clock) {
  if (clock < 8) return "dawn";
  if (clock < 16.5) return "day";
  if (clock < 19) return "dusk";
  return "night";
}

function setBanner(text, seconds) { S.banner = text; S.bannerT = seconds || 2.6; }

function splash(x, y, count, color) {
  for (let i = 0; i < count; i++) {
    S.particles.push({
      x, y, vx: (rng() - 0.5) * 260, vy: -60 - rng() * 230,
      size: 2 + rng() * 4, age: 0, life: 0.55 + rng() * 0.5,
      color: color || "#eaf6ff",
    });
  }
  S.ripples.push({ x, y: y + 6, age: 0.05, life: 1.4 });
}

function seedUnderFish() {
  S.underFish = [];
  for (let i = 0; i < 6; i++) {
    S.underFish.push({
      species: SPECIES[i % SPECIES.length],
      x: 380 + rng() * 460, y: 420 + rng() * 210,
      size: 54 + rng() * 70, dir: rng() > 0.5 ? 1 : -1,
      speed: 14 + rng() * 26, seed: rng() * 10,
    });
  }
}
seedUnderFish();

// ---------- casting ----------
function landingPoint() {
  const f = fisherSpot(S.spot);
  const reach = 0.42 + 0.68 * S.power + S.gear.rodTier * 0.05;
  return {
    x: Math.min(852, Math.max(372, f.x + (S.aim.x - f.x) * reach)),
    y: Math.min(648, Math.max(368, f.y + (S.aim.y - f.y) * reach)),
  };
}

function beginCharge() {
  if (S.mode !== "aim") return;
  S.mode = "charging";
  S.power = 0;
  S.powerDir = 1;
}

function releaseCast() {
  if (S.mode !== "charging") return;
  S.castFrom = rodTip(S);
  S.castTo = landingPoint();
  S.castT = 0;
  S.mode = "casting";
  S.bobber.visible = false;
  sfx.playCastWhoosh();
}

function scheduleBite() {
  const baitBonus = S.gear.baitTier * 0.5 + (S.gear.worms > 0 ? 0.6 : 0);
  const weatherBonus = S.weather === "rain" ? 1.1 : S.weather === "breeze" ? 0.4 : 0;
  const dawnDusk = S.phase === "dawn" || S.phase === "dusk" ? 0.9 : 0;
  S.biteTimer = Math.max(1.1, 5.2 - baitBonus - weatherBonus - dawnDusk + rng() * 3.4);
  S.nibbleT = 0.8 + rng() * 1.6;
}

// ---------- the fight ----------
function hookFish() {
  const species = pickSpecies(rng, S.spot, S.phase, S.gear);
  const hooked = rollCatch(rng, species, S.gear);
  const castDist = 16 + Math.hypot(S.bobber.x - 350, S.bobber.y - 480) / 26;
  S.fight = {
    catch: hooked, distance: castDist, startDistance: castDist,
    mood: "calm", moodT: 1.6 + rng() * 1.6, moodText: "REEL IT IN!",
    stamina: 1, snapT: 0, slackT: 0, jumpPhase: 0,
    fishX: S.bobber.x, fishY: S.bobber.y, angle: 0,
  };
  S.tension = 0.45;
  S.mode = "fight";
  S.bobber.visible = false;
  setBanner(species.name.toUpperCase() + " ON THE LINE!", 2.2);
  splash(S.bobber.x, S.bobber.y, 26);
  sfx.playHookSet();
  sfx.playSplash(false);
}

function nextMood() {
  const f = S.fight;
  const roll = rng();
  if (f.stamina < 0.25) { f.mood = "tired"; f.moodT = 2.4; f.moodText = "IT'S TIRING — REEL!"; }
  else if (roll < 0.38) { f.mood = "run"; f.moodT = 1.1 + rng() * 1.1; f.moodText = "IT RUNS — GIVE LINE!"; }
  else if (roll < 0.62) { f.mood = "jump"; f.moodT = 1.5; f.jumpPhase = 0; f.moodText = "IT JUMPS — RELEASE!"; }
  else { f.mood = "calm"; f.moodT = 1.4 + rng() * 1.8; f.moodText = "REEL IT IN!"; }
}

function loseFish(reason) {
  setBanner(reason, 3);
  S.mode = "aim";
  S.fight = null;
  S.lineTo = null;
  S.tension = 0;
  S.rodBend = 0.1;
  sfx.playLineSnap();
}

function landFish() {
  const landed = S.fight.catch;
  S.caught += 1;
  S.coins += landed.value;
  S.dayWorth += landed.value;
  if (landed.species.rarity === "rare" || landed.species.rarity === "legendary") S.rareCaught += 1;
  if (S.gear.worms > 0) S.gear.worms -= 1;
  S.log.push(landed);
  S.lastCatch = landed;
  S.mode = "caught";
  S.fight = null;
  S.lineTo = null;
  S.tension = 0;
  S.rodBend = 0.15;
  splash(372, 500, 34, "#ffe1ae");
  sfx.playSplash(true);
  sfx.playCatchFanfare(landed.species.rarity === "rare" || landed.species.rarity === "legendary");
  for (const q of S.quests) {
    if (!q.done && q.test(S)) { q.done = true; setBanner("GOAL DONE: " + q.text.toUpperCase(), 3); sfx.playQuestChime(); }
  }
}

function updateFight(dt, holding) {
  const f = S.fight;
  const strength = f.catch.strength * (0.45 + 0.55 * f.stamina);
  f.moodT -= dt;
  if (f.moodT <= 0) nextMood();
  const rodCalm = 1 - S.gear.rodTier * 0.14;
  if (holding) {
    S.tension += dt * (0.5 + strength * 0.34) * rodCalm * (f.mood === "run" ? 1.9 : f.mood === "jump" ? 1.5 : 1);
    if (S.tension > 0.14) f.distance -= dt * (4.6 / (0.65 + strength)) * (f.mood === "tired" ? 1.5 : 1);
    S.reelClickT -= dt;
    if (S.reelClickT <= 0) { S.reelClickT = 0.09; sfx.playReelClick(); }
  } else {
    S.tension -= dt * 0.72;
    f.distance += dt * (f.mood === "run" ? 3.6 * strength : f.mood === "jump" ? 1.4 : 0.55);
  }
  S.tension = Math.max(0, Math.min(1.15, S.tension));
  if (S.tension > 0.22 && S.tension < 0.8) f.stamina = Math.max(0, f.stamina - dt * 0.055);
  if (S.tension >= 1) { f.snapT += dt; if (f.snapT > 0.35) return loseFish("THE LINE SNAPPED!"); }
  else f.snapT = Math.max(0, f.snapT - dt * 2);
  if (S.tension < 0.06) { f.slackT += dt; if (f.slackT > 2.4) return loseFish("IT SHOOK THE HOOK LOOSE…"); }
  else f.slackT = 0;
  f.distance = Math.min(f.startDistance * 1.25, f.distance);
  // Where the fish is: pulled from the cast point toward the dock.
  const frac = Math.max(0, f.distance / f.startDistance);
  f.fishX = 368 + (S.bobber.x - 368) * frac + Math.sin(performance.now() / 280) * 16 * strength;
  f.fishY = 492 + (S.bobber.y - 492) * frac;
  if (f.mood === "jump") {
    f.jumpPhase = Math.min(1, f.jumpPhase + dt / 0.85);
    const arc = Math.sin(f.jumpPhase * Math.PI);
    f.fishY -= arc * 118;
    f.angle = -0.65 + f.jumpPhase * 1.15;
    if (f.jumpPhase > 0.96 && !f.splashed) { f.splashed = true; splash(f.fishX, f.fishY + 112, 30); sfx.playSplash(false); }
  } else { f.angle = Math.sin(performance.now() / 300) * 0.14; f.splashed = false; }
  S.lineTo = { x: f.fishX + Math.cos(f.angle) * fishSize(f) * 0.42, y: f.fishY + Math.sin(f.angle) * fishSize(f) * 0.42 };
  S.lineSlack = S.tension < 0.2 ? 0.75 : 0.04;
  S.rodBend = 0.25 + S.tension * 0.75;
  if (f.distance <= 0.4) landFish();
}

function fishSize(f) {
  return 118 + Math.min(150, f.catch.kg * 26) + (f.catch.species.rarity === "legendary" ? 34 : 0);
}

// ---------- day flow ----------
function newDay() {
  const keepGear = S.gear, keepCoins = S.coins;
  S = freshState();
  S.gear = keepGear;
  S.coins = keepCoins;
  seedUnderFish();
  setBanner("A NEW DAWN AT EMBERFIN COVE", 3);
}

function update(dt, holding) {
  if (S.bannerT > 0) S.bannerT -= dt;
  for (const p of S.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
  S.particles = S.particles.filter((p) => p.age < p.life);
  for (const r of S.ripples) r.age += dt;
  S.ripples = S.ripples.filter((r) => r.age < r.life);
  for (const u of S.underFish) {
    u.x += u.dir * u.speed * dt;
    if (u.x > 860) u.dir = -1;
    if (u.x < 360) u.dir = 1;
  }
  if (S.mode === "dayover") return;
  S.clock += dt * (14 / 360);
  S.phase = phaseForClock(S.clock);
  if (S.clock >= 20) { S.mode = "dayover"; S.lineTo = null; return; }
  S.weatherT -= dt;
  if (S.weatherT <= 0) {
    S.weatherT = 65 + rng() * 50;
    S.weather = rng() < 0.55 ? "clear" : rng() < 0.55 ? "breeze" : "rain";
    if (S.weather === "rain") setBanner("RAIN — THE FISH BITE BOLDLY", 2.6);
  }
  if (S.mode === "charging") {
    S.power += S.powerDir * dt * 1.05;
    if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
    S.rodBend = 0.12 + S.power * 0.3;
    S.lineTo = rodTip(S);
    S.lineSlack = 0.5;
  } else if (S.mode === "casting") {
    S.castT += dt / 0.72;
    const t = Math.min(1, S.castT);
    const x = S.castFrom.x + (S.castTo.x - S.castFrom.x) * t;
    const y = S.castFrom.y + (S.castTo.y - S.castFrom.y) * t - Math.sin(t * Math.PI) * 130;
    S.lineTo = { x, y };
    S.lineSlack = 0.35;
    S.rodBend = 0.45 * (1 - t) + 0.1;
    if (t >= 1) {
      S.bobber = { x: S.castTo.x, y: S.castTo.y, visible: true };
      S.mode = "waiting";
      splash(S.bobber.x, S.bobber.y, 12);
      sfx.playPlop();
      scheduleBite();
    }
  } else if (S.mode === "waiting") {
    S.lineTo = { x: S.bobber.x, y: S.bobber.y };
    S.lineSlack = 0.55;
    S.rodBend = 0.12;
    S.biteTimer -= dt;
    S.nibbleT -= dt;
    if (S.nibbleT <= 0 && S.biteTimer > 0.6) {
      S.nibbleT = 0.9 + rng() * 1.8;
      S.ripples.push({ x: S.bobber.x, y: S.bobber.y + 4, age: 0.05, life: 1.1 });
    }
    if (S.biteTimer <= 0) {
      S.mode = "bite";
      S.biteWindow = 0.95 + S.gear.rodTier * 0.18;
      splash(S.bobber.x, S.bobber.y, 10);
      sfx.playBiteDing();
    }
  } else if (S.mode === "bite") {
    S.lineTo = { x: S.bobber.x, y: S.bobber.y + 8 };
    S.lineSlack = 0.1;
    S.rodBend = 0.4;
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) {
      setBanner("TOO SLOW — IT SPAT THE BAIT", 2.4);
      S.mode = "waiting";
      scheduleBite();
      S.biteTimer *= 0.55;
    }
  } else if (S.mode === "fight") {
    updateFight(dt, holding);
  } else if (S.mode === "aim") {
    S.lineTo = null;
    S.rodBend = 0.1 + Math.sin(performance.now() / 900) * 0.03;
  }
}

// ---------- drawing ----------
function drawAimMarker(t) {
  if (S.mode !== "aim" && S.mode !== "charging") return;
  const target = S.mode === "charging" ? landingPoint() : S.aim;
  ctx.strokeStyle = "rgba(255,210,62,0.95)";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y, 30 + Math.sin(t * 5) * 4, 11 + Math.sin(t * 5) * 1.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(target.x, target.y, 12, 4.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (S.mode === "charging") {
    const tip = rodTip(S);
    for (let i = 1; i < 14; i++) {
      const f = i / 14;
      const x = tip.x + (target.x - tip.x) * f;
      const y = tip.y + (target.y - tip.y) * f - Math.sin(f * Math.PI) * 130;
      ctx.fillStyle = "#ffd23e";
      ctx.strokeStyle = "rgba(90,50,0,0.8)";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
}

function drawFightFish(t) {
  if (S.mode !== "fight" || !S.fight) return;
  const f = S.fight;
  const size = fishSize(f);
  const jumping = f.mood === "jump";
  if (!jumping) {
    // Struggling at the surface: body half out, spray flying.
    drawFish(ctx, f.catch.species, f.fishX, f.fishY + 6, size, -1, t * 13, 0.96);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(f.fishX, f.fishY + 16, size * 0.42, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.save();
    ctx.translate(f.fishX, f.fishY);
    ctx.rotate(f.angle);
    drawFish(ctx, f.catch.species, 0, 0, size, -1, t * 16, 1);
    ctx.restore();
  }
}

function draw(t) {
  drawSkyAndHills(ctx, S, t);
  drawWater(ctx, S, t);
  drawShoreAndDock(ctx, S, t);
  drawAimMarker(t);
  drawFisher(ctx, S, t);
  drawFightFish(t);
  drawLine(ctx, S, t);
  drawBobber(ctx, S, t);
  drawParticles(ctx, S);
  drawRain(ctx, S, t);
  if (S.phase === "night") {
    ctx.fillStyle = "rgba(4,8,20,0.28)";
    ctx.fillRect(0, 56, 1280, 622);
  }
  drawHud(ctx, S);
  if (S.panelOpen) {
    drawSidePanel(ctx, S);
    drawTackleShop(ctx, S);
  }
  drawTensionMeter(ctx, S);
  drawPowerMeter(ctx, S);
  drawBanner(ctx, S);
  drawCatchCard(ctx, S, t);
  drawDaySummary(ctx, S);
  drawHelpOverlay(ctx, S);
  drawControlsBar(ctx, S);
}

// ---------- screenshot scenes (?shot=cover|cast|shop|dusk) ----------
function logEntry(id, kg, value, trophy) {
  return { species: SPECIES.find((s) => s.id === id), kg, value, trophy: !!trophy, strength: 0.7 };
}
function setupShot(name) {
  rng = makeRng(20261214);
  S = freshState();
  S.frozen = true;
  S.panelOpen = true;
  seedUnderFish();
  if (name === "cover") {
    S.clock = 7.1; S.phase = "dawn"; S.spot = "dock"; S.weather = "clear";
    S.caught = 7; S.coins = 342; S.dayWorth = 486; S.rareCaught = 1;
    S.gear = { rodTier: 1, baitTier: 2, worms: 8, luckyCharm: false };
    S.log = [
      logEntry("minnow", 0.3, 7), logEntry("perch", 0.8, 24),
      logEntry("bluegill", 0.6, 20), logEntry("trout", 1.6, 83),
      logEntry("koi", 2.2, 286, true), logEntry("perch", 1.0, 30),
    ];
    S.quests[0].done = true; S.quests[1].done = true; S.quests[2].done = true;
    const hooked = logEntry("trout", 2.1, 118);
    S.mode = "fight";
    S.bobber = { x: 700, y: 478, visible: false };
    S.fight = {
      catch: hooked, distance: 9, startDistance: 26, mood: "jump",
      moodT: 9, moodText: "IT JUMPS — RELEASE!", stamina: 0.55,
      snapT: 0, slackT: 0, jumpPhase: 0.42, fishX: 612, fishY: 398, angle: -0.42,
    };
    S.tension = 0.62;
    S.rodBend = 0.85;
    S.lineTo = { x: 612 - 96, y: 398 - 40 };
    S.lineSlack = 0.03;
    setBanner("EMBER TROUT ON THE LINE!", 99);
    splash(612, 486, 30);
    splash(540, 492, 16);
    for (const p of S.particles) { p.age = 0.22; p.x += p.vx * 0.22; p.y += p.vy * 0.22 + 15; }
  } else if (name === "cast") {
    S.clock = 10.4; S.phase = "day"; S.spot = "reeds"; S.weather = "breeze";
    S.caught = 3; S.coins = 128; S.dayWorth = 164;
    S.gear = { rodTier: 0, baitTier: 1, worms: 7, luckyCharm: false };
    S.log = [logEntry("perch", 0.7, 21), logEntry("pike", 2.8, 134), logEntry("minnow", 0.4, 9)];
    S.mode = "charging";
    S.power = 0.68;
    S.aim = { x: 716, y: 462 };
    S.mouse = { x: 716, y: 462 };
    S.rodBend = 0.34;
    S.lineTo = rodTip(S);
    S.lineSlack = 0.5;
    setBanner("AIM · HOLD · RELEASE!", 99);
  } else if (name === "shop") {
    S.clock = 13.3; S.phase = "day"; S.spot = "dock"; S.weather = "clear";
    S.caught = 9; S.coins = 512; S.dayWorth = 640; S.rareCaught = 1;
    S.gear = { rodTier: 1, baitTier: 2, worms: 11, luckyCharm: true };
    S.log = [
      logEntry("trout", 1.9, 99), logEntry("pike", 3.4, 163),
      logEntry("catfish", 4.2, 176), logEntry("koi", 1.8, 234),
      logEntry("perch", 0.9, 27), logEntry("bluegill", 0.7, 24),
    ];
    S.quests[0].done = true; S.quests[1].done = true; S.quests[2].done = true;
    S.mode = "waiting";
    S.bobber = { x: 648, y: 484, visible: true };
    S.lineTo = { x: 648, y: 484 };
    S.lineSlack = 0.55;
    S.rodBend = 0.12;
    S.mouse = { x: 1050, y: 632 };
    setBanner("SPEND THE DAY'S COINS", 99);
    S.ripples.push({ x: 648, y: 488, age: 0.4, life: 1.4 });
  } else if (name === "dusk") {
    S.clock = 18.4; S.phase = "dusk"; S.spot = "deep"; S.weather = "breeze";
    S.caught = 11; S.coins = 1180; S.dayWorth = 1420; S.rareCaught = 2;
    S.gear = { rodTier: 2, baitTier: 3, worms: 5, luckyCharm: true };
    S.log = [
      logEntry("sturgeon", 7.8, 741, true), logEntry("catfish", 5.1, 214),
      logEntry("trout", 2.3, 120), logEntry("pike", 3.9, 187),
      logEntry("koi", 2.6, 338), logEntry("emberfin", 3.4, 1088, true),
    ];
    S.quests.forEach((q) => { q.done = true; });
    S.mode = "caught";
    S.lastCatch = logEntry("emberfin", 3.4, 1088, true);
    S.rodBend = 0.18;
    S.banner = "";
    S.bannerT = 0;
    splash(392, 512, 22, "#ffb35c");
    for (const p of S.particles) { p.age = 0.3; p.x += p.vx * 0.3; p.y += p.vy * 0.3 + 28; }
  }
}

// ---------- input wiring ----------
const input = createInput(canvas, {
  onMove(x, y) {
    S.mouse = { x, y };
    S.aim = { x: Math.min(852, Math.max(372, x)), y: Math.min(648, Math.max(368, y)) };
  },
  onPress(x, y) {
    if (S.frozen || S.help || S.paused) return;
    if (S.panelOpen && x >= 884 && S.mode !== "fight") {
      const item = shopItemAt(x, y);
      if (item) {
        const msg = buyItem(S, item);
        setBanner(msg.toUpperCase(), 2.2);
        if (msg.startsWith("Bought")) sfx.playCoinBuy();
        return;
      }
    }
    if (S.mode === "aim") beginCharge();
    else if (S.mode === "bite") hookFish();
    else if (S.mode === "caught") { S.mode = "aim"; setBanner("CAST AGAIN — THE LAKE IS AWAKE", 2); }
    else if (S.mode === "dayover") newDay();
    else if (S.mode === "waiting") setBanner("WAIT FOR THE ! …", 1.2);
  },
  onRelease() {
    if (S.frozen) return;
    if (S.mode === "charging") releaseCast();
  },
  onKey(key) {
    if (S.frozen) return;
    if (key === "1" || key === "2" || key === "3") {
      if (S.mode === "aim" || S.mode === "waiting" || S.mode === "caught") {
        S.spot = key === "1" ? "dock" : key === "2" ? "reeds" : "deep";
        S.mode = "aim";
        S.bobber.visible = false;
        S.lineTo = null;
        setBanner("MOVED TO " + S.spot.toUpperCase(), 1.8);
      }
    } else if (key === "l") S.panelOpen = !S.panelOpen;
    else if (key === "h") S.help = !S.help;
    else if (key === "p") S.paused = !S.paused;
    else if (key === "m") { sfx.setMuted(!sfx.isMuted()); setBanner(sfx.isMuted() ? "SOUND OFF" : "SOUND ON", 1.4); }
    else if (key === "r") newDay();
  },
});

// ---------- boot ----------
const shot = new URLSearchParams(location.search).get("shot");
if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!S.frozen && !S.paused && !S.help) update(dt, input.holding);
  draw(S.frozen ? 12.3 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
