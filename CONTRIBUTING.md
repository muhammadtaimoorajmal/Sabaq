# Contributing to Sabaq

Thank you for helping make Sabaq better. This guide explains how to contribute; the [roadmap](docs/roadmap.md) shows what is being built and in what order.

## Ground rules

1. **Users first.** Every interface change should be justified by user research, a usability finding or an established design principle. Record significant decisions in [`docs/decisions/`](docs/decisions/README.md).
2. **Accessibility is not optional.** Every screen must work with a keyboard alone, with a screen reader, at 200% zoom, in dark and high-contrast themes, and in right-to-left languages.
3. **Documentation tells the truth.** Describe what exists, not what is planned.
4. **Research data stays anonymous.** Participants are referred to as P1, P2 and so on. Never commit names, student IDs, contact details or recordings.
5. **Never commit secrets.** Keep credentials in local `.env` files; only `.env.example` is tracked.

## Workflow

The repository has one branch, `main`. Work lands there in small, verified steps, each one passing `npm run check`, the end-to-end tests and continuous integration.

1. Open or pick an issue. Use the **Usability finding** form for anything confusing, slow or inaccessible.
2. Fork the repository and make the change in your fork. Run `npm run check` (and `npm run test:e2e` for interface changes) before pushing. Git hooks already format and lint staged files and validate your commit message.
3. Open a pull request against `main` using the template. Continuous integration must pass before it is merged.

## Verifying a change locally

Use Node.js 22.12 or newer (the version in `.nvmrc`), then run `npm ci` once to install the exact locked dependencies. `npm run check` is the same gate continuous integration applies, run in this order:

1. `format:check` and `lint`: Prettier formatting and ESLint, with no warnings allowed.
2. `lint:md`, `lint:links`, `lint:progress`, `lint:research` and `lint:secrets`: Markdown style, working links, roadmap progress, research evidence and a scan for committed secrets.
3. `typecheck`, `test` and `build`: strict TypeScript, unit tests with coverage, and production builds of every workspace.
4. `size`: the first-page bundle stays within its budget.

For a documentation-only change, `npm run lint:md && npm run lint:links && npm run lint:secrets` gives the same answer in a few seconds. Changes to the interface also need `npm run test:e2e`, which runs the end-to-end and accessibility tests against a fresh build.

## Dependencies

Dependencies are pinned to exact versions. They are not updated by bot pull requests: `npm run deps:outdated` lists what is newer, and updates are applied on `main` together, tested like any other change. Packages that must move together (for example the TanStack Query packages) are updated in one step, and major versions wait until every tool that depends on them supports them (see the notes in `.github/dependabot.yml`).

## Commit messages

Sabaq uses [Conventional Commits](https://www.conventionalcommits.org/) with the affected area as the scope:

```text
feat(timeline): add overdue section to the Today screen
fix(auth): announce password errors to screen readers
docs(research): add student interview guide
test(shared): cover extension mismatch in the submission checker
ci: cache npm dependencies
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.

## Code style

TypeScript runs in strict mode. Formatting (Prettier), linting (ESLint with accessibility rules) and documentation checks (markdownlint and the link checker) are automated, so style is never a matter of debate in review. Install the editor extensions recommended in `.vscode/extensions.json` to get the same feedback while you type.
