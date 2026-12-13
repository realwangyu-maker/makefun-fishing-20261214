// input.js — mouse and keyboard, translated into simple game intents.
export function createInput(canvas, handlers) {
  const input = { mouseX: 640, mouseY: 430, holding: false, keys: new Set() };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  }

  canvas.addEventListener("mousemove", (event) => {
    toGameCoords(event);
    handlers.onMove(input.mouseX, input.mouseY);
  });
  canvas.addEventListener("mousedown", (event) => {
    toGameCoords(event);
    input.holding = true;
    handlers.onPress(input.mouseX, input.mouseY);
  });
  window.addEventListener("mouseup", () => {
    if (!input.holding) return;
    input.holding = false;
    handlers.onRelease(input.mouseX, input.mouseY);
  });
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    input.keys.add(key);
    if (key === " " || key === "spacebar") {
      event.preventDefault();
      if (!input.holding) { input.holding = true; handlers.onPress(input.mouseX, input.mouseY); }
    } else {
      handlers.onKey(key);
    }
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    input.keys.delete(key);
    if (key === " " || key === "spacebar") {
      input.holding = false;
      handlers.onRelease(input.mouseX, input.mouseY);
    }
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  return input;
}
