import os,ctypes as c,threading,http.server,pathlib,mimetypes,re
import subprocess, gzip, io, zipfile, json, hashlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
TESTS=ROOT/'tests'
WIDTH=int(os.getenv('WIDTH','390'))
def fixture(name,rev,file):
    f=TESTS/name
    return gzip.decompress(f.read_bytes()) if f.exists() else subprocess.check_output(['git','show',rev+':'+file],cwd=ROOT)
old=fixture('icu-1.29.html.gz','b6cdce7','index.html')
prior={'index.html':fixture('rc1.html.gz','2993a62','index.html'),'sw.js':fixture('rc1.js.gz','2993a62','sw.js')}
def instrument(n,b):
   s=b.decode()
   if n=='old.html':s=re.sub('<link [^>]*fonts[.]google[^>]*>','',s).replace("'serviceWorker' in navigator","false")
   s=s.replace('<head>',"""<head><script>var send=(x,path='/log')=>fetch(path,{method:'POST',body:JSON.stringify(x)});onerror=(m,s,l,c,e)=>send([m,l,e&&e.stack],"/done");onunhandledrejection=e=>send([String(e.reason),e.reason.stack],'/done');send([navigator.userAgent,location.href]);</script>""",1)
   return ('<script>'+(TESTS/'webkit.js').read_text()+'</script></body>').join(s.rsplit('</body>',1)).encode()
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  if self.path in ['/direct','/xlsx']:
   with zipfile.ZipFile(io.BytesIO(self.rfile.read(int(self.headers['content-length'])))) as z:
    text=''.join(z.read(f).decode() for f in z.namelist() if f.endswith('.xml'))
    if z.testzip() or 'Контрольный Пациент' in text or 'К.П.' not in text: os._exit(1)
   self.server.exports.add(self.path)
   self.send_response(200);self.end_headers();return
  data=json.loads(self.rfile.read(int(self.headers['content-length'])))
  print(data,flush=True)
  if self.path=='/off':self.server.off=True
  if self.path=='/upgrade':self.server.up=True
  self.send_response(200);self.end_headers()
  if self.path=='/done':os._exit(0 if data=='offline OK' and len(self.server.exports)==2 else 1)
 def do_GET(self):
  n=self.path.split('?')[0].split('/')[-1] or 'index.html'
  p=ROOT/'dist'/'pwa'/n
  if self.server.off or (n!='old.html' and not p.is_file()):self.send_error(503);return
  b=old if n=='old.html' else prior[n] if not self.server.up and n in prior else p.read_bytes()
  if n.endswith('html'):
   b=instrument(n,b)
  elif n=='sw.js' and self.server.up:
   # Only this harness injects scripts; account for the exact instrumented bytes.
   original=(p.parent/'index.html').read_bytes()
   b=b.replace(hashlib.sha256(original).hexdigest().encode(),
               hashlib.sha256(instrument('index.html',original)).hexdigest().encode())
  self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(n)[0] or 'application/octet-stream');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
srv.exports=set()
srv.off=False
srv.up=False
threading.Thread(target=srv.serve_forever,daemon=True).start()
g=c.CDLL('libgtk-3.so.0')
w=c.CDLL('libwebkit2gtk-4.1.so.0')
g.gtk_init(None,None)
g.gtk_window_new.restype=w.webkit_web_view_new.restype=c.c_void_p
win=c.c_void_p(g.gtk_window_new(0))
v=c.c_void_p(w.webkit_web_view_new())
g.gtk_window_set_default_size(win,WIDTH,844)
g.gtk_container_add(win,v);g.gtk_widget_show_all(win)
w.webkit_web_view_load_uri(v,('http://127.0.0.1:%s/old.html'%srv.server_port).encode())
threading.Timer(65,lambda:os._exit(2)).start()
g.gtk_main()
