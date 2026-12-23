'use strict';

// Keyword routing from a user prompt to the skill worth reading. It is a *hint*, never a gate:
// keywords cannot tell "git clean" from an ambiguous "make it clean" request, so every hint is
// phrased conditionally ("if you are ...") and the model makes the final call. Words that are
// common outside software work (why, class, layer, dry, repository, fix) are deliberately absent
// or only accepted in a qualified form.

const anyWord = (...alternatives) => new RegExp(`\\b(?:${alternatives.join('|')})\\b`, 'i');

const SKILL_ROUTES = [
  {
    skill: 'clarify-before-build',
    patterns: [
      anyWord(
        'simple', 'simpel', 'sederhana', 'basic', 'quick(?:ly)?', 'proper',
        'production[- ]ready', 'siap produksi', 'make it work',
        // "git clean", "clean up" and "clean code/architecture" are not scope-ambiguity.
        '(?<!git\\s+)clean(?![\\s-](?:up|code|architecture)\\b)',
      ),
    ],
    hint: 'Scope words detected. If the request is genuinely ambiguous in a way that changes the '
      + 'structure, ask ONE question or state your assumptions before coding; if it is already '
      + 'clearly scoped, just proceed.',
  },
  {
    skill: 'rigorous-engineering',
    patterns: [
      anyWord(
        'debug(?:ging)?', 'bugs?', 'bugfix(?:es)?', 'regressions?', 'crash(?:es|ed|ing)?',
        'errors?', 'exceptions?', 'stack ?trace', 'traceback', 'broken', 'fail(?:s|ed|ing|ures?)?',
        'flaky', 'race conditions?', 'deadlocks?', 'concurren\\w+', 'stale', 'cach(?:e|es|ed|ing)',
        'swr', 'auth(?:entication|orization)?', 'security', 'vulnerab\\w+', 'review', 'audit',
        'trade-?offs?', 'workaround', 'band-?aid', 'hotfix', 'root cause', 'retr(?:y|ies)',
        'backoff', 'timeouts?', 'idempoten\\w+', 'transactions?', 'webhooks?', 'payments?',
        'multi-?tenan(?:t|cy)', 'rootless', 'distroless', 'dockerfile', 'allow-?lists?', 'white-?lists?',
        'galat', 'kesalahan', 'gagal',
      ),
    ],
    hint: 'Debugging/review/risky-boundary vocabulary detected. If this is a fix, a review, or a '
      + 'failure-prone boundary: find the root cause, audit failure modes, challenge weak '
      + 'premises, and verify after the last edit.',
  },
  {
    skill: 'testing-principles',
    patterns: [
      anyWord(
        'tests?', 'testing', 'e2e', 'end[- ]to[- ]end', 'tdd', 'mocks?', 'mocking', 'stubs?',
        'fakes?', 'spy', 'spies', 'assert(?:ion)?s?', 'coverage', 'pytest', 'jest', 'vitest',
        'junit', 'rspec', 'phpunit', 'pengujian', 'menguji', 'tes',
      ),
    ],
    hint: 'Testing vocabulary detected. If you are writing or fixing tests, read the testing '
      + 'skill first.',
  },
  {
    skill: 'solid-principles',
    patterns: [
      /\bSOLID\b/,
      anyWord(
        'solid principles?', 'single[- ]responsibility', 'open[/-]closed', 'liskov',
        'interface segregation', 'dependency (?:inversion|injection)', 'inherit(?:ance|s|ed)?',
        'subclass(?:es)?', 'superclass(?:es)?', 'polymorphi\\w+', 'abstract class(?:es)?',
        'coupling', 'cohesi\\w+', 'god (?:class|object)',
      ),
      // A bare "class" is mostly CSS or syntax; require a design verb nearby.
      /\b(?:design|refactor|split|extract|decouple|restructure)\w*\b[^.\n]{0,40}\bclass(?:es)?\b/i,
    ],
    hint: 'Class/OOP design vocabulary detected. If you are designing or refactoring classes or '
      + 'interfaces, read the SOLID skill first.',
  },
  {
    skill: 'design-patterns',
    patterns: [
      anyWord(
        'design patterns?', 'factory', 'factories', 'abstract factory', 'builder pattern',
        'singletons?', 'adapter pattern', 'decorator pattern', 'facade', 'proxy pattern',
        'observer(?: pattern)?', 'strategy pattern', 'command pattern', 'template method',
        'repository pattern', 'pub[/ ]?sub', 'event bus', 'gang of four', 'gof',
      ),
    ],
    hint: 'Pattern vocabulary detected. If you are choosing or applying a pattern, check that the '
      + 'problem really recurs before adding it.',
  },
  {
    skill: 'architecture-principles',
    patterns: [
      anyWord(
        'architect(?:ure|ural)?', 'arsitektur', 'system design', 'service boundar(?:y|ies)',
        'module boundar(?:y|ies)', 'hexagonal', 'ports? (?:and|&) adapters', 'microservices?',
        'monolith', 'module structure', 'project structure', 'folder structure', 'cqrs',
        'event[- ]driven', 'event sourcing', 'bounded contexts?', 'ddd', 'layered',
        '(?:service|domain|data|presentation|application|persistence|infrastructure|business)[- ]layers?',
      ),
    ],
    hint: 'Architecture vocabulary detected. If you are structuring modules, layers, or services, '
      + 'read the architecture skill first.',
  },
  {
    skill: 'dry-kiss-yagni',
    patterns: [
      anyWord(
        'dry(?![- ]run)', 'kiss', 'yagni', 'duplicat\\w+', 'copy[- ]?paste[d]?',
        'over[- ]?engineer\\w*', 'premature (?:abstraction|optimization|generalization)',
        'bloat\\w*', 'boilerplate', 'unnecessary (?:abstraction|complexity)', 'simplif\\w+',
      ),
    ],
    hint: 'Duplication/over-engineering vocabulary detected. If you are pruning or abstracting, '
      + 'read the DRY/KISS/YAGNI skill first.',
  },
  {
    skill: 'clean-code',
    patterns: [
      anyWord(
        'clean[- ]code', 'refactor\\w*', 'refaktor\\w*', 'naming', 'readab\\w+', 'code quality',
        'code smells?', 'function size', 'long functions?', 'nested (?:if|conditionals?)',
        'guard clauses?', 'magic numbers?', 'spaghetti', 'god (?:file|function)', 'idiomatic',
        'pythonic', 'pep ?8', 'psr-?12', 'effective go', 'lint(?:er|ing)?', 'style guide',
      ),
    ],
    hint: 'Readability/refactoring vocabulary detected. If you are naming, restructuring, or '
      + 'refactoring code, read the clean-code skill first.',
  },
];

function matchSkillRoutes(prompt) {
  if (!prompt) return [];
  return SKILL_ROUTES.filter((route) => route.patterns.some((pattern) => pattern.test(prompt)));
}

module.exports = { SKILL_ROUTES, matchSkillRoutes };
