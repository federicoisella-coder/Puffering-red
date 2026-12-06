// Bundled browser application for local testing and static preview
// Module "scene": layout, placement, pufferfish, bottles, and rendering
const SCENES = {
  portrait: { width: 206, height: 360 },
  landscape: { width: 352, height: 196 },
};

function chooseScene(viewport) {
  const variant = viewport.height >= viewport.width ? "portrait" : "landscape";
  const { width, height } = SCENES[variant];
  const scale = Math.max(1, Math.floor(Math.min(viewport.width / width, viewport.height / height)));
  return { variant, width, height, scale };
}

const GAP = 3;
const ATTEMPTS = 400;

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function onWater(box, isWater) {
  for (let y = box.y; y < box.y + box.height; y += 1) {
    for (let x = box.x; x < box.x + box.width; x += 1) {
      if (!isWater(x, y)) return false;
    }
  }
  return true;
}

function tooClose(a, b) {
  return a.x < b.x + b.width + GAP && b.x < a.x + a.width + GAP && a.y < b.y + b.height + GAP && b.y < a.y + a.height + GAP;
}

function placeBottles(sizes, area, isWater, seed = 7) {
  const random = seededRandom(seed);
  const placed = [];
  for (const size of sizes) {
    let onlyWater;
    let free;
    for (let i = 0; i < ATTEMPTS && free === undefined; i += 1) {
      const x = Math.floor(random() * (area.width - size.width + 1));
      const y = Math.floor(random() * (area.height - size.height + 1));
      const box = { x, y, width: size.width, height: size.height };
      if (!onWater(box, isWater)) continue;
      onlyWater = onlyWater ?? box;
      if (!placed.some((other) => tooClose(other, box))) free = box;
    }
    placed.push(free ?? onlyWater ?? { x: 0, y: area.height - size.height, width: size.width, height: size.height });
  }
  return placed;
}

const PUFF_FRAMES = 4;
const FRAME_MS = 150;
const PUFF_DURATION_MS = PUFF_FRAMES * FRAME_MS;

function pufferfishFrame(elapsedMs) {
  return Math.min(PUFF_FRAMES - 1, Math.max(0, Math.floor(elapsedMs / FRAME_MS)));
}

const GLASSES = ["clear", "amber", "blue"];

function createBottles(catalog) {
  let glassIndex = 0;
  return catalog.map((entry) => {
    if (entry.pufferfish) return { kind: "pufferfish", id: entry.id };
    const glass = GLASSES[glassIndex % GLASSES.length] ?? "clear";
    glassIndex += 1;
    return { kind: "photo", id: entry.id, glass };
  });
}

function createMessageBottles(messages) {
  return messages.map((m) => ({
    kind: "message",
    id: `msg-${m.id}`,
    text: m.text,
    ...(m.author ? { author: m.author } : {}),
  }));
}

const ART = "/grafica/";
const SUBMERGED = 0.22;
const FOAM = "#d8f3f0";
const HIT_MARGIN = 3;
const RAYS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

function loadImage(name) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`missing art: ${ART}${name}`));
    img.src = `${ART}${name}`;
  });
}

function context(canvas) {
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("canvas 2d not available");
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function readPixels(img) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = context(c);
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height);
}

const at = (d, i) => d[i] ?? 0;
const rgb = (d, o) => `rgb(${at(d, o)} ${at(d, o + 1)} ${at(d, o + 2)})`;

function analyse(base, wavesArt) {
  const { width, height, data } = readPixels(base);
  const deep = new Uint8Array(width * height);
  let horizon = height;
  for (let y = 0; y < height; y += 1) {
    let count = 0;
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4;
      const r = at(data, o), g = at(data, o + 1), b = at(data, o + 2);
      if (b > r + 50 && b < 200 && g < 150) {
        deep[y * width + x] = 1;
        count += 1;
      }
    }
    if (horizon === height && count > width / 2) horizon = y;
  }
  const minY = horizon + Math.round(height * 0.04);
  const water = (x, y) => y >= minY && x >= 0 && x < width && y < height && deep[y * width + x] === 1;

  let sx = 0, sy = 0, sn = 0, sunColor = "";
  for (let y = 0; y < horizon; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4;
      if (at(data, o) > 220 && at(data, o + 1) > 170 && at(data, o + 2) < 130) {
        sx += x;
        sy += y;
        sn += 1;
        sunColor = rgb(data, o);
      }
    }
  }
  const sun = sn > 0 ? { x: sx / sn, y: sy / sn, r: Math.sqrt(sn / Math.PI), color: sunColor } : undefined;

  const w = readPixels(wavesArt);
  const waves = [];
  for (let y = 0; y < w.height; y += 1) {
    let phase = 0;
    for (let x = 0; x < w.width; x += 1) {
      const o = (y * w.width + x) * 4;
      if (at(w.data, o + 3) === 0) continue;
      if (x === 0 || at(w.data, o - 1) === 0) phase = ((x * 37 + y * 101) % 628) / 100;
      waves.push({ x, y, color: rgb(w.data, o), phase });
    }
  }
  return { base, water, waves, sun };
}

