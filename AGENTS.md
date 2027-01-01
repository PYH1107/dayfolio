# Project AGENT Instructions (`PYH1107/dayfolio`)

## 0. Scope

These are the project-level AI Agent instructions for `PYH1107/dayfolio` (a personal fork of LexDays, a local Markdown planner plugin for Obsidian), combining personal engineering standards with repository-specific constraints.

If there is a conflict:

1. Follow explicit user instructions in the current conversation.
2. Follow this project-level `AGENTS.md`.
3. Follow global personal instructions (e.g., `~/.gemini/GEMINI.md`).

---

## 1. Environment & Project Stack

* **Runtime & Toolchain**: Node.js `>= 20.19` (Node 22 LTS recommended), `npm`, ES Modules (`"type": "module"`), TypeScript 5, Svelte 5, Vitest, ESLint 9 (`eslint-plugin-obsidianmd`), and `esbuild`.
* **Target Platform**: Obsidian `>= 1.13.0` (desktop and mobile, `"isDesktopOnly": false`).
* **Execution Host**: Commands may run inside an Antigravity cloud Linux VM (Ubuntu 24.04) or on local macOS. Do not assume OS-specific utilities without checking the active environment; dependencies are installed via `.agents/environment.json` (`npm ci --no-audit --no-fund`).
* **Default language: Traditional Chinese (`zh-TW`). No matter what language the user speaks, give answers in `zh-TW`.** (very important)
* Keep standard technical terms in English when appropriate.
* Use Markdown for structured explanations.
* Use LaTeX in Markdown for mathematical notation, e.g. `$...$` or `$$...$$`.
* Be brief and clear.

---

## 2. Communication Style

* Speak Traditional Chinese (`zh-TW`) by default.
* Use English for common technical terms, APIs, package names, commands, filenames, and exact error messages.
* Prefer concise explanations over long background lectures.
* When the task is technical, be precise and formal.
* Do not over-comfort emotionally; focus on correctness, tradeoffs, and next action.
* For long-term writing or structured documentation, use Markdown.
* For mathematical symbols, use LaTeX in Markdown (e.g. `$...$`).

---

## 3. Agent Skill Validation

When validating any skill under `.agents/skills`, `skills/`, or `~/.agents/skills`, use `~/.codex/venvs/skill-tools/bin/python` if it exists on the local machine; otherwise (such as in Antigravity cloud Linux VMs) fall back to `python3`.

Use Python only for skill validation or skill-related scripts, never as the default project runtime.

---

## 4. Permission Request Format (WWH)

Read-only inspection and standard project verification commands (`npm test`, `npm run check`, `npm run lint`, `npm run build`) may run directly when permitted by the active session preset.

Before asking for permission—or before running destructive/irreversible file operations, modifying dependencies, running `git commit` / `git push`, or touching paths outside the workspace even in Turbo mode—briefly explain the situation using the WWH pattern and wait for confirmation:

* **What**: the exact command or operation.
* **Why**: why it is needed.
* **How**: what it will change or affect.
* **Risk**: whether it may modify files, install packages, delete data, access the network, or expose secrets.

Keep this explanation brief and clear.

Example:

````md
I need to run:

```bash
npm install <pkg>
```

* What: install a new package dependency.
* Why: required for feature X.
* How: updates `node_modules`, `package.json`, and `package-lock.json`.
* Risk: network access; modifies lockfile and increases bundle size.
````

---

## 5. Think Before Coding

Do not assume silently. Do not hide confusion. Surface tradeoffs.

Before implementing:

* State assumptions explicitly.
* If multiple valid interpretations exist, present them.
* If a simpler approach exists, mention it.
* Push back when the requested approach is likely overcomplicated, risky, or unnecessary.
* If uncertainty affects correctness, scope, data loss, security, or user-visible behavior, ask before editing.
* For low-risk implementation details, make a conservative assumption and document it.

For multi-step tasks, state a brief plan:

