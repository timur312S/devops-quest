import { useLearningText } from '../learning/screen-locale';
import { useState } from 'react';
import lessonsRU from '../curriculum/lesson-index.json';
import lessonsEN from '../curriculum/lesson-index.en.json';
import { useLocale } from '../i18n';
import blueprint from '../../docs/curriculum/90-day-blueprint.json';
import { readCourseResume, courseStepLabels } from '../week/resume';
import type { CourseEntry } from '../week/entry';
import { Action } from './ui';
import { Icon } from '../Icons';
import type { Shared } from './ui';
import type { AtlasState } from '../atlas-model';

const stages = [
  ['read', 'Понять', 'Объяснение и схема'],
  ['practice', 'Попробовать', 'Задание своими руками'],
  ['check', 'Проверить', 'Вопросы с разбором'],
  ['english', 'Объяснить', 'Твой ответ на английском'],
  ['review', 'Повторить', 'Закрепление материала'],
] as const;
export function Today({
  state,
  finished,
  navigate,
  onOpenWeek,
  onOpenPlan,
}: {
  state: AtlasState;
  finished: number;
  navigate: Shared['navigate'];
  onOpenWeek: (entry?: CourseEntry) => void;
  onOpenPlan: () => void;
}) {
  const tr = useLearningText();
  const { locale } = useLocale();
  const lessons = locale === 'en' ? lessonsEN : lessonsRU;
  const [resume] = useState(() =>
    readCourseResume({ getItem: (key) => localStorage.getItem(key) }),
  );
  const day = resume.kind === 'saved' ? resume.day : 1;
  const section = resume.kind === 'saved' ? resume.section : 'read';
  const lesson = lessons[day - 1];
  const phase = blueprint.phases.find((p) => day >= p.startDay && day <= p.endDay)!;
  const nearby = lessons.slice(Math.max(0, day - 2), Math.min(90, day + 2));
  return (
    <div className="learning-home">
      <header className="learning-heading">
        <div>
          <span className="learning-overline">DEVOPS / CLOUD ENGINEERING</span>
          <h2>
            {tr('Знания, которые')}
            <br />
            {tr('становятся') + ' '}
            <span>{tr('навыком.')}</span>
          </h2>
        </div>
        <p>
          {tr('Понимай систему.')}
          <br />
          {tr('Проверяй решения.')}
          <br />
          {tr('Объясняй своими словами.')}
        </p>
      </header>
      <section className="learning-focus" aria-labelledby="current-lesson-title">
        <div className="learning-current">
          <div className="learning-current-top">
            <span>
              {resume.kind === 'saved' ? tr('ПРОДОЛЖИМ С МЕСТА ОСТАНОВКИ') : tr('НАЧНИ ЗДЕСЬ')}
            </span>
            <span>
              {tr('УРОК') + ' '}
              {String(day).padStart(2, '0')} / 90
            </span>
          </div>
          <span className="learning-phase">{tr(phase.title)}</span>
          <h3 id="current-lesson-title">{lesson.title}</h3>
          <p>
            {resume.kind === 'saved'
              ? tr(
                  'Сохранённый этап: «{0}». Продолжай в своём темпе.',
                  tr(courseStepLabels[section]),
                )
              : tr(
                  'Первый шаг — разобраться, чем файл приложения отличается от запущенного процесса.',
                )}
          </p>
          {resume.kind === 'unavailable' && (
            <p role="status" className="learning-warning">
              {tr(
                'Не удалось прочитать сохранение. Открой курс, чтобы проверить данные или восстановить JSON.',
              )}
            </p>
          )}
          <Action onClick={() => onOpenWeek()}>
            {resume.kind === 'saved'
              ? tr('Продолжить урок')
              : resume.kind === 'new'
                ? tr('Начать первый урок')
                : tr('Открыть курс')}
          </Action>
          <div className="learning-time">
            <Icon name="clock" size={16} />
            <span>{tr('Можно учиться частями. Сложной практике потребуется больше времени.')}</span>
          </div>
        </div>
        <figure className="learning-photo">
          <img
            src="/photography/concrete-study.webp"
            width="1400"
            height="2100"
            alt={tr('Пересекающиеся бетонные конструкции: архитектура как система связей')}
            fetchPriority="high"
          />
          <figcaption>
            <span>ENGINEERING IS A WAY OF THINKING.</span>
            <a href="https://unsplash.com/photos/Z3MsCdxNJg4" target="_blank" rel="noreferrer">
              Marc Cordeau / Unsplash ↗
            </a>
          </figcaption>
        </figure>
      </section>
      <section className="learning-stages" aria-label={tr('Этапы текущего занятия')}>
        {stages.map(([id, title, description], i) => (
          <button
            key={id}
            className={section === id ? 'is-current' : ''}
            onClick={() => onOpenWeek({ day, section: id })}
          >
            <span className="learning-stage-number">0{i + 1}</span>
            <span>
              <strong>{tr(title)}</strong>
              <small>{tr(description)}</small>
            </span>
            <span aria-hidden="true">↗</span>
          </button>
        ))}
      </section>
      <div className="learning-lower">
        <section className="learning-route" aria-labelledby="learning-route-title">
          <header>
            <div>
              <span className="learning-overline">{tr('ТВОЙ МАРШРУТ')}</span>
              <h3 id="learning-route-title">{tr('Один урок за другим.')}</h3>
            </div>
            <button onClick={onOpenPlan}>
              {tr('Все разделы') + ' '}
              <span aria-hidden="true">↗</span>
            </button>
          </header>
          <ol>
            {nearby.map((l) => (
              <li key={l.day}>
                <button
                  aria-current={l.day === day ? 'step' : undefined}
                  onClick={() => onOpenWeek({ day: l.day })}
                >
                  <span className="learning-route-number">{String(l.day).padStart(2, '0')}</span>
                  <span>
                    <small>
                      {l.day === day ? tr('ТЕКУЩЕЕ ЗАНЯТИЕ') : tr('ЗАНЯТИЕ {0}', l.day)}
                    </small>
                    <strong>{l.title}</strong>
                  </span>
                  <span aria-hidden="true">↗</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="learning-caption">
            {tr(
              'Это последовательность тем. Номер занятия не означает, что предыдущие уже пройдены.',
            )}
          </p>
        </section>
        <aside className="learning-practice">
          <span className="learning-overline">{tr('ХОЧЕШЬ СРАЗУ ПОПРОБОВАТЬ?')}</span>
          <div className="learning-practice-symbol" aria-hidden="true">
            &gt;_
          </div>
          <h3>
            {tr('Сайт не открывается.')}
            <br />
            {tr('Найди причину.')}
          </h3>
          <p>
            {tr(
              'Сетевой практикум: объяснение, два кейса и ответ на интервью. Учебная модель в браузере.',
            )}
          </p>
          <button className="learning-text-button" onClick={() => navigate('lab')}>
            {state.labs.guided.verified ? tr('Вернуться к практике') : tr('Открыть практикум')} ↗
          </button>
          <button className="learning-text-button" onClick={() => navigate('lesson')}>
            {tr('Сначала разобрать пример ↗')}
          </button>
          <small>
            {tr('Завершено частей:') + ' '}
            {finished}
            {' ' + tr('из 4. Попытка интервью не является оценкой готовности.')}
          </small>
        </aside>
      </div>
      <footer className="learning-home-note">
        <Icon name="info" size={17} />
        <p>
          {tr(
            'Результаты хранятся в этом браузере. Нажми «Все данные» вверху страницы, чтобы скачать общую резервную копию курса, практикума, библиотеки и повторений.',
          )}
        </p>
      </footer>
    </div>
  );
}