async function mountScene(canvas, bottles, onTap) {
  const [pb, pw, lb, lw, clear, amber, blue, green, p1, p2, p3, p4, s1, s2, s3] = await Promise.all([
    loadImage("scene-portrait.png"), loadImage("scene-portrait-waves.png"),
    loadImage("scene-landscape.png"), loadImage("scene-landscape-waves.png"),
    loadImage("bottle-clear.png"), loadImage("bottle-amber.png"), loadImage("bottle-blue.png"),
    loadImage("bottle-green.png"),
    loadImage("pufferfish-1.png"), loadImage("pufferfish-2.png"), loadImage("pufferfish-3.png"), loadImage("pufferfish-4.png"),
    loadImage("sparkle-1.png"), loadImage("sparkle-2.png"), loadImage("sparkle-3.png"),
  ]);
  const seas = { portrait: analyse(pb, pw), landscape: analyse(lb, lw) };
  const glass = { clear, amber, blue, green };
  const puffer = [p1, p2, p3, p4];
  const sparkles = [s1, s2, s3];

  const ctx = context(canvas);
  const stage = document.createElement("canvas");
  const sctx = context(stage);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let layout = chooseScene({ width: 1, height: 1 });
  let origin = { x: 0, y: 0 };
  let puff;

  const MAX_VISIBLE = 18;
  const TRANSITION_MS = 1200;

  const bottleSize = (b) => (b.kind === "photo" ? glass[b.glass] : b.kind === "message" ? green : p4);

  const findFreeBox = (size, variant, occupied) => {
    const sea = seas[variant];
    let onlyWater;
    for (let i = 0; i < ATTEMPTS; i += 1) {
      const x = Math.floor(Math.random() * (sea.base.width - size.width + 1));
      const y = Math.floor(Math.random() * (sea.base.height - size.height + 1));
      const box = { x, y, width: size.width, height: size.height };
      if (!onWater(box, sea.water)) continue;
      onlyWater = onlyWater ?? box;
      if (!occupied.some((other) => tooClose(other, box))) return box;
    }
    return onlyWater ?? { x: 0, y: sea.base.height - size.height, width: size.width, height: size.height };
  };

  const makeSlot = (bottle, now, staggerMs = 0, startState = "emerging") => {
    const size = bottleSize(bottle);
    const boxes = {
      portrait: findFreeBox(size, "portrait", activeSlots.map((s) => s.boxes.portrait)),
      landscape: findFreeBox(size, "landscape", activeSlots.map((s) => s.boxes.landscape)),
    };
    return {
      bottle,
      boxes,
      state: startState,
      stateStart: now - staggerMs,
      lifetime: 15000 + Math.random() * 15000,
      phase: Math.random() * Math.PI * 2,
    };
  };

  const activeSlots = [];
  const pendingSpawns = [];
  const now0 = performance.now();

  // Always include pufferfish first, then fill up to MAX_VISIBLE with random bottles
  const pufferBottles = bottles.filter((b) => b.kind === "pufferfish");
  const otherBottles = bottles.filter((b) => b.kind !== "pufferfish").sort(() => Math.random() - 0.5);
  const initialPool = [...pufferBottles, ...otherBottles].slice(0, MAX_VISIBLE);

  for (const b of initialPool) {
    const stagger = b.kind === "pufferfish" ? 0 : Math.random() * 14000;
    activeSlots.push(makeSlot(b, now0, stagger, "floating"));
  }

  const updateLifecycle = (now) => {
    if (bottles.length <= MAX_VISIBLE) return;

    for (let i = activeSlots.length - 1; i >= 0; i -= 1) {
      const slot = activeSlots[i];
      if (slot.bottle.kind === "pufferfish") continue;
      const elapsed = now - slot.stateStart;

      if (slot.state === "emerging" && elapsed >= TRANSITION_MS) {
        slot.state = "floating";
        slot.stateStart = now;
      } else if (slot.state === "floating" && elapsed >= slot.lifetime) {
        slot.state = "sinking";
        slot.stateStart = now;
      } else if (slot.state === "sinking" && elapsed >= TRANSITION_MS) {
        activeSlots.splice(i, 1);
        // Desynchronized emergence: random delay between 0.5s and 3.5s
        pendingSpawns.push(now + 500 + Math.random() * 3000);
      }
    }

    for (let i = pendingSpawns.length - 1; i >= 0; i -= 1) {
      if (now >= pendingSpawns[i]) {
        pendingSpawns.splice(i, 1);
        const activeIds = new Set(activeSlots.map((s) => s.bottle.id));
        const candidates = bottles.filter((b) => !activeIds.has(b.id));
        if (candidates.length > 0 && activeSlots.length < MAX_VISIBLE) {
          const next = candidates[Math.floor(Math.random() * candidates.length)];
          if (next) activeSlots.push(makeSlot(next, now, 0, "emerging"));
        }
      }
    }
  };

  const placed = (variant) => activeSlots.map((s) => ({ bottle: s.bottle, box: s.boxes[variant], slot: s }));

  const pufferImage = (id, now) => {
    if (puff?.id !== id) return p1;
    const elapsed = now - puff.start;
    if (!puff.inflating && elapsed > PUFF_DURATION_MS) puff = undefined;
    const frame = puff === undefined ? 0 : puff.inflating ? pufferfishFrame(elapsed) : 3 - pufferfishFrame(elapsed);
    return puffer[frame] ?? p1;
  };

  const drawBottle = ({ bottle, box, slot }, i, t, now) => {
    const bob = Math.round(Math.sin(t / 650 + (slot ? slot.phase : i * 1.3)) * 1.2);
    let factor = 1;
    if (slot && slot.state === "emerging") {
      factor = Math.min(1, Math.max(0, (now - slot.stateStart) / TRANSITION_MS));
    } else if (slot && slot.state === "sinking") {
      factor = Math.max(0, 1 - (now - slot.stateStart) / TRANSITION_MS);
    }

    if (bottle.kind === "photo" || bottle.kind === "message") {
      const img = bottle.kind === "photo" ? glass[bottle.glass] : green;
      const fullVisible = Math.round(img.height * (1 - SUBMERGED));
      const visible = Math.round(fullVisible * factor);
      if (visible <= 0) return;
      const yOffset = fullVisible - visible;
      sctx.drawImage(img, 0, 0, img.width, visible, box.x, box.y + bob + yOffset, img.width, visible);
      sctx.fillStyle = FOAM;
      sctx.fillRect(box.x + 2, box.y + bob + yOffset + visible, img.width - 4, 1);
      return;
    }
    const img = pufferImage(bottle.id, now);
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2 + bob;
    const x = Math.round(cx - img.width / 2), y = Math.round(cy - img.height / 2);
    sctx.drawImage(img, x, y);
    sctx.fillStyle = FOAM;
    sctx.fillRect(x + 3, y + img.height - 2, img.width - 6, 1);
    if (puff?.id !== bottle.id) return;
    for (let k = 0; k < 3; k += 1) {
      const angle = now / 400 + k * 2.09;
      const s = sparkles[(k + Math.floor(now / 150)) % 3] ?? s1;
      sctx.drawImage(s, Math.round(cx + Math.cos(angle) * 19 - s.width / 2), Math.round(cy + Math.sin(angle) * 19 - s.height / 2));
    }
  };

  const drawStage = (now) => {
    updateLifecycle(now);
    const sea = seas[layout.variant];
    const t = still ? 0 : now;
    sctx.drawImage(sea.base, 0, 0);
    if (sea.sun !== undefined) {
      const { x, y, r, color } = sea.sun;
      const lit = Math.floor(t / 600) % 2;
      sctx.fillStyle = color;
      RAYS.forEach(([dx, dy], k) => {
        if (k % 2 !== lit) return;
        const d = dx !== 0 && dy !== 0 ? 0.75 : 1;
        for (let s = 2; s < 4; s += 1) sctx.fillRect(Math.round(x + dx * (r + s) * d), Math.round(y + dy * (r + s) * d), 1, 1);
      });
    }
    for (const p of sea.waves) {
      if (Math.sin(t / 1700 + p.phase * 1.7) < -0.6) continue;
      sctx.fillStyle = p.color;
      sctx.fillRect(p.x + Math.round(Math.sin(t / 1100 + p.phase)), p.y, 1, 1);
    }
    placed(layout.variant).forEach((p, i) => {
      drawBottle(p, i, t, now);
    });
  };

  const present = () => {
    const w = stage.width * layout.scale, h = stage.height * layout.scale;
    const ox = Math.floor((canvas.width - w) / 2), oy = canvas.height - h;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(stage, ox, oy, w, h);
    if (ox > 0) {
      ctx.drawImage(stage, 0, 0, 1, stage.height, 0, oy, ox, h);
      ctx.drawImage(stage, stage.width - 1, 0, 1, stage.height, ox + w, oy, canvas.width - ox - w, h);
    }
    if (oy > 0) ctx.drawImage(canvas, 0, oy, canvas.width, 1, 0, 0, canvas.width, oy);
    origin = { x: ox, y: oy };
  };

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    layout = chooseScene({ width: canvas.width, height: canvas.height });
    const base = seas[layout.variant].base;
    stage.width = base.width;
    stage.height = base.height;
    sctx.imageSmoothingEnabled = false;
    document.documentElement.style.setProperty("--px", `${layout.scale / dpr}px`);
  };

  const hit = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    const ratio = canvas.width / rect.width;
    const x = ((clientX - rect.left) * ratio - origin.x) / layout.scale;
    const y = ((clientY - rect.top) * ratio - origin.y) / layout.scale;
    const list = placed(layout.variant);
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      if (p === undefined) continue;
      const { box } = p;
      if (x >= box.x - HIT_MARGIN && x < box.x + box.width + HIT_MARGIN && y >= box.y - HIT_MARGIN && y < box.y + box.height + HIT_MARGIN) return p.bottle;
    }
    return undefined;
  };

  canvas.addEventListener("click", (e) => {
    const bottle = hit(e.clientX, e.clientY);
    if (bottle !== undefined) onTap(bottle.id);
  });
  canvas.addEventListener("pointermove", (e) => {
    canvas.style.cursor = hit(e.clientX, e.clientY) === undefined ? "default" : "pointer";
  });
  window.addEventListener("resize", resize);
  resize();

  const frame = (now) => {
    drawStage(now);
    present();
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);

  return {
    inflate: (id) => {
      puff = { id, start: performance.now(), inflating: true };
    },
    deflate: (id) => {
      if (puff?.id === id) puff = { id, start: performance.now(), inflating: false };
    },
  };
}

