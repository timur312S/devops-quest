import { useEffect, useState } from 'react';
import { cases, mocks, practices } from './data';
import type { Grade } from './core';
import { Icon } from './Icons';
import { Pill, Recorder, Speak } from './ui';
import { Score } from './Session';
export function CaseExercise({
  id,
  draft,
  onDraft,
  onRate,
}: {
  id: string;
  draft: string;
  onDraft: (text: string) => void;
  onRate: (grade: Grade) => void;
}) {
  const item = cases.find((c) => c.id === id)!;
  const [reveal, setReveal] = useState(false),
    [spoken, setSpoken] = useState(false),
    [helped, setHelped] = useState(false);
  return (
    <div className="exercise-content">
      <Pill tone="purple">Учебный кейс · {id}</Pill>
      <h2>{item.title}</h2>
      <p className="lead">{item.context}</p>
      <h3>Что уже известно</h3>
      <ol className="observations">
        {item.observations.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      <section className="explanation">
        <h3>Твоя задача</h3>
        <p>{item.task}</p>
      </section>
      <label className="field-label" htmlFor="case-answer">
        Гипотеза, первая проверка и следующий шаг
      </label>
      <textarea
        id="case-answer"
        rows={5}
        value={draft}
        maxLength={12000}
        onChange={(e) => onDraft(e.target.value)}
        placeholder="Что подтверждено? Какое наблюдение разделит возможные причины?"
      />
      <Recorder onRecorded={() => setSpoken(true)} />
      <label className="check-line">
        <input type="checkbox" checked={spoken} onChange={(e) => setSpoken(e.target.checked)} />Я
        разобрал задачу вслух
      </label>
      {!reveal ? (
        <div className="exercise-actions">
          <button
            className="button"
            onClick={() => setReveal(true)}
            disabled={draft.trim().length < 12 && !spoken}
          >
            Открыть разбор
          </button>
          <button
            className="text-button"
            onClick={() => {
              setHelped(true);
              setReveal(true);
            }}
          >
            Нужна помощь
          </button>
        </div>
      ) : (
        <>
          <h3>Последовательный разбор</h3>
          <ol className="observations">
            {item.solution.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <p>
            <strong>Чем подтвердить результат.</strong> {item.verify}
          </p>
          <p className="mistake">
            <strong>Слабое решение.</strong> {item.rejected}
          </p>
          <details>
            <summary>Как объяснить на английском</summary>
            <Speak text={item.en} />
            <p className="english-answer" lang="en">
              {item.en}
            </p>
            <p className="translation">{item.ru}</p>
          </details>
          <p className="muted">
            Данные кейса заранее подготовлены. Это разбор сценария, а не подключение к реальному
            terminal или AWS.
          </p>
          <h3>Оцени свою первую попытку</h3>
          <div className="grade-buttons">
            <button className="button secondary" onClick={() => onRate('again')}>
              Повторить
            </button>
            <button className="button secondary" onClick={() => onRate('hint')}>
              С подсказкой
            </button>
            <button className="button" disabled={helped} onClick={() => onRate('good')}>
              Разобрал сам
            </button>
          </div>
        </>
      )}
    </div>
  );
}
export function CodeExercise({ index }: { index: number }) {
  const p = practices[index];
  const [show, setShow] = useState(false),
    [status, setStatus] = useState('');
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Код скопирован.');
    } catch {
      setStatus('Копирование недоступно. Выдели код и скопируй вручную.');
    }
  }
  return (
    <div className="exercise-content">
      <Pill tone="purple">Разбор конфигурации</Pill>
      <h2>{p.title}</h2>
      <p>{p.intro}</p>
      {p.blocks.map(([title, lang, code]) => (
        <section key={title} className="code-example">
          <div className="section-line">
            <h3>{title}</h3>
            <button className="text-button" onClick={() => copy(code)}>
              <Icon name="copy" size={18} />
              Копировать
            </button>
          </div>
          <pre>
            <code data-language={lang}>{code}</code>
          </pre>
        </section>
      ))}
      <p role="status" className="muted">
        {status}
      </p>
      <section className="explanation">
        <h3>Задание</h3>
        <p>{p.task}</p>
      </section>
      <button className="button secondary" onClick={() => setShow(!show)}>
        {show ? 'Скрыть решение' : 'Я попробовал — показать решение'}
      </button>
      {show && (
        <>
          <h3>Разбор</h3>
          <p>{p.notes}</p>
          <h3>Ответ</h3>
          <p>{p.solution}</p>
        </>
      )}
      <p className="muted">
        Фрагмент предназначен для анализа. Приложение не выполняет его в твоей среде.
      </p>
    </div>
  );
}
export function MockInterview({
  id,
  onDraft,
  onRate,
}: {
  id: string;
  onDraft: (text: string) => void;
  onRate: (grade: Grade, scores: { technical?: number; english?: number }) => void;
}) {
  const mock = mocks.find((m) => m.id === id)!;
  const all = [...mock.questions, ...mock.followups];
  const [started, setStarted] = useState(false),
    [index, setIndex] = useState(0),
    [text, setText] = useState(''),
    [notes, setNotes] = useState<string[]>([]),
    [seconds, setSeconds] = useState(0),
    [translation, setTranslation] = useState(false),
    [spoken, setSpoken] = useState(false),
    [technical, setTechnical] = useState<number | undefined>(),
    [english, setEnglish] = useState<number | undefined>();
  useEffect(() => {
    if (!started || index >= all.length) return;
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [started, index, all.length]);
  const done = index >= all.length;
  function next() {
    const record = `${all[index][0]}\n${text.trim() || '(Ответ вслух или пропуск)'}`;
    const nextNotes = [...notes, record];
    setNotes(nextNotes);
    onDraft(nextNotes.join('\n\n'));
    setIndex(index + 1);
    setText('');
    setSpoken(false);
    setTranslation(false);
    setSeconds(0);
  }
  return (
    <div className="exercise-content">
      <Pill tone="purple">Тренировочное интервью · {id}</Pill>
      <h2>{mock.title}</h2>
      <p className="lead">{mock.goal}</p>
      {!started ? (
        <>
          <p>{mock.context}</p>
          <div className="interview-guide">
            <Icon name="clock" />
            <span>
              {mock.duration} · {all.length} вопросов с уточнениями
            </span>
          </div>
          <p>
            Вопросы идут последовательно. Сначала отвечай, затем переходи дальше. В конце сравни
            логику с ориентиром. Это подготовленный сценарий, без автоматической AI-оценки.
          </p>
          <button className="button" onClick={() => setStarted(true)}>
            Начать интервью
          </button>
        </>
      ) : !done ? (
        <>
          <div className="exercise-meta">
            <span>
              {index + 1} из {all.length}
              {index >= mock.questions.length ? ' · уточнение' : ''}
            </span>
            <span>
              <Icon name="clock" size={17} /> {Math.floor(seconds / 60)}:
              {String(seconds % 60).padStart(2, '0')}
            </span>
          </div>
          <div className="progress-track">
            <span style={{ width: `${(index / all.length) * 100}%` }} />
          </div>
          <h3 className="question-title" lang="en">
            {all[index][0]}
          </h3>
          <div className="question-tools">
            <Speak text={all[index][0]} />
            <button className="text-button" onClick={() => setTranslation(!translation)}>
              Перевод вопроса
            </button>
          </div>
          {translation && <p className="translation">{all[index][1]}</p>}
          <label className="field-label" htmlFor="mock-answer">
            Мой ответ
          </label>
          <textarea
            id="mock-answer"
            rows={5}
            value={text}
            maxLength={1800}
            onChange={(e) => {
              setText(e.target.value);
              onDraft([...notes, `${all[index][0]}\n${e.target.value}`].join('\n\n').slice(-12000));
            }}
            placeholder="Answer in English. Start with the main point."
          />
          <Recorder key={index} onRecorded={() => setSpoken(true)} />
          <label className="check-line">
            <input type="checkbox" checked={spoken} onChange={(e) => setSpoken(e.target.checked)} />
            Я ответил вслух
          </label>
          <div className="exercise-actions">
            <button className="button" disabled={text.trim().length < 12 && !spoken} onClick={next}>
              {index === all.length - 1 ? 'Завершить и разобрать' : 'Следующий вопрос'}
            </button>
            <button className="text-button" onClick={next}>
              Не знаю — вернуться при повторении
            </button>
          </div>
        </>
      ) : (
        <>
          <h3>Разбор интервью</h3>
          <p>
            <strong>Критерии.</strong> {mock.rubric}
          </p>
          <p className="mistake">
            <strong>Частая ошибка.</strong> {mock.pitfall}
          </p>
          <details open>
            <summary>Мои заметки</summary>
            <div className="mock-notes">
              {notes.map((n, i) => (
                <p key={i}>{n}</p>
              ))}
            </div>
          </details>
          <details>
            <summary>Ориентир для итогового объяснения</summary>
            <Speak text={mock.answer} />
            <p lang="en">{mock.answer}</p>
            <p className="translation">{mock.translation}</p>
          </details>
          <Score label="Техническая логика" value={technical} onChange={setTechnical} />
          <Score label="Объяснение на английском" value={english} onChange={setEnglish} />
          <div className="grade-buttons">
            <button
              className="button secondary"
              disabled={technical === undefined || english === undefined}
              onClick={() => onRate('again', { technical, english })}
            >
              Повторить интервью
            </button>
            <button
              className="button"
              disabled={technical === undefined || english === undefined}
              onClick={() =>
                onRate(
                  technical === 0 || english === 0
                    ? 'again'
                    : technical === 1 || english === 1
                      ? 'hint'
                      : 'good',
                  { technical, english },
                )
              }
            >
              Сохранить самооценку
            </button>
          </div>
        </>
      )}
    </div>
  );
}
