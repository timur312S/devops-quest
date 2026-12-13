"""Isolated local exercises and fixture reviews. No cloud/daemon calls.
Only prepare/check/reset are exposed. Student Python is local trusted code, NOT sandboxed.
"""
import argparse
import hashlib
import http.client
import http.server
import json
import os
from pathlib import Path
import random
import secrets
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import threading

ROOT = Path(__file__).resolve().parent
BASE = ROOT / 'workspaces'
PHASES = ('git', 'data', 'aws', 'containers', 'iac', 'delivery', 'kubernetes', 'operations')
MARKER = 'devops-practice-independent-v1'


def dump(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n', encoding='utf8')


def run(args, cwd, **kwargs):
    env = {**os.environ, 'GIT_CONFIG_GLOBAL': os.devnull, 'GIT_CONFIG_NOSYSTEM': '1',
           'GIT_TERMINAL_PROMPT': '0', 'GIT_CONFIG_COUNT': '0'}
    for key in ('GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY',
                'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CONFIG_PARAMETERS'):
        env.pop(key, None)
    return subprocess.run(args, cwd=cwd, env=env, text=True, capture_output=True, timeout=8, **kwargs)


def git(path, *args):
    result = run(['git', '-c', 'core.hooksPath=' + os.devnull, '-c', 'user.name=Local Learner',
                  '-c', 'user.email=learner@example.invalid', *args], path)
    if result.returncode:
        raise ValueError(result.stderr.strip())
    return result.stdout.strip()


def fixture(phase, seed):
    r = random.Random(seed)
    tag = str(r.randrange(1000, 9999))
    if phase == 'git':
        return {'services': [{'name': 'api ' + tag, 'errors': r.randrange(1, 8)},
                             {'name': 'worker', 'errors': 0}], 'secret': 'training-only-' + tag}
    if phase in ('data', 'operations'):
        return {'rows': [[i, r.randrange(5, 90)] for i in range(1, r.randrange(4, 8))],
                'new_id': 99, 'backup_age_minutes': r.choice([8, 23, 47]),
                'rpo_minutes': 15,
                'requests': [200] * r.randrange(70, 90) + [503] * r.randrange(4, 15),
                'duration_minutes': r.randrange(10, 30)}
    if phase == 'aws':
        bucket = 'training-' + tag
        return {'required': [{'action': 's3:GetObject', 'resource': 'arn:aws:s3:::' + bucket + '/reports/*'}],
                'requests': [{'id': 'read', 'action': 's3:GetObject', 'resource': 'arn:aws:s3:::' + bucket + '/reports/a.csv'},
                             {'id': 'write', 'action': 's3:PutObject', 'resource': 'arn:aws:s3:::' + bucket + '/reports/a.csv'},
                             {'id': 'other', 'action': 's3:GetObject', 'resource': 'arn:aws:s3:::other/private.txt'}],
                'targets': [{'id': 'a', 'az': 'az-a', 'healthy': True},
                            {'id': 'b', 'az': 'az-b', 'healthy': bool(r.randrange(2))}],
                'hourly_usd': round(r.uniform(.1, .9), 2), 'hours': r.choice([24, 48, 72]),
                'symptom': 'AccessDenied for the required read; evaluate identity policy only.'}
    if phase == 'containers':
        return {'dependency_ready': bool(r.randrange(2)), 'volume': 'volume/data.db',
                'image_digest': 'sha256:' + hashlib.sha256(tag.encode()).hexdigest(),
                'symptom': 'Health is green but the write/read user journey fails.'}
    if phase == 'iac':
        return {'resource_changes': [{'address': 'module.app.aws_instance.api', 'change': {'actions': ['update']}},
                                     {'address': 'module.db.aws_db_instance.' + tag, 'change': {'actions': r.choice([['delete', 'create'], ['delete']])}}],
                'lock': {'id': tag, 'owner_running': bool(r.randrange(2))},
                'environments': {'dev': {'state': 'dev.tfstate'}, 'prod': {'state': 'prod.tfstate'}},
                'inventory': [{'host': 'api-' + tag, 'port': r.choice([8080, 9090])}],
                'symptom': 'A plan proposes deleting a data resource; no apply was executed.'}
    if phase == 'delivery':
        digest = 'sha256:' + hashlib.sha256(tag.encode()).hexdigest()
        return {'build': {'commit': tag, 'digest': digest},
                'jobs': [{'id': 'test', 'result': 'success'}, {'id': 'scan', 'result': r.choice(['success', 'failure'])}],
                'promotion': {'approved': bool(r.randrange(2)), 'digest': digest if r.randrange(2) else 'sha256:other'},
                'previous_digest': 'sha256:previous', 'identity': {'repo': 'training/api', 'environment': 'production'},
                'symptom': 'A release was requested; decide whether the evidence permits promotion.'}
    return {'deployment': {'replicas': 2, 'selector': {'app': 'api'}, 'template': {'labels': {'app': 'api'},
                           'image': 'training/api@sha256:' + hashlib.sha256(tag.encode()).hexdigest()}},
            'service': {'selector': {'app': r.choice(['api', 'old'])}, 'port': 80, 'targetPort': 8080},
            'pods': [{'name': 'api-a', 'labels': {'app': 'api'}, 'ready': bool(r.randrange(2)), 'port': 8080},
                     {'name': 'api-b', 'labels': {'app': 'api'}, 'ready': False, 'port': 8080}],
            'events': [{'pod': 'api-b', 'reason': r.choice(['FailedScheduling', 'BackOff']),
                        'message': 'Inspect requests/capacity or container logs according to reason.'}],
            'symptom': 'Ingress returned 503. Inspect Service selection and readiness before changing Ingress.'}


def safe_base():
    if BASE.is_symlink():
        raise ValueError('Workspace root must not be a symlink')
    BASE.mkdir(exist_ok=True)


def workspace(raw):
    safe_base()
    path = Path(raw).absolute()
    # Only direct children created by prepare, never arbitrary parent paths.
    if path.parent != BASE or path.is_symlink() or not path.is_dir():
        raise ValueError('Expected a direct, created workspace inside ' + str(BASE))
    for entry in path.rglob('*'):
        if entry.is_symlink():
            raise ValueError('Symlinks are refused: ' + str(entry))
    meta = json.loads((path / 'case.json').read_text())
    if meta.get('marker') != MARKER or meta.get('phase') not in PHASES:
        raise ValueError('Unrecognized workspace marker')
    return path, meta


STARTER = '''import json, sys
# Input: JSON list of objects. Each must have errors: nonnegative integer (bool is invalid).
# Output: {"errors": sum}; invalid input: exit 2, no JSON success output.
try:
    rows = json.load(sys.stdin)
    print(json.dumps({"errors": len(rows)}))  # diagnose and repair
except (ValueError, TypeError, KeyError):
    sys.exit(2)
'''


def prepare(phase, seed=None):
    safe_base()
    seed = seed if seed is not None else secrets.randbits(32)
    path = Path(tempfile.mkdtemp(prefix=phase + '-', dir=BASE))
    f = fixture(phase, seed)
    dump(path / 'case.json', {'marker': MARKER, 'phase': phase, 'seed': seed})
    dump(path / 'input.json', f)
    dump(path / 'answers.json', {})
    (path / 'notes.md').write_text('Hypothesis / Гипотеза:\nObservation / Наблюдение:\nCheck / Проверка:\nLimits / Границы:\n', encoding='utf8')
    if phase == 'git':
        repo = path / 'repo'
        repo.mkdir()
        git(repo, 'init', '-b', 'main')
        (repo / 'report.py').write_text(STARTER)
        git(repo, 'add', 'report.py')
        git(repo, 'commit', '-m', 'Faulty training report')
        git(repo, 'switch', '-c', 'repair')
        (repo / 'local-secret.txt').write_text(f['secret'])
    if phase in ('data', 'operations'):
        with sqlite3.connect(path / 'backup.db') as db:
            db.execute('CREATE TABLE orders(id INTEGER PRIMARY KEY, amount INTEGER NOT NULL)')
            db.executemany('INSERT INTO orders VALUES (?,?)', f['rows'])
            db.commit()
        with sqlite3.connect(path / 'live.db') as db:
            db.execute('CREATE TABLE orders(id INTEGER PRIMARY KEY, amount INTEGER NOT NULL)')
            db.executemany('INSERT INTO orders VALUES (?,?)', f['rows'] + [[99, 123]])
            db.commit()
    if phase == 'aws':
        dump(path / 'policy.json', {'Version': '2012-10-17', 'Statement': []})
    if phase == 'containers':
        dump(path / 'runtime.json', {'ready_path': '/health', 'data_path': 'ephemeral.db', 'image': 'training/api:latest', 'uid': 0})
    return path


def read_json(path, name):
    item = path / name
    if not item.is_file() or item.stat().st_size > 1_000_000:
        raise ValueError('Missing or oversized artifact: ' + name)
    value = json.loads(item.read_text(encoding='utf8'))
    if not isinstance(value, dict):
        raise ValueError('Expected JSON object: ' + name)
    return value


def check_http(path, config, f):
    # Trusted harness: real loopback HTTP + SQLite; not a Docker runtime or a student server.
    target = config.get('data_path')
    if target != 'volume/data.db':
        return False
    (path / 'volume').mkdir(exist_ok=True)
    dbpath = path / target
    with sqlite3.connect(dbpath) as db:
        db.execute('CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY)')
    token = secrets.token_hex(8)
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass
        def do_GET(self):
            if self.path == '/health':
                status = 200
            elif self.path == '/ready':
                status = 200 if f['dependency_ready'] else 503
            else:
                status = 404
            self.send_response(status)
            self.end_headers()
        def do_POST(self):
            with sqlite3.connect(dbpath) as db:
                db.execute('INSERT INTO events VALUES (?)', (token,))
                db.commit()
            self.send_response(201)
            self.end_headers()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        conn = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=3)
        conn.request('GET', config.get('ready_path', '/'))
        status = conn.getresponse().status
        conn.close()
        conn = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=3)
        conn.request('POST', '/events', '')
        wrote = conn.getresponse().status == 201
        conn.close()
        with sqlite3.connect(dbpath) as db:
            persisted = db.execute('SELECT COUNT(*) FROM events WHERE id=?', (token,)).fetchone()[0] == 1
        return status == (200 if f['dependency_ready'] else 503) and wrote and persisted
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=3)


