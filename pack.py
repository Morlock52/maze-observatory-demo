"""Export just the offline demo to a new, standalone HTML file."""
import base64
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
page = (root / 'index.html').read_text()
for script in ('data.js', 'motion.js'):
    page = page.replace(f'<script src="{script}"></script>', '<script>' + (root / script).read_text() + '</script>')
for name in ('observatory', 'nas', 'command', 'impact', 'replay', 'recovery', 'demo'):
    css = (root / (name + '.css')).read_text()
    js = (root / (name + '.js')).read_text()
    page = page.replace(f'<link rel="stylesheet" href="{name}.css">', f'<style>{css}</style>')
    page = page.replace(f'<script src="{name}.js"></script>', f'<script>{js}</script>')
image = base64.b64encode((root / 'observatory.webp').read_bytes()).decode()
page = page.replace("'observatory.webp'", "'data:image/webp;base64," + image + "'")
if '<script src=' in page or '<link ' in page or page.count('data:image/webp;base64,') != 1:
    raise SystemExit('Check demo dependencies before sharing')
with Path(sys.argv[1]).open('x', encoding='utf-8') as out:
    out.write(page)
