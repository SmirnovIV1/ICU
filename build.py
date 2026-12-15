#!/usr/bin/env python3
"""Сборка: dist/artifact/index.html (для claude.ai) и dist/pwa/ (для GitHub Pages)."""
import os, re, json, hashlib, shutil, zipfile, base64
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
JS = ['calc.js', 'core.js', 'm_patient.js', 'm_scores.js', 'm_fluids.js', 'm_lytes.js', 'm_blood.js', 'm_hemo.js', 'm_prev.js', 'm_lines.js', 'm_card.js', 'm_more.js', 'm_backup.js', 'm_obs.js', 'm_extra.js', 'm_dm.js', 'm_chart.js', 'm_quick.js', 'm_crit.js', 'm_medguide.js', 'm_meds.js', 'm_dept.js', 'm_help.js', 'm_abguide.js', 'm_abx.js', 'm_ward.js', 'm_infc.js', 'm_crrt.js', 'm_nutr2.js', 'm_round.js', 'm_cpr.js', 'm_trf.js', 'm_dx.js', 'm_safe.js', 'm_route.js', 'm_ysite.js', 'm_limb.js', 'm_ux.js', 'm_find.js', 'm_work.js', 'print_font.js', 'm_duplex.js']

def rd(f): return open(os.path.join(SRC, f), encoding='utf-8').read()

js = '\n'.join(rd(f).replace("if (typeof module !== 'undefined') module.exports = C;", '') for f in JS)
ver = re.search(r"APP_VER = '([^']+)'", js).group(1)
css = rd('style.css')
tpl = rd('template.html')

def page(pwa, worker=None):
    h = tpl.replace('/*CSS*/', css).replace('/*JS*/', js)
    if pwa:
        build = hashlib.sha1((h + SW_REG + (worker or SW)).encode()).hexdigest()[:10]
        h = h.replace('<!--PWA-->', '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">')
        h = h.replace('/*SW*/', SW_REG.replace('__BUILD__', build))
        return h, build
    return h.replace('<!--PWA-->', '').replace('/*SW*/', ''), None

SW_REG = r"""
const BUILD = '__BUILD__';
if ('serviceWorker' in navigator && window.isSecureContext && window.top === window.self) {
  const sw = navigator.serviceWorker;
  const offlineFail = 'Офлайн-копия не подтверждена. Откройте приложение с интернетом.';
  let checkId = 0;
  function offlineStatus(text) {
    offlineText = text;
    const label = document.getElementById('offlineStatus');
    if (label) label.textContent = text;
  }
  function checkOffline() {
    const id = ++checkId, worker = sw.controller;
    const channel = new MessageChannel();
    const timer = setTimeout(() => finish(offlineFail), 15000);
    function finish(text) {
      clearTimeout(timer);
      channel.port1.close();
      if (checkId === id) offlineStatus(text);
    }
    if (!worker) return;
    channel.port1.onmessage = event => finish(event.data === BUILD
      ? 'Готово к работе без интернета'
      : event.data ? 'Версия обновилась. После сохранения закройте и снова откройте приложение.' : offlineFail);
    try { worker.postMessage('offline-check', [channel.port2]); } catch (_) { finish(offlineFail); }
  }
  offlineStatus('Проверяем офлайн-копию…');
  checkOffline();
  sw.addEventListener('controllerchange', checkOffline);
  window.addEventListener('online', checkOffline);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkOffline(); });
  sw.register('sw.js', {updateViaCache:'none'}).then(reg => {
    const show = w => { if (!w) return; const u = document.getElementById('upd'); u.hidden = false; document.getElementById('updGo').onclick = async () => { await finishInput(); if (!dirty && !writeConflict) w.postMessage('skip'); }; document.getElementById('updX').onclick = () => u.hidden = true; };
    if (reg.waiting && navigator.serviceWorker.controller) show(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) show(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
  }).catch(() => { if (!sw.controller) offlineStatus(offlineFail); });
  let controlled = Boolean(navigator.serviceWorker.controller), reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    // При первой установке открыта уже загруженная версия.
    if (!controlled) { controlled = true; return; }
    if (reloading || realCards) return;
    await finishInput();
    if (reloading || dirty || storageReadFailed || writeConflict) return;
    reloading = true;
    location.reload();
  });
} else {
  offlineText = 'Для офлайн-режима откройте приложение в отдельном окне по HTTPS.';
  const label = document.getElementById('offlineStatus');
  if (label) label.textContent = offlineText;
}
"""

SW = rd('pwa-worker.js')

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
    man = {"name": "Справочник анестезиолога-реаниматолога", "short_name": "ОРИТ", "start_url": "./", "scope": "./", "display": "standalone", "background_color": "#f4f6f6", "theme_color": "#0a6b6b", "lang": "ru",
           "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}
    open(os.path.join(pw, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=1))
    for sz in (180, 192, 512): icon(sz, os.path.join(pw, f'icon-{sz}.png'))
    assets = {}
    for name in ('manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'):
        with open(os.path.join(pw, name), 'rb') as asset:
            assets[name] = base64.b64encode(asset.read()).decode('ascii')
    worker = SW.replace('__STATIC_ASSETS__', json.dumps(assets))
    h, build = page(True, worker)
    with open(os.path.join(pw, 'index.html'), 'wb') as target:
        target.write(h.encode())
    worker = worker.replace('__BUILD__', build).replace('__SHELL_SHA256__', hashlib.sha256(h.encode()).hexdigest())
    with open(os.path.join(pw, 'sw.js'), 'w', encoding='utf-8') as target:
        target.write(worker)
    shutil.copy(os.path.join(ROOT, 'README.md'), os.path.join(pw, 'README.md'))
    open(os.path.join(pw, '.nojekyll'), 'w').write('')
    zp = os.path.join(out, f'icu-pwa-v{ver}.zip')
    with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(os.listdir(pw)): z.write(os.path.join(pw, f), f)
    print('ok', ver, build, len(art) // 1024, 'KB')

if __name__ == '__main__': main()
