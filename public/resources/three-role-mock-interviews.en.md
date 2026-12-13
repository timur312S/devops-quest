# Three role interviews

Use one local training project and keep the facts the same for every interviewer. These examples describe a proposed approach, not your production experience.

Try your own answer before reading the sample. Rate technical reasoning and English clarity separately. For each answer, name an observation, an action, a verification step and the limits of the result.

## DevOps engineer

### 1. A release is complete, but users cannot create records. Where would you start?

**Sample answer:** I would first reproduce the exact write request and save the status and response body. Then I would check the running version and compare read and write behavior. A successful pipeline or health check does not prove that the write operation works.

**Follow-up:** What would make you change your first hypothesis?

**Review criterion:** Names the operation, observation and comparison; does not start with a random restart.

### 2. The health endpoint returns 200. Why could writes still fail?

**Sample answer:** In this training app, the health handler does not test a database write. The write request follows a separate path and checks the release configuration. I would test that path directly. In another application, I would first check what its health endpoint actually measures.

**Follow-up:** Would every 503 mean a bad release?

**Review criterion:** Explains the specific lab mechanism without turning it into a universal HTTP rule.

### 3. What would you check before rolling back?

**Sample answer:** I would confirm the current version, the timing of the failure, and the affected operation. I would check whether the previous version can safely use the current data. In this lab, rollback changes the release configuration. I would then repeat the failed write and read the new record back.

**Follow-up:** What if a database migration is not backward compatible?

**Review criterion:** Matches action to evidence; checks data compatibility separately instead of assuming rollback is always safe.

### 4. The old records are missing after the application is working again. What would you do?

**Sample answer:** I would treat this as a separate data problem. I would identify the backup and its point in time, then plan the restore. In this lab I would avoid parallel writes during recovery. After restoring, I would compare the expected records and test a new write. Rollback alone does not bring deleted rows back.

**Follow-up:** Which records might still be missing?

**Review criterion:** Separates release and data recovery; accounts for backup age and verifies records beyond a DONE message.

### 5. What does this project prove, and what does it not prove?

**Sample answer:** After completing the lab, I could show local requests, a reproduced write failure, and recovery checks. That would demonstrate a specific training result. It would not prove production experience, cloud failover, or safe recovery with concurrent users. I would name those limits and choose the next exercise from them.

**Follow-up:** Which limitation would you test next, and why?

**Review criterion:** Connects observation, hypothesis, bounded action and a repeated check; does not invent causes or experience.

## Application developer

### 1. What information would you send me so I can reproduce the failure?

**Sample answer:** I would send the application version, endpoint, method, sanitized request body, and the actual status and response. I would include the expected result and a short sequence to reproduce it. I would remove credentials and personal data. This would help us compare the same operation instead of guessing from different environments.

**Follow-up:** What would you leave out of a public issue?

**Review criterion:** Provides reproducible technical details and handles sensitive information safely.

### 2. An empty name returns 400. Should we roll back?

**Sample answer:** Not based on that result alone. In this lab, an empty name is invalid input. I would compare it with a valid request and check the API contract. If valid input succeeds, I would explain the validation error to the caller. The earlier release failure was a different case with a different response.

**Follow-up:** What if the documented valid request also returns 400?

**Review criterion:** Checks the contract and a valid control request instead of drawing a conclusion from status alone.

### 3. Which check would you add to catch this regression before promotion?

**Sample answer:** I would add a write-and-read check in an isolated test environment. It would create a known record, verify the response, and read the record back. I would also define cleanup and test data ownership. A health-only check missed this training failure because it did not exercise the write path.

**Follow-up:** How would you avoid changing real customer data?

**Review criterion:** Exercises the user operation with isolated data, clear ownership and cleanup; avoids blind production writes.

### 4. We need a schema change. What would you ask before deployment?

**Sample answer:** I would ask whether both application versions can use the new schema, how long the migration may take, and what happens if it fails. I would separate code rollback from data recovery. This capstone does not test a real schema migration, so I would treat the migration plan as a new task rather than claim it is already verified.

**Follow-up:** Which part of that plan needs a rehearsal?

**Review criterion:** Checks compatibility and failure behavior; preserves the limits of the completed lab.

### 5. How would you hand this issue back after the fix?

**Sample answer:** I would summarize the observed cause, the change, and the checks that now pass. I would attach the reproduction steps and name what remains untested. For the next owner, I would suggest one concrete follow-up: add a regression test for writes. I would not call the issue fully resolved if the expected records were still missing.

**Follow-up:** Who should own the next action?

**Review criterion:** Enables reproduction and a concrete handoff, naming what remains untested.

## Engineering manager

### 1. Give me a short update without starting with implementation details.

**Sample answer:** In this training scenario, reads still work, but users cannot create records after the release. My immediate goal would be to restore writes and verify the data. I would report what is confirmed, what is still uncertain, and the next checkpoint. I do not have measured customer impact from this local project.

**Follow-up:** What information would change your priority?

**Review criterion:** Connects status to the user operation without inventing customer impact.

### 2. Why would you choose a rollback instead of a new release?

**Sample answer:** I would compare time to restore the function, confidence in the previous version, and data compatibility. A rollback may be the smaller change if the old version is known to work. But I would not choose it automatically. If it cannot use the current data safely, we need another recovery plan and clear ownership.

**Follow-up:** Which assumption must be checked first?

**Review criterion:** Compares recovery options by risk instead of stating an absolute rule.

### 3. Can you promise that restoring the backup will recover every record?

**Sample answer:** No. I would first check when the backup was taken and what data it contains. In this lab, a record created after that point is not in the copy. I would state that limit before recovery and compare the expected records afterward. We would need a separate design and tests for a stricter recovery requirement.

**Follow-up:** Who should agree on acceptable data loss?

**Review criterion:** Avoids promising zero loss; connects the backup limit with an agreed recovery requirement.

### 4. If you had one day to improve this project, what would you prioritize?

**Sample answer:** I would start with a repeatable write-and-read release check because it targets the failure we observed. I would define the expected result and keep the test isolated. Then I would document and rehearse recovery. I would not add a cluster just to make the diagram look more advanced; I would first identify a requirement it solves.

**Follow-up:** How would you know that the change helped?

**Review criterion:** Prioritizes an observed problem and defines a measurable outcome without invented improvement percentages.

### 5. What would you own yourself, and when would you ask for help?

**Sample answer:** I would own collecting evidence, reproducing the issue in the agreed environment, and keeping the update clear. I would ask for a review before a recovery step that could lose data or affect another team. My experience here is a local training project. I would bring the exact observations and a proposed next step, not pretend to know a production system I have not worked with.

**Follow-up:** What would you include in the request for review?

**Review criterion:** Names impact, limits, priority, ownership and when to escalate, consistent with the technical facts.

