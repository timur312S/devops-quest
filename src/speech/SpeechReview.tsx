import { useEffect, useId, useRef, useState } from 'react';
import { useLibraryCopy } from '../locales/library-copy';
import { useLearningActive } from '../activity';
import { audioToSpeechWav, SpeechAudioError } from './audio';
import { applySpeechSuggestion, validSuggestion, speechHighlightSegments } from './suggestions';
import type { SpeechSuggestion } from './suggestions';
import './SpeechReview.css';

type Readiness = { ready: boolean; reason?: string };
type SpeechStatus = { transcription: Readiness; grammar: Readiness };
type Busy = 'transcribe' | 'check' | null;

function readStatus(value: unknown): SpeechStatus {
  const s = value as SpeechStatus;
  if (!s || typeof s.transcription?.ready !== 'boolean' || typeof s.grammar?.ready !== 'boolean')
    throw new Error('status');
  return s;
}

export function SpeechReview({
  audio,
  onInsert,
  insertLimit = 8000,
}: {
  audio: Blob | null;
  onInsert?: (text: string) => void;
  insertLimit?: number;
}) {
  const { locale } = useLibraryCopy();
  const copy = (ru: string, en: string) => (locale === 'ru' ? ru : en);
  const active = useLearningActive();
  const id = useId();
  const [text, setText] = useState('');
  const [rawTranscript, setRawTranscript] = useState<string | null>(null);
  const [status, setStatus] = useState<SpeechStatus | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [suggestions, setSuggestions] = useState<SpeechSuggestion[]>([]);
  const [notice, setNotice] = useState<'checked' | 'applied' | 'transcribed' | 'inserted' | null>(
    null,
  );
  const [error, setError] = useState<
    'connection' | 'audio' | 'too-long' | 'text-too-long' | 'transcription' | 'grammar' | null
  >(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    request.current?.abort();
    setBusy(null);
    setError(null);
    if (!active) return;
    const controller = new AbortController();
    request.current = controller;
    fetch('/api/speech/status', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('status');
        const result = readStatus(await response.json());
        if (!controller.signal.aborted) setStatus(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('connection');
      });
    return () => {
      controller.abort();
      request.current?.abort();
    };
  }, [active, audio]);

  const edit = (next: string) => {
    // Any edit invalidates the snapshot and cancels pending results.
    request.current?.abort();
    setBusy(null);
    setText(next);
    setSuggestions([]);
    setNotice(null);
    setError(null);
  };

  async function run(action: Exclude<Busy, null>) {
    if (!active || busy || (action === 'transcribe' ? !audio : !text.trim())) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const snapshot = text;
    setBusy(action);
    setError(null);
    setNotice(null);
    setSuggestions([]);
    try {
      const readyResponse = await fetch('/api/speech/status', { signal: controller.signal });
      if (!readyResponse.ok) throw new Error('status');
      const ready = readStatus(await readyResponse.json());
      controller.signal.throwIfAborted();
      setStatus(ready);
      const engine = action === 'transcribe' ? ready.transcription : ready.grammar;
      if (!engine.ready) {
        setError(action === 'transcribe' ? 'transcription' : 'grammar');
        return;
      }
      const body =
        action === 'transcribe'
          ? await audioToSpeechWav(audio!, controller.signal)
          : JSON.stringify({ text: snapshot });
      controller.signal.throwIfAborted();
      const response = await fetch(
        `/api/speech/${action === 'transcribe' ? 'transcribe' : 'check'}`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': action === 'transcribe' ? 'audio/wav' : 'application/json' },
          body,
        },
      );
      if (!response.ok) {
        if (response.status === 413) {
          if (action === 'check') {
            setError('text-too-long');
            return;
          }
          throw new SpeechAudioError('too-long');
        }
        throw new Error(action);
      }
      const result = await response.json();
      controller.signal.throwIfAborted();
      if (action === 'transcribe') {
        if (typeof result.text !== 'string') throw new Error('transcribe');
        setText(result.text);
        setRawTranscript(result.text);
        setNotice('transcribed');
      } else {
        if (!Array.isArray(result.suggestions)) throw new Error('check');
        setSuggestions(result.suggestions.filter((s: unknown) => validSuggestion(snapshot, s)));
        setNotice('checked');
      }
    } catch (cause) {
      if (controller.signal.aborted) return;
      setError(
        cause instanceof SpeechAudioError
          ? cause.code === 'too-long'
            ? 'too-long'
            : 'audio'
          : action === 'transcribe'
            ? 'transcription'
            : 'grammar',
      );
    } finally {
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  const setup = (engine: 'transcription' | 'grammar') =>
    engine === 'transcription'
      ? copy(
          'Распознавание пока не настроено. Запустите локальный speech-сервис и подключите модель Whisper по инструкции docs/speech-runtime.md. Можно ввести текст вручную.',
          'Transcription is not configured yet. Start the local speech service and connect a Whisper model using docs/speech-runtime.md. You can type text instead.',
        )
      : copy(
          'Проверка английского пока не настроена. Запустите локальный speech-сервис и Harper по инструкции docs/speech-runtime.md. Ваш текст сохранён в этом поле.',
          'English checking is not configured yet. Start the local speech service and Harper using docs/speech-runtime.md. Your text remains in this field.',
        );

  return (
    <section className="speech-review" aria-labelledby={`${id}-title`}>
      <h4 id={`${id}-title`}>{copy('Разбор речи и английского', 'Speech and English review')}</h4>
      <p className="speech-review-note">
        {copy(
          'Обработка — локально на вашем Mac. Запись не отправляется во внешние ASR-сервисы. Распознавание может ошибаться в DevOps-терминах: сначала проверьте текст. Здесь нет оценки произношения или технических знаний.',
          'Processing runs locally on your Mac. Recordings are not sent to external ASR services. DevOps terms may be misheard: review the text first. This does not grade pronunciation or technical knowledge.',
        )}
      </p>
      {audio && (
        <button
          type="button"
          disabled={!active || busy !== null}
          onClick={() => void run('transcribe')}
        >
          {busy === 'transcribe'
            ? copy('Распознаём…', 'Transcribing…')
            : copy('Распознать запись', 'Transcribe recording')}
        </button>
      )}
      {!audio && (
        <p className="speech-review-note">
          {copy(
            'Запишите ответ или введите / вставьте английский текст ниже.',
            'Record an answer or type / paste English text below.',
          )}
        </p>
      )}
      {status?.transcription.ready === false && (
        <p className="speech-review-setup">{setup('transcription')}</p>
      )}
      {rawTranscript !== null && (
        <details className="speech-review-details">
          <summary>
            {copy('Исходное распознавание (до правок)', 'Original transcription (before edits)')}
          </summary>
          <p className="speech-review-preview">
            {rawTranscript || copy('Распознанный текст пуст.', 'The transcription is empty.')}
          </p>
        </details>
      )}
      <label htmlFor={`${id}-text`}>
        {copy('Текст для проверки (можно редактировать)', 'Text to check (editable)')}
      </label>
      <textarea
        id={`${id}-text`}
        value={text}
        onChange={(event) => edit(event.target.value)}
        rows={6}
        maxLength={8000}
        spellCheck={false}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="speech-review-note">
        {copy(
          'Проверка предлагает исправления. Вы выбираете, что применить. После изменения проверьте текст ещё раз.',
          'The check suggests edits. You choose what to apply. Check again after changing the text.',
        )}
      </p>
      <div className="speech-review-actions">
        <button
          type="button"
          disabled={!active || busy !== null || !text.trim()}
          onClick={() => void run('check')}
        >
          {busy === 'check'
            ? copy('Проверяем…', 'Checking…')
            : copy('Проверить английский', 'Check English')}
        </button>
        {onInsert && (
          <button
            type="button"
            disabled={!active || busy !== null || !text.trim() || text.length > insertLimit}
            onClick={() => {
              if (text.length > insertLimit) return;
              onInsert(text);
              setNotice('inserted');
            }}
          >
            {copy('Заменить мой ответ этим текстом', 'Replace my answer with this text')}
          </button>
        )}
      </div>
      {onInsert && text.length > insertLimit && (
        <p role="status">
          {copy(
            `В ответ помещается ${insertLimit} символов; сейчас ${text.length}. Сократите текст перед переносом — он не будет обрезан автоматически.`,
            `The answer allows ${insertLimit} characters; this text has ${text.length}. Shorten it before replacing your answer; it will not be silently cut.`,
          )}
        </p>
      )}
      {status?.grammar.ready === false && <p className="speech-review-setup">{setup('grammar')}</p>}
      <div role="status" aria-live="polite">
        {busy && (
          <p>
            {busy === 'transcribe'
              ? copy('Распознаём запись локально…', 'Transcribing locally…')
              : copy('Проверяем английский локально…', 'Checking English locally…')}
          </p>
        )}
        {notice === 'transcribed' && (
          <p>
            {copy(
              'Текст готов. Проверьте, верно ли распознаны слова.',
              'Text is ready. Check that the words were recognised correctly.',
            )}
          </p>
        )}
        {notice === 'checked' && (
          <p>
            {suggestions.length
              ? copy(`Предложений: ${suggestions.length}.`, `Suggestions: ${suggestions.length}.`)
              : copy(
                  'Проверка не нашла предложений. Это не гарантия отсутствия ошибок.',
                  'The checker found no suggestions. This does not guarantee the text is error-free.',
                )}
          </p>
        )}
        {notice === 'applied' && (
          <p>
            {copy(
              'Исправление применено. Проверьте текст снова для новых предложений.',
              'Edit applied. Check the text again for fresh suggestions.',
            )}
          </p>
        )}
        {notice === 'inserted' && (
          <p>{copy('Текст вставлен в ответ.', 'Text inserted into the answer.')}</p>
        )}
      </div>
      {error && (
        <p role="alert">
          {error === 'too-long'
            ? copy(
                'Запись длиннее двух минут. Запишите более короткий ответ.',
                'The recording exceeds two minutes. Record a shorter answer.',
              )
            : error === 'text-too-long'
              ? copy(
                  'Текст слишком длинный. Сократите его до 8000 символов и повторите проверку.',
                  'The text is too long. Shorten it to 8000 characters and check again.',
                )
              : error === 'audio'
                ? copy(
                    'Не удалось прочитать запись. Попробуйте записать снова или введите текст.',
                    'Could not read the recording. Record again or type the text.',
                  )
                : error === 'connection'
                  ? copy(
                      'Локальный speech-сервис недоступен. Запустите его по инструкции docs/speech-runtime.md. Можно ввести текст вручную.',
                      'The local speech service is unavailable. Start it using docs/speech-runtime.md. You can type text manually.',
                    )
                  : error === 'transcription'
                    ? copy(
                        'Не удалось распознать запись. Проверьте настройку локальной модели по docs/speech-runtime.md и попробуйте снова. Можно ввести текст вручную.',
                        'Could not transcribe the recording. Check the local model setup in docs/speech-runtime.md and retry. You can type text manually.',
                      )
                    : copy(
                        'Не удалось проверить английский. Проверьте локальный Harper по docs/speech-runtime.md и попробуйте снова. Текст остаётся доступен.',
                        'Could not check English. Check local Harper using docs/speech-runtime.md and retry. Your text remains available.',
                      )}
        </p>
      )}
      {suggestions.length > 0 && (
        <details className="speech-review-details">
          <summary>
            {copy('Показать места с предложенными исправлениями', 'Show suggested edit locations')}
          </summary>
          <p className="speech-review-preview">
            {speechHighlightSegments(text, suggestions).map((segment, index) =>
              segment.highlighted ? (
                <mark key={index}>{segment.text}</mark>
              ) : (
                <span key={index}>{segment.text}</span>
              ),
            )}
          </p>
        </details>
      )}
      {suggestions.length > 0 && (
        <ul className="speech-review-suggestions">
          {suggestions.map((suggestion, index) => (
            <li key={`${suggestion.start}-${index}`}>
              <p>
                <strong>{suggestion.original || copy('Вставка', 'Insertion')}</strong> —{' '}
                {locale === 'ru' ? suggestion.friendlyRU || suggestion.message : suggestion.message}
              </p>
              {locale === 'ru' && (
                <details className="speech-review-details">
                  <summary>Объяснение Harper на английском</summary>
                  <p lang="en">{suggestion.message}</p>
                </details>
              )}
              {suggestion.replacements.map((replacement, replacementIndex) => (
                <button
                  type="button"
                  key={replacementIndex}
                  disabled={!active || busy !== null}
                  aria-label={copy(
                    `Применить исправление: ${replacement || 'удалить'}`,
                    `Apply edit: ${replacement || 'delete'}`,
                  )}
                  onClick={() => {
                    edit(applySpeechSuggestion(text, suggestion, replacement));
                    setNotice('applied');
                  }}
                >
                  {replacement || copy('Удалить', 'Delete')}
                </button>
              ))}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
