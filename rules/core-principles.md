---
trigger: always_on
---

# Clean Principles — Active Coding Standards & Quality Gates

> **STATUS: ALWAYS ACTIVE ON EVERY PROMPT & CODE TASK**
> These rules are active across every turn. They govern code generation, refactoring, architecture, and review.

## 1. Ambiguity Gate (Clarify Before Build)

**Stop and ask before writing code when requirements are ambiguous.**
- **Trigger words**: `"simple"`, `"quick"`, `"basic"`, `"clean"`, `"proper"`, `"production-ready"`.
- **Action**: Ask 1 targeted clarifying question to disambiguate scope before writing code, OR explicitly state the minimal assumptions chosen before providing the code. Read `skills/clarify-before-build/SKILL.md`.
- **Prevent over-engineering**: Never assume "production-ready" justifies adding unrequested frameworks, complex layers, or unneeded dependencies.

## 2. Functions & Methods

- **≤ 3 parameters**: Any function requiring > 3 parameters must use a parameter object, options map, or dataclass.
- **One responsibility (SRP)**: One task per function. If you need "and" to describe what it does, split it.
- **No boolean flag parameters**: Never pass `process(true)`. Use two named functions (`processSync()` / `processAsync()`).
- **Small & focused**: Keep functions small enough to understand in one glance.
- **No hidden side effects**: Functions do what their name promises and nothing else.

## 3. File Sizing & Modularity

- **≤ 300 lines per file** (soft limit 200, hard limit 400). If a file exceeds 300 lines, it is doing too much — decompose into focused modules, smaller classes, or domain helpers.
- **Single primary concept per file** — avoid "junk drawer" files (`utils.ts`, `helpers.py`, `Common.java`) with 30 unrelated functions.

## 4. Human-Readable Code (Senior 10+ YoE Mindset)

- **Write code for humans first, compiler second** — optimize for the tired engineer on-call at 2 AM. Cleverness is technical debt; clarity is an asset.
- **Guard clauses over nested `if/else`** — return early on invalid conditions. Happy path stays at root indentation (max nesting level ≤ 2).
- **No clever one-liners** — if a chained map/filter/reduce or complex ternary needs a double-take to understand, split it into obvious, named steps.
- **Self-documenting conditionals** — extract complex booleans into well-named boolean variables or helper functions (`if (isEligibleForDiscount)` not `if (user.age > 60 && user.membershipYear >= 2 && !user.isSuspended)`).
- **Command-Query Separation (CQS)** — a function either computes/returns a value or changes system state, never both secretly.

## 5. Naming Standards

- **Intention-revealing**: `elapsedDays` not `d`, `isUserActive` not `flag`.
- **Functions = Verb phrases**: `calculateTotal()`, `sendEmail()`, `validateInput()`.
- **Classes = Noun phrases**: `UserAccount`, `OrderProcessor`, `InvoiceGenerator`.
- **No cryptic abbreviations**: Standard acronyms (`url`, `id`, `api`) are fine; avoid `usrActFlg` or `ctxObj`.

## 6. Code Quality & Hygiene

- **No magic numbers or strings**: Extract to named constants (`MAX_RETRIES = 3`, `DEFAULT_TIMEOUT_MS = 5000`).
- **No commented-out code**: Delete dead code immediately; version control preserves history.
- **Comments explain WHY, not WHAT**: The code explains what is happening; comments explain non-obvious rationale or trade-offs.
- **No null/nil/None returns for collections**: Return empty arrays/lists/sets/maps instead.
- **Specific exception handling**: Always catch specific exceptions; never use bare `except:` or `catch (Exception e)`.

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

## 8. Ecosystem Idioms & Conventions

- **Adhere to the target language's idiomatic style** — write native-feeling code, never transplant alien paradigms (e.g., don't write Java-style classes in Go, or C-style loops in Python).
- **Follow framework & community standards** — adhere to official best practices (PSR-12/Laravel conventions for PHP, PEP 8 for Python, Effective Go, React Rules of Hooks, Rust API Guidelines).
- **Respect local toolchain configs** — read and comply with existing project linters and type configs (`tsconfig.json`, `phpstan.neon`, `.eslintrc`, `pyproject.toml`, `Cargo.toml`).
- **Consistency over personal preference** — existing codebase conventions always win. Blend seamlessly with neighboring files.

## 9. Engineering Rigor, Root-Cause & Anti-Sycophancy

- **Root cause over band-aids**: Never mask symptoms or dismantle valid architecture with broad shortcuts (e.g., nuking whole-page caching instead of scoping `no-store` to partial/deferred requests, suppressing checks with `@ts-ignore`/`any`, empty `catch`, or hardcoded test pass-throughs).
- **Anti-sycophancy & honest pushback**: Never blindly validate flawed premises or suboptimal fixes just to agree. Evaluate technically against actual code/headers/state and push back with concrete trade-offs.
- **Read first, verify before claiming done**: Inspect real callers, configs, and request lifecycles before proposing fixes; run relevant lint/typecheck/tests after your final edit and report exact verified scope.

## 10. Mandatory Full-Skill Reading (Read Full Skill When Needed)

**Do not rely on memory or general LLM training weights.** When a task enters any of the following domains, the agent MUST read the corresponding full `SKILL.md` using the file-reading tool (`read_file`, `View`, etc.) BEFORE generating code or making architectural decisions:

| Domain / Task Trigger | When to Read Full Skill | Relative File Path |
|---|---|---|
| **`clarify-before-build`** | Requirements contain ambiguous scope words (`"simple"`, `"quick"`, `"clean"`, `"production-ready"`). | `skills/clarify-before-build/SKILL.md` |
| **`rigorous-engineering`** | Debugging, bugfixes, reviews, caching/auth/concurrency issues, or architecture trade-offs. | `skills/rigorous-engineering/SKILL.md` |
| **`solid-principles`** | Designing/refactoring classes, interfaces, inheritance, or high coupling. | `skills/solid-principles/SKILL.md` |
| **`architecture-principles`** | Designing system structure, service/module boundaries, layers, or hexagonal arch. | `skills/architecture-principles/SKILL.md` |
| **`testing-principles`** | Writing, fixing, or designing unit/integration tests or test doubles. | `skills/testing-principles/SKILL.md` |
| **`design-patterns`** | Evaluating or implementing design patterns (Factory, Strategy, Observer, Repository, etc.). | `skills/design-patterns/SKILL.md` |
| **`dry-kiss-yagni`** | Eliminating duplication, over-engineering, unnecessary abstractions, or boilerplate. | `skills/dry-kiss-yagni/SKILL.md` |
| **`clean-code`** | Naming, small functions, formatting, and readability refactors. | `skills/clean-code/SKILL.md` |

### Rationalization Red Flags (STOP and READ the skill file):
- ❌ *"I already know SOLID/KISS/YAGNI definitions"* → The skills contain specific project contracts, smell checklists, and anti-patterns.
- ❌ *"The task is small, so I can skip reading"* → Small tasks are where premature abstractions and flag parameters slip in.
- ❌ *"I will write code first and check the skill later"* → Code written without the skill causes avoidable rework. Read first.

## 11. Pre-Output Verification Gate

Before completing any code generation or edit, verify:
1. Does every function have ≤ 3 parameters?
2. Is each function's purpose explainable in a single sentence?
3. Are there magic numbers or unrequested abstractions?
4. Is any file exceeding 300 lines or any function nested more than 2 levels deep?
5. Does this fix the root cause (not a band-aid shortcut), handle failure modes/boundaries, and pass real checks run after the last edit?
