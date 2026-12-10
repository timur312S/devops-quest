import { useState } from 'react';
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
  const journey = [
    ['01', 'Понять', 'Как запрос находит приложение', 'lesson', 'book'],
    ['02', 'Исследовать', 'Измени условие. Увидь причину.', 'lesson', 'network'],
    ['03', 'Исправить', 'Два кейса с проверкой результата', 'lab', 'terminal'],
    ['04', 'Объяснить', 'Твой ответ на английском', 'interview', 'mic'],
  ];
  return (
    <>
      <div className="atlas-welcome">
        <span className="atlas-eyebrow">МАЛЕНЬКИЕ ОТКРЫТИЯ. БОЛЬШОЕ ПОНИМАНИЕ.</span>
        <span className="atlas-edition">НОВАЯ РЕДАКЦИЯ / 01</span>
      </div>
      <section className="week-launch">
        <div>
          <span className="atlas-eyebrow">НАЧНИ С ОСНОВ · 90 УЧЕБНЫХ ЗАНЯТИЙ</span>
          <h3>Твой маршрут от основ к DevOps</h3>
          <p>
            Linux, AWS, Terraform, Docker, Kubernetes, delivery и интервью. Объяснение → практика →
            проверка → английский.
          </p>
        </div>
        <Action onClick={onOpenWeek}>Открыть курс</Action>
      </section>
      <section className="atlas-hero">
        <div className="atlas-hero-copy">
          <div className="atlas-hero-kicker">
            <span className="atlas-live-dot" />
            Твой следующий шаг
          </div>
          <h2>
            Понимай,
            <br />
            как всё <em>связано.</em>
          </h2>
          <p>
            Контейнер работает, а сайт не открывается.
            <br />
            Разберись в причине — от первого запроса
            <br className="atlas-desktop-break" /> до проверенного решения.
          </p>
          <div className="atlas-hero-actions">
            <Action onClick={() => navigate('lesson')}>
              {state.lessonDone
                ? 'Вернуться к занятию'
                : state.lessonStep
                  ? 'Продолжить занятие'
                  : 'Начать занятие'}
            </Action>
            <button className="atlas-inline-link" onClick={() => navigate('lesson', 1)}>
              Сначала исследовать <span>↗</span>
            </button>
          </div>
          <div className="atlas-hero-facts">
            <span>
              <Icon name="clock" size={16} />
              35–50 минут
            </span>
            <span>Четыре короткие части</span>
          </div>
        </div>
        <div className="atlas-hero-visual">
          <div className="atlas-visual-label">
            <span>THE CONNECTED SYSTEM</span>
            <span className="atlas-visual-index">FIG. 01</span>
          </div>
          <AtlasArt sent={sent} />
          <div className="atlas-visual-bottom">
            <span>
              {sent ? 'Запрос остановился. Найдём почему?' : 'Каждая связь имеет значение.'}
            </span>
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
          <h3>Почему приложение не открывается?</h3>
          <p>Порты хоста и контейнера, адрес процесса и доказательства исправления.</p>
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
