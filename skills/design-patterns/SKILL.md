---
name: design-patterns
description: Use when solving recurring structural or behavioral design problems — recognizing when code needs a proven pattern like factory, observer, strategy, or repository.
---

# Design Patterns

Proven solutions to recurring design problems. Use patterns when you recognize the problem — not to show cleverness.

> **Warning:** Patterns add complexity. Only apply when the problem is actually recurring.

> **Language note:** Most patterns come from class-based languages. Where functions are first-class (Python, JS/TS, Go, Kotlin), Strategy, Command, Observer, and Factory are often just a function or a dict of functions — don't build a class hierarchy where a callable will do. The examples below are Python.

## Creational — How Objects Are Created

### Factory
**Problem:** Caller shouldn't know which concrete class to instantiate.
```python
# Instead of: notification = EmailNotification(msg)
# Use: notification = NotificationFactory.create("email", msg)

class NotificationFactory:
    _registry = {"email": EmailNotification, "sms": SMSNotification}

    @classmethod
    def create(cls, kind: str, message: str) -> Notification:
        if kind not in cls._registry:
            raise ValueError(f"Unknown notification kind: {kind}")
        return cls._registry[kind](message)
```
> This is a *Simple (static) Factory*. GoF's **Factory Method** is the subclass variant: a base class declares `create_notification()` and subclasses override it to choose the concrete class. Reach for that only when such a hierarchy already exists; a registry of callables is usually enough.

### Builder
**Problem:** Object needs many optional parameters (telescoping constructor).
```python
# Instead of: Query(table, cols, where, limit, offset, order, joins)
query = (QueryBuilder("users")
    .select("id", "name")
    .where("active = true")
    .limit(10)
    .build())
```

### Singleton
**Problem:** Exactly one instance needed (config, connection pool).
```python
# Python idiom: a module is already a singleton — build the instance once, at import time.
# config.py
settings = Settings.load()      # elsewhere: from config import settings
```
If creation must be lazy, guard it with a lock (double-checked):
```python
import threading

_lock = threading.Lock()
_pool: ConnectionPool | None = None

def get_pool() -> ConnectionPool:
    global _pool
    if _pool is None:
        with _lock:
            if _pool is None:
                _pool = ConnectionPool.connect()
    return _pool
```
⚠️ A singleton is still global state. Prefer passing the instance in (dependency injection), and avoid it for anything testable — singletons make tests order-dependent.

---

## Data Access — not GoF (from PoEAA / DDD)

### Repository
**Problem:** Decouple business logic from data access.
```python
class UserRepository(ABC):
    @abstractmethod
    def find_by_id(self, id: int) -> User: ...
    @abstractmethod
    def save(self, user: User) -> None: ...

class SQLUserRepository(UserRepository):
    def find_by_id(self, id: int) -> User:
        row = self.db.query("SELECT * FROM users WHERE id = ?", id)
        return User.from_row(row)
```
The second implementation is the in-memory fake your tests use — that is what justifies the interface.

---

## Structural — How Objects Are Composed

### Adapter
**Problem:** Make an incompatible interface work with existing code.
```python
# Legacy system returns dict, new system expects object
class LegacyUserAdapter:
    def __init__(self, legacy_dict: dict):
        self._data = legacy_dict

    @property
    def id(self): return self._data["user_id"]
    @property
    def name(self): return self._data["full_name"]
```

### Decorator
**Problem:** Add behavior without modifying the original class.
```python
class LoggingUserRepository(UserRepository):  # same interface as the repository it wraps
    def __init__(self, inner: UserRepository):
        self._inner = inner

    def find_by_id(self, id: int) -> User:
        logger.info("Finding user %s", id)
        user = self._inner.find_by_id(id)
        logger.info("Found: %s", user)
        return user

    def save(self, user: User) -> None:
        self._inner.save(user)
```

### Facade
**Problem:** Callers must coordinate a complex subsystem — simplify behind one interface.
```python
class PaymentFacade:
    def charge(self, amount: float, card: Card) -> Receipt:
        self.fraud_detector.check(card)       # complex internals
        receipt = self.stripe.charge(amount, card)
        self.audit_logger.log(receipt)
        return receipt
# Caller only knows: facade.charge(amount, card)
```

