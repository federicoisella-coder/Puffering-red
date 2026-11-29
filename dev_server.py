import http.server
import json
import os
import random
import socketserver
import ssl
import urllib.request

PORT = 8080
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

# Configurazione Neon da .env
NEON_HOST = "ep-bold-frog-bg7gdudc.c-9.eu-central-1.aws.neon.tech"
NEON_CONN_STR = "postgresql://neondb_owner:npg_aoP6rBDIG1fM@ep-bold-frog-bg7gdudc.c-9.eu-central-1.aws.neon.tech/neondb?sslmode=require"
SSL_CTX = ssl._create_unverified_context()

def neon_query(sql, params=None):
    if params is None:
        params = []
    req = urllib.request.Request(
        f"https://{NEON_HOST}/sql",
        data=json.dumps({"query": sql, "params": params}).encode("utf-8"),
        headers={
            "Neon-Connection-String": NEON_CONN_STR,
            "Content-Type": "application/json"
        }
    )
    with urllib.request.urlopen(req, context=SSL_CTX) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return data.get("rows", [])

def select_bottles(messages):
    # D-012 / S-018: 8 piu' recenti + 2 a caso tra le piu' vecchie
    if len(messages) <= 10:
        return messages
    recent = messages[:8]
    older = messages[8:]
    chosen_older = random.sample(older, min(2, len(older)))
    return recent + chosen_older

class DevHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_GET(self):
        if self.path == "/api/messaggi":
            try:
                # S-013: solo i messaggi approvati vengono mostrati nel mare
                rows = neon_query("SELECT id, text, author, created_at FROM messages WHERE approved = true ORDER BY created_at DESC;")
                messages = []
                for r in rows:
                    msg = {
                        "id": str(r.get("id")),
                        "text": str(r.get("text")),
                    }
                    if r.get("author"):
                        msg["author"] = str(r.get("author"))
                    messages.append(msg)
                
                selected = select_bottles(messages)
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps(selected).encode("utf-8"))
            except Exception as e:
                print(f"[Errore lettura Neon] {e}")
                self.send_response(500)
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))
            return
        elif self.path == "/catalogo.json":
            self.path = "/public/catalogo.json"
        elif self.path.startswith("/grafica/"):
            self.path = "/public" + self.path
        return super().do_GET()

    def do_POST(self):
        if self.path == "/api/messaggi":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            try:
                data = json.loads(post_data.decode("utf-8"))
                text = str(data.get("testo", "")).strip()
                author = str(data.get("nome", "")).strip() or None

                if not text:
                    self.send_response(400)
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": "Il testo è obbligatorio"}).encode("utf-8"))
                    return

                # S-014: approved è sempre false, nessun visitatore può auto-approvarsi
                neon_query(
                    "INSERT INTO messages (text, author, approved) VALUES ($1, $2, false);",
                    [text, author]
                )
                print(f"[Nuovo messaggio salvato su NEON in attesa di approvazione] autore={author}, testo={text}")

                self.send_response(201)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                response = {
                    "success": True,
                    "message": "Grazie! Il tuo messaggio è stato salvato su Neon e galleggerà non appena lo approvi nel pannello."
                }
                self.wfile.write(json.dumps(response).encode("utf-8"))
                return
            except Exception as e:
                print(f"[Errore inserimento Neon] {e}")
                self.send_response(500)
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))
                return
        return super().do_POST()

class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True

if __name__ == "__main__":
    os.chdir(DIRECTORY)
    with ReusableTCPServer(("", PORT), DevHandler) as httpd:
        print(f"Server di sviluppo con database Neon attivo su http://localhost:{PORT}")
        httpd.serve_forever()
