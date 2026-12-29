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

Install [aube](https://aube.sh/) 2.14 (`mise use -g aube`, or
`cargo install --locked aube` on Intel Macs, which have no prebuilt release).
aube installs the Node.js version pinned by `devEngines.runtime` in
`package.json` (Node 26) on first use, so Node needs no separate setup. The
lockfile is `pnpm-lock.yaml`, which aube reads and writes natively and Renovate
can update. The devcontainer (`.devcontainer/`) installs the same pinned aube
from `scripts/tools/aube.env`.

```sh
aube install

aube run build      # build all packages
aube run test       # run the library tests
aube run lint
aube run fmt:check
```

`aubr <script>` is short for `aube run <script>` and installs missing
dependencies first. Tooling scripts are TypeScript run directly by Node's type
stripping (`node script.ts`), so they must use erasable syntax only.

`aube run lint` runs Oxlint on the whole repository with one config
(`oxlint.config.ts`). It uses Oxlint's correctness, suspicious and perf
categories plus the type-aware typescript-eslint recommended rules, and type
checks every file, so there is no separate `tsc` step. `packages/qui/src` adds
the Stencil and Panda plugin presets; Panda rules load through
`packages/qui/tooling/plugins/pandacss/oxlint.ts`, so they lint against the
package's actual tokens.

```sh
aube run dev        # Stencil dev server for packages/qui
aube run build:ui
```

The SSR tests read the built `dist/ssr`, so run `aube run build` before `aube run test`.

See [`packages/qui/README.md`](./packages/qui/README.md) for installation, server
rendering, styling and Panda integration.
