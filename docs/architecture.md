# Architecture

Static React frontend; learning logic in TypeScript. The 90 lessons load as ten
JSON chunks. Progress/drafts remain in localStorage with validated JSON export
and import. Free English answers are self-assessed using examples and criteria.

The browser and case CLI share case-core.ts; JSON input is not evaluated as
code. Real labs execute separately as local Node/Python programs or isolated
Docker exercises. There is no browser shell, cloud learner backend or automatic
AI scoring API.

Optional AWS hosting uses private S3 plus CloudFront OAC. Terraform creates
resources; Vite builds artifacts; a guarded publisher uploads files. See infra.

Version 1.3.0 adds lazy learning tools: Orama local search, independent FSRS
English review storage and local Monaco workers. xterm.js renders model output
only; it does not provide a browser shell. See docs/learning-tools.ru.md.

## Optional local speech tools (1.7.0)

The static UI calls same-origin `/api/speech/*` on the local Node server. A loopback
Host/Origin gate precedes local Harper Wasm and a bounded whisper.cpp native
process. There is no remote transcription, paid LLM or public speech endpoint.
The static/container deployment stays usable without either engine. See
[speech runtime](speech-runtime.md) and [source licenses](speech-open-source.md).
