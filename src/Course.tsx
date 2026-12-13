import { libraryFor } from './locales/library-data';
import { useLibraryCopy } from './locales/library-copy';
import { useState, useRef, useEffect } from 'react';
import course from './course.json';
import { byId, vocabulary } from './data';
import type { Progress, Grade } from './core';
import { Icon } from './Icons';
import { Pill, Speak } from './ui';
export const lessons = course.lessons;
export const courseStages = course.stages;
export function CourseRoute({
  progress,
  onOpen,
}: {
  progress: Progress;
  onOpen: (id: string) => void;
}) {
  const { tr, locale } = useLibraryCopy();
  const { lessons, courseStages } = libraryFor(locale);

  const done = lessons.filter((l) => progress.reviews[l.id]?.grade === 'good').length;
  return (
    <>
      <div className="course-overview">
        <div>
          <Pill tone="purple">{tr('30 МОДУЛЕЙ · ЧАСТЯМИ ПО 15–20 МИНУТ')}</Pill>
          <h2>
            {tr(' От первой команды ')}
            <br />
            {tr(' до защиты своего решения. ')}
          </h2>
          <p>
            {tr(
              ' Читай объяснение, разбирай механизм, пробуй в своей среде и учись говорить на английском. У каждого модуля четыре части. ',
            )}
          </p>
        </div>
        <span className="course-count">
          <strong>
            {done}
            <small> / 30</small>
          </strong>
          <span>{tr('модулей отмечено')}</span>
        </span>
      </div>
      {courseStages.map((stage, s) => (
        <section className="route-section" key={stage.title}>
          <div className="stage-heading">
            <span>{s + 1}</span>
            <div>
              <h2>{stage.title}</h2>
              <p>{stage.subtitle}</p>
            </div>
          </div>
          <div className="module-list">
            {lessons
              .filter((l) => l.stage === s)
              .map((l, i) => {
                const steps = progress.lessonSteps[l.id]?.length ?? 0;
                return (
                  <article className="module" key={l.id}>
                    <div className={'module-symbol ' + (steps ? 'visited' : '')}>
                      <Icon
                        name={s === 0 ? 'terminal' : s === 1 ? 'cloud' : s === 2 ? 'box' : 'shield'}
                        size={26}
                      />
                    </div>
                    <div>
                      <div className="section-line">
                        <h3>{l.title}</h3>
                        <Pill tone={progress.reviews[l.id]?.grade === 'good' ? 'lime' : 'neutral'}>
                          {progress.reviews[l.id]?.grade === 'good'
                            ? tr('Отмечен')
                            : [tr('Части: '), String(steps), '/4'].join('')}
                        </Pill>
                      </div>
                      <p>{l.goal}</p>
                      <div className="module-bottom">
                        <span>
                          {tr('Разборов: ')}
                          {l.questionIds.length}
                          {tr(' · практика · английский')}
                        </span>
                        <button className="button secondary small" onClick={() => onOpen(l.id)}>
                          {steps ? tr('Продолжить модуль') : tr('Начать модуль')}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      ))}
      <div className="prose">
        <h3>{tr('Когда переходить дальше')}</h3>
        <p>
          {tr(
            ' Рекомендуемый порядок задан маршрутом, но модули открыты. Если тема знакома, сначала объясни её без подсказок и реши практическое задание. Отметка прохождения — твоя запись, а не подтверждение стажа или сертификация уровня Middle. ',
          )}
        </p>
        <p>
          {tr(
            ' Финальный проект: локальное приложение, Git, CI, Docker, Terraform, осмысленный AWS-план, проверка версии, rollback и защита архитектуры. ',
          )}
        </p>
      </div>
    </>
  );
}
export function CourseLesson({
  id,
  progress,
  onDraft,
  onStep,
  onRate,
  onQuestions,
  onWord,
}: {
  id: string;
  progress: Progress;
  onDraft: (text: string) => void;
  onStep: (step: number) => void;
  onRate: (grade: Grade) => void;
  onQuestions: (ids: string[]) => void;
  onWord: (id: string) => void;
}) {
  const { tr, locale } = useLibraryCopy();
  const { lessons, courseStages, byId, vocabulary } = libraryFor(locale);

  const lesson = lessons.find((l) => l.id === id)!;
  const completed = progress.lessonSteps[id] ?? [];
  const [tab, setTab] = useState(() => [0, 1, 2, 3].find((i) => !completed.includes(i)) ?? 3),
    [showSolution, setShowSolution] = useState(false),
    [checks, setChecks] = useState<boolean[]>([false, false, false]);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    container.current?.closest('dialog')?.scrollTo({ top: 0 });
  }, [tab]);
  const words = vocabulary.filter((w) => lesson.terms.includes(w.term));
  const first = byId[lesson.questionIds[0]];
  return (
    <div className="exercise-content" ref={container}>
      <div className="exercise-meta">
        <Pill tone="purple">
          {id} · {courseStages[lesson.stage].title}
        </Pill>
        <span>
          {completed.length}
          {tr('/4 части отмечено')}
        </span>
      </div>
      <h2>{lesson.title}</h2>
      <p className="lead">{lesson.goal}</p>
      <div className="lesson-tabs">
        {[tr('Объяснение'), tr('Разбор'), tr('Практика'), 'English'].map((name, i) => (
          <button className={tab === i ? 'active' : ''} key={name} onClick={() => setTab(i)}>
            {completed.includes(i) && <Icon name="check" size={14} />}
            <span>{name}</span>
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <h3>{tr('Как это работает')}</h3>
          <p>{lesson.explain}</p>
          {lesson.project && (
            <section className="explanation">
              <h3>{tr('Связь с твоей практикой')}</h3>
              <p>{lesson.project}</p>
              <small>
                {tr(' Учебный опыт помогает понять механизм; production-опыт не предполагается. ')}
              </small>
            </section>
          )}
          {lesson.examples.map((example) => (
            <section className="course-reading" key={example.title}>
              <h3>{example.title}</h3>
              <p>{example.explain}</p>
              <pre className="course-code">
                <code>{example.code}</code>
              </pre>
              <p>{example.expected}</p>
            </section>
          ))}
          <h3>{tr('На что опереться')}</h3>
          <p>
            {lesson.prerequisites.length
              ? [
                  tr('Предыдущий модуль: '),
                  String(lessons.find((l) => l.id === lesson.prerequisites[0])?.title),
                  tr('. Если он знаком, проверь себя без текста.'),
                ].join('')
              : tr(
                  'Предыдущие технические знания не нужны. Открой Terminal и двигайся по одному действию.',
                )}
          </p>
          <h3>{tr('После этого фрагмента')}</h3>
          <ul>
            {lesson.checks.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </>
      )}
      {tab === 1 && (
        <>
          <p className="muted">
            {tr(
              ' Разбирай по одному понятию за сессию. После чтения закрой текст и объясни его своими словами. ',
            )}
          </p>
          {lesson.questionIds.map((qid) => {
            const q = byId[qid];
            return (
              <section className="course-reading" key={qid}>
                <h3>{q.title}</h3>
                <p>{q.mechanism}</p>
                <p className="mistake">
                  <strong>{tr('Ошибка.')}</strong> {q.weak}
                </p>
                <details>
                  <summary>{tr('Вопрос интервью и перевод')}</summary>
                  <p lang="en">{q.en}</p>
                  <p className="translation">{q.ru}</p>
                </details>
              </section>
            );
          })}
          <button className="button secondary" onClick={() => onQuestions(lesson.questionIds)}>
            {tr(' Попробовать ответить без подсказки ')}
          </button>
        </>
      )}
      {tab === 2 && (
        <>
          <section className="explanation">
            <h3>{tr('Где запускать и что нужно')}</h3>
            <p>{lesson.environment}</p>
          </section>
          <h3>{tr('Разобранный пример')}</h3>
          <pre className="course-code">
            <code>{lesson.command}</code>
          </pre>
          <p>
            <strong>{tr('Команды и параметры.')}</strong> {lesson.parameters}
          </p>
          <p>
            <strong>{tr('Как проверить.')}</strong> {lesson.expected}
          </p>
          <h3>{tr('Самостоятельная задача')}</h3>
          <p>{lesson.task}</p>
          <label className="field-label" htmlFor="course-notes">
            {tr(' Мой результат и что осталось непонятным ')}
          </label>
          <textarea
            id="course-notes"
            rows={4}
            maxLength={12000}
            value={progress.drafts[id] ?? ''}
            onChange={(e) => onDraft(e.target.value)}
            placeholder={tr(
              'Что сделал, что увидел, чем подтвердил. Если среда недоступна — явно отметь это.',
            )}
          />
          <button className="text-button" onClick={() => setShowSolution(!showSolution)}>
            {showSolution ? tr('Скрыть ориентир') : tr('Я попробовал — показать ориентир')}
          </button>
          {showSolution && (
            <ol className="observations">
              {lesson.solution.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          )}
          <p className="notice">
            {tr(
              ' Приложение показывает инструкции и не выполняет команды. AWS-изменения требуют отдельного account/region/plan и понимания стоимости. ',
            )}
          </p>
        </>
      )}
      {tab === 3 && (
        <>
          <h3>{tr('Слова этого модуля')}</h3>
          <div className="lesson-words">
            {words.map((w) => (
              <div key={w.id}>
                <div>
                  <strong lang="en">{w.term}</strong>
                  <span>{locale === 'en' ? w.definition : w.ru}</span>
                </div>
                <button className="text-button" onClick={() => onWord(w.id)}>
                  {tr(' Тренировать ')}
                </button>
              </div>
            ))}
          </div>
          <h3>{tr('Скажи одну главную мысль')}</h3>
          <p lang="en" className="english-answer">
            {first.en}
          </p>
          <Speak text={first.en} />
          <details>
            <summary>{tr('Образец и перевод')}</summary>
            <p lang="en">{first.answer}</p>
            <p className="translation">{first.translation}</p>
          </details>
          <h3>{tr('Проверка понимания')}</h3>
          {lesson.checks.map((text, i) => (
            <label className="check-line" key={text}>
              <input
                type="checkbox"
                checked={checks[i]}
                onChange={(e) =>
                  setChecks((c) => c.map((v, n) => (n === i ? e.target.checked : v)))
                }
              />
              {text}
            </label>
          ))}
          <p className="muted">
            {tr(
              ' Ставь отметки по своей попытке. Если получалось только с текстом, выбери повторение с опорой. ',
            )}
          </p>
          <div className="grade-buttons">
            <button className="button secondary" onClick={() => onRate('hint')}>
              {tr(' Вернуться с опорой ')}
            </button>
            <button
              className="button"
              disabled={!checks.every(Boolean) || ![0, 1, 2].every((n) => completed.includes(n))}
              onClick={() => {
                onStep(3);
                onRate('good');
              }}
            >
              {tr(' Отметить модуль разобранным ')}
            </button>
          </div>
        </>
      )}
      <div className="lesson-bottom">
        <span className="muted">{tr('Отметка чтения не означает освоение навыка.')}</span>
        <button
          className="button secondary"
          onClick={() => {
            onStep(tab);
            if (tab < 3) setTab(tab + 1);
          }}
        >
          {tab < 3 ? tr('Отметить часть и продолжить') : tr('Отметить часть прочитанной')}
        </button>
      </div>
    </div>
  );
}
