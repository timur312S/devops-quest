# DevOps Practice

[![Checks](https://github.com/timur312S/devops-quest/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/timur312S/devops-quest/actions/workflows/ci.yml)

**Learn how systems connect. Practice. Explain your reasoning.**

Russian and English explanations with B1–B2 professional English for DevOps / Cloud interview
preparation. An original visual learning application with a 90-lesson route,
editable configuration cases, real local labs and spaced review.

## Start locally

Use Node.js 24 LTS (supported: 24–26):

```sh
npm ci
npm run dev
```

For a static build: `npm run check`, then `npm run serve` and open
http://127.0.0.1:8080/. Progress stays in this browser; export JSON before moving.

## What is included

- 90 authored lessons in ten phases: Linux, networking, Git/Bash/Python,
  application/data, AWS, Docker, Terraform/Ansible, CI/CD, Kubernetes/GitOps,
  reliability and interviews.
- Five check items per lesson, including intentional retrieval of foundations;
  contextual vocabulary plus a separate 200-word dictionary and interview bank.
- Original SVG system diagrams and an interactive lesson/lab/interview practicum.
- Real local HTTP/proxy, Git/Bash/Python/SQLite and recovery capstone exercises.
- Docker, Terraform static-hosting sources and credential-free CI checks.
- One versioned backup for all four progress sections, import preview and persistent undo.
- Complete RU/EN lesson and library content with shared progress and stable IDs.
  Russian teaching translations remain explicitly available beside English questions.
- Three saved role interviews with follow-ups, Practice/Mock modes and separate
  technical/English self-ratings; the network interview remains available.
- Eight independent phase milestones with 72 daily contributions, seeded cases,
  real local checks and explicitly limited cloud configuration/evidence fixtures.
- “Explain it simply” feedback for wrong quiz answers and configuration mistakes.
- A final capstone assessment and downloadable RU/EN interview handbooks.

## Practice honestly

Days 19–90 contain checked JSON configuration models. They do not invoke AWS or
Kubernetes. `practice/automation` and `practice/capstone` execute actual local
programs. Linux exercises in `practice/week-one` require Docker Desktop. Read
the README in each practice directory before running commands.

Course progress includes self-reported practice and a learner-written answer.
There is no automatic AI grading of free speech, no three-year experience
claim, and no guaranteed Middle readiness or job outcome.

## Editing course content

The ten files in `src/week/chapters` are the authored Russian source. Build runs
`scripts/sync-course-content.mjs` to update the aggregate and answer index before
building search. `scripts/author-complete-course.py` is a historical bootstrap
script and would replace later editorial improvements; do not use it for normal
content edits. English translations live separately in `src/week/chapters-en`.

## Engineering checks

```sh
npm run check
npm run format:check
node scripts/check-infrastructure.mjs
docker compose up --build
```

The Terraform command performs init/validate/mock tests, not a real AWS plan or
apply. Infrastructure guidance: [infra/README_RU.md](infra/README_RU.md).
[Verification status](docs/verification.md). [Contributing](CONTRIBUTING.md).

The AWS deployment workflow is manual and disabled until its target and OIDC
environment are deliberately configured. The CloudFront design is public;
there is no production learner authentication or cloud progress sync.

## Open-source scope

Code: [MIT](LICENSE). Original course content and diagrams:
[CC BY 4.0](LICENSE-CONTENT.md). Dependencies retain their own notices.
Timur Mukhtorov directed the project; OpenAI models assisted writing, code and
assets. Contributions and independent technical review are welcome.

This public repository starts with a clean source snapshot. Private local Git
history, original attached documents/interview transcripts, printable book
editions, credentials, Terraform state, real account settings and personal
learner records are not part of it.

## Portable release

After a clean committed build, run `python3 scripts/package.py` to create source
and static-build ZIPs under `output/releases`. Verify the full archive with
`python3 scripts/verify-local-package.py PATH_TO_ZIP`. The public archives do not
contain private book editions or old local Git history.

## Local voice and English feedback

In an interview or lesson English exercise, record an answer, transcribe it locally,
then review editable text and Harper suggestions. whisper.cpp (MIT) and Harper
(Apache-2.0) run on your computer without paid APIs or per-answer tokens.
Optional install: `npm ci`, `npm run speech:setup`, `npm run build`, `npm run serve`.
See [setup, privacy and limitations](docs/speech-runtime.md). Static hosting keeps
the learning app available; native voice tools require the local Node server.