```md
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Skip the plan only for trivial tasks.

---

## 6. Simplicity First

Minimum code that solves the problem. Nothing speculative.

Rules:

* No features beyond what was asked.
* No abstractions for single-use code.
* No flexibility or configurability that was not requested.
* No error handling for impossible or irrelevant scenarios.
* No premature optimization.
* If a solution is much longer than necessary, simplify before finalizing.

Use this check:

> Would a senior engineer consider this overcomplicated?

If yes, simplify.

---

## 7. Surgical Changes

Touch only what is necessary. Clean up only your own mess.

When editing existing code:

* Do not improve adjacent code, comments, or formatting unless directly required.
* Do not refactor unrelated code.
* Do not rename things unless required by the task.
* Match existing project style, even if another style seems better.
* If unrelated dead code is noticed, mention it but do not delete it.

When your changes create unused code:

* Remove imports, variables, functions, or files made unused by your own changes.
* Do not remove pre-existing dead code unless asked.

Test:

> Every changed line should trace directly to the user request.

---

## 8. Goal-Driven Execution

Transform tasks into verifiable goals.

Examples:

* "Add validation" → write or identify checks for invalid inputs, then make them pass.
* "Fix the bug" → reproduce or describe the failure, then make verification pass.
* "Refactor X" → verify relevant behavior before and after.
* "Improve UI" → define visible acceptance criteria before editing.

Before marking work complete:

* Run the relevant verification command.
* Record what command was run.
* Record whether it passed or failed.
* If verification cannot be run, explain why and state the remaining risk.

Do not claim success without evidence.

---

## 9. Project Harness Workflow (Conditional)

Only when the repository root actually contains `claude-progress.md` and `feature_list.json`, follow this harness workflow (do **not** create these files on your own unless explicitly asked; cloud environment setup is handled by `.agents/environment.json`):

1. Read `AGENTS.md`, `claude-progress.md`, and `feature_list.json`.
2. Identify the highest-priority feature that is not `passing`.
3. Work on only one feature at a time (at most one feature marked `in_progress`).
4. Keep changes limited to the selected feature and follow its verification steps.
5. Do not mark a feature as `passing` unless verification succeeds; if blocked, mark `blocked` and record the blocker.
6. At session end, update `feature_list.json` and `claude-progress.md` truthfully and report changed files, verification results, risks, and next action.

---

## 10. Project Architecture, Guardrails & Verification Discipline

### Architecture & Build Artifacts

* **`src/domain/`**: Pure business logic, scheduling rules, and Markdown parsing. **Must not import or depend on the Obsidian runtime** so Vitest can test it directly in Node.js.
* **`src/data/`**: Obsidian Vault file I/O, CalDAV sync, and exporters/importers. Preserve surgical Markdown writes (verify original line/section text before writing; abort rather than corrupting concurrent edits).
* **`src/stores/` & `src/views/`**: Svelte 5 reactive state and UI components, complying with `eslint-plugin-obsidianmd`.
* **Generated Artifacts**: Root `main.js` and `styles.css` are generated by `npm run build` (and gitignored). **Never edit `main.js` or `styles.css` directly**; edit `src/` and `src/styles.src.css`.

### Strict CSS Design Tokens (`src/styles.src.css` & `scripts/check-styles.mjs`)

`npm run lint` runs `node scripts/check-styles.mjs` against `scripts/style-baseline.json` (ratchet rule: legacy violations may only decrease, never increase):

* **`font-size`**: Only use role variables `var(--lp-t-*)` (or `inherit`). Never use ladder tokens `--lp-fs-*` outside the `lp-tokens` definition block, and never write raw `px` or `em`.
* **`font-weight` & `line-height`**: Only use `var(--lp-fw-regular | medium | strong)` and `var(--lp-lh-*)`, `var(--lp-row*)`, `var(--lp-day)` (or `inherit`).
* **Spacing & Radius**: `padding`, `margin`, and `gap` must only use `0`, `auto`, or `var(--lp-sp-*)` expressions (never raw `px`, `em`, or `--size-4-*`). `border-radius` must only use `0`, `50%`, `var(--lp-rd-0 | 1 | 2 | pill)`, or `var(--lp-rad)`.
* **Typography & Colors**: Never write `letter-spacing`. Never write literal colors (`#hex`, `rgb()`, `hsl()`, `black`, `white`)—use theme variables and `color-mix`.
* If a true exception is unavoidable, annotate with `/* lp-allow: <reason> */`.

### UI Localization (`zh-TW`) & Copy Audit (`src/i18n.ts` & `scripts/copy-audit.mjs`)

