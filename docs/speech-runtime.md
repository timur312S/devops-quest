# Голосовой ответ и ошибки английского

Открой **Интервью** или английскую часть урока:

1. Нажми «Записать ответ», разреши микрофон и произнеси английский ответ. Максимум — две минуты.
2. Нажми «Завершить запись», затем «Распознать запись».
3. Проверь расшифровку: названия AWS, EKS и другие термины могут быть услышаны неверно.
4. Нажми «Проверить английский». Посмотри выделенные места и понятные подсказки на русском.
5. Применяй исправления по одному. После правки запусти проверку ещё раз.
6. «Заменить мой ответ этим текстом» переносит результат в сохраняемый ответ. До нажатия эта панель не меняет твой черновик.

Текст также можно вставить вручную. Аудио и его исходная расшифровка живут в текущем упражнении;
записи нет в резервной копии прогресса. Закрытие панели удаляет несохранённые правки разбора.
Голос и текст обрабатываются на этом компьютере. Интернет нужен для первоначальной установки,
а не для каждого ответа. Платные API и токены не используются.
Проверка помогает с орфографией и некоторыми правилами английского: она может пропускать ошибки
или ошибаться на технических терминах. Она не выставляет оценку произношению или DevOps-знаниям.

На этом Mac компоненты уже установлены. Для другого компьютера инструкция ниже.

# Local voice and English feedback

The optional speech API runs inside `npm run serve`, on the same loopback origin
as the app. No account, paid API, remote transcription, or browser speech service
is used. The static AWS site does not run this native process: use the app locally
for these tools. English grammar suggestions are language feedback, not a score
for DevOps knowledge, pronunciation, fluency, or answer correctness.

## Install once

Requirements: Node 24–26, Python 3 with venv/pip, Git and a C/C++ compiler.
On macOS the compiler comes with Xcode Command Line Tools. The setup script installs
CMake 4.5.1 into the project cache, clones the pinned official whisper.cpp v1.9.6
commit `96ec4d9823e9d0211944172da35f9f29134af990`, and builds the CLI. It downloads
the upstream base.en model (~148 MB) and checks SHA256
`a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002`.
It does not write global tools, use Homebrew or modify system settings.

Run from the repository root:

```sh
npm ci
npm run speech:setup
npm run build
npm run serve
```

Open the exact URL printed by the server (default `http://127.0.0.1:8080`). The
model download needs internet once; transcription and grammar then run locally.
The default English `base.en` model is a practical CPU starting point. A first
request loads its weights, so short recordings are useful on slower computers.
Inference uses CPU and two threads by default to work without GPU access. Set
`WHISPER_GPU=1` in the server environment to allow GPU acceleration.
Only one transcription runs at a time. Each run has a 180-second deadline.

`WHISPER_CLI` and `WHISPER_MODEL` may override executable and model paths in the
server environment. They are never accepted from an HTTP request. The defaults
are `.cache/voice/whisper.cpp/build/bin/whisper-cli` and
`.cache/voice/models/ggml-base.en.bin`. Keep downloaded binaries/models out of Git.
This installation guide pins whisper.cpp to v1.9.6; it does not download or run a
binary during ordinary app startup. Dependencies include the pinned
`harper.js@3.2.0` package and its bundled local WebAssembly grammar engine.

## HTTP contract

The listener must bind a loopback address. Requests must use its exact configured
Host and port. POST requests require an Origin matching that exact local HTTP
origin. Cross-site fetch metadata is rejected; no CORS headers are added. A local
command-line client must also send the matching Origin header for POST.

| Endpoint | Request | Success |
| --- | --- | --- |
| `GET /api/speech/status` | No body | `local`, `busy`, `transcription` and `grammar` objects with `engine`, `ready`, optional `reason`; `limits.maxSeconds=120`, `limits.maxTextCharacters=8000` |
| `POST /api/speech/transcribe` | `Content-Type: audio/wav`; complete RIFF WAV, PCM16 mono 16 kHz, 120 seconds maximum | `{text, engine:"whisper.cpp", language:"en"}` |
| `POST /api/speech/check` | `Content-Type: application/json`; `{text}`; nonempty, at most 8000 JavaScript UTF16 code units | `{engine:"harper.js", language:"en-US", offsetEncoding:"utf-16", suggestions}` |

Grammar suggestions have `start`, `end` (exclusive), `original`, `replacements`
(strings, with empty string meaning remove), `message`, `category`, and a generic
Russian `friendlyRU` explanation. Offsets index the original JavaScript string.
The pinned Harper version's spans are verified against `get_problem_text()`;
an emoji before an error does not shift the highlighted word. Suggestions are
advisory and can be false positives, particularly with technical vocabulary.

Errors use `{error}` with HTTP 400 for invalid input, 403 for origin/listener
violations, 405 for methods, 413 for size/duration limits, 415 for content types,
429 while another transcription runs, 503 for unavailable/failed engines, and
504 for a transcription timeout. The status endpoint remains available without
a model and reports a clear installation hint.

Audio uses a private temporary directory and is removed after every success or
failure. The native child's standard output/error are discarded, including any
transcript it prints. Audio and text are never written to application logs.
Grammar receives text in memory. The API does not persist a recording or feedback;
using “insert transcript” explicitly updates the app's existing answer draft.

## Verification and sources

`node --test tests/speech-api.test.mjs` exercises a real local Harper invocation,
UTF16 offsets after emoji, HTTP validation, exact origin/Host rejection, a native
process fixture, cleanup, concurrency, and native-process timeout. The process
fixture tests wiring; it does not claim speech recognition quality or replace a
real model smoke test.

- [Harper Node.js integration](https://writewithharper.com/docs/harperjs/node)
- [Harper linting API](https://writewithharper.com/docs/harperjs/linting)
- [whisper.cpp CLI source and JSON output](https://github.com/ggml-org/whisper.cpp/blob/v1.9.6/examples/cli/cli.cpp)
- [whisper.cpp installation and WAV conversion](https://github.com/ggml-org/whisper.cpp/tree/v1.9.6)

The CLI is spawned directly with fixed arguments `-m MODEL -f INPUT -l en -oj
-of OUTPUT --no-gpu -t 2` by default; the adapter reads the JSON file's `transcription[].text` segments.
