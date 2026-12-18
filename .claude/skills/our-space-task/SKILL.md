---
name: our-space-task
description: "Trigger: siguiente task, next task, haz la T-XX, continuar plan, roadmap task. Implement one our-space roadmap task with an implementer subagent and a fresh qa-tester loop."
license: Apache-2.0
metadata:
  author: "stephen-perez"
  version: "1.0"
---

## Activation Contract

Load when the user asks to implement or continue a task from `docs/plan/tasks.md` ("siguiente task", "haz la T-05", "continuar plan", "next task").

## Hard Rules

- ONE task per run. Never batch tasks or start the next one in the same run.
- Never read, print or copy `.env*` files. Never pass secrets to subagents.
- Never write to the production Supabase project. Write flows are exercised only against the test project (`.env.test` / `.env.development.local`) once the test-env task is `lista`; until then, no network-writing flow is run by anyone.
- Never edit a task's Objetivo, Alcance or Criterios to make QA pass. If a criterion is wrong or impossible, stop and ask the user.
- Never weaken `qa-tester`'s tools or brief, and never give it the implementer's opinion or self-assessment.
- Speak to the user in Spanish. Code, comments, commits and subagent prompts stay in English. UI copy follows the task and the existing UI.
- Commits: conventional commits, NO `Co-Authored-By` or any AI attribution. Never push or open a PR without asking.
- Git gotcha: never `git switch`/`checkout` a commit older than `602a7da` (it still tracks `.env`); entering it overwrites and leaving it deletes the local `.env`. `git pull` on `main` is safe.

## Decision Gates

| Situation | Action |
|---|---|
| User named T-XX | Use it; if any `Depende de` is not `lista`, tell the user which and stop |
| No task named | First `pendiente` whose deps are all `lista`; none → tell the user and stop |
| Estado `bloqueada`, or Notas/criteria say the user must decide or confirm something first ("confirmar con el usuario", "se decide con el usuario") | Ask the user that ONE question in Spanish and stop until answered |
| QA `PASS` but a criterion is marked `(acción del usuario)` | Ask the user to confirm it (screenshot or yes); only then Step 7 |
| QA `PASS` | Step 7 |
| QA `FAIL`, round < 3 | Step 6 |
| QA `FAIL`, round 3 | Estado `bloqueada`, reason in Notas, ask the user how to proceed. The cap stops endless fix/QA loops and token burn |

## Execution Steps

1. Read the global rules at the top of `docs/plan/tasks.md` and the chosen task block, and apply the gates. Pass the global rules verbatim to the implementer and to `qa-tester` together with the task block.
2. `git switch main && git pull`, then `git switch -c task/T-XX-<kebab-slug>`. Set Estado `en progreso` on the branch.
3. Detect tooling from `package.json` (build `npm run build` includes `tsc -b`; lint `npm run lint`; tests: Vitest/`npm test` only if present).
4. Delegate to ONE `general-purpose` implementer with: the full task block, its criteria, and these rules — TypeScript, React 19 function components, mobile-first CSS (design for 360–375px first, touch targets ≥44px, inputs ≥16px font), touch ONLY files in Alcance, no new dependencies unless Alcance names them, Strict TDD when a runner exists (failing test first, then code), never read `.env*`, never write to production Supabase, do not commit. It must run build + lint + tests and return files changed and command results.
5. Set Estado `en QA`. Launch `qa-tester` (fresh context) with: the task block, branch name, `git diff main --stat`, `git status --porcelain` (untracked files), and the note that `docs/plan/tasks.md` edits to this task's Estado/checkboxes/Notas are the orchestrator's and in scope.
6. On FAIL: send the failed criteria, blocking issues and evidence verbatim to the SAME implementer (`SendMessage`; load it via ToolSearch if deferred). Then launch a NEW `qa-tester`. Count rounds.
7. On PASS: tick the CA checkboxes, set Estado `lista`, `git add` the changed files explicitly (never `.env*`), commit `type(scope): summary` with no attribution.

## Output Contract

Reply in Spanish, short:
- Task, branch and commit hash.
- What changed (files, 1 line each).
- QA rounds and final verdict, with key evidence (build/lint/tests, viewports 375x812 and 360x640).
- What the user should check on their phone.
- Question: push / open PR? (wait for the answer).

## References

- `docs/plan/tasks.md` — backlog; task format and Estado values.
- `.claude/agents/qa-tester.md` — QA subagent and its verdict format.
