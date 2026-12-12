import { useState } from 'react';
import photographs from './photographs.json';
export function LessonPhoto({ day }: { day: number }) {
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
        <span className="compass-label">ФОТО {day}.1 / РЕАЛЬНАЯ СИСТЕМА</span>
        <h3>{photo.title}</h3>
        <p>{photo.shown}</p>
        <p>
          <strong>Границы наблюдения.</strong> {photo.boundary}
        </p>
        <div className="week-switch">
          <button aria-pressed={color} onClick={() => setColor((v) => !v)}>
            {color ? 'Чёрно-белый вид' : 'Показать исходные цвета'}
          </button>
          <a href={photo.source} target="_blank" rel="noreferrer">
            {photo.author}
          </a>
        </div>
        <small>
          <a href={photo.license}>CC0 1.0</a> · Оригинальный файл; монохромный вид применяется
          только при отображении.
        </small>
      </figcaption>
    </figure>
  );
}
