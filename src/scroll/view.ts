/// <reference lib="dom" />
// Module "scroll": the parchment on the page (R-003). Text goes in with textContent, never as HTML.
// The pufferfish's parchment is the special one: it glows and throws confetti (R-005). Styles are in index.html.
import type { ScrollContent } from "./content.js";

const CONFETTI = 14;

interface ScrollView {
  readonly show: (content: ScrollContent, onClose: () => void) => void;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function throwConfetti(host: HTMLElement): void {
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

export function createScrollView(host: HTMLElement): ScrollView {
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

  let onClose: (() => void) | undefined;
  const hide = (): void => {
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