// Module "scroll": parchment view
const CONFETTI = 14;

function element(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function throwConfetti(host) {
  for (let i = 0; i < CONFETTI; i += 1) {
    const piece = element("span", "confetti");
    const angle = (i / CONFETTI) * Math.PI * 2 + Math.random() * 0.4;
    const distance = 120 + Math.random() * 120;
    piece.style.setProperty("--dx", `${Math.round(Math.cos(angle) * distance)}px`);
    piece.style.setProperty("--dy", `${Math.round(Math.sin(angle) * distance)}px`);
    piece.style.setProperty("--r", `${Math.round(Math.random() * 720 - 360)}deg`);
    piece.addEventListener("animationend", () => {
      piece.remove();
    });
    host.append(piece);
  }
}

function createScrollView(host) {
  const backdrop = element("div", "scroll-backdrop");
  const sheet = element("div", "scroll");
  const close = element("button", "scroll-close");
  const figure = element("figure", "scroll-figure");
  const photo = element("img", "scroll-photo");
  const missing = element("p", "scroll-missing");
  const caption = element("figcaption", "scroll-caption");
  backdrop.hidden = true;
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  caption.id = "scroll-caption";
  sheet.setAttribute("aria-labelledby", caption.id);
  close.type = "button";
  close.setAttribute("aria-label", "Chiudi la pergamena");
  close.textContent = "×";
  missing.textContent = "La foto arriverà presto.";
  figure.append(photo, missing, caption);
  sheet.append(close, figure);
  backdrop.append(sheet);
  host.append(backdrop);

  let onClose;
  const hide = () => {
    if (backdrop.hidden) return;
    backdrop.hidden = true;
    const done = onClose;
    onClose = undefined;
    done?.();
  };
  close.addEventListener("click", hide);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) hide();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
  });
  photo.addEventListener("error", () => {
    figure.classList.add("no-photo");
  });

  return {
    show: (content, closed) => {
      onClose = closed;
      figure.classList.remove("no-photo");
      if (content.image !== undefined) {
        photo.style.display = "";
        missing.style.display = "";
        photo.alt = content.caption;
        photo.src = content.image;
      } else {
        photo.style.display = "none";
        missing.style.display = "none";
      }
      const authorSuffix = content.author ? `\n— ${content.author}` : "";
      caption.textContent = `${content.caption}${authorSuffix}`;
      sheet.classList.toggle("special", content.special);
      backdrop.hidden = false;
      close.focus();
      if (content.special && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) throwConfetti(host);
    },
  };
}

