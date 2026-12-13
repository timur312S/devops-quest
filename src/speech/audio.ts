export const SPEECH_SAMPLE_RATE = 16_000;
export const MAX_SPEECH_SECONDS = 120;

export class SpeechAudioError extends Error {
  readonly code: 'too-long' | 'decode' | 'empty';
  constructor(code: 'too-long' | 'decode' | 'empty') {
    super(code);
    this.code = code;
  }
}

/** A canonical little-endian PCM16 mono RIFF file; no codec or network service. */
export function encodeSpeechWav(samples: Float32Array): Blob {
  if (!samples.length) throw new SpeechAudioError('empty');
  if (samples.length > SPEECH_SAMPLE_RATE * MAX_SPEECH_SECONDS)
    throw new SpeechAudioError('too-long');
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, 'RIFF');
  view.setUint32(4, bytes.byteLength - 8, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SPEECH_SAMPLE_RATE, true);
  view.setUint32(28, SPEECH_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const sample = Number.isFinite(samples[i]) ? Math.max(-1, Math.min(1, samples[i])) : 0;
    view.setInt16(44 + i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

/** Decode locally and let Web Audio downmix and resample to 16 kHz mono. */
export async function audioToSpeechWav(blob: Blob, signal?: AbortSignal): Promise<Blob> {
  signal?.throwIfAborted();
  if (!blob.size) throw new SpeechAudioError('empty');
  const context = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await context.decodeAudioData(await blob.arrayBuffer());
  } catch {
    signal?.throwIfAborted();
    throw new SpeechAudioError('decode');
  } finally {
    await context.close();
  }
  signal?.throwIfAborted();
  if (!decoded.length || !Number.isFinite(decoded.duration)) throw new SpeechAudioError('empty');
  if (decoded.duration > MAX_SPEECH_SECONDS) throw new SpeechAudioError('too-long');
  const frames = Math.ceil(decoded.duration * SPEECH_SAMPLE_RATE);
  const offline = new OfflineAudioContext(1, frames, SPEECH_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const rendered = await offline.startRendering();
  signal?.throwIfAborted();
  return encodeSpeechWav(rendered.getChannelData(0));
}
