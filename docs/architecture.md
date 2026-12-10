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
