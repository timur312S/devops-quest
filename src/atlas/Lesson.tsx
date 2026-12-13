import { useLearningText } from '../learning/screen-locale';
import { useState } from 'react';
import { Icon } from '../Icons';
import { AtlasArt } from '../AtlasArt';
import { Action, Tag } from './ui';
import type { Shared } from './ui';
import type { LabConfig } from '../atlas-model';
import { requestResult } from '../atlas-model';
import { lessonSections as lessonSectionsRU, questions as questionsRU } from './content';
import { useLocale } from '../i18n';
import { localizeLearningData, localizeModelText } from '../learning/screen-locale';
export function Lesson({ state, update, navigate }: Shared) {
  const tr = useLearningText();
  const { locale } = useLocale();
  const lessonSections = localizeLearningData(locale, lessonSectionsRU);
  const questions = localizeLearningData(locale, questionsRU);
  const step = state.lessonStep;
  const [modelPort, setModelPort] = useState(8000);
  const [sent, setSent] = useState(false);
  const [selected, setSelected] = useState('browser');
  const [quizChecked, setQuizChecked] = useState(false);
  const modelConfig: LabConfig = {
    hostPort: 8080,
    targetPort: modelPort,
    bind: '0.0.0.0',
    running: true,
  };
  const result = requestResult(modelConfig);
  const nodeDetails: Record<string, [string, string]> = {
    browser: [
      tr('Браузер выбирает адрес назначения'),
      tr(
        'В http://localhost:8080/healthz число 8080 — порт хоста. Браузер не знает, на каком порту работает процесс внутри контейнера.',
      ),
    ],
    docker: [
      tr('Docker связывает два порта'),
      tr(
        'Запись 127.0.0.1:8080:5000 публикует порт 8080 только на loopback хоста и направляет соединение на порт 5000 контейнера.',
      ),
    ],
    app: [
      tr('Процесс должен принимать соединение'),
      tr(
        'В нашей модели приложение слушает 0.0.0.0:5000 внутри контейнера. Это отличается от публикации порта на интерфейсах хоста.',
      ),
    ],
  };
  function checkQuiz() {
    setQuizChecked(true);
    update((s) => ({ ...s, lessonDone: questions.every((q, i) => s.quiz[i] === q.correct) }));
  }
  return (
    <>
      <div className="atlas-page-heading">
        <div>
          <span className="atlas-eyebrow">{tr('СНАЧАЛА РАЗБЕРЁМСЯ')}</span>
          <h2>{tr('Почему сайт не открывается?')}</h2>
          <p>{tr('Один запрос. Три участника. Несколько разных состояний.')}</p>
        </div>
        <Tag>{tr('Урок · 10–15 минут')}</Tag>
      </div>
      <div className="atlas-lesson-layout">
        <nav className="atlas-lesson-nav" aria-label={tr('Части урока')}>
          {lessonSections.map((title, i) => (
            <button
              key={title}
              className={step === i ? 'is-active' : ''}
              aria-current={step === i ? 'step' : undefined}
              onClick={() => {
                update((s) => ({ ...s, lessonStep: i }));
                setQuizChecked(false);
              }}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              {title}
              {i === 3 && state.lessonDone && <Icon name="check" size={16} />}
            </button>
          ))}
          <div className="atlas-lesson-objective">
            <Icon name="target" />
            <strong>{tr('После урока')}</strong>
            <p>{tr('Ты объяснишь, почему Running ещё не значит «сайт доступен».')}</p>
          </div>
        </nav>
        <div className="atlas-lesson-body">
          {step === 0 && (
            <article className="atlas-prose">
              <Tag tone="clay">{tr('Главная мысль')}</Tag>
              <h3>
                {tr('Работать и быть доступным —')}
                <br />
                {tr('разные вещи.')}
              </h3>
              <p>
                {tr('Приложение — это запущенный') + ' '}
                <strong>{tr('процесс')}</strong>
                {tr(', программа в работе. Чтобы принять сетевое соединение, процесс открывает') +
                  ' '}
                <strong>{tr('порт')}</strong>
                {' ' + tr('— номер точки входа, например 5000.')}
              </p>
              <p>
                <strong>{tr('Контейнер')}</strong>
                {' ' +
                  tr(
                    'изолирует среду этого процесса. В нашей модели у контейнера своя сеть, а у твоего компьютера — своя. Поэтому адрес',
                  )}{' '}
                <code>localhost</code>
                {' ' + tr('внутри контейнера указывает на сам контейнер. Это')}{' '}
                <strong>loopback</strong>
                {' ' + tr('— локальный сетевой интерфейс внутри данной среды.')}{' '}
                <strong>Mapping</strong>
                {' ' + tr('означает сопоставление портов двух сред.')}
              </p>
              <div className="atlas-pullquote">
                {tr('Браузеру нужен не просто запущенный процесс,')}
                <br />
                {tr('а непрерывный путь до него.')}
              </div>
              <h4>{tr('Три вопроса, которые помогают начать')}</h4>
              <ol className="atlas-numbered">
                <li>
                  <strong>{tr('Куда обращается клиент?')}</strong>
                  <span>
                    {tr(
                      'Браузер отправляет HTTP-запрос — сообщение по протоколу HTTP — на адрес и порт из URL.',
                    )}
                  </span>
                </li>
                <li>
                  <strong>{tr('Куда ведёт опубликованный порт?')}</strong>
                  <span>{tr('Docker сопоставляет порт компьютера и порт внутри контейнера.')}</span>
                </li>
                <li>
                  <strong>{tr('Что слушает приложение?')}</strong>
                  <span>
                    {tr('Порт и адрес процесса должны позволять принять это соединение.')}
                  </span>
                </li>
              </ol>
              <div className="atlas-teaching-note">
                <Icon name="info" />
                <p>
                  <strong>{tr('В этом занятии есть упрощение.')}</strong>
                  {' ' +
                    tr(
                      'Работаем с одним локальным контейнером и HTTP. DNS, TLS, reverse proxy и облачный балансировщик здесь не участвуют.',
                    )}
                </p>
              </div>
            </article>
          )}
          {step === 1 && (
            <div>
              <div className="atlas-prose">
                <Tag tone="green">{tr('Управляемая модель')}</Tag>
                <h3>{tr('Проследи путь запроса.')}</h3>
                <p>
                  {tr(
                    'Сначала предположи, что произойдёт. Затем выбери порт назначения и отправь запрос. Само приложение всегда слушает порт 5000.',
                  )}
                </p>
              </div>
              <div className="atlas-model-panel">
                <div className="atlas-model-controls">
                  <label htmlFor="model-port">{tr('Порт контейнера в mapping')}</label>
                  <select
                    id="model-port"
                    value={modelPort}
                    onChange={(e) => {
                      setModelPort(Number(e.target.value));
                      setSent(false);
                    }}
                  >
                    <option value={8000}>8080 → 8000</option>
                    <option value={5000}>8080 → 5000</option>
                  </select>
                  <button className="atlas-small-button" onClick={() => setSent(true)}>
                    <Icon name="play" size={16} />
                    {tr('Отправить запрос')}
                  </button>
                </div>
                <AtlasArt compact healthy={result.ok} sent={sent} />
                <div className="atlas-model-legend">
                  <span>
                    {tr('Браузер') + ' '}
                    <strong>:8080</strong>
                  </span>
                  <span>
                    Docker <strong>→ :{modelPort}</strong>
                  </span>
                  <span>
                    {tr('Процесс') + ' '}
                    <strong>:5000</strong>
                  </span>
                </div>
                {sent && (
                  <div className={`atlas-feedback ${result.ok ? 'is-success' : ''}`} role="status">
                    <strong>
                      {result.ok ? tr('200 OK · путь работает') : tr('Соединение не установлено')}
                    </strong>
                    <p>{localizeModelText(locale, result.reason)}</p>
                  </div>
                )}
              </div>
              <div
                className="atlas-node-tabs"
                role="group"
                aria-label={tr('Разобрать участника запроса')}
              >
                {[
                  ['browser', tr('Браузер')],
                  ['docker', 'Docker'],
                  ['app', tr('Приложение')],
                ].map(([id, title]) => (
                  <button key={id} aria-pressed={selected === id} onClick={() => setSelected(id)}>
                    {title}
                  </button>
                ))}
              </div>
              <div className="atlas-prose atlas-node-detail">
                <h4>{nodeDetails[selected][0]}</h4>
                <p>{nodeDetails[selected][1]}</p>
              </div>
            </div>
          )}
          {step === 2 && (
            <article className="atlas-prose">
              <Tag tone="lilac">{tr('Разберём пример')}</Tag>
              <h3>
                {tr('Две записи.')}
                <br />
                {tr('Одна проверяемая гипотеза.')}
              </h3>
              <p>
                {tr(
                  'В учебном журнале процесс сообщает, где он принимает соединение. Конфигурация показывает, куда Docker его направляет.',
                )}
              </p>
              <div className="atlas-code-comparison">
                <div>
                  <span>{tr('НАБЛЮДЕНИЕ / ЖУРНАЛ')}</span>
                  <pre>web | Listening on http://0.0.0.0:5000</pre>
                </div>
                <div>
                  <span>{tr('НАБЛЮДЕНИЕ / COMPOSE')}</span>
                  <pre>{'ports:\n  - "127.0.0.1:8080:8000"'}</pre>
                </div>
              </div>
              <ol className="atlas-numbered">
                <li>
                  <strong>{tr('Сравним порты.')}</strong>
                  <span>
                    {tr(
                      'Процесс ждёт на 5000; соединение направляется на 8000. Данные поддерживают гипотезу о несовпадении.',
                    )}
                  </span>
                </li>
                <li>
                  <strong>{tr('Исправим направление.')}</strong>
                  <span>
                    {tr(
                      'В учебной конфигурации меняем порт назначения на 5000. В настоящем Docker изменение Compose-файла нужно применить пересозданием сервиса.',
                    )}
                  </span>
                </li>
                <li>
                  <strong>{tr('Проверим пользовательский путь.')}</strong>
                  <span>
                    {tr(
                      'Повторим HTTP-запрос с хоста и проверим статус и ожидаемое содержимое ответа.',
                    )}
                  </span>
                </li>
              </ol>
              <div className="atlas-command-card">
                <code>curl -i http://localhost:8080/healthz</code>
                <p>
                  <strong>{tr('Где:')}</strong>
                  {' ' + tr('терминал хоста.') + ' '}
                  <strong>{tr('Условие:')}</strong>
                  {' ' + tr('сервис опубликован на 8080.') + ' '}
                  <strong>{tr('Что делает:')}</strong>
                  {' ' + tr('отправляет запрос;') + ' '}
                  <code>-i</code>
                  {' ' + tr('добавляет заголовки ответа.') + ' '}
                  <strong>{tr('Ожидаем:')}</strong>
                  {' ' +
                    tr(
                      'HTTP 200 и JSON со статусом ok. Это проверка health endpoint, а не всех возможностей приложения.',
                    )}
                </p>
              </div>
              <p className="atlas-caption">
                {tr(
                  'В лаборатории эта команда исполняется только внутри браузерной модели. Она не отправляет запрос в твою реальную Docker-среду.',
                )}
              </p>
              <details>
                <summary>{tr('Откуда взяты технические правила?')}</summary>
                <p>
                  <a
                    href="https://docs.docker.com/engine/network/port-publishing/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {tr('Docker: публикация портов')}
                  </a>
                  <br />
                  <a
                    href="https://docs.docker.com/compose/how-tos/networking/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {tr('Docker Compose: сеть и порты')}
                  </a>
                </p>
              </details>
            </article>
          )}
          {step === 3 && (
            <div className="atlas-prose">
              <Tag tone="sand">{tr('Проверь себя')}</Tag>
              <h3>{tr('Предскажи поведение.')}</h3>
              <p>
                {tr(
                  'Выбери ответ и проверь объяснение. После этого попробуем исправить систему самостоятельно.',
                )}
              </p>
              {questions.map((q, i) => (
                <fieldset className="atlas-quiz" key={q.title}>
                  <legend>
                    <span>0{i + 1}</span>
                    {q.title}
                  </legend>
                  {q.answers.map((answer, n) => (
                    <label key={answer} className={state.quiz[i] === n ? 'is-selected' : ''}>
                      <input
                        type="radio"
                        name={`quiz-${i}`}
                        value={n}
                        checked={state.quiz[i] === n}
                        onChange={() => {
                          setQuizChecked(false);
                          update((s) => ({
                            ...s,
                            quiz: s.quiz.map((v, k) => (k === i ? n : v)),
                            lessonDone: false,
                          }));
                        }}
                      />
                      <span>{answer}</span>
                    </label>
                  ))}
                  {quizChecked && (
                    <div
                      className={`atlas-feedback ${state.quiz[i] === q.correct ? 'is-success' : ''}`}
                    >
                      <strong>
                        {state.quiz[i] === q.correct ? tr('Верно') : tr('Попробуй ещё раз')}
                      </strong>
                      <p>{q.why}</p>
                    </div>
                  )}
                </fieldset>
              ))}
              <Action disabled={state.quiz.some((x) => x < 0)} onClick={checkQuiz} icon="check">
                {tr('Проверить ответы')}
              </Action>
              {state.lessonDone && (
                <div className="atlas-feedback is-success" role="status">
                  <strong>{tr('Основа понятна. Переходим к практике.')}</strong>
                  <p>{tr('Теперь проверь её на системе с ошибкой.')}</p>
                </div>
              )}
            </div>
          )}
          <div className="atlas-lesson-bottom">
            <button
              className="atlas-inline-link"
              onClick={() =>
                step > 0
                  ? update((s) => ({ ...s, lessonStep: s.lessonStep - 1 }))
                  : navigate('today')
              }
            >
              ← {step > 0 ? tr('Назад') : tr('К началу')}
            </button>
            <span>{step + 1} / 4</span>
            <Action
              onClick={() =>
                step < 3 ? update((s) => ({ ...s, lessonStep: s.lessonStep + 1 })) : navigate('lab')
              }
              icon={step < 3 ? 'play' : 'terminal'}
            >
              {step < 3 ? tr('Дальше') : tr('Открыть лабораторию')}
            </Action>
          </div>
        </div>
      </div>
    </>
  );
}
