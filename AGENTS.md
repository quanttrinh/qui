# Agent guide

`qui` is a Material Design 3 web component library on Stencil v5 and Panda CSS, with an Astro site that shows it in use. The owner is its only consumer, so a breaking change is fine once they approve it.

Read before you start:

- [DESIGN.md](DESIGN.md): before changing how a component or app looks, moves or is coloured. It holds the approved design and what the owner rejected.
- [ARCHITECTURE.md](ARCHITECTURE.md): before changing controllers, context, mixins, forms, option lists, styles or the Stencil build, and before proposing a new library or Stencil feature. It holds the reasons, the upstream bugs and the alternatives already measured.
- [packages/qui/src/components/README.md](packages/qui/src/components/README.md): before adding a component or changing its public API.
- [README.md](README.md): setup, commands, and commit and PR title format.

## Approach

- **Platform first.** Prefer a native API, then Stencil, then a dependency already installed, then a proven library. Write custom code last, and delete it when one of those covers the case.
- **Small bundles.** Compare the gzip size before and after a change to shared component code.
- **One build.** Scripts are TypeScript that Node runs directly, with erasable syntax only. Fit new needs into the existing build instead of adding a generation step.
- **Evidence.** Check a claim about a browser, Stencil or a library against its source, its docs or a test, and link it when the code depends on it.
- **Preserve behaviour.** Cover a change with a focused test. Ask the owner before breaking public behaviour.

## Code

- Comments explain why, in one line, with at most a link on a second line.
- Fix the cause of a lint or type error. A disable needs its reason on the same line.
- Use logical CSS properties and native `dir`, so right-to-left works without special cases.
- Expose a `part` for anything a consumer may style. Use `data-*` only for the component's own CSS, on one root element.
- A boolean prop defaults to off and is named for the less common case, because HTML turns it on by presence. `tests/boolean-props.unit.test.ts` checks this.
- Connect elements with ARIA element reflection, not generated ids.
- Server-rendered HTML must look the same before and after JavaScript loads. Give a size prop named values that CSS matches as `data-*`. If it must be a number, put it in an attribute and read it with CSS `attr()`, with the default as fallback. `ssr.hydration.integration.test.ts` compares the sizes.
- Set `style` only through `clientStyle()`, because a strict `style-src` blocks inline styles in server-rendered HTML. `ssr.hydrate.unit.test.ts` checks this; list new components there.
- Never hide an element after it is defined, because browsers do not focus hidden elements. `styles-entry.css` lifts Stencil's hiding rule at that point. Implement `focusControl()` with `focusElement()`, and add new form controls to `focus.browser.test.ts`.
- Test files sit beside the source: `*.unit.test.ts` runs in Node, `*.integration.test.ts` covers SSR and hydration, `*.browser.test.tsx` runs in real browsers.

## Checking a change

```sh
mise run check                                      # format, lint, types, unused code, workflows
mise run test -- --project browser <paths>          # focused
mise run test:browsers                              # everything, in all three browsers
```

- Tests load the published files in `dist`. The `mise` tasks rebuild it when a source changed; Vitest alone does not.
- Tests must pass on Linux, where CI runs. Wait for a condition, never for a fixed time.
- For a visual change, look at it in light and dark, with keyboard focus, disabled, in error and with reduced motion. `mise run dev` serves the test page on port 3333, and `mise run dev:site` the example site on port 4321.

A change is finished when these pass, the component's README matches it, and any change a consumer can notice has a changeset in `.changeset/`.

## Tools and workflows

- `mise.toml` is the only place for tool versions and commands. Workflows and git hooks call its tasks.
- After changing a tool version, run `mise lock --platform linux-x64,linux-arm64,macos-arm64`.
- The dev container and GitHub Actions are the supported environments. An Intel Mac needs the `mise.local.toml` from the README; do not commit it or relock there.

## Commits

- Commit locally and **push only when the owner asks**.
- The whole message is one line in Conventional Commits format, for example `fix(qui): keep focus on close`. Add no body and no trailers, such as `Co-authored-by`.
- The author and committer are `Quan Trinh <44539970+quanttrinh@users.noreply.github.com>`.
- The hooks run `mise run check` and validate the message. Fix what they report instead of skipping them.
