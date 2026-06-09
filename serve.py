"""
Simple development server for the English Revision Platform.
Serves files with correct MIME types (required for ES modules).

Usage:
    python serve.py
    python serve.py 3000   (custom port)

Then open: http://localhost:8080  (or your chosen port)
"""

import http.server
import socketserver
import sys
import os
import mimetypes

# Ensure .js files are served as JavaScript modules
mimetypes.add_type('application/javascript', '.js')
mimetypes.add_type('application/json', '.json')

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080

class Handler(http.server.SimpleHTTPRequestHandler):
    # Override extensions_map so .js and .json get correct MIME + charset
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js':   'application/javascript; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.css':  'text/css; charset=utf-8',
    }

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, format, *args):
        print(f"  {self.address_string()} — {format % args}")

os.chdir(os.path.dirname(os.path.abspath(__file__)))

with socketserver.TCPServer(('', PORT), Handler) as httpd:
    print(f"\n  English Revision Platform")
    print(f"  ─────────────────────────")
    print(f"  Server running at: http://localhost:{PORT}")
    print(f"  Press Ctrl+C to stop.\n")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n  Server stopped.")
