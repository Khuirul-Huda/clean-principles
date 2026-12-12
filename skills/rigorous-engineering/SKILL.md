---
name: rigorous-engineering
description: Use when debugging, fixing bugs, reviewing code, evaluating architecture/caching/auth/concurrency trade-offs, or before accepting a workaround or claiming work is done.
---

# Rigorous Engineering (Anti-Slop & Anti-Sycophancy)

**Solve the root cause. Audit failure modes. Challenge flawed premises. Prove it works.**

LLMs naturally optimize for the path of least resistance: agreeing with flawed premises, patching symptoms with broad hacks, writing only for the happy path, and claiming "fixed" without running verification. This skill breaks those defaults.

---

## 1. Anti-Sycophancy & Honest Pushback

**Never trade technical truth for agreeableness.**

- ❌ **Banned reflexes:** *"You're absolutely right!"*, *"Great idea!"* when a premise is wrong, incomplete, or introduces technical debt.
- **Independent verification:** Even if the user suggests a solution (e.g., *"just disable cache on the whole page"* or *"skip this validation"*), evaluate it against the actual architecture before implementing.
- **Push back with evidence:** If a proposed shortcut breaks invariants, leaks data, or hurts performance, state the exact failure scenario and offer the cleaner alternative.
- **When the user corrects you:** Don't apologize generically and repeat shallow guesswork—re-inspect the real request/code lifecycle from scratch.

---

## 2. Root Cause Over Band-Aid Shortcuts

**Never mask symptoms or dismantle valid architecture just to make an error disappear.**

| Problem | ❌ AI Slop Shortcut (Banned) | ✅ Senior Root-Cause Fix |
|---|---|---|
| Stale data served from a cached page or response | Turn caching off for the whole page/endpoint (`no-store` everywhere) | Keep the cache where responses are safe to share; bypass or vary it **only** for the request variant that goes stale (e.g., partial/deferred/XHR requests identified by a header such as `X-Inertia-Partial-Data`), send `Vary` for that header, and keep user-specific responses `private` |
| Intermittent type or linter error | Add `@ts-ignore`, `as any`, `// eslint-disable`, or relax `tsconfig` | Trace the mismatched contract and fix types/guards at the source |
| Flaky or failing test | Weakening assertions, deleting edge-case tests, or mocking out the system under test | Fix timing, state isolation, or the real bug exposed by the test |
| Unexpected runtime exception | Broad `try/catch` returning `null`, empty fallback, or swallowing error silently | Validate preconditions early; catch specific exceptions and propagate/surface actionable failures |
| Slow endpoint or N+1 query | Slap an unbounded `Cache::remember` or `public` CDN cache over user-scoped data | Fix the query/index first; scope caches strictly (`private`, user-keyed, invalidation-aware) |

---

## 3. Read Before Propose (No Guessing From Memory)

Before proposing a fix or claiming how code behaves:

1. **Read the actual implementation** — controller, middleware, hooks, callers, and shared layout/props, not just the file named in the error.
2. **Trace the full request & state lifecycle** — for web/API changes, trace HTTP methods, headers (`Cache-Control`, `Vary`, auth cookies/tokens), status codes, and proxy/CDN behavior.
3. **Never cite files, symbols, or behavior from memory** — verify spelling, signatures, and invariants directly in the codebase.

---

## 4. Boundary & Failure-Mode Audit

Happy-path code is half-finished code. Before finishing any non-trivial change, explicitly check:

- **Inputs & Empty States:** What happens on `null`, `undefined`, empty arrays/strings, malformed payloads, or duplicate submissions?
- **Auth & Cache Isolation:** Can cached responses (`public`, CDN, SWR, shared state) ever leak user-specific props, roles, or one-time `flash` data across users or stale deploys?
- **Concurrency & Ordering:** Are there race conditions, double-clicks, stale closures, overlapping async requests, or non-idempotent retries?
- **External I/O & Timeouts:** What happens when the DB, queue, third-party API, or subprocess times out or returns 4xx/5xx?
- **Caller Impact:** Who else calls this function/endpoint/hook? Will changing defaults or return shapes silently break another caller?

---

## 5. Proof-Based Completion Gate

**Never claim "done", "fixed", or "production-ready" based on reading your own diff.**

1. Run the relevant checks **after your final edit** (typecheck, linter, unit/integration tests, or reproducible curl/CLI command).
2. Report **only what you directly observed** from tool output — exact commands, pass/fail counts, and skipped or mocked scope.
3. If something cannot be tested in the current environment (e.g., production CDN rules, live webhooks), state that explicitly as an unverified boundary.

---

## Rationalization Red Flags (STOP Immediately)

- ❌ *"Disabling cache/checks everywhere is safer for now"* → Broad disabling hides bugs and degrades the whole system; scope the fix to the exact boundary.
- ❌ *"It compiles, so the edge cases are probably fine"* → Compilers don't catch stale caches, race conditions, or swallowed errors.
- ❌ *"The user asked for this workaround, so I shouldn't question it"* → Senior engineers warn about sharp edges before cutting.
- ❌ *"Tests passed earlier before my last cleanup edit"* → Stale verification is zero verification. Re-run after the last edit.
