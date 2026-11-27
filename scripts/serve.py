"""Local preview server with HTTP range support, so audio seeking works.

    python scripts/serve.py            # http://127.0.0.1:8000
    python scripts/serve.py --lan      # also reachable from your phone
    python scripts/serve.py 8080       # custom port

Any static host (Netlify, GitHub Pages, nginx...) also supports byte ranges.
"""
import argparse
import mimetypes
import os
import re
import socket
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RANGE_RE = re.compile(r"^bytes=(\d*)-(\d*)$")

for ext, kind in {
    ".mp3": "audio/mpeg",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".woff2": "font/woff2",
    ".svg": "image/svg+xml",
}.items():
    mimetypes.add_type(kind, ext)


class RangeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            return super().do_GET()

        header = self.headers.get("Range")
        if not header:
            return super().do_GET()

        try:
            size = os.path.getsize(path)
            match = RANGE_RE.match(header.strip())
            if not match:
                raise ValueError
            first, last = match.groups()
            if first:
                start = int(first)
                end = int(last) if last else size - 1
            elif last:
                start = max(0, size - int(last))
                end = size - 1
            else:
                raise ValueError
            end = min(end, size - 1)
            if start > end or start >= size:
                raise ValueError
        except (OSError, ValueError):
            self.send_error(416, "Requested range not satisfiable")
            return

        with open(path, "rb") as handle:
            self.send_response(206)
            self.send_header("Content-Type", self.guess_type(path))
            self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
            self.send_header("Content-Length", str(end - start + 1))
            self.end_headers()
            handle.seek(start)
            self.wfile.write(handle.read(end - start + 1))

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def local_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(("8.8.8.8", 80))
            return probe.getsockname()[0]
    except OSError:
        return "your-computer-ip"


def main():
    parser = argparse.ArgumentParser(description="Preview the Autumn Memories site.")
    parser.add_argument("port", nargs="?", type=int, default=8000)
    parser.add_argument("--lan", action="store_true", help="also listen on your local network")
    args = parser.parse_args()

    host = "0.0.0.0" if args.lan else "127.0.0.1"
    server = ThreadingHTTPServer((host, args.port), RangeHandler)
    print("Serving %s" % ROOT)
    print("  Local:   http://127.0.0.1:%d/" % args.port)
    if args.lan:
        print("  Phone:   http://%s:%d/  (same Wi-Fi)" % (local_ip(), args.port))
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
