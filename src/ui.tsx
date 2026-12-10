import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './Icons';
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
      aria-label={title}
    >
      <div className="modal-top">
        <span>{title}</span>
        <button className="icon-button" aria-label="Закрыть" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Speak({ text, label = 'Послушать' }: { text: string; label?: string }) {
  const [speaking, setSpeaking] = useState(false);
  const available = typeof window !== 'undefined' && 'speechSynthesis' in window;
  useEffect(
    () => () => {
      if (available) window.speechSynthesis.cancel();
    },
    [available],
  );
  function speak() {
    if (!available) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.86;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang === 'en-US');
    if (voice) utterance.voice = voice;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }
  return (
    <button
      className="text-button"
      onClick={speak}
      disabled={!available}
      title={available ? 'Голос браузера, English US' : 'Браузер не поддерживает озвучивание'}
    >
      <Icon name={speaking ? 'stop' : 'sound'} size={19} />
      {speaking ? 'Остановить' : label}
    </button>
  );
}
export function Recorder({ onRecorded }: { onRecorded?: () => void }) {
  const recorder = useRef<MediaRecorder | null>(null),
    stream = useRef<MediaStream | null>(null),
    audioUrl = useRef(''),
    mounted = useRef(true),
    stopTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [recording, setRecording] = useState(false),
    [busy, setBusy] = useState(false),
    [url, setUrl] = useState(''),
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
  async function toggle() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(
        'Запись недоступна в этом браузере. Можно ответить вслух без записи или написать ответ ниже.',
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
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
        const next = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
        audioUrl.current = next;
        setUrl(next);
        setRecording(false);
        onRecorded?.();
      };
      rec.onerror = () => {
        media.getTracks().forEach((t) => t.stop());
        if (mounted.current) {
          setRecording(false);
          setError('Не удалось завершить запись. Можно ответить текстом.');
        }
      };
      rec.start();
      setRecording(true);
      stopTimer.current = setTimeout(() => {
        if (rec.state === 'recording') rec.stop();
      }, 120000);
    } catch {
      setError('Микрофон недоступен или доступ не разрешён. Ответ текстом тоже подходит.');
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <div className="recorder">
      <button
        className={recording ? 'button recording' : 'button secondary'}
        onClick={toggle}
        disabled={busy}
      >
        <Icon name={recording ? 'stop' : 'mic'} />
        {busy ? 'Подключаем микрофон…' : recording ? 'Завершить запись' : 'Записать ответ'}
      </button>
      {recording && (
        <span className="record-label" role="status">
          Запись · максимум 2 минуты
        </span>
      )}
      {url && <audio src={url} controls aria-label="Мой ответ" />}
      {error && (
        <p className="notice" role="status">
          {error}
        </p>
      )}
      <small>
        Запись остаётся в этой вкладке и удаляется при закрытии упражнения. На сервер не
        отправляется.
      </small>
    </div>
  );
}
export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) {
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
  return (
    <div className="empty">
      <Icon name="spark" size={36} />
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
