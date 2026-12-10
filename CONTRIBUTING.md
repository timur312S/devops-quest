# Contributing

Start with a focused issue or pull request describing the learner's problem.
Use Node.js 24 LTS and `npm ci`, then `npm run check` and `npm run format:check`.

For lessons, explain the mechanism in plain Russian and keep professional
English examples at B1–B2. Include a changed condition, observable evidence and
limits of the check. Distinguish real runtime exercises from browser models.
Never invent a learner's production experience or copy interview transcripts.
Use official technical documentation for new claims.

For infrastructure changes, run Terraform fmt, validate and mock tests in a
supported environment. Actual container build/run and isolated Linux lab tests
run in CI. Mock tests do not prove a real AWS deployment.

Do not commit credentials, state, plan files, real tfvars, personal learner
progress or audio. Use synthetic examples. Contributions are offered under the
applicable project licenses: MIT for code, CC BY 4.0 for original course content.