// Module "app": logic linking bottles, catalog, messages, and parchment
function createApp(catalog, messageBottles = []) {
  const photoBottles = createBottles(catalog);
  const msgBottles = createMessageBottles(messageBottles);
  const allBottles = [...photoBottles, ...msgBottles];

  return {
    bottles: allBottles,
    open: (bottleId) => {
      if (bottleId.startsWith("msg-")) {
        const rawId = bottleId.slice(4);
        const msg = messageBottles.find((m) => m.id === rawId || `msg-${m.id}` === bottleId);
        if (msg === undefined) return undefined;
        return {
          scroll: {
            caption: msg.text,
            special: false,
            ...(msg.author ? { author: msg.author } : {}),
          },
          event: { path: `bottiglia/${bottleId}`, title: "Bottiglia aperta", event: true },
          delayMs: 0,
        };
      }

      const entry = catalog.find((e) => e.id === bottleId);
      if (entry === undefined) return undefined;
      return {
        scroll: { image: `/${entry.webPhoto}`, caption: entry.caption, special: entry.pufferfish },
        event: { path: `bottiglia/${entry.id}`, title: "Bottiglia aperta", event: true },
        delayMs: entry.pufferfish ? PUFF_DURATION_MS : 0,
      };
    },
  };
}

function setupMessageForm(dialog) {
  const openBtn = document.querySelector("#btn-scrivi");
  const closeBtn = document.querySelector("#btn-dialog-close");
  const form = document.querySelector("#form-messaggio");
  const feedback = document.querySelector("#msg-feedback");

  if (openBtn) {
    openBtn.addEventListener("click", () => {
      if (feedback) feedback.textContent = "";
      dialog.showModal();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      dialog.close();
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const testo = String(formData.get("testo") || "").trim();
      const nome = String(formData.get("nome") || "").trim();

      if (!testo) return;

      try {
        const res = await fetch("/api/messaggi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ testo, ...(nome ? { nome } : {}) }),
        });

        const data = await res.json();
        if (feedback) {
          if (res.ok) {
            feedback.style.color = "#1d6638";
            feedback.textContent = data.message || "Grazie per il tuo messaggio! Sarà visibile appena approvato.";
            form.reset();
            window.setTimeout(() => {
              dialog.close();
            }, 2500);
          } else {
            feedback.style.color = "#a01a1a";
            feedback.textContent = data.error || "Errore durante l'invio del messaggio.";
          }
        }
      } catch {
        if (feedback) {
          feedback.style.color = "#a01a1a";
          feedback.textContent = "Errore di connessione. Riprova più tardi.";
        }
      }
    });
  }
}

