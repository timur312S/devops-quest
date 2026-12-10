import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newAtlas,
  newLab,
  requestResult,
  recordCommand,
  changeConfig,
  checkLab,
  parseAtlas,
  simulateCommand,
  restartInterview,
} from '../src/atlas-model.ts';

test('guided lab needs diagnosis and a successful request after the fix', () => {
  let lab = newLab('guided');
  assert.equal(requestResult(lab.config).ok, false);
  lab = recordCommand(lab, 'docker compose logs web');
  lab = changeConfig(lab, { ...lab.config, targetPort: 5000 });
  assert.equal(checkLab(lab).verified, false);
  lab = recordCommand(lab, 'curl -i http://localhost:8080/healthz');
  assert.equal(checkLab(lab).verified, true);
});
test('starting another interview preserves completed attempts and bounds the archive', () => {
  let interview = {
    ...newAtlas().interview,
    complete: true,
    answers: ['First answer', 'Second answer', 'Third answer'],
  };
  for (let n = 0; n < 8; n++) {
    interview = restartInterview(interview, '2026-12-10T12:00:00.000Z');
    assert.equal(interview.complete, false);
    assert.deepEqual(interview.answers, ['', '', '']);
    interview = { ...interview, complete: true, answers: ['A', 'B', 'C'] };
  }
  assert.equal(interview.history.length, 5);
  const state = { ...newAtlas(), interview };
  assert.equal(parseAtlas(JSON.stringify(state)).interview.history.length, 5);
  delete state.interview.history;
  assert.deepEqual(parseAtlas(JSON.stringify(state)).interview.history, []);
});
test('an unrelated curl request is not evidence of the expected endpoint', () => {
  let lab = changeConfig(newLab('guided'), { ...newLab('guided').config, targetPort: 5000 });
  lab = recordCommand(lab, 'docker compose logs web');
  lab = recordCommand(lab, 'curl -i http://localhost:8081/healthz');
  assert.equal(checkLab(lab).verified, false);
});
test('transfer case requires understanding the container loopback boundary', () => {
  let lab = newLab('transfer');
  assert.equal(lab.config.targetPort, 5000);
  assert.equal(requestResult(lab.config).ok, false);
  lab = recordCommand(lab, 'ss -lnt');
  lab = changeConfig(lab, { ...lab.config, bind: '0.0.0.0' });
  lab = recordCommand(lab, 'curl http://127.0.0.1:8080/healthz');
  assert.equal(checkLab(lab).verified, true);
});
test('configuration changes invalidate previous request evidence and completion', () => {
  let lab = newLab('guided');
  lab = recordCommand(lab, 'cat compose.yaml');
  lab = changeConfig(lab, { ...lab.config, targetPort: 5000 });
  lab = checkLab(recordCommand(lab, 'curl -i http://localhost:8080/healthz'));
  assert.equal(lab.verified, true);
  lab = changeConfig(lab, { ...lab.config, running: false });
  assert.equal(lab.verified, false);
  assert.equal(lab.observed.includes('request-ok'), false);
  assert.equal(requestResult(lab.config).ok, false);
});
test('unsupported shell input is treated as inert text, and invalid ports are rejected', () => {
  const lab = newLab('guided');
  for (const command of [
    '$(touch /tmp/never-execute)',
    'docker compose ps; echo unsafe',
    'curl http://example.com',
  ]) {
    assert.equal(simulateCommand(lab.config, command).observed, undefined);
  }
  for (const port of [0, -1, 1.5, 65536, NaN])
    assert.throws(() => changeConfig(lab, { ...lab.config, hostPort: port }));
});
test('persisted prototype data is validated and cannot declare an unverified lab complete', () => {
  const data = newAtlas();
  assert.deepEqual(parseAtlas(JSON.stringify(data)), data);
  data.labs.guided.verified = true;
  assert.equal(parseAtlas(JSON.stringify(data)).labs.guided.verified, false);
  for (const raw of ['null', '{}', '{bad', JSON.stringify({ ...data, lessonStep: 900 })])
    assert.throws(() => parseAtlas(raw));
  data.interview.answers[0] = 'x'.repeat(4001);
  assert.throws(() => parseAtlas(JSON.stringify(data)));
});
