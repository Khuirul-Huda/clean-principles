<div align="center">

# 🧼 clean-principles

**Senior-level software engineering standards & architectural principles for AI coding agents.**

[![npm version](https://img.shields.io/npm/v/clean-principles?style=flat-square&color=cb3837)](https://www.npmjs.com/package/clean-principles)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](./CONTRIBUTING.md)
[![Agent targets](https://img.shields.io/badge/Targets-Claude_Code_•_Antigravity_•_Cursor_•_Copilot_•_Codex-8a2be2?style=flat-square)](#verification)
[![GitHub Stars](https://img.shields.io/github/stars/Khuirul-Huda/clean-principles?style=flat-square&color=yellow)](https://github.com/Khuirul-Huda/clean-principles/stargazers)

<p align="center">
  <a href="#philosophy">Philosophy</a> •
  <a href="#quick-install">Quick Install</a> •
  <a href="#always-on-rules">Always-On Rules</a> •
  <a href="#comparison">Comparison</a> •
  <a href="#whats-included">What's Included</a> •
  <a href="#verification">Verification</a> •
  <a href="#repository-structure">Structure</a> •
  <a href="#contributing">Contributing</a>
</p>

<br />

<a href="./assets/clean-principles-promo.mp4">
  <img src="./assets/clean-principles-promo.gif" alt="clean-principles promo video" width="800" />
</a>

<br />
<sub>🎬 <em>Silent 1080p MP4 version: <a href="./assets/clean-principles-promo.mp4"><code>assets/clean-principles-promo.mp4</code></a> (no audio)</em></sub>

</div>

---

<a id="philosophy"></a>
## 💡 The Philosophy: Senior 10+ YoE Mindset

AI coding agents can write code that compiles but is painful for humans to maintain: very long monolithic files, deeply nested `if/else` staircases, cryptic abbreviations, and foreign paradigms (like writing Java in Python).

**`clean-principles`** puts a **10+ Year Senior Engineer standard** into the agent's context, as a short rule set loaded every session plus skills it can open on demand:

> *"Write code for humans first, compiler second. Optimize for the tired on-call engineer debugging an outage at 2 AM."*

### Core Engineering Tenets
1. **The 300-Line Rule:** Files must stay focused ($\le 300$ lines). A file exceeding 300 lines is a code smell signaling that it's time to decompose into cohesive modules.
2. **Flattened Control Flow (Anti-Arrow):** Kill the Arrow Anti-Pattern. Always use **Guard Clauses** and exit early. The happy path stays at root indentation (max nesting level $\le 2$).
3. **Self-Documenting Code:** Ban complex boolean soups and dense one-liners. Encapsulate business logic into intention-revealing predicates and named constants.
4. **Ecosystem & Idiom First:** Never transplant alien paradigms. Adhere strictly to language idioms (**PEP 8**, **PSR-12/Laravel**, **Effective Go**, **React Rules of Hooks**, **Rust API Guidelines**) and respect local linter/formatter configurations.

---

<a id="quick-install"></a>
## ⚡ Quick Install

### 1. Via Marketplace (Recommended)

| Agent Platform | Installation Command |
|---|---|
| **Antigravity (AGY)** | `agy plugin install https://github.com/Khuirul-Huda/clean-principles` |
| **Claude Code** | `/plugin marketplace add Khuirul-Huda/clean-principles`<br>`/plugin install clean-principles@clean-principles` |
| **Cursor / Windsurf** | `npx clean-principles` (writes the Cursor rule and the skills), or add `AGENTS.md` yourself, see the note below. |
| **OpenAI Codex** | `codex plugin marketplace add Khuirul-Huda/clean-principles`<br>`codex plugin add clean-principles@clean-principles` |
| **GitHub Copilot CLI** | `copilot plugin marketplace add Khuirul-Huda/clean-principles`<br>`copilot plugin install clean-principles@clean-principles` |
| **npm / npx (Universal)** | `npx clean-principles` (details below) |

Which of these an agent actually loads is up to that agent. See [Verification](#verification) for what has been run against a real client and what has not.

### 2. Universal / Project Root Install (CLI)

Run this in your project root:

```bash
npx clean-principles
```

It writes three things and prints what it did to each of them:

| Written | If it already exists |
|---|---|
| `AGENTS.md` | **Merged.** The rules go into a block between `<!-- clean-principles:begin -->` and `<!-- clean-principles:end -->`. Your own text is never touched; re-running refreshes only that block. A file that already holds a hand-copied version of these rules is left alone, with a message saying so. |
| `.cursor/rules/clean-principles.mdc` | Kept if it differs from this version. `--force` replaces it. |
| `.agents/skills/` | All skills, including their `references/` files. Files you edited are kept unless you pass `--force`. |

The skill paths inside the installed rules are rewritten to `.agents/skills/<name>/SKILL.md`, so they resolve in your project.

| Option | Effect |
|---|---|
| `--agents-only`, `--cursor-only`, `--skills-only` | Install only that part (combinable). |
| `-f`, `--force` | Replace the Cursor rule and skill files that differ from this version. `AGENTS.md` is only ever merged. |
| `-h`, `--help` · `-v`, `--version` | Usage / version. |

Exit code `0` means every selected step succeeded (including "already up to date" and "left untouched"), `1` means a step failed, `2` means a usage error such as an unknown option.

**Copying `AGENTS.md` by hand.** The copy in this repository refers to skills as `skills/<name>/SKILL.md`. If you only download that one file, those paths point at nothing in your project. Either copy the `skills/` folder to your project root as well, or use `npx` above, which installs the skills and rewrites the paths:

```bash
curl -sSL https://raw.githubusercontent.com/Khuirul-Huda/clean-principles/main/AGENTS.md -o AGENTS.md
```

---

<a id="always-on-rules"></a>
## 🛡️ Always-On Rules & Lifecycle Hooks

Most skills sit dormant until an agent decides to open them. `clean-principles` also puts a compact rule set into the agent's context on every session and, where the host supports hooks, adds a reminder on every prompt. This is context, not enforcement: nothing here blocks a tool call or rejects an answer, and whether the model follows the rules is up to the model. [Verification](#verification) lists what has been checked.

1. **Ambiguity Gate (`clarify-before-build`)**: If a prompt uses vague scope words like *"simple"*, *"quick"*, *"clean"*, or *"production-ready"* and the request is genuinely ambiguous, the rules ask the agent to put one targeted question, or its stated assumptions, before any code. A request that is already clearly scoped is not interrupted.
2. **Lifecycle Hooks** (Claude Code / Codex hook format):
   - `SessionStart` injects the full rules, with absolute paths to the skill files.
   - `UserPromptSubmit` adds a one-line reminder. When the prompt contains matching vocabulary (English or Indonesian), it also names the skill file worth reading, as a conditional hint ("if you are debugging…"), not a command.
   - `SubagentStart` gives spawned subagents the same reminder.
   - **Antigravity (AGY) / Gemini CLI**: `gemini-extension.json` loads `AGENTS.md` as context; `plugin.json` points at `rules/core-principles.md`.
   - **Cursor**: `.cursor/rules/clean-principles.mdc` with `alwaysApply: true`. It carries the same full text as `AGENTS.md`, so it costs the same context.
3. **Full-Skill Reading**: When a task enters one of these domains (Debugging/Reviews, Testing, Architecture, Design Patterns, SOLID, Clean Code, DRY/YAGNI), the rules tell the agent to read the full `SKILL.md` before coding.
4. **Engineering Rigor & Anti-Sycophancy**: The rules ask for root-cause fixes instead of band-aids, an objective check of flawed premises, an audit of failure modes and cache/auth boundaries, and verification with real checks after the last edit.
5. **Pre-Output Verification**: Before finishing, the agent is asked to check its output against the ≤ 3 parameter rule, Single Responsibility, file size limits, root-cause quality, and post-edit verification.

---

<a id="comparison"></a>
## ⚖️ Comparison: With vs. Without `clean-principles`

What each rule targets and what it asks for instead. This table states intent; it is not a measurement. What has been run is in [Verification](#verification).

| Dimension | ❌ Failure mode the rules target | ✅ What the rules ask for |
|---|---|---|
| **Class & File Sizing** | Monolithic "God Files" mixing database, UI, validation, and API calls. | Strict **SRP** & **DIP**. Target **≤ 300 lines/file**; cleanly decomposed into cohesive single-purpose files. |
| **Control Flow & Nesting** | Deeply nested `if/else` staircases (Arrow Anti-Pattern, nesting 4–6 levels deep). | **Guard Clauses**: Exit early on invalid states. Flat structure, happy path at root indentation (nesting ≤ 2). |
| **Language & Idioms** | Writes "Java in Python" or procedural code in Laravel; ignores project linters. | **Idiom-first & Toolchain-aware**: Respects PEP 8, PSR-12, Effective Go, and reads `tsconfig`/`phpstan` configs first. |
| **API & Method Design** | Boolean flag arguments (`process(true)`), cryptic names (`u_id`, `usrActFlg`). | Expressive verb phrases (`processStandard()`, `processPromotional()`), intention-revealing names. |
| **Ambiguous Prompts** | Speculative code expansion: a large guess at requirements nobody stated. | **Clarify before build**: asks one concise question, or states its assumptions, before touching code. |
| **Error Handling** | Swallows errors (`except: return None`) or raises generic `Exception`. | Specific custom domain exceptions, fails fast, returns empty collections instead of `null`/`None`. |
| **Over-Engineering** | Generates premature factories and abstract bridges for simple 20-line scripts. | Pragmatic guardrails: explicit *"When NOT to apply"* rules (KISS > patterns for small scripts). |
| **Shortcuts & Sycophancy** | Agrees blindly (*"You're right!"*), applies broad band-aid hacks, skips edge cases & real verification. | **Rigorous Engineering**: Fixes root causes, pushes back on flawed premises, audits boundaries, verifies after final edit. |
| **Testability** | Tight coupling to external services; hard to test without heavy mocks. | Inverted dependencies allow blazing fast, in-memory unit testing. |

---

## 🔍 Code Transformation Example

````carousel
```python
# ❌ BEFORE: Default Agent Code (Messy, nested, mixed concerns, boolean flags)
def handle_student(data, flag=False, retry=3):
    if data:
        if "id" in data and "courses" in data:
            if flag == True:
                # Magic numbers, deeply nested validation
                if data["gpa"] >= 3.5 and data["income"] < 50000:
                    for c in data["courses"]:
                        if check_capacity(c) == True:
                            db.query(f"INSERT INTO enrollments VALUES ({data['id']}, {c})")
                            send_email(data["email"], "Enrolled in " + str(c))
                        else:
                            return None
            else:
                pass
    return True
```
<!-- slide -->
```python
# ✅ AFTER: With clean-principles (Flat guard clauses, typed, SRP, ≤ 3 params)
MIN_GPA_THRESHOLD = 3.5
MAX_FAMILY_INCOME = 50_000

def is_eligible(student: Student) -> bool:
    if student is None or student.has_disciplinary_record:
        return False
    return student.gpa >= MIN_GPA_THRESHOLD and student.income < MAX_FAMILY_INCOME

class EnrollmentService:
    def __init__(self, db: Database, mailer: Mailer):
        self._db = db
        self._mailer = mailer

    def enroll(self, student: Student, course: Course) -> bool:
        if not course.has_capacity():
            raise CourseCapacityExceededError(f"Course {course.id} is full.")
        if not is_eligible(student):
            return False

        # Happy path at root indentation
        self._persist_enrollment(student, course)
        self._send_confirmation(student)
        return True
```
````

---

<a id="whats-included"></a>
## 📦 What's Included

### 🛡️ Always-On Rules & Hooks (Loaded Every Session)
* **[`rules/source/core-principles.md`](./rules/source/core-principles.md):** The single source of the always-on rules: naming, function sizing, file line limits ($\le 300$ lines), guard clauses, error handling, full-skill read triggers, and the pre-output checklist. [`AGENTS.md`](./AGENTS.md), [`CLAUDE.md`](./CLAUDE.md), [`rules/core-principles.md`](./rules/core-principles.md) and the Cursor rule are generated from it (`npm run build`); edit the source, not the copies.
* **[`hooks/claude-codex-hooks.json`](./hooks/claude-codex-hooks.json):** `SessionStart`, `UserPromptSubmit` and `SubagentStart` hooks (Claude Code / Codex format) with conditional skill hints.
* **[`gemini-extension.json`](./gemini-extension.json):** Antigravity / Gemini CLI extension manifest; it loads `AGENTS.md` as context.
* **[`.cursor/rules/clean-principles.mdc`](./.cursor/rules/clean-principles.mdc):** The same rules as a Cursor rule with `alwaysApply: true`.
* **[`AGENTS.md`](./AGENTS.md) / [`CLAUDE.md`](./CLAUDE.md):** The same rules text under the two file names agents look for. Whether a given agent loads either one automatically is that agent's behavior; see [Verification](#verification).

### 🧠 8 Deep Principle Skills (Loaded Dynamically)

| Skill | Trigger / When to Apply | Focus Areas |
|---|---|---|
| [`rigorous-engineering`](./skills/rigorous-engineering/SKILL.md) | Debugging, bugfixes, reviews, caching/auth/concurrency trade-offs, webhooks & payments, deployment hardening | Root-Cause Fixes, Anti-Sycophancy Pushback, Boundary Audit, The Three Questions, How to Break It, Proof-Based Completion |
| [`clean-code`](./skills/clean-code/SKILL.md) | Naming, writing functions, refactoring messy code | 300-Line Rule, Guard Clauses, Senior 10+ YoE Standard, Ecosystem Idioms |
| [`solid-principles`](./skills/solid-principles/SKILL.md) | Designing classes/modules, interfaces, coupling | SRP, OCP, LSP, ISP, Dependency Inversion (DIP) |
| [`dry-kiss-yagni`](./skills/dry-kiss-yagni/SKILL.md) | Seeing duplication, premature abstraction | Single Source of Truth, Simplest Solution, No "Just-in-Case" code |
| [`design-patterns`](./skills/design-patterns/SKILL.md) | Recurring structural & behavioral challenges | Factory, Strategy, Observer, Repository, Facade, Template Method |
| [`architecture-principles`](./skills/architecture-principles/SKILL.md) | System boundaries, splitting packages | Layered, Hexagonal/Clean Architecture, High Cohesion, Loose Coupling |
| [`testing-principles`](./skills/testing-principles/SKILL.md) | Writing tests, test design, brittle suites | TDD, FIRST, AAA Pattern, Test Doubles, Testing Pyramid |
| [`clarify-before-build`](./skills/clarify-before-build/SKILL.md) | Ambiguous scope words ("simple", "clean", "production-ready") | One clarifying question, or stated assumptions, before building; no question when the request is already clear |

The principles are language-agnostic, but most code examples in the skills are Python. Idiom notes for other ecosystems live in [`skills/clean-code/references/ecosystem-idioms.md`](./skills/clean-code/references/ecosystem-idioms.md).

---

<a id="verification"></a>
## ✅ Verification

What has been checked, how, and what has not. The claims in this README are limited to what is listed here.

### Automated: `npm test`, on every push

GitHub Actions runs the suite on Node 18, 20, 22 and 24 (`engines.node` is `>=18`). It covers:

- the `npx` installer as a real process in temporary projects: fresh install, re-run, merge into an existing `AGENTS.md`, `--force`, locally edited files, and the failure and usage exit codes;
- each hook as a real process in the output format of each host, including a host that never closes stdin;
- the skill router: prompts that must and must not trigger a hint, in English and Indonesian;
- consistency: manifest versions, generated rules files, skill frontmatter and references, file size limits, and the file list `npm pack` would publish;
- that every Python example in the skills parses.

`npm run check` additionally fails when a generated rules file or a manifest version is out of date.

### With a real agent client

| Platform | What was run | Result | Client version | Model |
|---|---|---|---|---|
| **Claude Code** | Headless run with `--plugin-dir` and hook events recorded: the plugin loads, all skills register, and `SessionStart`, `UserPromptSubmit` and `SubagentStart` run and exit 0. Separately: a fresh project containing only `AGENTS.md`, and one containing only `CLAUDE.md`, each had its content loaded as instructions. | Passed for package version 1.2.1 on 2026-12-12 | 2.1.346 | _add_ |
| **Gemini CLI / Antigravity** | Manual test by the maintainer | Done on a revision up to v1.2.1. **Not repeated for this revision.** | _add_ | _add_ |
| **Codex, Copilot CLI, Cursor, Windsurf** | Nothing | The manifests and rule files are checked structurally by the automated tests. **Not run with the real client.** | none | none |

These checks cover installation, hook behavior and routing. They do not measure the quality of the code an agent writes with these rules: the rules are instructions to a model, so results depend on the model and the task, and a result for one model says little about another. When you add or refresh a row, record the date, package version, client version and model together.

To repeat the Claude Code run:

```bash
claude -p "Our checkout test is flaky. What should I check first?" --plugin-dir . \
  --output-format stream-json --verbose --include-hook-events \
  --no-session-persistence --tools "" < /dev/null
```

Look for `hook_response` events whose `exit_code` is 0 for `SessionStart` and `UserPromptSubmit`; the `init` event lists the loaded plugin, its skills, the client version and the model.

---

<a id="repository-structure"></a>
## 📂 Repository Structure

```text
clean-principles/
├── bin/cli.js                      # `npx clean-principles` entry point
├── lib/                            # CLI modules and the skill-path rewriter shared with the hooks
├── hooks/                          # Claude Code & Codex lifecycle hooks (hooks/lib: router, reminders)
├── rules/
│   ├── source/core-principles.md   # Single source of the always-on rules (edit this one)
│   └── core-principles.md          # Generated: Antigravity rules file
├── AGENTS.md / CLAUDE.md           # Generated from the same source
├── .cursor/rules/                  # Generated: Cursor alwaysApply rule
├── skills/                         # 8 principle skills
│   ├── rigorous-engineering/       # Root-cause fixes & verification; references/deployment-hardening.md
│   ├── clean-code/                 # references/ecosystem-idioms.md: per-language idioms
│   ├── solid-principles/
│   ├── dry-kiss-yagni/
│   ├── design-patterns/
│   ├── architecture-principles/
│   ├── testing-principles/
│   └── clarify-before-build/
├── scripts/                        # build-rules.mjs (generate/check rules), sync-versions.mjs
├── test/                           # node:test suite, run by `npm test`
├── .github/
│   ├── workflows/ci.yml            # Node 18/20/22/24 matrix: npm run check && npm test
│   └── plugin/marketplace.json     # Marketplace manifest (Copilot CLI)
├── plugin.json                     # Antigravity (AGY) plugin manifest
├── gemini-extension.json           # Antigravity / Gemini CLI extension manifest
├── .claude-plugin/                 # Claude Code marketplace & plugin manifests
├── .agents/                        # Antigravity & Codex marketplace manifests
├── .cursor-plugin/                 # Cursor plugin manifest
├── .codex-plugin/                  # OpenAI Codex plugin manifest
├── package.json                    # npm package manifest (the version every manifest follows)
└── assets/                         # Promo video and inline GIF
```

---

<a id="contributing"></a>
## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
Skills follow standard AI agent skills specifications. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) (see [`CONTRIBUTING.md`](./CONTRIBUTING.md), which also covers how to add a skill and how to change the rules).

```bash
npm test                # installer, hooks, router and consistency tests
npm run build           # regenerate AGENTS.md, CLAUDE.md, rules/core-principles.md and the Cursor rule
npm run check           # fail if a generated file or a manifest version is stale (also run in CI)
npm run sync:versions   # copy the version in package.json into every plugin manifest
```

Edit `rules/source/core-principles.md`, never the generated copies.

## 📄 License

This project is licensed under the [MIT License](./LICENSE).
