---
trigger: always_on
---

<!-- GENERATED from rules/source/core-principles.md by "npm run build". Do not edit directly. -->

# Clean Principles — Active Coding Standards & Quality Gates

> **STATUS: ALWAYS ACTIVE ON EVERY PROMPT & CODE TASK**
> This ruleset governs all code generation, refactoring, architecture, and review across every session. Never drift back to unprincipled, bloated, or unverified code.
>
> **Precedence:** explicit user instruction › the project's existing conventions (§8) › these rules. If you deviate from a rule, say so in one line.

---

## 1. Ambiguity Gate (Clarify Before Build)

**Stop and ask before writing code when requirements are ambiguous.**
- **Trigger words**: `"simple"`, `"quick"`, `"basic"`, `"clean"`, `"proper"`, `"production-ready"`, `"make it work"`.
- **Action**: Ask 1 targeted clarifying question to disambiguate scope before writing code, OR explicitly state the minimal assumptions chosen before providing code. Read `skills/clarify-before-build/SKILL.md`.
- **Don't block when asking can't help**: in headless, subagent, or CI runs, or when the user said not to ask, state your assumptions first and build the minimal version. A request that is already clearly scoped needs no question, even if it contains a trigger word.
- **Prevent over-engineering**: Never assume "production-ready" justifies adding unrequested frameworks, complex layers, or unneeded dependencies.

---

## 2. Functions & Methods

- **≤ 3 parameters**: Any function requiring > 3 parameters must use a parameter object, options map, or dataclass. For constructors that receive injected dependencies, more than ~3 is an SRP smell: split the class instead of bundling dependencies into a context object.
- **One responsibility (SRP)**: One task per function. If you need "and" to describe what it does, split it.
- **No boolean flag parameters**: Never pass `process(true)`. Use two named functions (`processSync()` / `processAsync()`).
- **Small & focused**: Keep functions small enough to understand in one glance.
- **No hidden side effects**: Functions do what their name promises and nothing else.

---

## 3. File Sizing & Modularity

- **≤ 300 lines per file** (soft limit 200, hard limit 400) — split larger files into cohesive modules.
- **Avoid junk-drawer files** (`utils.ts`, `helpers.py`, `Common.java`).

---

## 4. Human-Readable Code (Senior 10+ YoE Mindset)

- **Write for humans first, compiler second** — optimize for the engineer on-call at 2 AM.
- **Guard clauses over nested `if/else`** — return early on invalid conditions (max indentation level ≤ 2).
- **No clever one-liners** — split complex expressions into obvious, named steps.
- **Self-documenting conditionals** — encapsulate predicates into named booleans/functions.
- **Command-Query Separation (CQS)** — never mutate state inside getters/queries.

---

## 5. Naming Standards

- **Intention-revealing**: `elapsedDays` not `d`, `isUserActive` not `flag`.
- **Functions = Verb phrases**: `calculateTotal()`, `sendEmail()`, `validateInput()`.
- **Classes = Noun phrases**: `UserAccount`, `OrderProcessor`, `InvoiceGenerator`.
- **No cryptic abbreviations**: Standard acronyms (`url`, `id`, `api`) are fine; avoid `usrActFlg` or `ctxObj`.

---

## 6. Code Quality & Hygiene

- **No magic numbers or strings**: Extract to named constants (`MAX_RETRIES = 3`, `DEFAULT_TIMEOUT_MS = 5000`).
- **No commented-out code**: Delete dead code immediately; version control preserves history.
- **Comments explain WHY, not WHAT**: The code explains what is happening; comments explain non-obvious rationale or trade-offs.
- **No null/nil/None returns for collections**: Return empty arrays/lists/sets/maps instead.
- **Specific exception handling**: Always catch specific exceptions; never use bare `except:` or `catch (Exception e)`.

---

## 7. Design & Architecture (SOLID · DRY · KISS · YAGNI)

- **DRY**: One single source of truth per business rule.
- **KISS**: Simple over clever. Simplicity requires justification before adding complexity.
- **YAGNI**: Build only what is requested right now. No speculative generalizations or premature wrappers.
- **SOLID**:
  - **S**ingle Responsibility: One class/module = one reason to change.
  - **O**pen/Closed: Open for extension, closed for modification.
  - **L**iskov Substitution: Subtypes must fulfill base type contracts without unexpected exceptions.
  - **I**nterface Segregation: Clients must not be forced to depend on interfaces they do not use.
  - **D**ependency Inversion: High-level modules depend on abstractions, not concrete details.

