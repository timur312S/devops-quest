"""Real, temporary Git/Bash/Python/SQLite exercises. No cloud calls or global Git config."""
import argparse, json, pathlib, sqlite3, subprocess, sys, tempfile, shutil
ROOT=pathlib.Path(__file__).resolve().parent
STARTER='''import json,sys\ndef summarize(services):\n    # TODO: validate list/dicts, require bool ready, count ready=True.\n    return len(services)\n\ndef main():\n    try:\n        with open(sys.argv[1],encoding="utf-8") as f:\n            services=json.load(f)\n        print(json.dumps({"ready":summarize(services)}))\n        return 0\n    except (OSError,ValueError,KeyError,TypeError,IndexError) as e:\n        print("input error: "+str(e),file=sys.stderr)\n        return 2\nif __name__=="__main__":\n    raise SystemExit(main())\n'''
REFERENCE='''def summarize(services):\n    if not isinstance(services,list):\n        raise ValueError("expected list")\n    for item in services:\n        if not isinstance(item,dict) or not isinstance(item.get("ready"),bool):\n            raise ValueError("ready must be bool")\n    return sum(1 for item in services if item["ready"])\n'''
def prepare():
    folder=pathlib.Path(tempfile.mkdtemp(prefix='quest-automation-'))
    (folder/'services.json').write_text(json.dumps([{'name':'api','ready':True},{'name':'worker','ready':False}]))
    (folder/'invalid.json').write_text('{bad')
    (folder/'wrong-type.json').write_text(json.dumps([{'ready':'yes'}]))
    (folder/'report.py').write_text(STARTER)
    return folder

def run(argv,cwd):
    return subprocess.run(argv,cwd=cwd,text=True,capture_output=True,timeout=10)

def check(folder):
    folder=pathlib.Path(folder).resolve()
    # Executes only the learner's explicitly selected Python file, outside the browser.
    commands=[([sys.executable,'report.py','services.json'],0,'"ready": 1'),([sys.executable,'report.py','missing.json'],2,'input error:'),([sys.executable,'report.py','invalid.json'],2,'input error:'),([sys.executable,'report.py','wrong-type.json'],2,'input error:')]
    checks=[]
    for argv,status,text in commands:
        r=run(argv,folder);checks.append((argv[-1],r.returncode==status and text in r.stdout+r.stderr))
    for label,ok in checks:print(('PASS' if ok else 'FAIL')+' · '+label)
    return all(ok for _,ok in checks)

def real_git_sql_bash(folder):
    repo=folder/'repo';repo.mkdir()
    def git(*args):
        r=run(['git','-c','user.name=Training','-c','user.email=training@example.invalid',*args],repo)
        if r.returncode:raise RuntimeError(r.stderr)
        return r.stdout
    git('init','-b','main');(repo/'value.txt').write_text('v1\n');git('add','value.txt');git('commit','-m','Initial training state')
    git('switch','-c','feature');(repo/'value.txt').write_text('v2\n');git('add','value.txt')
    assert '+v2' in git('diff','--cached');git('commit','-m','Training change');git('revert','--no-edit','HEAD');assert (repo/'value.txt').read_text()=='v1\n'
    git('switch','main');(repo/'value.txt').write_text('main-side\n');git('add','.');git('commit','-m','Main change')
    git('switch','-c','conflict-side','HEAD~1');(repo/'value.txt').write_text('feature-side\n');git('add','.');git('commit','-m','Feature change')
    r=run(['git','-c','user.name=Training','-c','user.email=training@example.invalid','merge','main'],repo);assert r.returncode!=0 and '<<<<<<<' in (repo/'value.txt').read_text()
    (repo/'value.txt').write_text('resolved-contract\n');git('add','value.txt');git('commit','-m','Resolve training conflict');assert 'resolved-contract' in git('show','HEAD:value.txt')
    quoted=run(['bash','-c','set -- "my project/input.json"; printf "%s|%s" "$#" "$1"'],folder);assert quoted.stdout=='1|my project/input.json'
    failure=run(['bash','-c','set -o pipefail; false | cat'],folder);assert failure.returncode!=0
    db=sqlite3.connect(folder/'source.db');db.executescript('CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT); CREATE TABLE orders(id INTEGER PRIMARY KEY,user_id INTEGER,amount INTEGER); INSERT INTO users VALUES(1,"A"),(2,"B"); INSERT INTO orders VALUES(1,1,10),(2,2,20);');db.commit()
    assert db.execute('SELECT users.name, orders.amount FROM orders JOIN users ON orders.user_id=users.id ORDER BY orders.id').fetchall()==[('A',10),('B',20)]
    db.execute('UPDATE orders SET amount=999 WHERE id=1');db.rollback();assert db.execute('SELECT SUM(amount) FROM orders').fetchone()[0]==30
    copy=sqlite3.connect(folder/'restored.db');db.backup(copy);assert copy.execute('SELECT * FROM orders ORDER BY id').fetchall()==db.execute('SELECT * FROM orders ORDER BY id').fetchall();copy.close();db.close()
    print('PASS · real Git commit/branch/conflict/revert; Bash quoting/pipefail; SQLite join/rollback/backup/restore')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('action',choices=['prepare','check','verify']);p.add_argument('folder',nargs='?');a=p.parse_args()
    if a.action=='prepare':print(prepare());print('Edit report.py, then: python3 practice/automation/lab.py check WORKSPACE')
    elif a.action=='check':
        if not a.folder:p.error('WORKSPACE required')
        raise SystemExit(0 if check(a.folder) else 1)
    else:
        folder=prepare()
        try:
            assert not check(folder),'Starter must fail the exercise'
            text=STARTER.replace('def summarize(services):\n    # TODO: validate list/dicts, require bool ready, count ready=True.\n    return len(services)\n',REFERENCE)
            (folder/'report.py').write_text(text);assert check(folder);real_git_sql_bash(folder)
        finally:shutil.rmtree(folder)
