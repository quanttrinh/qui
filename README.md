# qui workspace

Monorepo for the `qui` Material Design 3 web components.

| Path                                         | Purpose                                      |
| -------------------------------------------- | -------------------------------------------- |
| [`packages/qui`](./packages/qui)             | `@quanttrinh/qui`: components, theme and CSS |
| [`apps/control-plane`](./apps/control-plane) | SSR rendering service built on Stencil's SSR |
| [`apps/ui`](./apps/ui)                       | Astro app that consumes the library          |

## Commit messages

This repository uses [Conventional Commits](https://www.conventionalcommits.org/)
for every change that lands on `main`:

```
<type>(<optional scope>): <description>
```

Allowed types: `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`,
`refactor`, `revert`, `style`, `test`.

Examples:

```
feat(qui): add button variant
fix: prevent duplicate registration
chore(deps): update dependency oxlint to v1.89.0
```

Because pull requests are squash-merged, the PR title becomes the commit
message. The `Commit Message / PR title` check validates it, and the local
`commit-msg` hook validates individual commits before they are created.

Keep the repository's merge settings on **Squash and merge** only, with the
squash commit message defaulting to the **pull request title**. Bots follow the
same format: Renovate is configured with semantic commits, the Changesets
release PR is titled `chore: version packages`, and the AI PR description
workflow generates a Conventional Commit title.

## Development

```sh
bun install

bun run build       # build all packages
bun run test        # run the library tests
bun run lint
bun run fmt:check
```

`bun run lint` runs Oxlint on `packages/qui/src`. The Panda rules are loaded through
`packages/qui/tooling/plugins/pandacss/oxlint.mjs`, so they lint against the package's
actual tokens and recipes.

```sh
bun run --cwd packages/qui dev
bun run build:ui
```

The SSR tests read the built `dist/ssr`, so run `bun run build` before `bun run test`.

See [`packages/qui/README.md`](./packages/qui/README.md) for installation, server
rendering, styling and Panda integration.
