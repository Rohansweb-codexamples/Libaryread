#!/usr/bin/env python3
"""Tiny static server for the local preview.

GitHub Pages needs nothing like this — it is only here so `docker compose`
(and anyone running the site locally) serves the repository as-is while
sending `Cache-Control: no-store`, so an edit is visible on the next reload
instead of coming back from the browser cache.
"""

import functools
import http.server
import socketserver
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
    directory = sys.argv[2] if len(sys.argv) > 2 else "."
    handler = functools.partial(Handler, directory=directory)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("0.0.0.0", port), handler) as httpd:
        print(f"BookNest serving {directory} on http://0.0.0.0:{port}", flush=True)
        httpd.serve_forever()


if __name__ == "__main__":
    main()
