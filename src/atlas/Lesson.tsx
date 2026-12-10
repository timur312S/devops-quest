import { useState } from 'react';
import { Icon } from '../Icons';
import { AtlasArt } from '../AtlasArt';
import { Action, Tag } from './ui';
import type { Shared } from './ui';
import type { LabConfig } from '../atlas-model';
import { requestResult } from '../atlas-model';
import { lessonSections, questions } from './content';
export function Lesson({ state, update, navigate }: Shared) {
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
      'Браузер выбирает адрес назначения',
      'В http://localhost:8080/healthz число 8080 — порт хоста. Браузер не знает, на каком порту работает процесс внутри контейнера.',
    ],
    docker: [
      'Docker связывает два порта',
      'Запись 127.0.0.1:8080:5000 публикует порт 8080 только на loopback хоста и направляет соединение на порт 5000 контейнера.',
    ],
    app: [
      'Процесс должен принимать соединение',
      'В нашей модели приложение слушает 0.0.0.0:5000 внутри контейнера. Это отличается от публикации порта на интерфейсах хоста.',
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
          <span className="atlas-eyebrow">СНАЧАЛА РАЗБЕРЁМСЯ</span>
          <h2>Почему сайт не открывается?</h2>
          <p>Один запрос. Три участника. Несколько разных состояний.</p>
        </div>
        <Tag>Урок · 10–15 минут</Tag>
      </div>
      <div className="atlas-lesson-layout">
        <nav className="atlas-lesson-nav" aria-label="Части урока">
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
            <strong>После урока</strong>
            <p>Ты объяснишь, почему Running ещё не значит «сайт доступен».</p>
          </div>
        </nav>
        <div className="atlas-lesson-body">
          {step === 0 && (
            <article className="atlas-prose">
              <Tag tone="clay">Главная мысль</Tag>
              <h3>
                Работать и быть доступным —<br />
                разные вещи.
              </h3>
              <p>
                Приложение — это запущенный <strong>процесс</strong>, программа в работе. Чтобы
                принять сетевое соединение, процесс открывает <strong>порт</strong> — номер точки
                входа, например 5000.
              </p>
              <p>
                <strong>Контейнер</strong> изолирует среду этого процесса. В нашей модели у
                контейнера своя сеть, а у твоего компьютера — своя. Поэтому адрес{' '}
                <code>localhost</code> внутри контейнера указывает на сам контейнер. Это{' '}
                <strong>loopback</strong> — локальный сетевой интерфейс внутри данной среды.{' '}
                <strong>Mapping</strong> означает сопоставление портов двух сред.
              </p>
              <div className="atlas-pullquote">
                Браузеру нужен не просто запущенный процесс,
                <br />а непрерывный путь до него.
              </div>
              <h4>Три вопроса, которые помогают начать</h4>
              <ol className="atlas-numbered">
                <li>
                  <strong>Куда обращается клиент?</strong>
                  <span>
                    Браузер отправляет HTTP-запрос — сообщение по протоколу HTTP — на адрес и порт
                    из URL.
                  </span>
                </li>
                <li>
                  <strong>Куда ведёт опубликованный порт?</strong>
                  <span>Docker сопоставляет порт компьютера и порт внутри контейнера.</span>
                </li>
                <li>
                  <strong>Что слушает приложение?</strong>
                  <span>Порт и адрес процесса должны позволять принять это соединение.</span>
                </li>
              </ol>
              <div className="atlas-teaching-note">
                <Icon name="info" />
                <p>
                  <strong>В этом занятии есть упрощение.</strong> Работаем с одним локальным
                  контейнером и HTTP. DNS, TLS, reverse proxy и облачный балансировщик здесь не
                  участвуют.
                </p>
              </div>
            </article>
          )}
          {step === 1 && (
            <div>
              <div className="atlas-prose">
                <Tag tone="green">Управляемая модель</Tag>
                <h3>Проследи путь запроса.</h3>
                <p>
                  Сначала предположи, что произойдёт. Затем выбери порт назначения и отправь запрос.
                  Само приложение всегда слушает порт 5000.
                </p>
              </div>
              <div className="atlas-model-panel">
                <div className="atlas-model-controls">
                  <label htmlFor="model-port">Порт контейнера в mapping</label>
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
                    Отправить запрос
                  </button>
                </div>
                <AtlasArt compact healthy={result.ok} sent={sent} />
                <div className="atlas-model-legend">
                  <span>
                    Браузер <strong>:8080</strong>
                  </span>
                  <span>
                    Docker <strong>→ :{modelPort}</strong>
                  </span>
                  <span>
                    Процесс <strong>:5000</strong>
                  </span>
                </div>
                {sent && (
                  <div className={`atlas-feedback ${result.ok ? 'is-success' : ''}`} role="status">
                    <strong>
                      {result.ok ? '200 OK · путь работает' : 'Соединение не установлено'}
                    </strong>
                    <p>{result.reason}</p>
                  </div>
                )}
              </div>
              <div
                className="atlas-node-tabs"
                role="group"
                aria-label="Разобрать участника запроса"
              >
                {[
                  ['browser', 'Браузер'],
                  ['docker', 'Docker'],
                  ['app', 'Приложение'],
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
              <Tag tone="lilac">Разберём пример</Tag>
              <h3>
                Две записи.
                <br />
                Одна проверяемая гипотеза.
              </h3>
              <p>
                В учебном журнале процесс сообщает, где он принимает соединение. Конфигурация
                показывает, куда Docker его направляет.
              </p>
              <div className="atlas-code-comparison">
                <div>
                  <span>НАБЛЮДЕНИЕ / ЖУРНАЛ</span>
                  <pre>web | Listening on http://0.0.0.0:5000</pre>
                </div>
                <div>
                  <span>НАБЛЮДЕНИЕ / COMPOSE</span>
                  <pre>{'ports:\n  - "127.0.0.1:8080:8000"'}</pre>
                </div>
              </div>
              <ol className="atlas-numbered">
                <li>
                  <strong>Сравним порты.</strong>
                  <span>
                    Процесс ждёт на 5000; соединение направляется на 8000. Данные поддерживают
                    гипотезу о несовпадении.
                  </span>
                </li>
                <li>
                  <strong>Исправим направление.</strong>
                  <span>
                    В учебной конфигурации меняем порт назначения на 5000. В настоящем Docker
                    изменение Compose-файла нужно применить пересозданием сервиса.
                  </span>
                </li>
                <li>
                  <strong>Проверим пользовательский путь.</strong>
                  <span>
                    Повторим HTTP-запрос с хоста и проверим статус и ожидаемое содержимое ответа.
                  </span>
                </li>
              </ol>
              <div className="atlas-command-card">
                <code>curl -i http://localhost:8080/healthz</code>
                <p>
                  <strong>Где:</strong> терминал хоста. <strong>Условие:</strong> сервис опубликован
                  на 8080. <strong>Что делает:</strong> отправляет запрос; <code>-i</code> добавляет
                  заголовки ответа. <strong>Ожидаем:</strong> HTTP 200 и JSON со статусом ok. Это
                  проверка health endpoint, а не всех возможностей приложения.
                </p>
              </div>
              <p className="atlas-caption">
                В лаборатории эта команда исполняется только внутри браузерной модели. Она не
                отправляет запрос в твою реальную Docker-среду.
              </p>
              <details>
                <summary>Откуда взяты технические правила?</summary>
                <p>
                  <a
                    href="https://docs.docker.com/engine/network/port-publishing/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Docker: публикация портов
                  </a>
                  <br />
                  <a
                    href="https://docs.docker.com/compose/how-tos/networking/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Docker Compose: сеть и порты
                  </a>
                </p>
              </details>
            </article>
          )}
          {step === 3 && (
            <div className="atlas-prose">
              <Tag tone="sand">Проверь себя</Tag>
              <h3>Предскажи поведение.</h3>
              <p>
                Выбери ответ и проверь объяснение. После этого попробуем исправить систему
                самостоятельно.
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
                      <strong>{state.quiz[i] === q.correct ? 'Верно' : 'Попробуй ещё раз'}</strong>
                      <p>{q.why}</p>
                    </div>
                  )}
                </fieldset>
              ))}
              <Action disabled={state.quiz.some((x) => x < 0)} onClick={checkQuiz} icon="check">
                Проверить ответы
              </Action>
              {state.lessonDone && (
                <div className="atlas-feedback is-success" role="status">
                  <strong>Основа понятна. Переходим к практике.</strong>
                  <p>Теперь проверь её на системе с ошибкой.</p>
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
              ← {step > 0 ? 'Назад' : 'К началу'}
            </button>
            <span>{step + 1} / 4</span>
            <Action
              onClick={() =>
                step < 3 ? update((s) => ({ ...s, lessonStep: s.lessonStep + 1 })) : navigate('lab')
              }
              icon={step < 3 ? 'play' : 'terminal'}
            >
              {step < 3 ? 'Дальше' : 'Открыть лабораторию'}
            </Action>
          </div>
        </div>
      </div>
    </>
  );
}
