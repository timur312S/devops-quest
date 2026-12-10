"""Local-only release/rollback/data-recovery capstone using standard-library HTTP and SQLite."""
import json,os,pathlib,sqlite3,sys,tempfile,subprocess,urllib.request,urllib.error,signal
from http.server import HTTPServer,BaseHTTPRequestHandler

def read_session(file):
    p=pathlib.Path(file).resolve();base=pathlib.Path(tempfile.gettempdir()).resolve()
    if p.name!='session.json' or p.parent.parent!=base or not p.parent.name.startswith('quest-capstone-'):
        raise ValueError('Use only session.json printed by this training app')
    s=json.loads(p.read_text());assert s['kind']=='quest-capstone-v1';return p.parent,s

def action(name,file):
    root,s=read_session(file);dbpath=root/'data.db'
    if name in ['release','rollback']:
        value={'version':'v2','failWrites':True} if name=='release' else {'version':'v1','failWrites':False}
        tmp=root/'release.next.json';tmp.write_text(json.dumps(value));tmp.replace(root/'release.json')
    elif name=='backup':
        with sqlite3.connect(dbpath) as src,sqlite3.connect(root/'backup.db') as dst:src.backup(dst)
    elif name=='simulate-data-loss':
        with sqlite3.connect(dbpath) as db:db.execute('DELETE FROM records');db.commit()
    elif name=='restore':
        if not (root/'backup.db').exists():raise ValueError('No training backup')
        with sqlite3.connect(root/'backup.db') as src,sqlite3.connect(dbpath) as dst:src.backup(dst)
    else:raise ValueError('Unknown action')
    print('DONE · '+name+' · training session only')

def serve():
    root=pathlib.Path(tempfile.mkdtemp(prefix='quest-capstone-'))
    (root/'release.json').write_text(json.dumps({'version':'v1','failWrites':False}))
    with sqlite3.connect(root/'data.db') as db:db.execute('CREATE TABLE records(id INTEGER PRIMARY KEY, name TEXT NOT NULL)');db.commit()
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):pass
        def send(self,status,data):
            body=json.dumps(data).encode();self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
        def do_GET(self):
            if self.path=='/healthz':return self.send(200,{'status':'ok'})
            if self.path=='/version':return self.send(200,json.loads((root/'release.json').read_text()))
            if self.path=='/records':
                with sqlite3.connect(root/'data.db') as db:rows=db.execute('SELECT id,name FROM records ORDER BY id').fetchall()
                return self.send(200,{'records':rows})
            self.send(404,{'error':'not_found'})
        def do_POST(self):
            if self.path!='/records':return self.send(404,{'error':'not_found'})
            config=json.loads((root/'release.json').read_text())
            if config['failWrites']:return self.send(503,{'error':'training_release_regression','version':config['version']})
            try:
                length=int(self.headers.get('Content-Length',0))
                if length<1 or length>4096:return self.send(413,{'error':'body_size'})
                data=json.loads(self.rfile.read(length));name=data['name']
                if not isinstance(name,str) or not name.strip() or len(name)>80:raise ValueError()
                with sqlite3.connect(root/'data.db') as db:
                    cursor=db.execute('INSERT INTO records(name) VALUES(?)',(name,));db.commit();record_id=cursor.lastrowid
                self.send(201,{'id':record_id,'name':name})
            except (ValueError,KeyError,TypeError):self.send(400,{'error':'invalid_input'})
    server=HTTPServer(('127.0.0.1',int(os.environ.get('QUEST_CAPSTONE_PORT','8093'))),Handler)
    session={'kind':'quest-capstone-v1','port':server.server_port};(root/'session.json').write_text(json.dumps(session))
    print(json.dumps({'url':f'http://127.0.0.1:{server.server_port}','sessionFile':str(root/'session.json')}),flush=True)
    server.serve_forever()

def verify():
    p=subprocess.Popen([sys.executable,__file__,'serve'],env={**os.environ,'QUEST_CAPSTONE_PORT':'0'},stdout=subprocess.PIPE,text=True)
    root=None
    try:
        s=json.loads(p.stdout.readline());url=s['url'];file=s['sessionFile'];root=pathlib.Path(file).parent
        def request(path,body=None):
            data=None if body is None else json.dumps(body).encode()
            r=urllib.request.Request(url+path,data=data,headers={'Content-Type':'application/json'})
            opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
            try:
                with opener.open(r,timeout=3) as response:return response.status,json.load(response)
            except urllib.error.HTTPError as e:return e.code,json.load(e)
        assert request('/records',{'name':'training-record'})[0]==201
        expected=request('/records')[1];assert len(expected['records'])==1
        action('backup',file);action('release',file)
        assert request('/healthz')[0]==200 and request('/records',{'name':'blocked'})[0]==503
        action('rollback',file);assert request('/version')[1]['version']=='v1'
        action('simulate-data-loss',file);assert request('/records')[1]['records']==[]
        action('restore',file);assert request('/records')[1]==expected
        assert request('/records',{'name':'after-restore'})[0]==201
        print('PASS · real HTTP write/read, release regression, rollback, SQLite backup/restore and post-restore write')
    finally:
        p.terminate();p.wait(timeout=5)
        if root:
            import shutil;shutil.rmtree(root)
if __name__=='__main__':
    try:
        command=sys.argv[1] if len(sys.argv)>1 else 'serve'
        if command=='serve':serve()
        elif command=='verify':verify()
        else:action(command,sys.argv[2])
    except Exception as e:print('ERROR · '+str(e),file=sys.stderr);raise SystemExit(1)
