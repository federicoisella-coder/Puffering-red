import http.server
import io
import json
import os
import re
import shutil
import socketserver
import urllib.parse
from PIL import Image, ImageOps

PORT = 8090
SOURCE_DIR = r"D:\antigravity sandbox\2026-1-001"
REPO_DIR = os.path.dirname(os.path.abspath(__file__))
ORIGINALS_DIR = os.path.join(REPO_DIR, "foto")
WEB_PHOTO_DIR = os.path.join(REPO_DIR, "public", "foto")
CATALOG_YAML = os.path.join(REPO_DIR, "catalogo.yaml")
CATALOG_JSON = os.path.join(REPO_DIR, "public", "catalogo.json")
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def scan_photos():
    photos = []
    if not os.path.exists(SOURCE_DIR):
        return photos
    for root, _, files in os.walk(SOURCE_DIR):
        for name in sorted(files):
            ext = os.path.splitext(name)[1].lower()
            if ext in IMAGE_EXTS:
                full = os.path.join(root, name)
                rel = os.path.relpath(full, SOURCE_DIR)
                photos.append({"rel": rel.replace("\\", "/"), "name": name})
    return photos


def sanitize_filename(name):
    stem, ext = os.path.splitext(name)
    clean_stem = re.sub(r"[^a-z0-9_-]+", "-", stem.lower()).strip("-_")
    if not clean_stem or not clean_stem[0].isalnum():
        clean_stem = "foto-" + clean_stem
    return clean_stem, f"{clean_stem}{ext.lower()}"


def convert_to_web_webp(src_path, dst_path, rotation=0, max_side=1600, max_bytes=300_000):
    with Image.open(src_path) as img:
        img = ImageOps.exif_transpose(img)
        if rotation in (90, 180, 270):
            img = img.rotate(-rotation, expand=True)
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGB")
        resample = getattr(Image, "Resampling", Image).LANCZOS
        img.thumbnail((max_side, max_side), resample)

        quality = 85
        while quality >= 40:
            buf = io.BytesIO()
            img.save(buf, format="WEBP", quality=quality, method=6)
            data = buf.getvalue()
            if len(data) <= max_bytes or quality == 40:
                with open(dst_path, "wb") as f:
                    f.write(data)
                return len(data)
            quality -= 10


