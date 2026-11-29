/// <reference lib="dom" />
// Module "app": the page entry point (index.html). Loads catalog and approved messages, mounts the sea and parchment,
// wires taps on bottles, and manages the "leave a message" dialog.
import type { MessageBottle } from "../messages/index.js";
import { mountScene } from "../scene/index.js";
import { createScrollView } from "../scroll/index.js";
import { createApp } from "./app.js";
import { toCatalog } from "./catalog-json.js";

function setupMessageForm(dialog: HTMLDialogElement): void {
  const openBtn = document.querySelector("#btn-scrivi");
  const closeBtn = document.querySelector("#btn-dialog-close");
  const form = document.querySelector("#form-messaggio");
  const feedback = document.querySelector("#msg-feedback");

  if (openBtn instanceof HTMLButtonElement) {
    openBtn.addEventListener("click", () => {
      if (feedback) feedback.textContent = "";
      dialog.showModal();
    });
  }

  if (closeBtn instanceof HTMLButtonElement) {
    closeBtn.addEventListener("click", () => {
      dialog.close();
    });
  }

  if (form instanceof HTMLFormElement) {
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

        const data = await res.json() as { error?: string; message?: string };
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

async function boot(): Promise<void> {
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

  const catalog = toCatalog(rawCatalog);
  const messageBottles = (Array.isArray(rawMessages) ? rawMessages : []) as MessageBottle[];

  const app = createApp(catalog, messageBottles);
  const scroll = createScrollView(document.body);
  let busy = false; // one parchment at a time, also while the pufferfish is still inflating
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

boot().catch((e: unknown) => {
  console.error(e);
});
