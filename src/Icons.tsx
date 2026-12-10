import type { CSSProperties } from 'react';
const paths: Record<string, string> = {
  home: 'M4 10 12 3l8 7v10H4V10Zm5 10v-7h6v7',
  route: 'M5 5h8a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h10M5 2v6M19 18v6',
  code: 'm8 7-5 5 5 5m8-10 5 5-5 5m-3-14-2 18',
  chat: 'M4 4h16v12H9l-5 4V4Z',
  chart: 'M5 20v-7m7 7V8m7 12V3',
  language: 'M3 5h12M9 2v3m-4 4c1 5 4 7 8 8m0-12c-1 6-4 10-10 13m12 3 4-11 4 11m-6-4h5',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M18 6 6 18',
  repeat: 'M20 7h-6l3-3a8 8 0 0 0-13 5m0 8h6l-3 3a8 8 0 0 0 13-5',
  clock: 'M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  flame: 'M13 2c2 6-5 7-2 11 2-1 4-2 5-5 6 8 2 14-4 14C4 22 1 13 8 7c0 4 2 5 2 5 0-4 2-6 3-10Z',
  book: 'M12 5c-3-3-7-3-10-2v16c4-1 7 0 10 2m0-16c3-3 7-3 10-2v16c-4-1-7 0-10 2V5Z',
  search: 'M21 21l-6-6m2-6A8 8 0 1 1 1 9a8 8 0 0 1 16 0Z',
  mic: 'M8 5a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0V5Zm-4 6a8 8 0 0 0 16 0m-8 8v4m-4 0h8',
  sound: 'M3 9h4l5-5v16l-5-5H3V9Zm13-3a8 8 0 0 1 0 12m-1-8a3 3 0 0 1 0 4',
  bookmark: 'M6 3h12v19l-6-5-6 5V3Z',
  target: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-6 0h.01',
  settings: 'M4 7h16M4 17h16M9 4v6m7 4v6',
  download: 'M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4',
  upload: 'M12 17V5m-4 4 4-4 4 4M4 17v4h16v-4',
  info: 'M12 11v6m0-10h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  terminal: 'm5 7 5 5-5 5m8 0h6M2 3h20v18H2V3Z',
  network: 'M9 2h6v6H9V2Zm-7 14h6v6H2v-6Zm14 0h6v6h-6v-6Zm-4-8v4M5 16v-4h14v4',
  cloud: 'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13-1 5.5 5.5 0 0 1 0 11H6Z',
  box: 'm3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5m-9 5v10M8 4l9 5',
  shield: 'm12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Zm-4 9 3 3 5-5',
  git: 'M8 3a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-3 3v12m3 3a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-3 3c0 7-12 2-12 7',
  spark: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z',
  copy: 'M8 8h13v13H8V8Zm8-3V2H2v14h3',
  stop: 'M5 5h14v14H5V5Z',
  play: 'm7 3 14 9-14 9V3Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
};
export function Icon({
  name,
  size = 22,
  style,
}: {
  name: string;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      <path d={paths[name] ?? paths.book} />
    </svg>
  );
}
