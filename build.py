#!/usr/bin/env python3
"""Сборка: dist/artifact/index.html (для claude.ai) и dist/pwa/ (для GitHub Pages)."""
import os, re, json, hashlib, shutil, zipfile
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
JS = ['calc.js', 'core.js', 'm_patient.js', 'm_scores.js', 'm_fluids.js', 'm_lytes.js', 'm_blood.js', 'm_hemo.js', 'm_prev.js', 'm_lines.js', 'm_card.js', 'm_more.js', 'm_obs.js', 'm_extra.js', 'm_dm.js', 'm_chart.js', 'm_quick.js', 'm_crit.js', 'm_meds.js', 'm_dept.js', 'm_help.js', 'm_abx.js', 'm_ward.js', 'm_infc.js', 'm_crrt.js', 'm_nutr2.js', 'm_round.js', 'm_cpr.js', 'm_trf.js', 'm_dx.js', 'm_safe.js', 'm_route.js', 'm_ysite.js', 'm_limb.js', 'm_ux.js']

def rd(f): return open(os.path.join(SRC, f), encoding='utf-8').read()

js = '\n'.join(rd(f).replace("if (typeof module !== 'undefined') module.exports = C;", '') for f in JS)
ver = re.search(r"APP_VER = '([^']+)'", js).group(1)
css = rd('style.css')
tpl = rd('template.html')

def page(pwa):
    h = tpl.replace('/*CSS*/', css).replace('/*JS*/', js)
    if pwa:
        build = hashlib.sha1(h.encode()).hexdigest()[:10]
        h = h.replace('<!--PWA-->', '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">')
        h = h.replace('/*SW*/', SW_REG.replace('__BUILD__', build))
        return h, build
    return h.replace('<!--PWA-->', '').replace('/*SW*/', ''), None

SW_REG = r"""
const BUILD = '__BUILD__';
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const show = w => { if (!w) return; const u = document.getElementById('upd'); u.hidden = false; document.getElementById('updGo').onclick = () => w.postMessage('skip'); document.getElementById('updX').onclick = () => u.hidden = true; };
    if (reg.waiting && navigator.serviceWorker.controller) show(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) show(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
  }).catch(() => { });
  let rl = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (rl) return; rl = true; location.reload(); });
}
"""

SW = r"""const CACHE = 'icu-__BUILD__';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f + '?v=__BUILD__', { cache: 'reload' }))))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('icu-') && k !== CACHE && k !== 'icu-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => c.match('./index.html')))));
  } else if (/fonts\.(googleapis|gstatic)\.com/.test(u.host)) {
    e.respondWith(caches.open('icu-fonts').then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { c.put(e.request, res.clone()); return res; }).catch(() => r))));
  }
});
"""

def icon(size, path):
    s = size * 4
    im = Image.new('RGBA', (s, s), (10, 107, 107, 255))
    d = ImageDraw.Draw(im)
    w = s * 0.055
    # крест
    c = s / 2; a = s * 0.11; L = s * 0.26
    d.rounded_rectangle([c - a, c - L - s*0.08, c + a, c + L - s*0.08], radius=s*0.03, fill=(255, 255, 255, 255))
    d.rounded_rectangle([c - L, c - a - s*0.08, c + L, c + a - s*0.08], radius=s*0.03, fill=(255, 255, 255, 255))
    # линия монитора
    y = s * 0.78
    pts = [(s*0.12, y), (s*0.38, y), (s*0.45, y - s*0.09), (s*0.52, y + s*0.07), (s*0.58, y - s*0.13), (s*0.64, y), (s*0.88, y)]
    d.line(pts, fill=(127, 230, 214, 255), width=int(w), joint='curve')
    im.resize((size, size), Image.LANCZOS).save(path)

def main():
    out = os.path.join(ROOT, 'dist')
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(os.path.join(out, 'artifact')); pw = os.path.join(out, 'pwa'); os.makedirs(pw)
    art, _ = page(False)
    open(os.path.join(out, 'artifact', 'index.html'), 'w', encoding='utf-8').write(art)
    h, build = page(True)
    open(os.path.join(pw, 'index.html'), 'w', encoding='utf-8').write(h)
    open(os.path.join(pw, 'sw.js'), 'w', encoding='utf-8').write(SW.replace('__BUILD__', build))
    man = {"name": "Справочник анестезиолога-реаниматолога", "short_name": "ОРИТ", "start_url": "./", "scope": "./", "display": "standalone", "background_color": "#f4f6f6", "theme_color": "#0a6b6b", "lang": "ru",
           "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}
    open(os.path.join(pw, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=1))
    for sz in (180, 192, 512): icon(sz, os.path.join(pw, f'icon-{sz}.png'))
    shutil.copy(os.path.join(ROOT, 'README.md'), os.path.join(pw, 'README.md'))
    open(os.path.join(pw, '.nojekyll'), 'w').write('')
    zp = os.path.join(out, f'icu-pwa-v{ver}.zip')
    with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(os.listdir(pw)): z.write(os.path.join(pw, f), f)
    print('ok', ver, build, len(art) // 1024, 'KB')

if __name__ == '__main__': main()
