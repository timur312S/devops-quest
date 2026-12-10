import type { AtlasState } from '../atlas-model';
export const lessonSections = ['Понять идею', 'Исследовать', 'Разобрать пример', 'Проверить себя'];
export const commands = [
  'docker compose ps',
  'docker compose logs web',
  'cat compose.yaml',
  'ss -lnt',
  'curl -i http://localhost:8080/healthz',
];
export const questions = [
  {
    title: 'В конфигурации указано 8080:8000. На какой порт контейнера Docker направит запрос?',
    answers: ['На 8080', 'На 8000', 'Всегда на 5000'],
    correct: 1,
    why: 'Слева указан порт хоста, справа — порт назначения внутри контейнера. Запись не заставляет приложение слушать этот порт.',
  },
  {
    title: 'Контейнер имеет статус Running. Что мы уже знаем?',
    answers: [
      'Сайт точно доступен пользователю',
      'DNS настроен правильно',
      'Контейнер запущен; доступность ещё нужно проверить',
    ],
    correct: 2,
    why: 'Состояние контейнера, готовность приложения и успешный пользовательский запрос — разные наблюдения.',
  },
];
export const wordCards = [
  ['listen', 'слушать порт', 'The app listens on port 5000.'],
  ['forward', 'перенаправлять', 'Docker forwards the request to the container.'],
  ['verify', 'проверить результат', 'I would verify the fix with an HTTP request.'],
  ['reachable', 'доступный по сети', 'Running does not always mean reachable.'],
];
export const interviewStart = [
  'The container is running, but the application is not reachable. How would you investigate?',
  'Контейнер запущен, но приложение недоступно. Как ты будешь разбираться?',
];
export const followups: Record<AtlasState['interview']['approach'], string[]> = {
  ports: [
    'The logs show port 5000, but the mapping is 8080:8000. What would you change, and why?',
    'В журнале указан порт 5000, но mapping — 8080:8000. Что изменишь и почему?',
  ],
  restart: [
    'A restart did not help. What evidence would you collect before making another change?',
    'Перезапуск не помог. Какие данные соберёшь перед следующим изменением?',
  ],
  network: [
    'We are using localhost directly. How would you trace the request from the host to the process?',
    'Мы обращаемся напрямую к localhost. Как проследишь запрос от хоста до процесса?',
  ],
};
export const interviewEnd = [
  'How would you verify the fix and explain it to an application developer?',
  'Как ты проверишь исправление и объяснишь его разработчику приложения?',
];
export const commonAnswerExamples = [
  'I would first confirm the URL and reproduce the problem. Then I would compare the published port with the port in the application logs. A running container does not prove that the application is reachable.',
  'In this training case, I would forward host port 8080 to container port 5000. I would also check the address the process listens on. I would change one setting and test again.',
  'I would send the same HTTP request again and check both the status code and the response body. I would tell the developer what was wrong, what I changed, and what the test confirmed.',
];
