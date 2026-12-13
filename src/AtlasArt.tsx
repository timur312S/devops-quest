import { useLearningText } from './learning/screen-locale';
import { useId } from 'react';

export function AtlasArt({
  healthy = false,
  sent = false,
  compact = false,
}: {
  healthy?: boolean;
  sent?: boolean;
  compact?: boolean;
}) {
  const tr = useLearningText();
  const id = useId().replace(/:/g, '');
  const signal = healthy ? '#277d70' : '#be5c43';
  return (
    <svg
      className={`atlas-art ${sent ? 'is-sent' : ''} ${compact ? 'is-compact' : ''}`}
      viewBox="0 0 760 490"
      role="img"
      aria-labelledby={`${id}-title ${id}-desc`}
    >
      <title id={`${id}-title`}>
        {tr('Путь запроса: браузер, опубликованный порт Docker и приложение')}
      </title>
      <desc id={`${id}-desc`}>
        {tr(
          'Условная векторная модель. Браузер обращается к порту хоста 8080. Docker передаёт запрос на порт контейнера. Приложение слушает порт 5000.',
        )}{' '}
        {healthy ? tr('Настройки согласованы.') : tr('В пути есть несогласованная настройка.')}
        {' ' + tr('Это схема связей, а не физическая схема пакетов.')}
      </desc>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#e0f1e8" />
          <stop offset="1" stopColor="#80bbae" />
        </linearGradient>
        <linearGradient id={`${id}-peach`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#f8e4d5" />
          <stop offset="1" stopColor="#e6ac8c" />
        </linearGradient>
        <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#e9e5d7" stopOpacity=".65" />
          <stop offset="1" stopColor="#e9e5d7" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${id}-grid`} width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#aaaba1" opacity=".45" />
        </pattern>
        <marker
          id={`${id}-arrow`}
          markerWidth="7"
          markerHeight="7"
          refX="6"
          refY="3.5"
          orient="auto"
        >
          <path d="M0 0 7 3.5 0 7" fill="none" stroke={signal} strokeWidth="1.3" />
        </marker>
      </defs>
      <rect x="50" y="28" width="660" height="390" fill={`url(#${id}-grid)`} />
      <g className="atlas-contours" fill="none" stroke="#cfcdbf" strokeWidth="1">
        <path d="M65 355C-10 190 190 55 363 84S641-3 704 159 568 412 418 388 137 516 65 355Z" />
        <path d="M87 347C20 207 196 83 366 105S617 29 680 167 562 392 418 371 153 483 87 347Z" />
        <path d="M109 339C52 224 203 112 369 126S593 61 656 175 557 372 419 354 169 450 109 339Z" />
        <path d="M131 331C84 241 210 141 372 147S569 93 632 183 552 352 420 337 185 417 131 331Z" />
      </g>
      <path d="M54 325 415 116 719 291 359 462Z" fill={`url(#${id}-floor)`} />
      <g stroke="#d8d6c9" strokeWidth="1" fill="none">
        <path d="m111 359 360-208m-303 241 360-208m-303 241 360-208M111 293l304 176m-247-209 304 176m-247-209 304 176m-247-209 304 176" />
      </g>
      <g className="atlas-browser-object">
        <path d="m91 200 153-88 70 40-154 89Z" fill="#f3ded0" stroke="#c08c76" />
        <path d="m91 200 69 41v113l-69-40Z" fill="#cb9078" stroke="#a16a57" />
        <path d="m160 241 154-89v112l-154 90Z" fill={`url(#${id}-peach)`} stroke="#b38169" />
        <path d="m175 249 123-71v72l-123 71Z" fill="#fff7ef" stroke="#c28b72" />
        <path d="m175 265 123-71" stroke="#d2a18b" />
        <circle cx="185" cy="252" r="2.5" fill="#b8755f" />
        <circle cx="194" cy="247" r="2.5" fill="#b8755f" />
        <path
          d="m192 285 16-10m-16 22 54-31m-54 42 75-43"
          stroke="#ba806b"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="m201 331 30-17v35l-30 17Z" fill="#c58c74" />
        <path d="m181 378 66-38 40 23-66 38Z" fill="#e5c3ac" stroke="#b98d73" />
      </g>
      <g className="atlas-gateway-object">
        <path d="m332 302 77-44 83 48-77 44Z" fill="#e1d9b8" stroke="#aa9f78" />
        <path d="m332 302 83 48v42l-83-48Z" fill="#b7ac83" stroke="#978c69" />
        <path d="m415 350 77-44v42l-77 44Z" fill="#d0c69f" stroke="#978c69" />
        <path d="m350 291 59-34 63 36-59 35Z" fill="#f3eedb" stroke="#b0a27c" />
        <circle cx="412" cy="290" r="19" fill="#fdfaf0" stroke="#c4b78e" />
        <path d="m402 290 6 5 13-10" fill="none" stroke="#9e8f63" strokeWidth="3" />
        <path d="m431 362 7-4m5 1 7-4m5 1 7-4" stroke="#8d805a" strokeWidth="4" />
      </g>
      <g className="atlas-server-object">
        <path d="m554 136 78-45 70 40-78 45Z" fill="#d4e9df" stroke="#6c9f90" />
        <path d="m554 136 70 40v171l-70-40Z" fill="#639e8b" stroke="#3f7867" />
        <path d="m624 176 78-45v171l-78 45Z" fill={`url(#${id}-glass)`} stroke="#4f8f7a" />
        <path d="m638 198 50-29m-50 70 50-29m-50 70 50-29" stroke="#548d7b" strokeWidth="13" />
        <path
          d="m568 158 40 23m-40 18 40 23m-40 18 40 23m-40 18 40 23"
          stroke="#98c4b3"
          strokeWidth="2"
        />
        <g fill="#d9eeb8">
          <circle className="atlas-status-light" cx="649" cy="216" r="3.5" />
          <circle className="atlas-status-light" cx="649" cy="257" r="3.5" />
          <circle className="atlas-status-light" cx="649" cy="298" r="3.5" />
        </g>
      </g>
      <g fill="none" strokeLinecap="round">
        <path d="M285 291C319 272 315 349 360 324" stroke="#fffaf0" strokeWidth="10" />
        <path
          className="atlas-request-wire"
          d="M285 291C319 272 315 349 360 324"
          stroke="#7c8e74"
          strokeWidth="2.5"
          strokeDasharray="5 7"
        />
        <path d="M462 315C514 351 521 199 575 223" stroke="#fffaf0" strokeWidth="10" />
        <path
          className="atlas-request-wire"
          d="M462 315C514 351 521 199 575 223"
          stroke={signal}
          strokeWidth="2.5"
          strokeDasharray="5 7"
          markerEnd={`url(#${id}-arrow)`}
        />
      </g>
      {sent && (
        <g className="atlas-result-medallion">
          <circle cx="510" cy="261" r="21" fill={healthy ? '#e0f1e5' : '#f9e3d5'} stroke={signal} />
          <path
            d={healthy ? 'm501 261 6 6 13-14' : 'm503 254 14 14m0-14-14 14'}
            fill="none"
            stroke={signal}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      )}
      <g className="atlas-orbit" fill="none" stroke="#867699" strokeWidth="1.5">
        <ellipse cx="455" cy="107" rx="29" ry="11" transform="rotate(-32 455 107)" />
        <circle cx="455" cy="107" r="17" />
        <circle cx="480" cy="91" r="4" fill="#c5b4d1" />
      </g>
      <g fill="#9b947e">
        <path d="m106 114 3-8 3 8 8 3-8 3-3 8-3-8-8-3Z" />
        <path d="m665 384 3-8 3 8 8 3-8 3-3 8-3-8-8-3Z" />
      </g>
      <g fill="#243c40" fontFamily="ui-monospace,monospace" fontSize="17">
        <text x="94" y="409">
          01 / BROWSER
        </text>
        <text x="342" y="430">
          02 / DOCKER
        </text>
        <text x="567" y="378">
          03 / APP
        </text>
      </g>
      <g fill="#706f62" fontFamily="ui-monospace,monospace" fontSize="14">
        <text x="95" y="430">
          localhost:8080
        </text>
        <text x="345" y="450">
          host → container
        </text>
        <text x="568" y="399">
          listening :5000
        </text>
      </g>
    </svg>
  );
}
