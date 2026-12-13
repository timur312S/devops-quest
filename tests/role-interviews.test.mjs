import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ROLE_IDS,
  ROLE_ANSWER_LIMIT,
  ROLE_FOLLOWUP_LIMIT,
  ROLE_NOTE_LIMIT,
  ROLE_HISTORY_LIMIT,
  roleInterviews,
  newRoleSession,
  newRoleInterviews,
  transitionRoleSession,
  restartRoleInterview,
  parseRoleInterviews,
} from '../src/role-interviews.ts';
import { newAtlas, parseAtlas, ATLAS_KEY, MAX_ATLAS_BYTES } from '../src/atlas-model.ts';
import {
  exportAllProgress,
  parseAllBackup,
  restoreAllProgress,
  undoAllRestore,
} from '../src/backup.ts';

const now = '2026-12-12T14:00:00.000Z';
const clone = (v) => JSON.parse(JSON.stringify(v));
const act = (session, type, rest = {}) => transitionRoleSession(session, { type, ...rest });
const next = (session) => act(session, 'next', { now });
function finish(role = 'devops', mode = 'practice', text = 'I would compare the evidence.') {
  let session = act(newRoleSession(role), 'start', { mode });
  for (let i = 0; i < 5; i++) {
    session = act(session, 'answer', { text });
    session = next(session);
    session = act(session, 'followup', { text });
    session = next(session);
    session = act(session, 'rate', { kind: 'technical', rating: i % 3 });
    session = act(session, 'rate', { kind: 'english', rating: (i + 1) % 3 });
    session = act(session, 'note', { kind: 'technicalNote', text: 'Check the expected records.' });
    session = act(session, 'note', {
      kind: 'englishNote',
      text: 'Use would for proposed actions.',
    });
    session = next(session);
  }
  return session;
}
function memory(entries = []) {
  const values = new Map(entries);
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test('all 15 stable bilingual questions, samples and follow-ups match the authored handbook', () => {
  const source = readFileSync(
    new URL('../docs/curriculum/three-role-mock-interviews.ru.md', import.meta.url),
    'utf8',
  );
  assert.deepEqual(
    roleInterviews.map((r) => r.id),
    ROLE_IDS,
  );
  const ids = [];
  for (const role of roleInterviews) {
    assert.equal(role.questions.length, 5);
    role.questions.forEach((q, i) => {
      assert.equal(q.id, `${role.id}-${i + 1}`);
      ids.push(q.id);
      for (const field of ['question', 'sample', 'followup']) {
        for (const locale of ['ru', 'en'])
          assert.ok(source.includes(q[field][locale]), `${q.id} ${field} ${locale}`);
      }
      assert.ok(q.criterion.en.length > 35);
      assert.ok(source.includes(q.criterion.ru));
    });
  }
  assert.equal(new Set(ids).size, 15);
});

test('question and follow-up gates precede review; technical and English ratings are independent', () => {
  let s = newRoleSession('developer');
  assert.equal(act(s, 'answer', { text: 'premature' }), s);
  s = act(s, 'start', { mode: 'practice' });
  assert.equal(next(s), s);
  assert.equal(act(s, 'reveal'), s);
  s = act(s, 'answer', { text: '   ' });
  assert.equal(next(s), s);
  s = act(s, 'answer', { text: 'I would send a sanitized request.' });
  const before = s;
  s = act(s, 'reveal');
  assert.equal(s.responses[0].revealed, true);
  assert.equal(before.responses[0].revealed, false, 'transition must not mutate its input');
  s = next(s);
  assert.equal(s.stage, 'followup');
  assert.equal(next(s), s);
  assert.equal(act(s, 'rate', { kind: 'technical', rating: 2 }), s);
  s = act(s, 'followup', { text: 'I would remove credentials.' });
  s = next(s);
  assert.equal(s.stage, 'review');
  assert.equal(next(s), s);
  s = act(s, 'rate', { kind: 'technical', rating: 2 });
  assert.equal(s.responses[0].english, -1);
  assert.equal(next(s), s);
  s = act(s, 'rate', { kind: 'english', rating: 0 });
  s = next(s);
  assert.equal(s.index, 1);
  assert.equal(s.stage, 'question');
  assert.equal(s.complete, false);
});

test('mock mode never opens samples during the session; completing five answers does not invent scores', () => {
  for (const role of ROLE_IDS) {
    let s = act(newRoleSession(role), 'start', { mode: 'mock' });
    s = act(s, 'answer', { text: 'My answer' });
    assert.equal(act(s, 'reveal'), s);
    s = next(s);
    s = act(s, 'followup', { text: 'My follow-up' });
    s = next(s);
    assert.equal(act(s, 'reveal'), s);
    const done = finish(role, 'mock');
    assert.equal(done.complete, true);
    assert.equal(done.index, 4);
    assert.equal(done.finishedAt, now);
    assert.deepEqual(
      done.responses.map((r) => r.technical),
      [0, 1, 2, 0, 1],
    );
    assert.ok(done.responses.every((r) => !r.revealed));
    assert.equal(next(done), done);
    assert.equal(Object.hasOwn(done, 'qualification'), false);
  }
});

test('separate role drafts survive JSON resume at every stage and use stable question IDs', () => {
  let data = newRoleInterviews();
  for (const role of ROLE_IDS) {
    data.selected = role;
    data.sessions[role] = act(data.sessions[role], 'start', { mode: 'practice' });
    data.sessions[role] = act(data.sessions[role], 'answer', { text: `Draft ${role}` });
    data = parseRoleInterviews(clone(data));
    data.sessions[role] = next(data.sessions[role]);
    assert.deepEqual(parseRoleInterviews(clone(data)), data);
    data.sessions[role] = act(data.sessions[role], 'followup', { text: `Follow-up ${role}` });
    data.sessions[role] = next(data.sessions[role]);
    assert.deepEqual(parseRoleInterviews(clone(data)), data);
  }
  for (const role of ROLE_IDS)
    assert.equal(data.sessions[role].responses[0].answer, `Draft ${role}`);
});

test('text bounds, immutable restart and last-five global history keep saved sessions usable', () => {
  let data = newRoleInterviews();
  let s = act(data.sessions.devops, 'start', { mode: 'practice' });
  s = act(s, 'answer', { text: 'a'.repeat(ROLE_ANSWER_LIMIT + 1) });
  assert.equal(s.responses[0].answer.length, ROLE_ANSWER_LIMIT);
  s = next(s);
  s = act(s, 'followup', { text: 'b'.repeat(ROLE_FOLLOWUP_LIMIT + 1) });
  assert.equal(s.responses[0].followup.length, ROLE_FOLLOWUP_LIMIT);
  s = next(s);
  s = act(s, 'note', { kind: 'technicalNote', text: 'c'.repeat(ROLE_NOTE_LIMIT + 1) });
  assert.equal(s.responses[0].technicalNote.length, ROLE_NOTE_LIMIT);
  data.sessions.devops = s;
  data.sessions.manager = act(data.sessions.manager, 'start', { mode: 'mock' });
  const retainedManager = data.sessions.manager;
  data = restartRoleInterview(data, 'devops');
  assert.equal(data.history.length, 0, 'incomplete attempts are never archived as completed');
  for (let i = 0; i < 8; i++) {
    const role = ROLE_IDS[i % 3];
    data.sessions[role] = { ...finish(role), finishedAt: `2026-12-12T14:00:0${i}.000Z` };
    const before = data;
    data = restartRoleInterview(data, role);
    assert.equal(before.sessions[role].complete, true);
    assert.equal(data.sessions[role].complete, false);
  }
  assert.equal(data.history.length, ROLE_HISTORY_LIMIT);
  assert.equal(data.history[0].finishedAt, '2026-12-12T14:00:03.000Z');
  assert.deepEqual(parseRoleInterviews(clone(data)), data);
  assert.equal(retainedManager.mode, 'mock');
});

test('legacy Atlas backups migrate only the optional field and retain network answers and lab evidence', () => {
  const legacy = newAtlas();
  delete legacy.roleInterviews;
  legacy.interview.answers = [
    'My old network answer',
    'Existing follow-up',
    'Existing verification',
  ];
  legacy.interview.complete = true;
  legacy.interview.index = 2;
  legacy.interview.history = [
    {
      mode: 'mock',
      approach: 'network',
      answers: ['A', 'B', 'C'],
      usedExample: false,
      finishedAt: now,
    },
  ];
  legacy.labs.guided.observed = ['logs'];
  const parsed = parseAtlas(JSON.stringify(legacy));
  assert.deepEqual(parsed.roleInterviews, newRoleInterviews());
  delete parsed.roleInterviews;
  assert.deepEqual(parsed, legacy);
});

test('strict parser rejects fabricated stages, completions, IDs, ratings and oversize data', () => {
  const bad = [null, [], {}, { ...newRoleInterviews(), selected: 'director' }];
  for (const mutate of [
    (d) => {
      d.sessions.devops.mode = ['practice'];
    },
    (d) => {
      d.sessions.devops.index = 5;
    },
    (d) => {
      d.sessions.devops.index = 0.5;
    },
    (d) => {
      d.sessions.devops.stage = 'finished';
    },
    (d) => {
      d.sessions.devops.role = 'manager';
    },
    (d) => {
      d.sessions.devops.responses[0].questionId = 'devops-2';
    },
    (d) => {
      d.sessions.devops.responses.reverse();
    },
    (d) => {
      d.sessions.devops.responses[0].answer = 'x'.repeat(ROLE_ANSWER_LIMIT + 1);
    },
    (d) => {
      d.sessions.devops.responses[0].followup = 'x'.repeat(ROLE_FOLLOWUP_LIMIT + 1);
    },
    (d) => {
      d.sessions.devops.responses[0].technicalNote = 'x'.repeat(ROLE_NOTE_LIMIT + 1);
    },
    (d) => {
      d.sessions.devops.responses[0].technical = 3;
    },
    (d) => {
      d.sessions.devops.responses[0].english = '2';
    },
    (d) => {
      d.sessions.devops.responses[0].revealed = true;
    },
    (d) => {
      d.sessions.devops.responses[1].answer = 'future';
    },
    (d) => {
      d.sessions.devops.complete = true;
      d.sessions.devops.finishedAt = now;
    },
    (d) => {
      d.history = [newRoleSession('devops')];
    },
    (d) => {
      d.history = Array(ROLE_HISTORY_LIMIT + 1).fill(finish());
    },
  ]) {
    const d = newRoleInterviews();
    mutate(d);
    bad.push(d);
  }
  for (const d of bad) assert.throws(() => parseRoleInterviews(d));
  const malformed = newAtlas();
  malformed.roleInterviews = null;
  assert.throws(() => parseAtlas(JSON.stringify(malformed)));
  assert.throws(() => parseAtlas(' '.repeat(MAX_ATLAS_BYTES + 1)));
});

test('combined backup exports/restores role history and drafts inside ATLAS_KEY and undo restores previous records', () => {
  const atlas = newAtlas();
  atlas.interview.answers[0] = 'Existing network draft';
  atlas.roleInterviews.sessions.devops = finish('devops');
  atlas.roleInterviews = restartRoleInterview(atlas.roleInterviews, 'devops');
  atlas.roleInterviews.selected = 'manager';
  atlas.roleInterviews.sessions.manager = act(newRoleSession('manager'), 'start', { mode: 'mock' });
  atlas.roleInterviews.sessions.manager = act(atlas.roleInterviews.sessions.manager, 'answer', {
    text: 'Reads work, writes fail.',
  });
  const source = memory([[ATLAS_KEY, JSON.stringify(atlas)]]);
  const backup = parseAllBackup(JSON.stringify(exportAllProgress(source, new Date(now))));
  assert.deepEqual(backup.sections.practicum, atlas);
  const old = JSON.stringify(newAtlas());
  const target = memory([[ATLAS_KEY, old]]);
  restoreAllProgress(target, backup);
  assert.deepEqual(parseAtlas(target.getItem(ATLAS_KEY)), atlas);
  assert.ok([...target.values.keys()].every((key) => !key.includes('role-interview')));
  undoAllRestore(target);
  assert.equal(target.getItem(ATLAS_KEY), old);
});

test('fully populated bounded role sessions and archives remain below Atlas import limit', () => {
  const atlas = newAtlas();
  const full = (role) => {
    const session = finish(role, 'practice', '\u0001'.repeat(ROLE_ANSWER_LIMIT));
    for (const r of session.responses) {
      r.followup = '\u0001'.repeat(ROLE_FOLLOWUP_LIMIT);
      r.technicalNote = '\u0001'.repeat(ROLE_NOTE_LIMIT);
      r.englishNote = '\u0001'.repeat(ROLE_NOTE_LIMIT);
    }
    return session;
  };
  for (const role of ROLE_IDS) atlas.roleInterviews.sessions[role] = full(role);
  atlas.roleInterviews.history = Array.from({ length: ROLE_HISTORY_LIMIT }, (_, i) =>
    full(ROLE_IDS[i % 3]),
  );
  const raw = JSON.stringify(atlas);
  assert.ok(raw.length < MAX_ATLAS_BYTES);
  assert.deepEqual(parseAtlas(raw), atlas);
});