HTML_PAGE = """<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Gestore Foto — Il molo</title>
  <style>
    :root { --ink: #3b2414; --bg: #f6efe2; --card: #fffaf0; --accent: #2b7a4b; }
    * { box-sizing: border-box; }
    body { margin: 0; font: 14px/1.4 ui-monospace, Menlo, Consolas, monospace; background: var(--bg); color: var(--ink); padding: 16px; padding-bottom: 84px; display: flex; flex-direction: column; align-items: center; }
    .header { width: 100%; max-width: 760px; display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; flex-wrap: wrap; gap: 8px; }
    h1 { margin: 0; font-size: 18px; }
    .counter { font-weight: bold; color: #6e4e35; }
    .stage { width: 100%; max-width: 760px; background: var(--card); border: 2px solid var(--ink); padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .stage.selected { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent); }
    .viewer { width: 100%; height: 420px; background: #1e1915; display: flex; align-items: center; justify-content: center; overflow: hidden; border: 1px solid #cbb799; position: relative; }
    .viewer img { max-width: 100%; max-height: 100%; object-fit: contain; transition: transform 0.2s ease; }
    .nav-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .btn { background: #e6c594; color: var(--ink); border: 2px solid var(--ink); padding: 8px 14px; font: bold 13px inherit; cursor: pointer; }
    .btn:hover:not(:disabled) { background: #f7d8a7; }
    .btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .fname { font-size: 12px; color: #5b3d24; word-break: break-all; text-align: center; }
    .controls { display: flex; flex-direction: column; gap: 10px; }
    .toggles { display: flex; gap: 20px; align-items: center; flex-wrap: wrap; }
    label.chk { display: flex; align-items: center; gap: 8px; font-weight: bold; cursor: pointer; font-size: 15px; }
    label.puf { display: flex; align-items: center; gap: 8px; font-weight: bold; color: #9a4d00; cursor: pointer; font-size: 14px; }
    textarea { width: 100%; height: 74px; border: 2px solid var(--ink); padding: 8px; font: inherit; resize: vertical; background: #fff; }
    .bar { position: fixed; bottom: 0; left: 0; right: 0; background: #fffaf0; border-top: 3px solid var(--ink); padding: 12px 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px; z-index: 20; }
    button.save { background: var(--accent); color: #fff; border: 2px solid var(--ink); padding: 10px 18px; font: bold 14px inherit; cursor: pointer; }
    button.save:disabled { opacity: 0.5; cursor: wait; }
    #status { font-weight: bold; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Gestore Foto — Slideshow</h1>
    <div id="counter" class="counter">Caricamento...</div>
  </div>

  <div id="stage" class="stage">
    <div class="viewer">
      <img id="photo-img" alt="Anteprima foto" />
    </div>
    <div id="fname" class="fname"></div>

    <div class="nav-row">
      <button id="btn-prev" class="btn" type="button">← Precedente</button>
      <div style="display:flex; gap:8px;">
        <button id="btn-rot-l" class="btn" type="button">↺ Ruota -90°</button>
        <button id="btn-rot-r" class="btn" type="button">↻ Ruota +90°</button>
      </div>
      <button id="btn-next" class="btn" type="button">Successiva →</button>
    </div>

    <div class="controls">
      <div class="toggles">
        <label class="chk"><input id="chk-select" type="checkbox" /> Includi nel sito</label>
        <label class="puf"><input id="chk-puffer" type="checkbox" /> 🐡 È il Pesce Palla (speciale)</label>
      </div>
      <textarea id="txt-caption" maxlength="500" placeholder="Scrivi la didascalia (max 500 caratteri)..."></textarea>
    </div>
  </div>

  <div class="bar">
    <div id="status">0 foto selezionate</div>
    <button id="btn-save" class="save" type="button">Salva e Aggiorna Sito</button>
  </div>

  <script>
    const stage = document.getElementById("stage");
    const counterEl = document.getElementById("counter");
    const imgEl = document.getElementById("photo-img");
    const fnameEl = document.getElementById("fname");
    const chkSelect = document.getElementById("chk-select");
    const chkPuffer = document.getElementById("chk-puffer");
    const txtCaption = document.getElementById("txt-caption");
    const statusEl = document.getElementById("status");
    const btnPrev = document.getElementById("btn-prev");
    const btnNext = document.getElementById("btn-next");
    const btnRotL = document.getElementById("btn-rot-l");
    const btnRotR = document.getElementById("btn-rot-r");
    const saveBtn = document.getElementById("btn-save");

    let items = [];
    let idx = 0;

    function updateStatus() {
      const count = items.filter(i => i.selected).length;
      const hasPuffer = items.some(i => i.selected && i.pufferfish);
      statusEl.textContent = `${count} foto selezionate` + (hasPuffer ? " · 🐡 Pesce palla scelto" : " · ⚠️ Scegli 1 pesce palla");
    }

    function renderCurrent() {
      if (items.length === 0) return;
      const item = items[idx];
      counterEl.textContent = `Foto ${idx + 1} di ${items.length}`;
      imgEl.src = "/api/thumb?rel=" + encodeURIComponent(item.rel);
      imgEl.style.transform = `rotate(${item.rotation}deg)`;
      fnameEl.textContent = item.rel + (item.rotation ? ` (ruotata ${item.rotation}°)` : "");
      chkSelect.checked = item.selected;
      chkPuffer.checked = item.pufferfish;
      txtCaption.value = item.caption;
      stage.classList.toggle("selected", item.selected);
      btnPrev.disabled = idx === 0;
      btnNext.disabled = idx === items.length - 1;
      updateStatus();
    }

    btnPrev.onclick = () => { if (idx > 0) { idx--; renderCurrent(); } };
    btnNext.onclick = () => { if (idx < items.length - 1) { idx++; renderCurrent(); } };

    btnRotL.onclick = () => {
      items[idx].rotation = (items[idx].rotation + 270) % 360;
      renderCurrent();
    };
    btnRotR.onclick = () => {
      items[idx].rotation = (items[idx].rotation + 90) % 360;
      renderCurrent();
    };

    chkSelect.onchange = () => {
      const item = items[idx];
      item.selected = chkSelect.checked;
      if (!item.selected) item.pufferfish = false;
      renderCurrent();
    };

    chkPuffer.onchange = () => {
      if (chkPuffer.checked) {
        items.forEach(i => i.pufferfish = false);
        items[idx].pufferfish = true;
        items[idx].selected = true;
      } else {
        items[idx].pufferfish = false;
      }
      renderCurrent();
    };

    txtCaption.oninput = () => {
      items[idx].caption = txtCaption.value;
    };

    document.addEventListener("keydown", (e) => {
      if (document.activeElement === txtCaption) return;
      if (e.key === "ArrowLeft") btnPrev.click();
      if (e.key === "ArrowRight") btnNext.click();
    });

    saveBtn.onclick = async () => {
      const selected = items.filter(i => i.selected);
      if (selected.length === 0) { alert("Seleziona almeno una foto!"); return; }
      if (selected.filter(s => s.pufferfish).length !== 1) {
        alert("Devi scegliere esattamente UNA foto speciale per il Pesce Palla!");
        return;
      }

      saveBtn.disabled = true;
      statusEl.textContent = "Ottimizzazione foto e aggiornamento catalogo in corso...";
      try {
        const res = await fetch("/api/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(selected.map(s => ({
            rel: s.rel,
            caption: s.caption.trim(),
            pufferfish: s.pufferfish,
            rotation: s.rotation
          })))
        });
        const out = await res.json();
        if (res.ok) {
          statusEl.textContent = `Fatto! ${out.count} foto salvate, ruotate, ridotte senza GPS e catalogo aggiornato.`;
        } else {
          alert("Errore: " + out.error);
          updateStatus();
        }
      } catch (e) {
        alert("Errore di rete: " + e);
        updateStatus();
      } finally {
        saveBtn.disabled = false;
      }
    };

    fetch("/api/photos").then(r => r.json()).then(data => {
      items = data.map(p => ({ ...p, selected: false, caption: "", pufferfish: false, rotation: 0 }));
      renderCurrent();
    });
  </script>
</body>
</html>
"""


class ManagerHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/":
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(HTML_PAGE.encode("utf-8"))
            return

        if parsed.path == "/api/photos":
            photos = scan_photos()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(photos).encode("utf-8"))
            return

        if parsed.path == "/api/thumb":
            qs = urllib.parse.parse_qs(parsed.query)
            rel = qs.get("rel", [""])[0]
            full = os.path.normpath(os.path.join(SOURCE_DIR, rel))
            if not full.startswith(os.path.normpath(SOURCE_DIR)) or not os.path.isfile(full):
                self.send_response(404)
                self.end_headers()
                return
            try:
                with Image.open(full) as img:
                    img = ImageOps.exif_transpose(img)
                    if img.mode not in ("RGB", "RGBA"):
                        img = img.convert("RGB")
                    img.thumbnail((800, 800))
                    buf = io.BytesIO()
                    img.save(buf, format="JPEG", quality=80)
                    data = buf.getvalue()
                self.send_response(200)
                self.send_header("Content-Type", "image/jpeg")
                self.end_headers()
                self.wfile.write(data)
            except Exception:
                self.send_response(500)
                self.end_headers()
            return

        self.send_response(404)
        self.end_headers()

    def do_POST(self):
        if self.path != "/api/save":
            self.send_response(404)
            self.end_headers()
            return

        length = int(self.headers.get("Content-Length", 0))
        payload = json.loads(self.rfile.read(length).decode("utf-8"))

        os.makedirs(ORIGINALS_DIR, exist_ok=True)
        os.makedirs(WEB_PHOTO_DIR, exist_ok=True)

        catalog_entries = []
        yaml_lines = ["bottiglie:"]
        used_ids = set()

        for item in payload:
            src_path = os.path.normpath(os.path.join(SOURCE_DIR, item["rel"]))
            if not src_path.startswith(os.path.normpath(SOURCE_DIR)) or not os.path.isfile(src_path):
                continue

            base_id, clean_file = sanitize_filename(os.path.basename(src_path))
            unique_id = base_id
            counter = 2
            while unique_id in used_ids:
                unique_id = f"{base_id}-{counter}"
                counter += 1
            used_ids.add(unique_id)
            if unique_id != base_id:
                ext = os.path.splitext(clean_file)[1]
                clean_file = f"{unique_id}{ext}"

            # 1. Copy original to foto/
            shutil.copy2(src_path, os.path.join(ORIGINALS_DIR, clean_file))

            # 2. Convert to rotated, stripped WebP (< 300 KB, max 1600px) in public/foto/
            web_filename = f"{unique_id}.webp"
            rotation = int(item.get("rotation", 0))
            convert_to_web_webp(src_path, os.path.join(WEB_PHOTO_DIR, web_filename), rotation=rotation)

            caption_escaped = item["caption"].replace('"', '\\"')
            yaml_lines.append(f"  - foto: {clean_file}")
            yaml_lines.append(f'    didascalia: "{caption_escaped}"')
            if item["pufferfish"]:
                yaml_lines.append("    pesce_palla: true")

            catalog_entries.append({
                "id": unique_id,
                "photo": clean_file,
                "webPhoto": f"foto/{web_filename}",
                "caption": item["caption"],
                "pufferfish": bool(item["pufferfish"]),
            })

        with open(CATALOG_YAML, "w", encoding="utf-8") as f:
            f.write("\n".join(yaml_lines) + "\n")

        with open(CATALOG_JSON, "w", encoding="utf-8") as f:
            json.dump(catalog_entries, f, ensure_ascii=False, indent=2)

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"ok": True, "count": len(catalog_entries)}).encode("utf-8"))


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    with ReusableTCPServer(("", PORT), ManagerHandler) as httpd:
        print(f"Gestore Foto attivo su http://localhost:{PORT}")
        httpd.serve_forever()
