# qui workspace

Monorepo for the `qui` Material Design 3 web components.

| Path                             | Purpose                                         |
| -------------------------------- | ----------------------------------------------- |
| [`packages/qui`](./packages/qui) | `@quanttrinh/qui`: components, theme and CSS    |
| [`apps/site`](./apps/site)       | Example site: components, docs and full screens |

[`ARCHITECTURE.md`](./ARCHITECTURE.md) explains how the library is built and why,
[`DESIGN.md`](./DESIGN.md) defines how it looks, and [`AGENTS.md`](./AGENTS.md)
holds the working rules for coding agents.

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
message. The `PR title` check validates it, and the local
`commit-msg` hook validates individual commits before they are created.

Keep the repository's merge settings on **Squash and merge** only, with the
squash commit message defaulting to the **pull request title**. Bots follow the
same format: Renovate is configured with semantic commits, the Changesets
release PR is titled `chore: version packages`, and the AI PR description
workflow generates a Conventional Commit title.

## Releases

Merging the `chore: version packages` PR publishes the package and creates a
GitHub release from its changelog.

For a beta or release candidate, run `node_modules/.bin/changeset pre enter beta`
(or `rc`) and merge `.changeset/pre.json`. To move from beta to `rc`, change the
tag in that file. Run `changeset pre exit` the same way to release the stable
version. While `main` is in prerelease mode, it cannot publish stable versions.

## Development

Open the repository in its dev container (`.devcontainer/`), which installs
everything. Without it, install [mise](https://mise.jdx.dev/) and run:

```sh
mise install     # Node, aube and the other tools, as locked in mise.lock
mise run setup   # dependencies and git hooks
```

`mise.toml` is the only place that pins tools and defines commands. GitHub
Actions and the git hooks run the same tasks:

```sh
mise tasks                  # list every task
mise run dev                # component dev server on port 3333
mise run dev:site           # example site on port 4321
mise run build
mise run check              # formatting, lint, unused code and workflow files
mise run setup:browsers     # once, before the first test run
mise run test               # library tests
mise run test:browsers      # the same tests in Chromium, Firefox and WebKit
```

Tasks that need the built library build it first, and skip that when nothing changed.

The package manager is [aube](https://aube.sh/). Its lockfile is
`pnpm-lock.yaml`, which Renovate can update. After changing a tool version, run
`mise lock`.

aube has no Intel Mac build. There, install Rust and create `mise.local.toml`:

```toml
[settings]
disable_tools = ["aube"]

[tools]
"cargo:aube" = "2.14.0"
```

Tooling scripts are TypeScript run directly by Node's type
stripping (`node script.ts`), so they must use erasable syntax only.

`mise run check` runs Oxlint on the whole repository with one config
(`oxlint.config.ts`). It uses Oxlint's correctness, suspicious and perf
categories plus the type-aware typescript-eslint recommended rules, and type
checks every file, so there is no separate `tsc` step. `packages/qui/src` adds
the Stencil and Panda plugin presets; Panda rules load through
`packages/qui/tooling/oxlint-panda.ts`, so they lint against the
package's actual tokens.

See [`packages/qui/README.md`](./packages/qui/README.md) for installation, server
rendering, styling and Panda integration.
