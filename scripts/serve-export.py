from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class ExportServer(ThreadingHTTPServer):
    # Chromium opens several connections at once for stylesheet and script chunks.
    request_queue_size = 64


class ExportHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"


if __name__ == "__main__":
    export = Path(__file__).resolve().parent.parent / "out"
    if not (export / "index.html").is_file():
        raise SystemExit("Build the static export first with npm run build.")

    handler = partial(ExportHandler, directory=export)
    with ExportServer(("127.0.0.1", 8080), handler) as server:
        print("Serving SolarAtlas at http://127.0.0.1:8080/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
