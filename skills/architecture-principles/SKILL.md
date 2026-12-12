---
name: architecture-principles
description: Use when designing system structure, splitting modules/services, or when code changes in one place unexpectedly break another.
---

# Architecture Principles

Principles for structuring systems so they're easy to understand, change, and scale.

## Separation of Concerns (SoC)

**Each module has one clearly defined responsibility. Concerns don't bleed into each other.**

```
❌ BAD — Everything in one layer:
  route handler → validates input → runs business logic → queries DB → formats response

✅ GOOD — Each layer has one job:
  Controller  → validates HTTP input, delegates
  Service     → business logic, orchestrates
  Repository  → data access only
  Serializer  → formats output
```

**Boundary test:** Can you change the database without touching business logic? Can you change the API format without touching domain logic? If no → concerns are mixed.

---

## Layered Architecture

**Dependencies flow one way: outer layers depend on inner layers, never the reverse.**

Read the arrows as "depends on". Do not draw this as a vertical stack — a stack suggests each layer depends on the one below it, which would make Domain depend on Infrastructure.

```
Presentation ──► Application ──► Domain ◄── Infrastructure
HTTP, CLI        Use cases       Rules,       DB, email, queues, APIs
                                 entities,    (implements interfaces
                                 interfaces   declared by Domain)

Rule: Domain knows NOTHING about Infrastructure (it has no outgoing arrows).
      Infrastructure implements the interfaces Domain declares.
```

---

## Hexagonal Architecture (Ports & Adapters)

**Core business logic is isolated. External systems plug in via adapters.**

```
         [ HTTP API ]  [ CLI ]  [ Tests ]
               ↓          ↓        ↓
          ┌────────────────────────┐
          │      Application       │ ← Ports (interfaces)
          │    (Business Logic)    │
          └────────────────────────┘
               ↓          ↓        ↓
         [ PostgreSQL ] [ Redis ] [ SendGrid ]
                     (Adapters)
```

**Benefit:** Swap any external system (DB, email provider) without changing business logic. Business logic is testable with no infrastructure.

---

## CQRS — Command Query Responsibility Segregation

**Separate the model that changes state (Commands) from the model that answers questions (Queries) — once their needs diverge.**

```python
# Fine for most apps: one service while reads and writes share the same shape
class UserService:
    def create_user(self, data): ...       # command
    def update_email(self, id, email): ... # command
    def find_by_id(self, id): ...          # query
    def search_users(self, query): ...     # query — often needs different optimization

# CQRS: split when the read side needs its own shape or scaling
class UserCommandService:
    def create(self, data: CreateUserDTO) -> None: ...
    def update_email(self, id: int, email: str) -> None: ...

class UserQueryService:
    def find_by_id(self, id: int) -> UserView: ...
    def search(self, query: str) -> list[UserView]: ...
```

**Signals to adopt it:** read and write models need different shapes; reads outnumber writes by orders of magnitude; search/reporting queries keep bending the write model out of shape.

**Benefits:** Read and write models evolve independently. The query side can use caching, denormalized views, or read replicas without affecting write logic.

> **Note:** Full CQRS (separate stores, eventual consistency) is a large step. Splitting one service class into two is only command-query separation at class level — do it when it clarifies the code, not as a ritual.

---

## Event-Driven Architecture

**Publish a fact ("order placed") and let other modules react — instead of the publisher calling every reaction directly.**

```python
# Before: OrderService knows every downstream reaction
class OrderService:
    def place_order(self, order):
        self.db.save(order)
        self.email_service.send_confirmation(order)
        self.analytics.track_order(order)
        self.warehouse.notify(order)

# After: the publisher records one fact; reactions subscribe independently
class OrderService:
    def place_order(self, order):
        with self.db.transaction():
            self.db.save(order)
            self.outbox.add("order.placed", order.id)  # same transaction — see "Costs" below

email_service.on("order.placed", send_confirmation)
analytics.on("order.placed", track_order)
warehouse.on("order.placed", notify)
# Adding a reaction needs no change to OrderService.
```

**Good fit:** side effects that may happen *after* the main action and can fail or retry independently — email, analytics, search indexing, cache invalidation.

**Poor fit:** steps that must succeed or fail *together* with the main action — charging a card, reserving stock. Keep those explicit (a direct call, or an orchestrated saga with compensation) instead of hiding them behind a fire-and-forget subscriber.

**Costs you accept — the coupling does not vanish, it becomes implicit:**
- **Dual write:** `db.save()` followed by `bus.publish()` can fail between the two calls. Write the event to an *outbox* in the same transaction, then relay it.
- **Delivery is usually at-least-once** → handlers must be idempotent. Ordering across events is rarely guaranteed.
- **Subscribers depend on the event schema** — version it like a public API.
- **Flow is harder to trace** — invest in correlation IDs, structured logs, and dead-letter handling.

---

## High Cohesion, Low Coupling

| Concept | Goal | Smell |
|---------|------|-------|
| **High Cohesion** | Things that change together, live together | Feature spread across 10 files |
| **Low Coupling** | Modules communicate through narrow interfaces | One module importing 20 things from another |

```python
# ❌ HIGH COUPLING: Order module reaches into User internals
class OrderService:
    def place(self, user_id):
        user = UserRepository().find(user_id)
        address = user._private_address_data["street"]  # Reaching in!

# ✅ LOW COUPLING: Order asks for what it needs through interface
class OrderService:
    def place(self, user_id):
        address = self.user_service.get_shipping_address(user_id)  # Clean contract
```

---

## Law of Demeter (Don't Talk to Strangers)

**A method should only call methods on: itself, its parameters, objects it creates, its direct fields.**

```python
# ❌ BAD: Chain of knowledge (fragile)
balance = order.get_customer().get_wallet().get_balance()

# ✅ GOOD: Ask the direct collaborator
balance = order.get_customer_balance()  # Customer encapsulates wallet
```

---

## Package / Module Organization

**Two valid strategies — pick one, be consistent:**

| Strategy | Structure | Best for |
|----------|-----------|----------|
| **By Layer** | `controllers/`, `services/`, `repos/` | Small teams, simple CRUD apps |
| **By Feature** | `orders/`, `users/`, `billing/` | Growing apps, team ownership |

**By feature usually scales better** as the app and team grow — all order code lives in `orders/`, so changes stay contained. But an existing codebase's convention beats this preference.

---

## When NOT to Apply

**Structure has a cost. Pay it when the pain shows up, not on day one.**

| Situation | Guidance |
|-----------|----------|
| Small CRUD app, one team, one database | Plain layers (controller → service → repository) are enough. Skip CQRS, events, and hexagonal ceremony. |
| Only one implementation of a boundary | Add a port/interface at real I/O boundaries (DB, network, clock, filesystem) — a test fake is the *second* implementation. Don't add one for pure in-process logic. |
| Prototype / proof of concept | Keep modules honest, skip the layers; restructure once the shape settles. |
| The codebase already has a structure | Follow it — consistency beats the "better" layout. |

---

## Quick Architecture Checklist

- [ ] Can I describe each module's responsibility in one sentence?
- [ ] Does the domain layer have zero imports from infrastructure?
- [ ] Can I test business logic without a database or HTTP server?
- [ ] Does changing a database table require changes outside the repository?
- [ ] Are module boundaries obvious from the folder structure?
- [ ] If reads and writes have diverged in shape or scale, are they separated (CQRS)?
- [ ] Are events used only for reactions that can fail or retry independently — not for steps that must succeed with the main action?