### Proxy
**Problem:** Control access to an object — add caching, auth, or lazy loading transparently.
```python
class CachedUserRepository(UserRepository):
    def __init__(self, inner: UserRepository, cache: Cache):
        self._inner, self._cache = inner, cache

    def find_by_id(self, id: int) -> User:
        if user := self._cache.get(f"user:{id}"):
            return user
        user = self._inner.find_by_id(id)
        self._cache.set(f"user:{id}", user)
        return user

    def save(self, user: User) -> None:
        self._inner.save(user)
        self._cache.delete(f"user:{user.id}")  # a cache that never invalidates serves stale data
```
**Decorator vs Proxy:** same shape (wrap an object with the same interface), different intent. A Decorator *adds behavior* that the caller opts into by composing it; a Proxy *controls access* to its subject (caching, auth, lazy loading) and is meant to be invisible to the caller.

---

## Behavioral — How Objects Communicate

### Observer / Event
**Problem:** Notify multiple objects when state changes, without tight coupling.
```python
from typing import Any, Callable

class EventBus:
    def __init__(self):
        self._handlers: dict[str, list[Callable[[Any], None]]] = {}

    def subscribe(self, event: str, handler: Callable[[Any], None]) -> None: ...
    def publish(self, event: str, data: Any) -> None: ...

# OrderService doesn't know about EmailService, InventoryService, etc.
event_bus.publish("order.placed", order)
```

### Strategy
**Problem:** Swap algorithms at runtime.
```python
class PaymentProcessor:
    def __init__(self, strategy: PaymentStrategy):
        self._strategy = strategy

    def charge(self, amount: float):
        self._strategy.process(amount)  # Stripe, PayPal, Crypto — all the same interface
```
In Python/JS the strategy can simply be a function: `PaymentProcessor(process=stripe_charge)`.

### Command
**Problem:** Encapsulate requests as objects (for undo/queue/logging).
```python
class Command(ABC):
    @abstractmethod
    def execute(self): ...
    @abstractmethod
    def undo(self): ...

class MoveCommand(Command):
    def execute(self): self.piece.move(self.destination)
    def undo(self): self.piece.move(self.origin)
```

### Template Method
**Problem:** An algorithm's structure is fixed, but specific steps vary per subclass.
```python
class ReportGenerator(ABC):
    def generate(self) -> str:       # fixed skeleton — subclasses override the steps, not this
        data = self.fetch_data()
        return self.format(data)

    @abstractmethod
    def fetch_data(self) -> list: ...

    @abstractmethod
    def format(self, data: list) -> str: ...

class CSVReport(ReportGenerator):
    def fetch_data(self): return db.query("SELECT ...")
    def format(self, data): return ",".join(str(r) for r in data)
```

---

## Pattern Selection Guide

| Situation | Pattern |
|-----------|---------|
| Creating objects based on type/condition | Factory |
| Complex object construction | Builder |
| Incompatible interface | Adapter |
| Add behavior non-invasively | Decorator |
| Decouple data access | Repository |
| Notify many listeners | Observer |
| Swap algorithms | Strategy |
| Provide simple interface to complex subsystem | Facade |
| Control/cache access to an object | Proxy |
| Fixed algorithm with varying steps | Template Method |
| Undo/queue operations | Command |

## When to Refactor TO a Pattern

| Signal in your code | Introduce |
|---------------------|-----------|
| if/elif grows every time you add a new type | Factory |
| Constructor keeps gaining optional parameters | Builder |
| Need to add logging/caching/auth to many classes | Decorator or Proxy |
| Multiple services react to the same event | Observer |
| Same algorithm, varying steps per subclass | Strategy or Template Method |
| Caller must coordinate many subsystem calls | Facade |
| Operations need undo or async queuing | Command |

## Anti-Pattern Warning

| Pattern abuse | Sign |
|---------------|------|
| Factory for 1 type | Just use `new` |
| Observer with 1 subscriber | Just call the method |
| Singleton everywhere | You're hiding global state |
| Strategy with 1 strategy | Premature flexibility |
| Repository with no test fake and no second store | An interface nobody needs yet |
