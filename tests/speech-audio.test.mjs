import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeSpeechWav, SpeechAudioError } from '../src/speech/audio.ts';
import { applySpeechSuggestion, validSuggestion } from '../src/speech/suggestions.ts';

test('speech WAV is mono PCM16 at 16 kHz with clamped samples', async () => {
  const blob = encodeSpeechWav(new Float32Array([-2, -1, 0, 1, 2, NaN]));
  const data = await blob.arrayBuffer();
  const view = new DataView(data);
  const chars = (offset, count) => new TextDecoder().decode(data.slice(offset, offset + count));
  assert.equal(blob.type, 'audio/wav');
  assert.equal(chars(0, 4), 'RIFF');
  assert.equal(chars(8, 4), 'WAVE');
  assert.equal(view.getUint32(4, true), data.byteLength - 8);
  assert.equal(view.getUint16(20, true), 1);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint32(24, true), 16000);
  assert.equal(view.getUint32(28, true), 32000);
  assert.equal(view.getUint16(32, true), 2);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(chars(36, 4), 'data');
  assert.equal(view.getUint32(40, true), 12);
  assert.deepEqual(
    Array.from({ length: 6 }, (_, i) => view.getInt16(44 + i * 2, true)),
    [-32768, -32768, 0, 32767, 32767, 0],
  );
});

test('speech WAV rejects empty audio and recordings exceeding 120 seconds', () => {
  assert.throws(() => encodeSpeechWav(new Float32Array()), SpeechAudioError);
  assert.throws(() => encodeSpeechWav(new Float32Array(16000 * 120 + 1)), { code: 'too-long' });
  assert.equal(encodeSpeechWav(new Float32Array(16000 * 120)).size, 44 + 16000 * 120 * 2);
});

test('suggestions use UTF-16 offsets and refuse stale text or split emoji', () => {
  const text = '😀 I is ready';
  const s = {
    start: 5,
    end: 7,
    original: 'is',
    replacements: ['am'],
    message: 'Agreement',
    category: 'grammar',
    friendlyRU: 'Согласование',
  };
  assert.equal(validSuggestion(text, s), true);
  assert.equal(applySpeechSuggestion(text, s, 'am'), '😀 I am ready');
  assert.equal(validSuggestion('😀 I am ready', s), false);
  assert.equal(applySpeechSuggestion(text, s, 'are'), text);
  assert.equal(
    validSuggestion(text, { ...s, start: 1, end: 2, original: text.slice(1, 2) }),
    false,
  );
  assert.equal(validSuggestion(text, { ...s, start: -1 }), false);
});

test('highlight segments retain literal text and skip overlapping or stale ranges', async () => {
  const { speechHighlightSegments } = await import('../src/speech/suggestions.ts');
  const text = '<script> I is';
  const suggestion = (start, end, original) => ({
    start,
    end,
    original,
    replacements: [],
    message: '',
    category: '',
    friendlyRU: '',
  });
  const segments = speechHighlightSegments(text, [
    suggestion(9, 13, 'I is'),
    suggestion(11, 13, 'is'),
    suggestion(0, 8, '<script>'),
    suggestion(2, 3, 'stale'),
    suggestion(8, 8, ''),
  ]);
  assert.equal(segments.map((s) => s.text).join(''), text);
  assert.deepEqual(segments, [
    { text: '<script>', highlighted: true },
    { text: ' ', highlighted: false },
    { text: 'I is', highlighted: true },
  ]);
});
