# Commit Message Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).

## Format

```
<type>(<scope>): <short summary>

[optional body]

[optional footer(s)]
```

## Types

| Type | When to use |
|------|-------------|
| `feat` | Adding a new skill, rule, or plugin support |
| `fix` | Fixing incorrect principle, bad example, or typo |
| `docs` | README, CONTRIBUTING, or non-skill documentation |
| `refactor` | Restructuring skill content without changing meaning |
| `chore` | Package.json, CI, tooling, non-content changes |
| `release` | Version bump |

## Scopes

| Scope | Examples |
|-------|---------|
| `skill/<name>` | `skill/solid-principles`, `skill/clean-code` |
| `rules` | Changes to always-on rules |
| `plugin` | plugin.json, platform manifests |
| `npm` | package.json, publishing config |
| `ci` | GitHub Actions, workflows |
| `cli` | `bin/`, `lib/`: the `npx clean-principles` installer |
| `hooks` | `hooks/`: lifecycle hooks and the skill router |
| `test` | `test/`: the test suite |

## Examples

```
feat(skill/solid-principles): add ISP interface segregation example

fix(skill/clean-code): correct function parameter count rule (≤3, not ≤4)

docs(readme): add Windsurf installation instructions

feat(rules): add no-magic-numbers rule to core-principles

chore(npm): update package.json homepage url

feat(plugin): add Kimi plugin manifest

release: bump version to 1.1.0
```

## Rules

- **Summary line**: max 72 characters, imperative mood ("add", not "added" or "adds")
- **Body**: explain *why*, not *what* — the diff shows what
- **Breaking changes**: add `!` after type/scope and `BREAKING CHANGE:` in footer
- **Reference issues**: `Closes #123` or `Refs #123` in footer

# Development

Node 18 or newer. There are no runtime dependencies.

```bash
npm test                # installer, hooks, router and consistency tests (node:test)
npm run build           # regenerate the files that are generated from rules/source/
npm run check           # fail if a generated file or a manifest version is stale
npm run sync:versions   # copy the version in package.json into every plugin manifest
```

CI runs `npm run check` and `npm test` on Node 18, 20, 22 and 24. `npm publish` runs both first.

## Changing the always-on rules

Edit `rules/source/core-principles.md` only, then run `npm run build` and commit the regenerated `AGENTS.md`, `CLAUDE.md`, `rules/core-principles.md` and `.cursor/rules/clean-principles.mdc` together with it. Those four files are copies; a test fails if one differs from the source. The rules are loaded into every session, so a test also caps their size: raise that limit on purpose, in the same change.

## Adding a skill

Create `skills/<name>/SKILL.md` whose frontmatter has a `name` equal to the directory and a one-line `description` starting with "Use when". The tests then tell you what else is missing:

- a route in `hooks/lib/skill-routes.cjs` (keywords and a conditional hint),
- a row in the skill table of `rules/source/core-principles.md` (then `npm run build`),
- a row and link in the README skill table,
- the skill's display name in every manifest `description` (the list in `test/manifests.test.js` needs the new name too).

Keep `SKILL.md` at 300 lines or fewer; move long reference material to `skills/<name>/references/`.

## Releasing

Bump `version` in `package.json`, run `npm run sync:versions`, then `npm run check && npm test`, and commit as `release: bump version to X.Y.Z`.

## Recording a verification run

When you run a skill pack against a real agent client by hand, add or refresh its row in the README "Verification" table: date, package version, client version **and the model**, together. A result for one model says little about another, so a row without the model is not a complete record.
