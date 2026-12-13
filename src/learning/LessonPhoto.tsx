import { useLearningText } from './screen-locale';
import { useState } from 'react';
import { getPhotographs } from './content-locale';
import { useLocale } from '../i18n';
export function LessonPhoto({ day }: { day: number }) {
  const tr = useLearningText();
  const { locale } = useLocale();
  const photographs = getPhotographs(locale);
  const [color, setColor] = useState(false);
  const photo = photographs.find((p) => p.day === day);
  if (!photo) return null;
  return (
    <figure className="lesson-photo">
      <img
        src={`/photography/${photo.file}`}
        alt={photo.alt}
        loading="lazy"
        width={1280}
        height={day === 1 ? 851 : 960}
        style={{ filter: color ? 'none' : 'grayscale(1)' }}
      />
      <figcaption>
        <span className="compass-label">
          {tr('ФОТО') + ' '}
          {day}
          {tr('.1 / РЕАЛЬНАЯ СИСТЕМА')}
        </span>
        <h3>{photo.title}</h3>
        <p>{photo.shown}</p>
        <p>
          <strong>{tr('Границы наблюдения.')}</strong> {photo.boundary}
        </p>
        <div className="week-switch">
          <button aria-pressed={color} onClick={() => setColor((v) => !v)}>
            {color ? tr('Чёрно-белый вид') : tr('Показать исходные цвета')}
          </button>
          <a href={photo.source} target="_blank" rel="noreferrer">
            {photo.author}
          </a>
        </div>
        <small>
          <a href={photo.license}>CC0 1.0</a>
          {' ' + tr('· Оригинальный файл; монохромный вид применяется только при отображении.')}
        </small>
      </figcaption>
    </figure>
  );
}