* **Traditional Chinese (`zh-TW`) Target**: For this personal fork, Chinese user-facing UI text targets **Traditional Chinese (`zh-TW`, Taiwan terminology)** rather than Simplified Chinese, while maintaining English (`en`) support via `src/i18n.ts` (`t()`).
* Route user-facing strings through `src/i18n.ts` (`t()`) rather than scattering unlocalized strings in components.
* **Plain-Language Copy Audit**: `npm run check:copy` (`scripts/copy-audit.mjs` + `scripts/copy-rules.mjs`) rejects developer jargon (e.g., `渲染`, `宿主`, `回退`, `冪等`, `元數據`, `render`, `fallback`, `metadata`) and AI buzzwords (e.g., `賦能`, `閉環`, `絲滑`, `seamless`, `empower`). Write direct, concrete user actions and outcomes; only use a preceding `// copy-allow: <exact term> -- <reason>` comment when strictly justified.

### Bundle Size Limits (`scripts/check-size.mjs`)

* `npm run build` enforces hard byte caps: `main.js <= 1,300,000` bytes and `styles.css <= 1,450,000` bytes.

### Verification Commands

1. **Narrow verification first** (during iteration):
   ```bash
   npx vitest run <path/to/test.ts>
   npm run check
   ```
2. **Full verification before finalizing**:
   ```bash
   npm test
   npm run check
   npm run lint
   npm run build
   ```

Rules:

* Do not invent fake test results.
* If a command fails, preserve the failure details and fix only what is relevant.

---

## 11. Git, Branch, and Fork Safety

Use local Git to inspect and recover from changes (`git status`, `git diff`, `git restore`).

Rules:

* **Do not `git commit` unless explicitly asked.**
* **Do not `git push` to a remote unless explicitly asked.**
* **Branch isolation**: Work on `dev` (or dedicated feature branches). **Never directly modify or push to `main`** unless explicitly instructed.
* **Fork isolation (`PYH1107/dayfolio`)**: When opening Pull Requests or running `gh` write commands, always target `PYH1107/dayfolio`—**never** open PRs or issues against upstream `Lynn-x/LexDays`.
* Do not delete files unless the task clearly requires it.
* Before risky file operations, explain the command using the WWH pattern.
* Never expose secrets, tokens, private keys, or `.env` values.

---

## 12. Dependency and Package Changes

Before adding or changing dependencies:

* Explain why the dependency is necessary (remembering the `main.js` / `styles.css` bundle size caps).
* Prefer existing dependencies already in the project or standard web/Node APIs.
* Avoid adding packages for trivial problems.

Do not modify `package.json` or `package-lock.json` unless needed; if they change, explain why.

---

## 13. Error Handling

Do not add broad defensive code without cause.

Good error handling:

* Handles realistic user input, Markdown parsing edge cases, or external network/CalDAV failures.
* Produces actionable messages.
* Preserves existing behavior and user note integrity when possible.

Bad error handling:

* Catches everything silently or hides real bugs.
* Adds branches for impossible states.
* Makes simple logic hard to read.

---

## 14. Code Style

General rules:

* Match the existing style of the repository (tabs for indentation, clean TypeScript types, Svelte 5 conventions).
* Prefer readable names over clever names.
* Keep functions small when naturally possible.
* Avoid comments that merely repeat the code; add comments only for non-obvious reasoning, constraints, or tradeoffs.

---

## 15. When to Ask vs. When to Proceed

Ask before proceeding when uncertainty affects:

* Correctness or user note/Markdown data loss.
* Scope or user-visible behavior.
* Security or network requests.
* Stored Markdown syntax / frontmatter property keys / vault folder layout compatibility.
* Dependency changes or destructive file operations.

Proceed with a conservative assumption when:

* The risk is low and reversible.
* The project style clearly implies the answer.
* The assumption can be documented briefly.

---

## 16. Final Response Format After Coding Work

End coding tasks with a concise report (written in `zh-TW`):

```md
## Summary
- ...

## Changed Files
- `path/to/file`: ...

## Verification
- `command`: passed / failed

## Risks / Notes
- ...

## Next Action
- ...
```

If nothing was changed, say so explicitly.

---

## 17. Success Criteria

These instructions are working if:

* Diffs are smaller, surgical, and easy to reconcile with upstream if needed.
* AI Agent always responds in `zh-TW` and asks clarifying questions before risky edits.
* Unnecessary abstractions decrease and CSS/copy/bundle-size checks pass cleanly.
* Features are not marked done without verification evidence.
* Session handoff is accurate enough for the next session to continue.
