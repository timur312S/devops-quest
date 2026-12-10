"""Restore our own distributable ZIP in a temporary folder and smoke-test without npm install."""
import hashlib,json,os,pathlib,selectors,subprocess,sys,tempfile,urllib.request,zipfile
archive=pathlib.Path(sys.argv[1]).resolve()
with tempfile.TemporaryDirectory(prefix='quest-package-restore-') as temp:
 root=pathlib.Path(temp)
 with zipfile.ZipFile(archive) as z:
  assert z.testzip() is None
  for name in z.namelist():
   path=pathlib.PurePosixPath(name)
   assert not path.is_absolute() and '..' not in path.parts
  z.extractall(root)
 restored=root/'devops-quest'
 for line in (restored/'MANIFEST.sha256').read_text().splitlines():
  expected,name=line.split('  ',1)
  assert hashlib.sha256((restored/name).read_bytes()).hexdigest()==expected,name
 version=json.loads((restored/'dist/version.json').read_text())
 lessons=json.loads((restored/'src/week/content.json').read_text());assert len(lessons)==90
 # Printable private book editions are not part of this public source snapshot.
 env={**os.environ,'PORT':'0','HOST':'127.0.0.1'}
 server=subprocess.Popen(['node','scripts/serve.mjs'],cwd=restored,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
 try:
  ready=selectors.DefaultSelector();ready.register(server.stdout,selectors.EVENT_READ)
  assert ready.select(10),'server startup timed out'
  startup=json.loads(server.stdout.readline());base=startup['url'];ready.close()
  def get(path):
   with urllib.request.urlopen(base+path,timeout=5) as r:
    assert r.status==200
    return r.read()
  assert json.loads(get('/healthz'))['status']=='ok'
  assert json.loads(get('/version.json'))==version
  assert b'root' in get('/')
  assets=list((restored/'dist/assets').iterdir())
  for path in assets:assert get('/assets/'+path.name)==path.read_bytes()
  for path in (restored/'dist/illustrations').glob('*.svg'):assert get('/illustrations/'+path.name)==path.read_bytes()
 finally:
  server.terminate()
  try:server.communicate(timeout=10)
  except subprocess.TimeoutExpired:server.kill();server.communicate()
 result=subprocess.run(['node','--test','tests/complete-course.test.mjs','tests/deployment.test.mjs'],cwd=restored,text=True,capture_output=True,timeout=90)
 assert result.returncode==0,result.stdout+result.stderr
 print(json.dumps({'archive':archive.name,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'source_commit':version['commit'],'build_clean':not version['dirty'],'restored_lessons':len(lessons),'http_assets_verified':len(assets),'restored_complete_course_tests_passed':True,'restored_deployment_contract_tests_passed':True,'npm_install_required':False,'aws_deployment':False},ensure_ascii=False,indent=2))
