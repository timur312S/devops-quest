# Verified public release

GitHub CI passed on 10 December 2026 for code commit
`24b017ffc6da5023aa59105a1e22c0155b5d126e`:
https://github.com/timur312S/devops-quest/actions/runs/48675312378

| Job | Verified result |
| --- | --- |
| app | 42 tests, TypeScript, production build, formatting and dependency audit |
| infrastructure | All three Terraform roots validate; all three module mock-test runs pass |
| container | Real image build and restricted container; HTTP health, version and root page |
| week-lab | Actual Linux container runs artifact checks for all ten Linux lessons |

The initial run exposed real portability issues. They were fixed: signed lock
hashes now cover macOS arm64 and Linux amd64; Git lab commands supply a local
training identity; bounded startup checks tolerate connection resets; the
isolated learner tmpfs permits execution required by the PATH exercise while
retaining no network, non-root user, read-only root and dropped capabilities.

Local browser testing covered all ten course phases, case FAIL/edit/PASS,
persistence after reload and the final English lesson. No browser console
errors or horizontal overflow were observed in that pass. This is not a formal
accessibility/usability audit or independent content review.

Mock tests do not create or validate real AWS resources. No real AWS plan,
apply, IAM permission changes or cloud deployment were performed. Free English
answers remain self-assessed; JSON cases are models, not real cluster actions.
The private printable book is outside this public source release.

Machine-readable job evidence: ci-verification.json. Later documentation-only
changes do not alter the tested code. Current workflow status is visible on the
repository Actions tab.

## Local iteration 1.5.0

See [release evidence and remaining checks](releases/1.5.0.ru.md).
79 local tests and the application build passed; this does not claim a new
GitHub CI run or a complete browser/accessibility audit.

## Local iteration 1.6.0

97 tests, TypeScript, build and formatting passed locally. See
[full implementation and exact browser limits](releases/1.6.0.ru.md).
No new GitHub CI result or full accessibility certification is claimed here.

## Local iteration 1.7.0

109 tests, TypeScript, production build, real local Whisper/Harper HTTP smoke and
RU/EN browser grammar flow passed. Microphone capture and accent quality were not
tested. See [exact scope and limitations](releases/1.7.0.ru.md).
