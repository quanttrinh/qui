---
"@quanttrinh/qui": patch
---

Eliminate unstyled flashes on client-side routing by adopting one shared constructable stylesheet from `<link data-qui-styles>` on client mounts, and move pre-hydration hiding rules into the Panda design system preset so extended Panda stylesheets include them automatically.
