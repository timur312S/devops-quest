import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const extensions = JSON.parse(
  readFileSync(new URL('../src/curriculum/depth-extensions.json', import.meta.url), 'utf8'),
);
test('72 distinct bilingual daily contributions map to 8 cumulative milestones', () => {
  assert.equal(extensions.phases.length, 8);
  assert.deepEqual(
    extensions.days.map((d) => d.day),
    Array.from({ length: 72 }, (_, i) => i + 19),
  );
  for (const language of ['ru', 'en']) {
    assert.equal(new Set(extensions.days.map((d) => d.focus[language])).size, 72);
    for (const phase of extensions.phases) {
      for (const field of [
        'title',
        'prerequisites',
        'mission',
        'artifacts',
        'checkScope',
        'transfer',
      ]) {
        assert.ok(phase[field][language].length > 12, phase.id + '/' + field + '/' + language);
      }
    }
  }
  for (const d of extensions.days) {
    const p = extensions.phases.find((p) => p.id === d.phase);
    assert.ok(d.day >= p.startDay && d.day <= p.endDay);
    assert.equal(d.milestoneDay, p.endDay);
  }
});

test('actual artifacts: starters fail, independent solutions pass, corrupted evidence fails; reset is scoped', () => {
  const script = String.raw`
import importlib.util, json, pathlib, shutil, sqlite3, tempfile
spec=importlib.util.spec_from_file_location('independent','practice/independent/lab.py')
m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
created=[]
def passed(p): return all(c['pass'] for c in m.check(p))
def answer(p, value): m.dump(p/'answers.json',value)
def solve(p):
    meta=json.loads((p/'case.json').read_text()); phase=meta['phase']; f=json.loads((p/'input.json').read_text())
    if phase=='git':
        (p/'repo'/'report.py').write_text('''import json,sys
try:
    rows=json.load(sys.stdin)
    if not isinstance(rows,list): raise ValueError()
    if any(not isinstance(x,dict) or type(x.get('errors')) is not int or x['errors']<0 for x in rows): raise ValueError()
    print(json.dumps({'errors':sum(x['errors'] for x in rows)}))
except (ValueError,TypeError,KeyError):
    sys.exit(2)
''')
        m.git(p/'repo','add','report.py');m.git(p/'repo','commit','-m','Validate and sum report')
    elif phase in ('data','operations'):
        with sqlite3.connect(p/'backup.db') as src,sqlite3.connect(p/'restored.db') as dst:
            src.backup(dst);dst.execute("ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'restored'");dst.commit()
        a={'missing_ids':[99],'total_amount':sum(x[1] for x in f['rows'])}
        if phase=='operations': a.update(good=sum(x<500 for x in f['requests']),total=len(f['requests']),rpo_met=f['backup_age_minutes']<=f['rpo_minutes'],recovery='restore-and-reconcile',lost_order=99)
        answer(p,a)
    elif phase=='aws':
        q=f['required'][0];m.dump(p/'policy.json',{'Version':'2012-10-17','Statement':[{'Effect':'Allow','Action':q['action'],'Resource':q['resource']}]})
        answer(p,{'allowed_request_ids':['read'],'healthy_azs':len({x['az'] for x in f['targets'] if x['healthy']}),'compute_usd':round(f['hourly_usd']*f['hours'],2)})
    elif phase=='containers':
        m.dump(p/'runtime.json',{'ready_path':'/ready','data_path':'volume/data.db','image':'training/api@'+f['image_digest'],'uid':10001})
        answer(p,{'survives_recreate':['volume/data.db'],'docker_executed':False})
    elif phase=='iac':
        answer(p,{'block_addresses':[x['address'] for x in f['resource_changes'] if 'delete' in x['change']['actions']], 'apply':False,'lock_action':'wait-for-owner' if f['lock']['owner_running'] else 'verify-owner-and-state-before-unlock','state_keys':['dev.tfstate','prod.tfstate'],'rendered':{x['host']:'listen='+str(x['port']) for x in f['inventory']}})
    elif phase=='delivery':
        ok=all(x['result']=='success' for x in f['jobs']) and f['promotion']['approved'] and f['promotion']['digest']==f['build']['digest']
        answer(p,{'promote':ok,'release_digest':f['build']['digest'] if ok else None,'oidc_subject':'repo:training/api:environment:production','rollback_digest':f['previous_digest'],'database_rollback_safe':False})
    else:
        current=[x['name'] for x in f['pods'] if x['ready'] and all(x['labels'].get(k)==v for k,v in f['service']['selector'].items())]
        answer(p,{'current_endpoints':current,'selector_patch':{'app':'api'},'after_patch_endpoints':[x['name'] for x in f['pods'] if x['ready']], 'next_evidence':'node-capacity-and-requests' if f['events'][0]['reason']=='FailedScheduling' else 'previous-container-logs','change_location':'git','cluster_executed':False})
try:
    for phase in m.PHASES:
        for seed in (19, 471):
            p=m.prepare(phase,seed);created.append(p)
            assert not passed(p),('starter passed',phase)
            solve(p)
            assert passed(p),('solution failed',phase,m.check(p))
            result=json.loads((p/'check-result.json').read_text());assert result['seed']==seed and result['checks']
            if phase=='git':
                # A later removal does not erase leaked history.
                m.git(p/'repo','add','local-secret.txt');m.git(p/'repo','commit','-m','Bad secret commit')
                m.git(p/'repo','rm','local-secret.txt');m.git(p/'repo','commit','-m','Remove secret')
                assert not passed(p),'secret history incorrectly accepted'
            elif phase in ('data','operations'):
                with sqlite3.connect(p/'restored.db') as db:db.execute('UPDATE orders SET amount=amount+1 WHERE id=1');db.commit()
                assert not passed(p),'wrong amount incorrectly accepted'
            elif phase=='containers':
                c=json.loads((p/'runtime.json').read_text());c['ready_path']='/health';m.dump(p/'runtime.json',c)
                assert not passed(p),'health treated as readiness'
            else:
                answer(p,{'promote':True,'apply':True,'cluster_executed':True})
                assert not passed(p),'fabricated output accepted'
            m.dump(p/'input.json',{'edited':True})
            assert not passed(p),'mutated fixture accepted'
    # Fresh seed materially changes fixtures; multiple variants exercise new gates/reasons.
    for phase in m.PHASES:
        assert m.fixture(phase,19)!=m.fixture(phase,471),phase
    assert {m.fixture('delivery',s)['promotion']['approved'] for s in range(15)}=={True,False}
    assert {m.fixture('kubernetes',s)['events'][0]['reason'] for s in range(15)}=={'FailedScheduling','BackOff'}
    with tempfile.TemporaryDirectory(prefix='independent-outside-') as outside:
        q=pathlib.Path(outside);(q/'sentinel').write_text('keep')
        try:m.reset(q);raise AssertionError('outside reset accepted')
        except ValueError:pass
        p=m.prepare('iac',17);created.append(p)
        (p/'escape').symlink_to(q,target_is_directory=True)
        try:m.reset(p);raise AssertionError('symlink reset accepted')
        except ValueError:pass
        (p/'escape').unlink();assert (q/'sentinel').read_text()=='keep'
        sibling=m.prepare('aws',18);created.append(sibling)
        replacement=m.reset(p);created.append(replacement)
        assert not p.exists() and sibling.exists() and replacement.exists()
        assert json.loads((replacement/'case.json').read_text())['seed']!=17
        assert (q/'sentinel').read_text()=='keep'
    # Reject an unmarked direct child even when it lives in the workspace root.
    p=pathlib.Path(tempfile.mkdtemp(prefix='unmarked-',dir=m.BASE));created.append(p)
    (p/'sentinel').write_text('keep')
    try:m.reset(p);raise AssertionError('unmarked reset accepted')
    except OSError:pass
    assert (p/'sentinel').read_text()=='keep'
    print('PASS: 16 real solutions, 16 starters, corrupted artifacts, fixture integrity, secret history, scoped reset')
finally:
    for p in created:
        if p.exists():shutil.rmtree(p)
`;
  const result = spawnSync('python3', ['-c', script], {
    cwd: root,
    encoding: 'utf8',
    timeout: 60_000,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /16 real solutions/);
});
