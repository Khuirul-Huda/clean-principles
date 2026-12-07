<div align="center">

# 🧼 clean-principles

**Senior-level software engineering standards & architectural principles for AI coding agents.**

[![npm version](https://img.shields.io/npm/v/clean-principles?style=flat-square&color=cb3837)](https://www.npmjs.com/package/clean-principles)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](./CONTRIBUTING.md)
[![Agents Supported](https://img.shields.io/badge/Agents-Claude_Code_•_Antigravity_•_Cursor_•_Copilot_•_Codex-8a2be2?style=flat-square)](https://github.com/Khuirul-Huda/clean-principles)
[![GitHub Stars](https://img.shields.io/github/stars/Khuirul-Huda/clean-principles?style=flat-square&color=yellow)](https://github.com/Khuirul-Huda/clean-principles/stargazers)

<p align="center">
  <a href="#-the-philosophy">Philosophy</a> •
  <a href="#-quick-install">Quick Install</a> •
  <a href="#-always-on-enforcement">Enforcement</a> •
  <a href="#-comparison-with-vs-without">Comparison</a> •
  <a href="#-what-is-included">What's Included</a> •
  <a href="#-repository-structure">Structure</a> •
  <a href="#-contributing">Contributing</a>
</p>

<br />

<a href="./assets/clean-principles-promo.mp4">
  <img src="./assets/clean-principles-promo.gif" alt="clean-principles promo video" width="800" />
</a>

<br />
<sub>🎬 <em>Silent 1080p MP4 version: <a href="./assets/clean-principles-promo.mp4"><code>assets/clean-principles-promo.mp4</code></a> (no audio)</em></sub>

</div>

---

## 💡 The Philosophy: Senior 10+ YoE Mindset

By default, AI coding agents write code that compiles, but is painful for humans to maintain: 800-line monolithic files, 6 levels of nested `if/else` staircases, cryptic abbreviations, and foreign paradigms (like writing Java in Python).

**`clean-principles`** injects an uncompromising **10+ Year Senior Engineer standard** directly into the agent's subconscious reasoning layer:

> *"Write code for humans first, compiler second. Optimize for the tired on-call engineer debugging an outage at 2 AM."*

### Core Engineering Tenets
1. **The 300-Line Rule:** Files must stay focused ($\le 300$ lines). A file exceeding 300 lines is a code smell signaling that it's time to decompose into cohesive modules.
2. **Flattened Control Flow (Anti-Arrow):** Kill the Arrow Anti-Pattern. Always use **Guard Clauses** and exit early. The happy path stays at root indentation (max nesting level $\le 2$).
3. **Self-Documenting Code:** Ban complex boolean soups and dense one-liners. Encapsulate business logic into intention-revealing predicates and named constants.
4. **Ecosystem & Idiom First:** Never transplant alien paradigms. Adhere strictly to language idioms (**PEP 8**, **PSR-12/Laravel**, **Effective Go**, **React Rules of Hooks**, **Rust API Guidelines**) and respect local linter/formatter configurations.

---

## ⚡ Quick Install

### 1. Via Marketplace (Recommended)

| Agent Platform | Installation Command |
|---|---|
| **Antigravity (AGY)** | `agy plugin install https://github.com/Khuirul-Huda/clean-principles` |
| **Claude Code** | `/plugin marketplace add Khuirul-Huda/clean-principles`<br>`/plugin install clean-principles@clean-principles` |
| **Cursor / Windsurf** | Add `AGENTS.md` to your project root or workspace instructions. |
| **OpenAI Codex** | `codex plugin marketplace add Khuirul-Huda/clean-principles`<br>`codex plugin add clean-principles@clean-principles` |
| **GitHub Copilot CLI** | `copilot plugin marketplace add Khuirul-Huda/clean-principles`<br>`copilot plugin install clean-principles@clean-principles` |
| **npm / npx (Universal)** | `npx clean-principles` |

### 2. Universal / Project Root Install (CLI)

Run directly with `npx` to install `AGENTS.md`, `.cursor/rules/`, and `.agents/skills/` into your project root:

```bash
npx clean-principles
```

Or copy [`AGENTS.md`](./AGENTS.md) manually via curl:

```bash
curl -sSL https://raw.githubusercontent.com/Khuirul-Huda/clean-principles/main/AGENTS.md -o AGENTS.md
```

---

## 🛡️ Always-On Enforcement & Lifecycle Hooks

Unlike standard passive skills that sit dormant until explicitly invoked, `clean-principles` actively enforces quality gates on **every user prompt and session**:

1. **Ambiguity Gate (`clarify-before-build`)**: If a prompt uses vague terms like *"simple"*, *"quick"*, *"clean"*, or *"production-ready"*, the agent halts unrequested expansion and asks 1 targeted clarifying question before writing code.
2. **Lifecycle Hooks**:
   - **Claude Code & Codex**: Automatically runs `SessionStart` (injecting full rules) and `UserPromptSubmit` (intercepting every prompt to detect domains and inject exact skill paths to read).
   - **Antigravity (AGY)**: Registered via `gemini-extension.json` and `rules/core-principles.md` for active session injection.
   - **Cursor**: Enforced globally across all workspaces via `.cursor/rules/clean-principles.mdc` (`alwaysApply: true`).
3. **Mandatory Full-Skill Reading**: When tasks enter specific domains (Debugging/Reviews, Testing, Architecture, Design Patterns, SOLID, Clean Code, DRY/YAGNI), the agent is instructed to read the full `SKILL.md` before coding.
4. **Engineering Rigor & Anti-Sycophancy Gate**: Rejects band-aid shortcuts, tests flawed assumptions objectively, audits failure modes/cache/auth boundaries, and requires proof from real checks run after the last edit.
5. **Pre-Output Verification Gate**: All generated functions are audited against the ≤ 3 parameter rule, Single Responsibility (SRP), file sizing limits, root-cause quality, and post-edit verification before completion.

---

## ⚖️ Comparison: With vs. Without `clean-principles`

| Dimension | ❌ Without Plugin (Default AI Behavior) | ✅ With `clean-principles` |
|---|---|---|
| **Class & File Sizing** | 800-line monolithic "God Files" mixing database, UI, validation, and API calls. | Strict **SRP** & **DIP**. Target **≤ 300 lines/file**; cleanly decomposed into cohesive single-purpose files. |
| **Control Flow & Nesting** | Deeply nested `if/else` staircases (Arrow Anti-Pattern, nesting 4–6 levels deep). | **Guard Clauses**: Exit early on invalid states. Flat structure, happy path at root indentation (nesting ≤ 2). |
| **Language & Idioms** | Writes "Java in Python" or procedural code in Laravel; ignores project linters. | **Idiom-first & Toolchain-aware**: Respects PEP 8, PSR-12, Effective Go, and reads `tsconfig`/`phpstan` configs first. |
| **API & Method Design** | Boolean flag arguments (`process(true)`), cryptic names (`u_id`, `usrActFlg`). | Expressive verb phrases (`processStandard()`, `processPromotional()`), intention-revealing names. |
| **Ambiguous Prompts** | Speculative code expansion; outputs 1,500+ tokens of hybrid guesswork. | **Clarify before build**: Asks 1 concise spectrum question (~120 tokens) before touching code. |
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

## 📦 What's Included

### 🛡️ Always-On Rules & Hooks (Loaded Every Turn)
* **[`rules/core-principles.md`](./rules/core-principles.md):** Baseline standards for naming, function sizing, file line limits ($\le 300$ lines), guard clauses, error handling, full-skill read triggers, and pre-commit checklists.
* **[`hooks/claude-codex-hooks.json`](./hooks/claude-codex-hooks.json):** `SessionStart` and `UserPromptSubmit` lifecycle hooks with domain-aware skill injection.
* **[`gemini-extension.json`](./gemini-extension.json):** Native Antigravity / Gemini CLI extension manifest.
* **[`.cursor/rules/clean-principles.mdc`](./.cursor/rules/clean-principles.mdc):** Always-on Cursor rules with `alwaysApply: true`.
* **[`AGENTS.md`](./AGENTS.md) / [`CLAUDE.md`](./CLAUDE.md):** Standard cross-agent configurations recognized across all major agent frameworks.

### 🧠 8 Deep Principle Skills (Loaded Dynamically)

| Skill | Trigger / When to Apply | Focus Areas |
|---|---|---|
| [`rigorous-engineering`](./skills/rigorous-engineering/SKILL.md) | Debugging, bugfixes, reviews, caching/auth/concurrency trade-offs | Root-Cause Fixes, Anti-Sycophancy Pushback, Boundary Audit, Proof-Based Completion |
| [`clean-code`](./skills/clean-code/SKILL.md) | Naming, writing functions, refactoring messy code | 300-Line Rule, Guard Clauses, Senior 10+ YoE Standard, Ecosystem Idioms |
| [`solid-principles`](./skills/solid-principles/SKILL.md) | Designing classes/modules, interfaces, coupling | SRP, OCP, LSP, ISP, Dependency Inversion (DIP) |
| [`dry-kiss-yagni`](./skills/dry-kiss-yagni/SKILL.md) | Seeing duplication, premature abstraction | Single Source of Truth, Simplest Solution, No "Just-in-Case" code |
| [`design-patterns`](./skills/design-patterns/SKILL.md) | Recurring structural & behavioral challenges | Factory, Strategy, Observer, Repository, Facade, Template Method |
| [`architecture-principles`](./skills/architecture-principles/SKILL.md) | System boundaries, splitting packages | Layered, Hexagonal/Clean Architecture, High Cohesion, Loose Coupling |
| [`testing-principles`](./skills/testing-principles/SKILL.md) | Writing tests, test design, brittle suites | TDD, FIRST, AAA Pattern, Test Doubles, Testing Pyramid |
| [`clarify-before-build`](./skills/clarify-before-build/SKILL.md) | Ambiguous prompt keywords ("simple", "clean") | Multi-choice disambiguation before generating 1,000+ tokens of guesswork |

---

## 📂 Repository Structure

```text
clean-principles/
├── assets/
│   ├── clean-principles-promo.mp4  # Silent 1080p promotional video (no audio)
│   └── clean-principles-promo.gif  # Inline animated preview for README
├── plugin.json                     # Antigravity (AGY) plugin manifest
├── package.json                    # npm package manifest
├── gemini-extension.json           # Antigravity / Gemini CLI extension manifest
├── AGENTS.md                       # Always-on rules for universal AI agents
├── CLAUDE.md                       # Claude Code entry point
├── hooks/                          # Claude Code & Codex lifecycle hooks
├── .claude-plugin/                 # Claude Code marketplace & plugin manifests
├── .agents/                        # Antigravity & Codex marketplace manifests
├── .cursor/                        # Cursor alwaysApply rules
├── .cursor-plugin/                 # Cursor plugin manifest
├── .codex-plugin/                  # OpenAI Codex plugin manifest
├── rules/
│   └── core-principles.md          # Baseline always-on rules (300 lines, guard clauses)
└── skills/                         # 8 comprehensive principle skills
    ├── rigorous-engineering/       # Root-cause fixes, anti-sycophancy & verification
    ├── clean-code/
    ├── solid-principles/
    ├── dry-kiss-yagni/
    ├── design-patterns/
    ├── architecture-principles/
    ├── testing-principles/
    └── clarify-before-build/
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
Skills follow standard AI agent skills specifications. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) (see [`CONTRIBUTING.md`](./CONTRIBUTING.md)).

## 📄 License

This project is licensed under the [MIT License](./LICENSE).
