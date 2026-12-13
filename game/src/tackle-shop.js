// tackle-shop.js — gear that changes the cast, bought with the day's coins.
export const PANEL = { x: 884, y: 64, w: 380, h: 608 };

export const SHOP_ITEMS = [
  { id: "worms",   name: "Garden Worms",  price: 25,  desc: "Bites come faster",        once: false },
  { id: "glowbait",name: "Glow Bait",     price: 90,  desc: "Rare fish notice you",     once: true },
  { id: "lure",    name: "Ember Lure",    price: 220, desc: "Legendary odds way up",    once: true },
  { id: "bamboo",  name: "Bamboo Rod",    price: 140, desc: "Longer casts, stronger line", once: true },
  { id: "carbon",  name: "Carbon Rod",    price: 420, desc: "Big fish, calm tension",   once: true },
  { id: "charm",   name: "Lucky Charm",   price: 160, desc: "Better fish, all day",     once: true },
];

export function ownsItem(gear, id) {
  if (id === "glowbait") return gear.baitTier >= 2;
  if (id === "lure") return gear.baitTier >= 3;
  if (id === "bamboo") return gear.rodTier >= 1;
  if (id === "carbon") return gear.rodTier >= 2;
  if (id === "charm") return gear.luckyCharm;
  return false;
}

// Apply a purchase to the gear. Returns a short message, or null if refused.
export function buyItem(state, item) {
  if (item.once && ownsItem(state.gear, item.id)) return "Already yours";
  if (state.coins < item.price) return "Not enough coins yet";
  state.coins -= item.price;
  if (item.id === "worms") state.gear.worms += 6;
  if (item.id === "glowbait") state.gear.baitTier = Math.max(state.gear.baitTier, 2);
  if (item.id === "lure") state.gear.baitTier = 3;
  if (item.id === "bamboo") state.gear.rodTier = Math.max(state.gear.rodTier, 1);
  if (item.id === "carbon") state.gear.rodTier = 2;
  if (item.id === "charm") state.gear.luckyCharm = true;
  return "Bought " + item.name + "!";
}

export function rodName(gear) {
  return gear.rodTier >= 2 ? "Carbon Rod" : gear.rodTier >= 1 ? "Bamboo Rod" : "Old Twig Rod";
}
export function baitName(gear) {
  return gear.baitTier >= 3 ? "Ember Lure" : gear.baitTier >= 2 ? "Glow Bait" : "Garden Worms";
}

// Rows are laid out inside the lower half of the side panel.
export function shopRowRect(index) {
  return { x: PANEL.x + 14, y: 406 + index * 43, w: PANEL.w - 28, h: 38 };
}
export function shopItemAt(mx, my) {
  for (let i = 0; i < SHOP_ITEMS.length; i++) {
    const r = shopRowRect(i);
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return SHOP_ITEMS[i];
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

export function drawTackleShop(ctx, state) {
  const top = 370;
  ctx.fillStyle = "rgba(255,179,92,0.16)";
  roundRect(ctx, PANEL.x + 10, top, PANEL.w - 20, 30, 8); ctx.fill();
  ctx.fillStyle = "#ffb35c";
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("TACKLE SHOP", PANEL.x + 20, top + 22);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffe1ae";
  ctx.fillText(state.coins + " coins", PANEL.x + PANEL.w - 20, top + 22);
  SHOP_ITEMS.forEach((item, i) => {
    const r = shopRowRect(i);
    const owned = item.once && ownsItem(state.gear, item.id);
    const afford = state.coins >= item.price;
    const hover = state.mouse.x >= r.x && state.mouse.x <= r.x + r.w &&
                  state.mouse.y >= r.y && state.mouse.y <= r.y + r.h;
    ctx.fillStyle = owned ? "rgba(90,140,90,0.30)" : hover && afford ? "rgba(255,179,92,0.34)" : "rgba(255,255,255,0.09)";
    roundRect(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
    ctx.strokeStyle = owned ? "rgba(143,208,122,0.7)" : "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.4;
    roundRect(ctx, r.x, r.y, r.w, r.h, 9); ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 19px system-ui, sans-serif";
    ctx.fillText(item.name, r.x + 12, r.y + 18);
    ctx.fillStyle = "rgba(220,232,245,0.85)";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(item.desc, r.x + 12, r.y + 34);
    ctx.textAlign = "right";
    if (owned) {
      ctx.fillStyle = "#8fd07a";
      ctx.font = "800 17px system-ui, sans-serif";
      ctx.fillText("OWNED", r.x + r.w - 12, r.y + 25);
    } else {
      ctx.fillStyle = afford ? "#ffd23e" : "#e08a7a";
      ctx.font = "800 19px system-ui, sans-serif";
      ctx.fillText(item.price + "c", r.x + r.w - 12, r.y + 25);
    }
  });
}