async function boot() {
  const canvas = document.querySelector("#mare");
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error("index.html needs <canvas id=\"mare\">");

  const dialog = document.querySelector("#dialog-scrivi");
  if (dialog instanceof HTMLDialogElement) {
    setupMessageForm(dialog);
  }

  const [catalogRes, messagesRes] = await Promise.allSettled([
    fetch("/catalogo.json"),
    fetch("/api/messaggi"),
  ]);

  const rawCatalog = catalogRes.status === "fulfilled" && catalogRes.value.ok ? await catalogRes.value.json() : [];
  const rawMessages = messagesRes.status === "fulfilled" && messagesRes.value.ok ? await messagesRes.value.json() : [];

  const catalog = Array.isArray(rawCatalog) ? rawCatalog : [];
  const messageBottles = Array.isArray(rawMessages) ? rawMessages : [];

  const app = createApp(catalog, messageBottles);
  const scroll = createScrollView(document.body);
  let busy = false;

  const scene = await mountScene(canvas, app.bottles, (id) => {
    const opening = busy ? undefined : app.open(id);
    if (opening === undefined) return;
    busy = true;
    if (opening.delayMs > 0) scene.inflate(id);
    window.setTimeout(() => {
      scroll.show(opening.scroll, () => {
        busy = false;
        scene.deflate(id);
      });
    }, opening.delayMs);
  });
}

boot().catch((e) => console.error(e));