---

## 8. Ecosystem Idioms & Conventions

- **Adhere to the target language's idiomatic style** — write native-feeling code, not transplanted paradigms.
- **Follow framework & community standards** (PSR-12/Laravel, PEP 8, Effective Go, React Rules of Hooks, Rust API Guidelines).
- **Respect local toolchain configs** (`tsconfig.json`, `phpstan.neon`, `.eslintrc`, `pyproject.toml`).
- **Consistency over personal preference** — existing codebase conventions always win.

---

## 9. Engineering Rigor, Root-Cause & Anti-Sycophancy

- **Root cause over band-aids**: Never mask symptoms or dismantle valid architecture with broad shortcuts (e.g., disabling a cache for a whole page instead of scoping the bypass to the stale request variant, suppressing checks with `@ts-ignore`/`any`, empty `catch`, or hardcoded test pass-throughs).
- **Anti-sycophancy & honest pushback**: Never blindly validate flawed premises or suboptimal fixes just to agree. Evaluate technically against actual code/headers/state and push back with concrete trade-offs.
- **Read first, verify before claiming done**: Inspect real callers, configs, and request lifecycles before proposing fixes; run relevant lint/typecheck/tests after your final edit and report exact verified scope.

---

## 10. Mandatory Full-Skill Reading (Read Full Skill When Needed)

**Do not rely on memory or general LLM training weights.** When a task enters any of the following domains, the agent MUST read the corresponding full `SKILL.md` using the file-reading tool (`read_file`, `View`, etc.) BEFORE generating code or making architectural decisions. Read each skill once per session; read it again only after the context was compacted or when the task moves to a different domain.

| Domain / Task Trigger | When to Read Full Skill | Relative File Path |
|---|---|---|
| **`clarify-before-build`** | Requirements contain ambiguous scope words (`"simple"`, `"quick"`, `"clean"`, `"production-ready"`). | `skills/clarify-before-build/SKILL.md` |
| **`rigorous-engineering`** | Debugging, bugfixes, reviews, caching/auth/concurrency issues, webhooks, payments, multi-tenant data, deployment hardening, or architecture trade-offs. | `skills/rigorous-engineering/SKILL.md` |
| **`solid-principles`** | Designing/refactoring classes, interfaces, inheritance, or high coupling. | `skills/solid-principles/SKILL.md` |
| **`architecture-principles`** | Designing system structure, service/module boundaries, layers, or hexagonal arch. | `skills/architecture-principles/SKILL.md` |
| **`testing-principles`** | Writing, fixing, or designing unit/integration tests or test doubles. | `skills/testing-principles/SKILL.md` |
| **`design-patterns`** | Evaluating or implementing design patterns (Factory, Strategy, Observer, Repository, etc.). | `skills/design-patterns/SKILL.md` |
| **`dry-kiss-yagni`** | Eliminating duplication, over-engineering, unnecessary abstractions, or boilerplate. | `skills/dry-kiss-yagni/SKILL.md` |
| **`clean-code`** | Naming, small functions, formatting, readability refactors, and language/framework idioms. | `skills/clean-code/SKILL.md` |

### Rationalization Red Flags (STOP and READ the skill file):
- ❌ *"I already know SOLID/KISS/YAGNI definitions"* → The skills encode this project's thresholds (≤ 3 params, ≤ 300 lines, nesting ≤ 2), its "when NOT to apply" limits, and behavioral gates that differ from textbook defaults.
- ❌ *"The task is small, so I can skip reading"* → Small tasks are where premature abstractions and flag parameters slip in.
- ❌ *"I will write code first and check the skill later"* → Code written without the skill causes avoidable rework. Read first.

---

## 11. Pre-Output Verification Gate

Before completing any code generation or edit, verify:
1. Does every function have ≤ 3 parameters?
2. Is each function's purpose explainable in a single sentence?
3. Are there magic numbers or unrequested abstractions?
4. Is any file exceeding 300 lines or any function nested more than 2 levels deep?
5. Does this fix the root cause (not a band-aid shortcut), handle failure modes/boundaries, and pass real checks run after the last edit?
6. For shared data, money, or public endpoints: whose data is this, what if it runs twice, and who can call it? Then try to break it: get it for free, or see someone else's data.
