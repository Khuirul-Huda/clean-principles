---
name: rigorous-engineering
description: Use when debugging, fixing bugs, reviewing code, evaluating architecture/caching/auth/concurrency trade-offs, handling webhooks, payments or multi-tenant data, hardening a deployment, or before accepting a workaround or claiming work is done.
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

## 5. The Three Questions (Data, Money & Public Endpoints)

**Raise these risks yourself, before anyone asks.** Ask all three on every change that reads shared data, moves money or state, or can be reached from outside — above all on code an agent wrote.

| Question | What it catches | Usual fix |
|---|---|---|
| **1. Whose data is this?** | One tenant or user seeing another's data through a shared cache key, an unscoped query, or a guessed ID | Put the tenant/user in the cache key and the query; check ownership of the record, not only that someone is logged in |
| **2. What if this runs twice?** | Double credit, duplicate rows, or repeated emails after a retry, a double-click, or a redelivered webhook | An idempotency key backed by a unique constraint, or a status check under a row lock in the same transaction |
| **3. Who can call this?** | Forged webhooks, and logged-in users doing what only an owner or admin may do | Verify the webhook signature; authorize the action, not only the session; take amounts and roles from your own records, never from the request |

```python
# ❌ BAD: anyone can post "PAID", and every repeat adds the money again
def handle_payment(request):
    top_up = find_top_up(request.data["reference"])
    top_up.student.add_balance(request.data["amount"])
    send_receipt(top_up)

# ✅ GOOD: forged calls are rejected, repeats do nothing, the amount is ours
def handle_payment(request):
    verify_signature(request)                                  # 3. who can call this?
    with db.transaction():
        top_up = lock_top_up(request.data["reference"])        # 2. what if this runs twice?
        if top_up.is_paid or request.data["status"] != "PAID":
            return
        top_up.mark_paid()
        top_up.student.add_balance(top_up.amount)              # stored amount, not the request's
        queue_receipt_after_commit(top_up)
```

- **A transaction is not idempotency.** It undoes a call that failed; it does nothing about a second call that succeeds.
- **A signature that is sent but never checked protects nothing.** Reject the request before touching any data.
- **A background worker has no logged-in user.** Tenant filters that read the session find nothing or everything there. Pass the tenant ID into the job, scope every query with it, and fail when it is missing.
- **A retried job starts again from the first row.** Upsert on a unique index instead of inserting, commit per chunk, and record the rows that failed.
- **Write the answer down.** One line per question in the PR, each naming the test that proves it: two tenants, the same request twice, a caller without permission.

### How to Break It (Before You Approve It)

**"Does it work?" is the author's question. The reviewer's question is "how do I break it?"** Before approving a change, or calling your own done, spend two minutes as an attacker with a normal account and browser dev tools:

| Try to… | How | It holds when |
|---|---|---|
| **See someone else's data** | Change the ID in the URL or request body | Ownership is checked on the record, not only the login |
| **Get it for free** | Add `status=paid`, `total=0`, `role=admin`, or `user_id=1` to the form | Only validated fields are saved; the server sets status, price, role, and owner |
| **Use odd numbers** | Send `0`, `-5`, `999999`, or an empty value | Type, minimum, and maximum are validated |
| **Take the last one twice** | Send two requests at the same moment | Check and write happen in one transaction under a lock |
| **Hold it forever** | Start, then never pay or finish | Unfinished work expires and gives back what it reserved |
| **Skip a step** | Call the final URL directly | Every step checks the state it depends on |

Turn each attack that works into a failing test first, then fix it. **Attack only your own code, in a local or test environment.**

Deploying it, or touching a Dockerfile, port, or firewall rule? Read `references/deployment-hardening.md`.

---

## 6. Proof-Based Completion Gate

**Never claim "done", "fixed", or "production-ready" based on reading your own diff.**

1. Run the relevant checks **after your final edit** (typecheck, linter, unit/integration tests, or reproducible curl/CLI command).
2. Report **only what you directly observed** from tool output — exact commands, pass/fail counts, and skipped or mocked scope.
3. If something cannot be tested in the current environment (e.g., production CDN rules, live webhooks), state that explicitly as an unverified boundary.

---

## Rationalization Red Flags (STOP Immediately)

- ❌ *"Disabling cache/checks everywhere is safer for now"* → Broad disabling hides bugs and degrades the whole system; scope the fix to the exact boundary.
- ❌ *"It compiles, so the edge cases are probably fine"* → Compilers don't catch stale caches, race conditions, or swallowed errors.
- ❌ *"The user asked for this workaround, so I shouldn't question it"* → Senior engineers warn about sharp edges before cutting.
- ❌ *"I tested it and it works"* → You tested the happy path. Now try to get it for free, or to see someone else's data.
- ❌ *"The provider signs its webhooks, so we're covered"* → Only if this code verifies the signature. Find the check or add it.
- ❌ *"Tests passed earlier before my last cleanup edit"* → Stale verification is zero verification. Re-run after the last edit.
