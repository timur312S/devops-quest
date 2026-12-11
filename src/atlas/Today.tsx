import { useState } from 'react';
import lessons from '../curriculum/lesson-index.json';
import { readCourseResume, courseStepLabels } from '../week/resume';
import { Icon } from '../Icons';
import { AtlasArt } from '../AtlasArt';
import { Action } from './ui';
import type { Shared } from './ui';
import type { AtlasState, AtlasView } from '../atlas-model';
export function Today({
  state,
  finished,
  navigate,
  onOpenWeek,
}: {
  state: AtlasState;
  finished: number;
  navigate: Shared['navigate'];
  onOpenWeek: () => void;
}) {
  const [sent, setSent] = useState(false);
  const [resume] = useState(() =>
    readCourseResume({ getItem: (key) => localStorage.getItem(key) }),
  );
  const currentLesson = resume.kind === 'saved' ? lessons[resume.day - 1] : lessons[0];
  const journey = [
    ['01', 'Понять', 'Как запрос находит приложение', 'lesson', 'book'],
    ['02', 'Исследовать', 'Измени условие. Увидь причину.', 'lesson', 'network'],
    ['03', 'Исправить', 'Два кейса с проверкой результата', 'lab', 'terminal'],
    ['04', 'Объяснить', 'Твой ответ на английском', 'interview', 'mic'],
  ];
  return (
    <>
      <section className="quest-resume" aria-labelledby="quest-resume-title">
        <div>
          <span className="editorial-kicker">
            {resume.kind === 'saved' ? 'ПРОДОЛЖИТЬ ОБУЧЕНИЕ' : 'ТВОЙ СЛЕДУЮЩИЙ ШАГ'}
          </span>
          <h2 id="quest-resume-title">
            {resume.kind === 'saved'
              ? `Занятие ${resume.day}. ${currentLesson.title}`
              : 'Начни с основ: как работает приложение'}
          </h2>
          <p>
            {resume.kind === 'saved'
              ? `Место остановки: ${courseStepLabels[resume.section]}. Курс откроется на этом этапе.`
              : resume.kind === 'new'
                ? 'Занятие 1 из 90 · объяснение, практика и проверка. Проходи в своём темпе.'
                : 'Не удалось прочитать место остановки. Открой курс, чтобы проверить сохранение или восстановить JSON.'}
          </p>
        </div>
        <Action onClick={onOpenWeek}>
          {resume.kind === 'saved'
            ? 'Продолжить курс'
            : resume.kind === 'new'
              ? 'Начать курс'
              : 'Открыть курс'}
        </Action>
      </section>
      <header className="editorial-section-heading">
        <h2>THE ENGINEERING EDIT</h2>
        <span>УЧИСЬ. ПРОБУЙ. ОБЪЯСНЯЙ.</span>
      </header>
      <section className="editorial-news-grid" aria-label="Главные материалы">
        <aside className="editorial-start">
          <h3 className="editorial-column-title">С ЧЕГО НАЧАТЬ</h3>
          <img
            src="/photography/vertical-rhythm.webp"
            alt="Ритм вертикальных рёбер бетонного здания"
            width="1400"
            height="933"
            loading="lazy"
          />
          <span className="editorial-kicker">ПОЛНЫЙ КУРС / 90 ЗАНЯТИЙ</span>
          <h3>
            От Linux
            <br />
            до облачных систем.
          </h3>
          <p>Основы, практика, проверка и английский. Один связный маршрут в своём темпе.</p>
          <button className="editorial-text-link" onClick={onOpenWeek}>
            Перейти к курсу ↗
          </button>
          <a
            className="editorial-credit"
            href="https://unsplash.com/photos/K9CBDPTqSvg"
            target="_blank"
            rel="noreferrer"
          >
            Фото: Jonathan Lim / Unsplash
          </a>
        </aside>
        <article className="editorial-main-story">
          <figure>
            <img
              src="/photography/concrete-study.webp"
              alt="Геометрия бетонных плоскостей здания"
              width="1400"
              height="2100"
              fetchPriority="high"
            />
            <figcaption>
              <span>АРХИТЕКТУРА ПОНИМАНИЯ</span>
              <a href="https://unsplash.com/photos/Z3MsCdxNJg4" target="_blank" rel="noreferrer">
                Marc Cordeau / Unsplash ↗
              </a>
            </figcaption>
          </figure>
          <span className="editorial-kicker">DEVOPS · CLOUD · TECHNICAL ENGLISH</span>
          <h2>
            Понимать системы.
            <br />
            Уметь объяснять.
          </h2>
          <p>
            Что происходит между коммитом и работающим приложением? Разбирай связи, проверяй
            гипотезы и готовь свои ответы для интервью.
          </p>
          <Action onClick={onOpenWeek}>Открыть курс</Action>
        </article>
        <aside className="editorial-latest">
          <h3 className="editorial-column-title">ПРАКТИКУМ</h3>
          <button onClick={() => navigate('lesson')}>
            <span>01 / РАЗОБРАТЬСЯ</span>
            <strong>Контейнер работает. Сайт — нет. Почему?</strong>
            <small>
              {state.lessonStep || state.lessonDone ? 'Продолжить занятие' : 'Начать занятие'} ·
              35–50 минут ↗
            </small>
          </button>
          <button onClick={() => navigate('lab')}>
            <span>02 / ПОПРОБОВАТЬ</span>
            <strong>Найди ошибку в пути запроса.</strong>
            <small>Два кейса с проверкой результата ↗</small>
          </button>
          <button onClick={() => navigate('interview')}>
            <span>03 / ОБЪЯСНИТЬ</span>
            <strong>Скажи это на английском.</strong>
            <small>Вопрос, свой ответ, уточнения ↗</small>
          </button>
          <div className="editorial-side-note">
            <span>МЕТОД</span>
            <p>
              Сначала твоя попытка.
              <br />
              Затем — разбор причин.
            </p>
          </div>
        </aside>
      </section>
      <section className="editorial-feature">
        <div className="editorial-feature-copy">
          <span className="editorial-kicker">01 / ИНТЕРАКТИВНЫЙ ПРАКТИКУМ</span>
          <h3>
            Контейнер работает.
            <br />
            <em>Почему сайт не открывается?</em>
          </h3>
          <p>
            Пройди путь от первого запроса до проверенного решения: адрес процесса, порты хоста и
            контейнера, признаки ошибки.
          </p>
          <Action onClick={() => navigate('lesson')}>
            {state.lessonDone
              ? 'Вернуться к занятию'
              : state.lessonStep
                ? 'Продолжить занятие'
                : 'Начать занятие'}
          </Action>
          <p className="editorial-feature-time">
            <Icon name="clock" size={16} /> 35–50 минут · четыре части
          </p>
        </div>
        <div className="atlas-hero-visual">
          <div className="atlas-visual-label">
            <span>THE CONNECTED SYSTEM</span>
            <span>FIG. 01</span>
          </div>
          <AtlasArt sent={sent} />
          <div className="atlas-visual-bottom">
            <span>{sent ? 'Запрос остановился. Найдём почему?' : 'Исследуй путь запроса.'}</span>
            <button onClick={() => setSent((x) => !x)} aria-label="Отправить запрос на иллюстрации">
              <Icon name={sent ? 'repeat' : 'play'} size={17} />
              {sent ? 'Повторить' : 'Отправить запрос'}
            </button>
          </div>
        </div>
      </section>
      <section className="atlas-current-lesson">
        <div className="atlas-lesson-number">
          01<span>ПРАКТИКУМ</span>
        </div>
        <div className="atlas-current-copy">
          <div className="atlas-subtle-label">ОТ ПЕРВОЙ ГИПОТЕЗЫ ДО ПРОВЕРЕННОГО РЕШЕНИЯ</div>
          <h3>Прогресс практикума</h3>
          <p>Урок, два кейса и попытка интервью. Результат сохраняется в этом браузере.</p>
        </div>
        <div className="atlas-current-progress">
          <div className="atlas-progress-dashes" aria-label={`${finished} из 4 частей завершены`}>
            {[
              state.lessonDone,
              state.labs.guided.verified,
              state.labs.transfer.verified,
              state.interview.complete || !!state.interview.history?.length,
            ].map((done, i) => (
              <span key={i} className={done ? 'is-done' : ''} />
            ))}
          </div>
          <span>{finished} из 4 частей</span>
          <small>
            Интервью отмечает попытку,
            <br />а не оценку готовности
          </small>
        </div>
      </section>
      <section className="atlas-journey-section">
        <div className="atlas-section-header">
          <h3>Знание становится навыком</h3>
          <span>ТВОЙ МАРШРУТ В ЭТОМ ЗАНЯТИИ</span>
        </div>
        <div className="atlas-journey">
          {journey.map(([n, title, caption, view, icon], i) => (
            <button
              key={n}
              onClick={() => navigate(view as AtlasView, view === 'lesson' ? i : undefined)}
            >
              <div className="atlas-journey-top">
                <span>{n}</span>
                <Icon name={icon} size={23} />
              </div>
              <h4>
                {title}
                <span>↗</span>
              </h4>
              <p>{caption}</p>
            </button>
          ))}
        </div>
      </section>
      <div className="atlas-bottom-note">
        <Icon name="info" size={18} />
        <p>Сначала попробуй сам. Подсказка будет рядом, когда понадобится.</p>
        <span>Один понятный шаг за раз.</span>
      </div>
    </>
  );
}
