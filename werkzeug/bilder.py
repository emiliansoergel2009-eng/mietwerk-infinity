"""Testbilder ohne echten Bildschirm.
Einmalig: pip install playwright && playwright install chromium
Dann:     node werkzeug/server.js   (zweites Fenster)   und   python werkzeug/bilder.py
Die Zeichenschleife wird angehalten und nur auf Abruf weitergedreht, sonst ist
WebGL ohne Grafikkarte viel zu langsam. Ergebnis liegt in werkzeug/bilder/."""
import os
from playwright.sync_api import sync_playwright
ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bilder'); os.makedirs(ziel, exist_ok=True)
three = os.environ.get('THREE_JS')  # optional: lokale three.min.js (r128), wenn kein Internet da ist
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    zeit = {}
    def seite(w, h):
        s = b.new_page(viewport={'width': w, 'height': h})
        s.on('pageerror', lambda e: print('FEHLER', e))
        if three: s.route('**/three.min.js', lambda r: r.fulfill(path=three, content_type='text/javascript'))
        s.add_init_script("window.requestAnimationFrame=f=>{window.__f=f;return 1}")
        s.goto('http://localhost:8123/'); s.wait_for_function('window.MW&&MW.S', timeout=60000); return s
    def weiter(s, n=30, ms=100):
        for _ in range(n):
            zeit[s] = zeit.get(s, 0) + ms; s.evaluate('t=>{const f=window.__f;f(t)}', zeit[s])
    def bild(s, name, n=30):
        weiter(s, n); s.screenshot(path=os.path.join(ziel, name + '.jpg'), type='jpeg', quality=85, timeout=90000); print(name)
    h = seite(400, 800); h.evaluate('MW.A.los()'); bild(h, 'handy_haus')
    h.evaluate('MW.zu()'); bild(h, 'handy_karte'); h.evaluate('MW.A.ganz()'); bild(h, 'handy_uebersicht', 45)
    for v in ['haeuser', 'portal', 'zentrale', 'zahlen']: h.evaluate('v=>MW.open(v)', v); bild(h, 'handy_' + v, 12)
    q = seite(844, 390); q.evaluate('MW.A.los()'); bild(q, 'quer_haus')
    d = seite(1280, 760); d.evaluate('MW.A.los();MW.zu();MW.A.ganz()'); bild(d, 'pc_uebersicht', 45)
    b.close()
