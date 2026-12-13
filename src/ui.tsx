import { SpeechReview } from './speech/SpeechReview';
import { useLibraryCopy } from './locales/library-copy';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './Icons';
import { useLearningActive } from './activity';
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const { tr, locale } = useLibraryCopy();

  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? 'modal wide' : 'modal'}
      onCancel={onClose}
      aria-label={tr(title)}
    >
      <div className="modal-top">
        <span>{tr(title)}</span>
        <button className="icon-button" aria-label={tr('Закрыть')} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Speak({ text, label = 'Послушать' }: { text: string; label?: string }) {
  const { tr, locale } = useLibraryCopy();

  const active = useLearningActive();
  const [speaking, setSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const available = typeof window !== 'undefined' && 'speechSynthesis' in window;
  useEffect(
    () => () => {
      if (available && utteranceRef.current) {
        window.speechSynthesis.cancel();
        utteranceRef.current = null;
      }
    },
    [available],
  );
  useEffect(() => {
    if (!active && available && utteranceRef.current) {
      window.speechSynthesis.cancel();
      utteranceRef.current = null;
      setSpeaking(false);
    }
  }, [active, available]);
  function speak() {
    if (!available || !active) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      utteranceRef.current = null;
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.86;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang === 'en-US');
    if (voice) utterance.voice = voice;
    const finish = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setSpeaking(false);
      }
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    utteranceRef.current = utterance;
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }
  return (
    <button
      className="text-button"
      onClick={speak}
      disabled={!available || !active}
      title={
        available ? tr('Голос браузера, English US') : tr('Браузер не поддерживает озвучивание')
      }
    >
      <Icon name={speaking ? 'stop' : 'sound'} size={19} />
      {speaking ? tr('Остановить') : tr(label)}
    </button>
  );
}
export function Recorder({
  onRecorded,
  onTranscript,
  answerLimit = 8000,
}: {
  onRecorded?: () => void;
  onTranscript?: (text: string) => void;
  answerLimit?: number;
}) {
  const { tr, locale } = useLibraryCopy();

  const active = useLearningActive();
  const activeRef = useRef(active);
  const audio = useRef<HTMLAudioElement>(null);
  activeRef.current = active;
  const recorder = useRef<MediaRecorder | null>(null),
    stream = useRef<MediaStream | null>(null),
    audioUrl = useRef(''),
    mounted = useRef(true),
    stopTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [recording, setRecording] = useState(false),
    [busy, setBusy] = useState(false),
    [url, setUrl] = useState(''),
    [clip, setClip] = useState<Blob | null>(null),
    [reviewOpen, setReviewOpen] = useState(false),
    [error, setError] = useState('');
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(stopTimer.current);
      if (recorder.current?.state === 'recording') recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
    };
  }, []);
  useEffect(() => {
    if (active) return;
    audio.current?.pause();
    clearTimeout(stopTimer.current);
    if (recorder.current?.state === 'recording') recorder.current.stop();
    // onstop still assembles the completed portion while this component remains mounted.
    stream.current?.getTracks().forEach((track) => track.stop());
    setRecording(false);
  }, [active]);
  async function toggle() {
    if (!activeRef.current) return;
    if (recording) {
      recorder.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(
        tr(
          'Запись недоступна в этом браузере. Можно ответить вслух без записи или написать ответ ниже.',
        ),
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current || !activeRef.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      const rec = new MediaRecorder(media);
      recorder.current = rec;
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = () => {
        clearTimeout(stopTimer.current);
        media.getTracks().forEach((t) => t.stop());
        if (!mounted.current) return;
        if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
        const completed = new Blob(chunks, { type: rec.mimeType });
        setClip(completed);
        setReviewOpen(true);
        const next = URL.createObjectURL(completed);
        audioUrl.current = next;
        setUrl(next);
        setRecording(false);
        onRecorded?.();
      };
      rec.onerror = () => {
        media.getTracks().forEach((t) => t.stop());
        if (mounted.current) {
          setRecording(false);
          setError(tr('Не удалось завершить запись. Можно ответить текстом.'));
        }
      };
      rec.start();
      setRecording(true);
      stopTimer.current = setTimeout(() => {
        if (rec.state === 'recording') rec.stop();
      }, 120000);
    } catch {
      stream.current?.getTracks().forEach((track) => track.stop());
      setRecording(false);
      setError(tr('Микрофон недоступен или доступ не разрешён. Ответ текстом тоже подходит.'));
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <div className="recorder">
      <button
        className={recording ? 'button recording' : 'button secondary'}
        onClick={toggle}
        disabled={busy || !active}
      >
        <Icon name={recording ? 'stop' : 'mic'} />
        {busy
          ? tr('Подключаем микрофон…')
          : recording
            ? tr('Завершить запись')
            : tr('Записать ответ')}
      </button>
      {recording && (
        <span className="record-label" role="status">
          {tr(' Запись · максимум 2 минуты ')}
        </span>
      )}
      {url && <audio ref={audio} src={url} controls aria-label={tr('Мой ответ')} />}
      {error && (
        <p className="notice" role="status">
          {error}
        </p>
      )}
      <small>
        {locale === 'ru'
          ? 'Запись хранится в этой вкладке. Расшифровка и проверка запускаются только по кнопке и выполняются на этом Mac.'
          : 'The recording stays in this tab. Transcription and checking run on this Mac only when you click their buttons.'}
      </small>
      <details
        className="speech-review-disclosure"
        open={reviewOpen}
        onToggle={(event) => setReviewOpen(event.currentTarget.open)}
      >
        <summary>
          {locale === 'ru'
            ? 'Расшифровка и ошибки английского'
            : 'Transcription and English feedback'}
        </summary>
        {reviewOpen && (
          <SpeechReview audio={clip} onInsert={onTranscript} insertLimit={answerLimit} />
        )}
      </details>
    </div>
  );
}
export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) {
  const { tr, locale } = useLibraryCopy();

  return <span className={'pill ' + tone}>{children}</span>;
}
export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  const { tr, locale } = useLibraryCopy();

  return (
    <div className="empty">
      <Icon name="spark" size={36} />
      <h3>{tr(title)}</h3>
      <p>{tr(text)}</p>
      {children}
    </div>
  );
}