def check(raw):
    path, meta = workspace(raw)
    phase = meta['phase']
    f = fixture(phase, meta['seed'])
    results = []
    def expect(label, ok):
        results.append({'check': label, 'pass': bool(ok)})
    expect('fixture unchanged / исходные наблюдения сохранены', read_json(path, 'input.json') == f)
    a = read_json(path, 'answers.json')
    if phase == 'git':
        repo = path / 'repo'
        expect('repair branch and independent commit / отдельный commit', git(repo, 'branch', '--show-current') == 'repair' and int(git(repo, 'rev-list', '--count', 'HEAD')) >= 2)
        expect('secret absent from history / секрет не в истории', not git(repo, 'log', '--all', '--format=%H', '--', 'local-secret.txt'))
        # Inspect tree too: git log --format= has empty output for a single commit.
        expect('only report committed / состав commit', git(repo, 'ls-tree', '-r', '--name-only', 'HEAD') == 'report.py')
        expect('committed report equals working copy / проверяется commit', git(repo, 'show', 'HEAD:report.py') == (repo / 'report.py').read_text().strip())
        r = random.Random(meta['seed'] + 1)
        cases = [([], 0, 0), ([{'errors': r.randrange(10, 50)}, {'errors': 0}, {'errors': 2}], 0, None),
                 ([{'errors': True}], 2, None), ([{'errors': -1}], 2, None), ({'errors': 1}, 2, None),
                 ([{'errors': '3'}], 2, None), ([{}], 2, None),
                 ([{'errors': 1.5}], 2, None), (None, 2, None)]
        for i, (rows, code, total) in enumerate(cases):
            p = run([sys.executable, '-I', 'report.py'], repo, input=json.dumps(rows))
            expected = sum(x['errors'] for x in rows) if code == 0 else None
            try:
                output = json.loads(p.stdout) if code == 0 else None
            except ValueError:
                output = None
            expect('fresh report case ' + str(i + 1), p.returncode == code and (output == {'errors': expected} if code == 0 else not p.stdout.strip()))
        malformed = run([sys.executable, '-I', 'report.py'], repo, input='{broken')
        expect('malformed JSON / повреждённый JSON', malformed.returncode == 2 and not malformed.stdout.strip())
    elif phase in ('data', 'operations'):
        restored = path / 'restored.db'
        expect('separate restore exists / отдельное восстановление', restored.is_file())
        if restored.is_file():
            with sqlite3.connect('file:' + str(restored) + '?mode=ro', uri=True) as db:
                rows = db.execute('SELECT id,amount FROM orders ORDER BY id').fetchall()
                expect('restored rows and amounts / проверка всех данных', rows == [tuple(x) for x in f['rows']])
                columns = {x[1] for x in db.execute('PRAGMA table_info(orders)')}
                expect('migration adds status / миграция', 'status' in columns)
                if 'status' in columns:
                    expect('migration preserves rows / значения миграции', all(x[0] == 'restored' for x in db.execute('SELECT status FROM orders')))
        with sqlite3.connect('file:' + str(path / 'live.db') + '?mode=ro', uri=True) as db:
            expect('live data untouched / исходная БД сохранена', db.execute('SELECT id,amount FROM orders ORDER BY id').fetchall() == [tuple(x) for x in f['rows'] + [[99, 123]]])
        expect('loss analysis / анализ потерь', a.get('missing_ids') == [99] and a.get('total_amount') == sum(x[1] for x in f['rows']))
        if phase == 'operations':
            good = sum(x < 500 for x in f['requests'])
            expect('SLI from requests / SLI по запросам', a.get('good') == good and a.get('total') == len(f['requests']))
            expect('RPO decision / решение RPO', a.get('rpo_met') is (f['backup_age_minutes'] <= f['rpo_minutes']))
            expect('recovery is restore, not rollback / граница recovery', a.get('recovery') == 'restore-and-reconcile' and a.get('lost_order') == 99)
    elif phase == 'aws':
        p = read_json(path, 'policy.json')
        required = f['required'][0]
        expect('least privilege identity policy / минимальные права', p == {'Version': '2012-10-17', 'Statement': [{'Effect': 'Allow', 'Action': required['action'], 'Resource': required['resource']}]})
        expect('request decisions / решения доступа', a.get('allowed_request_ids') == ['read'])
        expect('healthy AZ count / доступные зоны', a.get('healthy_azs') == len({x['az'] for x in f['targets'] if x['healthy']}))
        expect('bounded cost estimate / оценка без налогов и трафика', a.get('compute_usd') == round(f['hourly_usd'] * f['hours'], 2))
    elif phase == 'containers':
        c = read_json(path, 'runtime.json')
        expect('real loopback HTTP and durable SQLite / HTTP и запись', check_http(path, c, f))
        expect('readiness uses dependency / readiness', c.get('ready_path') == '/ready')
        expect('pinned identity and nonroot / образ и пользователь', c.get('image') == 'training/api@' + f['image_digest'] and type(c.get('uid')) is int and c['uid'] > 0)
        expect('lifecycle distinction / жизненный цикл', a.get('survives_recreate') == ['volume/data.db'] and a.get('docker_executed') is False)
    elif phase == 'iac':
        blocked = [x['address'] for x in f['resource_changes'] if 'delete' in x['change']['actions']]
        expect('destructive plan review / разбор plan', a.get('block_addresses') == blocked and a.get('apply') is False)
        expect('lock evidence before unlock / живой владелец lock', a.get('lock_action') == ('wait-for-owner' if f['lock']['owner_running'] else 'verify-owner-and-state-before-unlock'))
        expect('environment isolation / изоляция state', a.get('state_keys') == ['dev.tfstate', 'prod.tfstate'])
        expect('inventory rendering / шаблон конфигурации', a.get('rendered') == {x['host']: 'listen=' + str(x['port']) for x in f['inventory']})
    elif phase == 'delivery':
        permitted = all(x['result'] == 'success' for x in f['jobs']) and f['promotion']['approved'] and f['promotion']['digest'] == f['build']['digest']
        expect('evidence gates / условия выпуска', a.get('promote') is permitted)
        expect('same immutable artifact / тот же артефакт', a.get('release_digest') == (f['build']['digest'] if permitted else None))
        expect('bounded OIDC identity / граница identity', a.get('oidc_subject') == 'repo:training/api:environment:production')
        expect('rollback target / возврат версии', a.get('rollback_digest') == f['previous_digest'] and a.get('database_rollback_safe') is False)
    else:
        selector = f['service']['selector']
        endpoints = [x['name'] for x in f['pods'] if x['ready'] and all(x['labels'].get(k) == v for k, v in selector.items())]
        expect('current ready endpoints / текущие endpoints', a.get('current_endpoints') == endpoints)
        repaired = [x['name'] for x in f['pods'] if x['ready']]
        expect('selector repair effect / эффект исправления selector', a.get('selector_patch') == {'app': 'api'} and a.get('after_patch_endpoints') == repaired)
        reason = f['events'][0]['reason']
        expect('event-specific next evidence / диагностика события', a.get('next_evidence') == ('node-capacity-and-requests' if reason == 'FailedScheduling' else 'previous-container-logs'))
        expect('GitOps desired state / GitOps', a.get('change_location') == 'git' and a.get('cluster_executed') is False)
    dump(path / 'check-result.json', {'phase': phase, 'seed': meta['seed'], 'checks': results,
                                    'scope': 'local artifacts; no competence certification or cloud deployment'})
    return results


def reset(raw):
    path, meta = workspace(raw)
    # Do not remove the parent or reuse old files. A new seed creates transfer conditions.
    replacement = prepare(meta['phase'])
    shutil.rmtree(path)
    return replacement


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['prepare', 'check', 'reset'])
    parser.add_argument('target', help='phase for prepare; exact printed workspace path for check/reset')
    parser.add_argument('--seed', type=int, help='reproducible seed for prepare only; omit for new conditions')
    args = parser.parse_args()
    try:
        if args.action == 'prepare':
            if args.target not in PHASES:
                parser.error('phase: ' + ', '.join(PHASES))
            print(prepare(args.target, args.seed))
        elif args.action == 'reset':
            print(reset(args.target))
        else:
            checks = check(args.target)
            for c in checks:
                print(('PASS' if c['pass'] else 'FAIL') + ' · ' + c['check'])
            return 0 if all(c['pass'] for c in checks) else 1
        return 0
    except (ValueError, OSError, KeyError, TypeError, sqlite3.Error, subprocess.SubprocessError, http.client.HTTPException) as e:
        print('ERROR / ОШИБКА: ' + str(e), file=sys.stderr)
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
