from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit


FRONTEND = Path(__file__).resolve().parent
PROJECT = FRONTEND.parent
MODELS = (PROJECT / "models").resolve()
FRONTEND_ROOT = FRONTEND.resolve()


def _safe_resolve(base: Path, rel: str) -> str:
    candidate = (base / rel).resolve()
    if not candidate.is_relative_to(base):
        return str(base / "__forbidden__")
    return str(candidate)


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        clean = unquote(urlsplit(self.path).path).lstrip("/").lower()
        if clean in ("register", "register.html"):
            self.send_response(302)
            self.send_header("Location", "/login.html")
            self.end_headers()
            return
        super().do_GET()

    def translate_path(self, path):
        clean = unquote(urlsplit(path).path).lstrip("/")
        if clean.startswith("models/"):
            return _safe_resolve(MODELS, clean.removeprefix("models/"))
        if not clean or clean == "index.html":
            clean = "login.html"
        # tolerate the old mangled/arabic login filename
        if "تسجيل الدخول" in clean or clean.startswith("Neuro-Symmetry _"):
            clean = "login.html"
        return _safe_resolve(FRONTEND_ROOT, clean)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 5500), Handler)
    print("Neuro-Symmetry frontend: http://localhost:5500")
    server.serve_forever()
