import { useLibraryCopy } from './locales/library-copy';
import { Speak } from './ui';
const units = [
  [
    'Как сказать, что система делает обычно',
    'Present Simple описывает механизм и обычное поведение. Для he/she/it у смыслового глагола появляется -s: the runner builds. Не добавляй is перед обычным смысловым глаголом.',
    'The runner builds the image. The application reads its configuration.',
    'Runner собирает образ. Приложение читает конфигурацию.',
    'Исправь: The runner is build the image.',
    'The runner builds the image. Для процесса прямо сейчас: The runner is building the image.',
  ],
  [
    'Что происходит прямо сейчас',
    'Present Continuous: am/is/are + форма -ing. Подходит для текущего процесса, а не определения технологии.',
    'The application is starting. The controller is creating new Pods.',
    'Приложение запускается. Controller создаёт новые Pods.',
    'Скажи, что CI сейчас выполняет tests.',
    'CI is running the tests.',
  ],
  [
    'Что ты сделал',
    'Past Simple — завершённое действие в прошлом. Используй только свои факты. После did/didn’t нужна начальная форма глагола.',
    'In my training project, I configured the network and tested the request path.',
    'В учебном проекте я настроил сеть и проверил путь запроса.',
    'Исправь: I didn’t configured the service.',
    'I didn’t configure the service.',
  ],
  [
    'Что ты сделал к текущему моменту',
    'Present Perfect: have/has + past participle. Подчёркивает текущий результат; с точным завершённым временем обычно выбирают Past Simple.',
    'I have checked the configured digest. I checked the logs yesterday.',
    'Я уже проверил configured digest. Я проверил логи вчера.',
    'Скажи, что ты уже проверил DNS, но ещё не проверил TLS.',
    'I have checked DNS, but I haven’t checked TLS yet.',
  ],
  [
    'Как предложить решение без выдуманного опыта',
    'I would + начальная форма глагола — гипотетическое действие. I did описывает выполненное действие. Это различие особенно важно на интервью.',
    'I would check the endpoints first. In my training project, I checked the endpoint conditions.',
    'Я сначала проверил бы endpoints. В учебном проекте я проверял endpoint conditions.',
    'Исправь: I would checked the logs.',
    'I would check the logs.',
  ],
  [
    'Что может, должно и обязано происходить',
    'После can/should/must используется начальная форма без to. Can — возможность; should — рекомендация; must — необходимость по условию.',
    'The service can handle retries. The change should be reviewed. The account must match the intended target.',
    'Сервис может обрабатывать повторы. Изменение следует проверить. Аккаунт должен соответствовать целевому.',
    'Исправь: The node can to pull the image.',
    'The node can pull the image.',
  ],
  [
    'Как объяснить причину и следствие',
    'Because вводит причину. Therefore — следствие. However обозначает существенное ограничение. Не оставляй It depends без условий.',
    'The Pod cannot start because the runtime cannot pull the image. Therefore, I would check the pull identity.',
    'Pod не запускается, потому что runtime не может скачать image. Поэтому я проверил бы pull identity.',
    'Продолжи: It depends…',
    'It depends on the recovery target, the failure mode, and the budget.',
  ],
  [
    'Условия и безопасные действия',
    'Для реального условия: if + Present Simple, затем will/can или описание действия. Для гипотетического рассуждения используй подходящую форму, не смешивая её с заявлением о выполненной работе.',
    'If the rollout increases errors, I will evaluate a safe rollback. I would roll back only if the data remained compatible.',
    'Если rollout увеличит ошибки, я оценю безопасный rollback. Я вернул бы версию, только если данные оставались бы совместимыми.',
    'Скажи условие: Если DNS правильный, я проверю соединение.',
    'If DNS is correct, I will check the connection.',
  ],
  [
    'Как описать выполненное системой действие',
    'Passive voice: be + past participle. Нужен, когда важен объект действия. При диагностике всё равно уточняй исполнителя.',
    'The image was built by CI. It has not been selected by the environment configuration yet.',
    'Образ был собран CI. Конфигурация среды его ещё не выбрала.',
    'Исправь: The image was build.',
    'The image was built. Назови, кто именно его собрал и чем это подтверждено.',
  ],
  [
    'Артикли без длинной теории',
    'A/an вводят один исчисляемый объект, the указывает на понятный из контекста объект. Не ставь a перед неисчисляемым information.',
    'I would add a check. The check would verify the account. We need more information.',
    'Я добавил бы проверку. Эта проверка проверяла бы аккаунт. Нам нужно больше информации.',
    'Исправь: I need an information about the error.',
    'I need information about the error. Или: I need a piece of information.',
  ],
  [
    'Предлоги для систем и действий',
    'In — внутри среды/папки; on — на платформе/хосте в нужном контексте; by — исполнитель; with — инструмент. Устойчивые сочетания лучше учить вместе с примером.',
    'Run it in the project directory. The app runs on an EC2 instance. The image was built by CI. I checked it with curl.',
    'Запусти в папке проекта. Приложение работает на EC2 instance. Образ собран CI. Я проверил это с помощью curl.',
    'Составь предложение с in, on, by и with о своём проекте.',
    'Проверь, что in описывает среду, on — хост/платформу, by — исполнителя, with — инструмент.',
  ],
  [
    'Как говорить короче и естественнее',
    'Один ответ можно построить из трёх простых предложений: вывод, причина, проверка. Не усложняй грамматику ценой смысла.',
    'The image is published, but the app is still using the old version. The config selects the old digest. I would verify the config revision and the running image ID.',
    'Образ опубликован, но приложение использует старую версию. Config выбирает старый digest. Я проверил бы config revision и running image ID.',
    'Объясни свой учебный проект за три предложения без списка из десяти инструментов.',
    'Назови назначение, одно своё действие и способ проверки результата. Используй реальный опыт или явно обозначь учебный пример.',
  ],
];
export function Grammar() {
  const { tr, locale } = useLibraryCopy();

  return (
    <div className="grammar-list">
      <div className="prose">
        <h2>{tr('12 опор для понятного ответа')}</h2>
        <p>
          {tr(
            ' Это грамматика для практики интервью. Читай пример, произноси свой вариант, затем открывай ориентир. Совершенный акцент не требуется для точного технического объяснения. ',
          )}
        </p>
      </div>
      {units.map(([title, explain, en, ru, task, answer]) => (
        <article className="panel" key={tr(title)}>
          <h3>{tr(title)}</h3>
          <p>{tr(explain)}</p>
          <Speak text={en} />
          <p className="english-answer" lang="en">
            {en}
          </p>
          <p className="translation" lang="ru">
            {ru}
          </p>
          <p>
            <strong>{tr('Попробуй.')}</strong> {tr(task)}
          </p>
          <details>
            <summary>{tr('Ориентир')}</summary>
            <p>{tr(answer)}</p>
          </details>
        </article>
      ))}
    </div>
  );
}
