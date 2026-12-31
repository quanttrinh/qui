---
name: qui
description: Material Design 3 roles on fitted, flat panels where shape and colour show state.
colors:
    primary: "#275c38"
    on-primary: "#ffffff"
    primary-container: "#badbc1"
    on-primary-container: "#1c3523"
    error: "#b02b28"
    on-error: "#ffffff"
    surface: "#e9e9e9"
    surface-container: "#fafafa"
    surface-container-highest: "#dadada"
    on-surface: "#1f1f1f"
    on-surface-variant: "#4e4e4e"
    outline: "#6e6e6e"
    outline-variant: "#cacaca"
    dark-primary: "#95cea2"
    dark-on-primary: "#112416"
    dark-primary-container: "#33503a"
    dark-on-primary-container: "#d2f1d8"
    dark-error: "#ed9b93"
    dark-on-error: "#2b0202"
    dark-surface: "#1e1e1e"
    dark-surface-container: "#2c2c2c"
    dark-surface-container-highest: "#414141"
    dark-on-surface: "#eeeeee"
    dark-on-surface-variant: "#bbbbbb"
    dark-outline: "#8c8c8c"
    dark-outline-variant: "#4e4e4e"
typography:
    title:
        fontFamily: "'Avenir Next', Avenir, 'Segoe UI', Ubuntu, sans-serif"
        fontSize: "17px"
        fontWeight: 500
        lineHeight: 1.43
    body:
        fontFamily: "'Avenir Next', Avenir, 'Segoe UI', Ubuntu, sans-serif"
        fontSize: "14px"
        fontWeight: 400
        lineHeight: 1.43
    label:
        fontFamily: "'Avenir Next', Avenir, 'Segoe UI', Ubuntu, sans-serif"
        fontSize: "14px"
        fontWeight: 500
        lineHeight: 1.43
    caption:
        fontFamily: "'Avenir Next', Avenir, 'Segoe UI', Ubuntu, sans-serif"
        fontSize: "13px"
        fontWeight: 400
        lineHeight: 1.43
rounded:
    seam: "3px"
    control: "9px"
    panel: "12px"
    control-hover: "14px"
    card: "14px"
    item-open: "16px"
    dialog: "18px"
    selected: "20px"
spacing:
    seam: "2px"
    seam-open: "5px"
    inline: "8px"
    inset: "14px"
    stack: "16px"
components:
    button-filled:
        backgroundColor: "{colors.primary}"
        textColor: "{colors.on-primary}"
        typography: "{typography.label}"
        rounded: "{rounded.control}"
        padding: "0 16px"
        height: "40px"
    button-filled-hover:
        rounded: "{rounded.control-hover}"
    button-filled-active:
        rounded: "{rounded.selected}"
    button-tonal:
        backgroundColor: "{colors.primary-container}"
        textColor: "{colors.on-primary-container}"
        rounded: "{rounded.control}"
    button-elevated:
        backgroundColor: "{colors.surface-container-highest}"
        textColor: "{colors.on-surface}"
        rounded: "{rounded.control}"
    button-text:
        textColor: "{colors.primary}"
        rounded: "{rounded.control}"
    button-destructive:
        backgroundColor: "{colors.error}"
        textColor: "{colors.on-error}"
        rounded: "{rounded.control}"
    field:
        backgroundColor: "{colors.surface-container}"
        textColor: "{colors.on-surface}"
        typography: "{typography.body}"
        rounded: "{rounded.control}"
        padding: "0 13px"
        height: "40px"
    tab-plate:
        backgroundColor: "{colors.primary}"
        textColor: "{colors.on-primary}"
        rounded: "{rounded.selected}"
        height: "42px"
    option-selected:
        backgroundColor: "{colors.primary}"
        textColor: "{colors.on-primary}"
        rounded: "{rounded.selected}"
        height: "36px"
    card-filled:
        backgroundColor: "{colors.surface-container-highest}"
        rounded: "{rounded.card}"
    dialog:
        backgroundColor: "{colors.surface-container}"
        rounded: "{rounded.dialog}"
        padding: "18px"
---

<!-- STATUS: approved 2026-12-29. Implemented in every component. -->

# Design System: qui

## Overview

**Creative North Star: "The Fitted Panel"**

Controls are parts of one well-made faceplate: flat surfaces, precise seams, and pieces that visibly fit together. The physical quality comes from how parts meet and respond, so surfaces stay flat and clean. The look is semi-professional: calm enough for dense tools, with enough response to feel handled.

The system keeps Material Design 3 (MD3) colour roles and accessibility behaviour, and replaces MD3's tinted neutrals, uniform pills, Roboto and state-layer look.

**How to use this file.** The frontmatter holds the token values. [.impeccable/reference.html](.impeccable/reference.html) is the approved interactive mockup: open it in a browser, and read its CSS for exact geometry. `.impeccable/design.json` holds shadows, motion and component snippets for tools. If they disagree, this file wins. The mockup demonstrates look and motion only; component behaviour, slots and ARIA stay as the library implements them.

**Key Characteristics:**

- Soft squares at rest; rounder when active
- Groups are fitted sections separated by seams
- One coloured plate glides between tabs
- Untinted graphite or soft grey, with one muted accent
- Shadows only on raised and floating surfaces

## Colors

One muted accent on neutral surfaces. Components use MD3 role names, published as `--md-sys-color-*`; the frontmatter's unprefixed keys are the light scheme and its `dark-` keys are the same roles in the dark scheme.

### Primary

- **Muted Accent** (`primary`): the main action, whatever is selected or on, and focus rings.
- **Quiet Accent** (`primary-container`): tonal buttons and the current page in navigation.

### Neutral

- **Bench** (`surface`): the page.
- **Panel** (`surface-container`): tabs, grouped rows, fields, menus, dialogs. Lighter than the page in both schemes.
- **Raised Tone** (`surface-container-highest`): neutral buttons, filled cards, row and option hover.
- **Ink** (`on-surface`) and **Soft Ink** (`on-surface-variant`): text; labels and helper text use Soft Ink.
- **Edge** (`outline`): boundaries of fields, outlined buttons and cards, and empty checkboxes, radios and switches.
- **Seam Line** (`outline-variant`): decorative separation only, such as the edge of a floating surface.

### Named Rules

**The Colour Means Something Rule.** Accent colour marks the main action or an active state. Everything else is neutral.

**The Untinted Rule.** Neutral surfaces, text and outlines are pure grey. Any visible tint is a defect.

**The Seed Rule.** Values shown are generated from the default seed. `packages/qui/src/utilities/theme/colors.ts` is their source: `--qui-seed` supplies only the accent's hue, chroma is capped, and lightness steps never change. `colors.browser.test.ts` checks contrast across very different seeds; add a pair there when a component introduces one.

## Typography

**Font:** Avenir Next, then Avenir, Segoe UI, Ubuntu, and the platform sans-serif. These are installed fonts, so the bundle ships none.

**Character:** a warm humanist sans, set plainly. Hierarchy comes from weight 500 and Soft Ink more than size.

### Hierarchy

- **Title**: dialog titles.
- **Body**: content and field values. Number fields use tabular figures.
- **Label**: buttons, tabs, accordion headers.
- **Caption**: helper text, errors, card supporting text. Field labels use caption size at weight 500.

Medium (500) is the heaviest weight in the system.

The 1.43 line height leaves room for stacked Vietnamese accents.

## Layout

- Standard controls are 40px high; small is 32px and large is 48px. The tab panel is 42px.
- Related rows sit 2px apart as one block. Unrelated groups sit 16px apart. Buttons in a row sit 8px apart and wrap.
- Row and accordion content is inset 14px.

## Elevation & Depth

Surfaces are flat; tone separates them. Shadows are soft and neutral, and appear only on the raised card and on surfaces that float above the page.

### Shadow Vocabulary

- **Raised** (`0 1px 2px rgb(0 0 0 / 0.12), 0 5px 12px -5px rgb(0 0 0 / 0.22)`): elevated card.
- **Floating** (`0 0 0 1px <outline-variant>, 0 8px 20px -8px rgb(0 0 0 / 0.35)`): menus, option lists, popovers.
- **Dialog** (`0 0 0 1px <outline-variant>, 0 14px 32px -14px rgb(0 0 0 / 0.45)`): dialogs.

### Named Rules

**The Flat Control Rule.** Buttons stay in place and flat, including the `elevated` variant, which is a neutral fill. Response comes from corner radius and tone.

## Shapes

**The Shape Is State Rule.** A control is a soft square at rest and gets rounder as it becomes active: 9px at rest, 35% of its height on hover, 50% when pressed or selected.

**The Fitted Group Rule.** A group is one panel with 12px outer corners. Pieces inside it meet at 2px seams with 3px corners.

**Exceptions.** A switch is a pill in every state and only its thumb moves. A radio is always a circle. A checkbox goes from 4px to 7px when checked, so it never reads as a radio.

## Components

**Motion.** State changes take 180ms with `cubic-bezier(0.2, 0, 0, 1)`; press takes 80ms. With reduced motion, every change is instant.

**Focus.** Keyboard focus is a 2px `primary` ring, 2px outside the control. Inside a clipped panel it sits 4px inside, in `on-primary` when over the plate.

**Disabled.** Filled buttons use `on-surface` at 9% for the fill and 45% for text, at the resting shape. Outlined and text buttons only fade their label. Fields and choices drop to 45% opacity. The whole component shows the not-allowed cursor and ignores hover.

### Buttons

- **Filled:** `primary`; one main action per group.
- **Tonal:** `primary-container`.
- **Elevated:** `surface-container-highest`, without a shadow.
- **Outlined:** 1px `outline`, transparent fill.
- **Text:** `primary` text only.
- **Destructive:** `error` with `on-error`.
- **Hover / press:** mix 8% / 14% of the text colour into the fill, plus the shape change.

### Tabs (signature)

A panel with one coloured plate in `primary` behind the selected label. There is one tab style: a quieter secondary plate reached only 1.5:1 against its panel, and nothing used it. Horizontal tabs share the width equally until a label needs more, then the panel scrolls. Vertical tabs stack, with labels at the start.

- **Fit:** plate corners are 20px, except those touching the end of the panel, which match its 12px corners.
- **Taut glide:** CSS anchors the plate to the selected tab, so right-to-left and uneven widths need no special case. The plate's leading edge moves for 0.88 × 180ms and its trailing edge for 1.12 × 180ms, so it stretches slightly in the direction of travel.
- **Label timing:** the old label changes colour immediately over 0.1 × the duration. The new label does the same after a 0.34 × delay, once the plate reaches it.

### Navigation

- Links are 36px rows, in a column or a row, directly on the page without a panel. Text is Soft Ink; hover fills with `surface-container-highest`.
- The current page fills with `primary-container` and becomes fully round, with medium text. This Quiet Accent keeps it apart from a selected tab, which switches content in place.
- In a column, groups open under their name, inset 12px. In a row, they open a Floating panel like a menu. Their arrow turns.
- A closed group that holds the current page takes the current fill.

### Option Lists (select, combobox, popover menus)

- Floating panel, 13px corners, 4px padding, 2px between options. Options are 36px high with 9px corners.
- The selected option fills with `primary`, becomes fully round and shows a tick. While it is also active, by pointer or arrow keys, the fill takes in 16% `on-primary`; single and multiple choice behave the same, with no inner ring. The highlight changes in place; the glide belongs to tabs.
- Menu actions have no selected state. The pointer and the arrow keys share one highlight in `surface-container-highest`. Shortcuts use Caption in Soft Ink, a destructive action uses `error`, and a 1px `outline-variant` line separates groups.
- Menu and navigation rows grow to 44px on touch.

### Fields

- 1px `outline` on `surface-container`, which keeps fields distinct from buttons.
- **Focus:** 2px `primary` edge; corners grow to 38% of a standard field's height (15px).
- **Error:** 2px `error` edge plus a message below. While focused, the edge stays in `error` and grows to 3px so focus remains visible.
- **Number:** decrease and increase sit inside the right edge, divided by 1px `outline-variant`.
- **One-time code:** one 48px field divided into 44px cells by 1px `outline-variant`. Characters are 20px in the system monospace font, one in the middle of each cell. The whole field takes the focus and error treatment, and the native caret marks the next cell. Selected characters get a `primary-container` shape behind each one, and the space between them stays clear. Cells narrow together when space runs out.
- **Date picker:** a text field with a calendar button at its end. The calendar is a floating panel of 36px cells (40px on touch) with control corners. The selected day fills with primary and becomes fully round, like a selected option; today has a 1px outline. Every month shows six rows, filled up with disabled days of the neighboring months, so the panel keeps its size between months.
- **Time picker:** a text field with a clock button at its end. The panel has a scrolling column for hours, minutes and, with a 12-hour clock, AM and PM, instead of a dial, which only suits a dialog. Cells look like the date picker's. Columns show three rows, so the panel stays small. A small arrow in the panel's padding, above or below a column, appears while there is more on that side and scrolls three rows. The owner found four and a half too tall.
- **Open select:** uses the focus treatment. Its two-way arrow stays still.

### Accordion and Grouped Rows

- Fitted sections with 2px seams. Rows keep their shape when the switch inside them changes.
- An open accordion item rounds to 16px on all corners, and its seams widen to 5px. Content height animates at the standard duration.
- Hovering a header fills the whole item with `surface-container-highest`. An open item lights up together with its content; hovering the content alone does nothing.

### Scroll Bars

- Native bars, styled only with `scrollbar-width` and `scrollbar-color`, so floating bars stay floating. Components use the thin width and the page keeps its full width. The thumb is `outline` at 85% on a clear track, which keeps 3:1 contrast.

### Checkboxes, Radios and Switches

- 20px boxes and circles with a 2px `outline` when empty; `primary` with an `on-primary` mark when set. An indeterminate checkbox shows a short bar and the checked shape.
- A checkbox or radio row is 2.75rem tall (44px at the browser's default text size), and stacked rows touch, so the whole row is the target.
- The switch is 46 × 27px. Its thumb slides and changes colour.

### Cards and Dialog

- **Cards:** `elevated` is Panel with the Raised shadow, `filled` is Raised Tone, `outlined` is a 1px `outline`.
- **Dialog:** actions sit at the end, with the text button before the filled or destructive one.

## Do's and Don'ts

### Do:

- **Do** make parts of a group look fitted: 12px outside, 3px at the seams.
- **Do** pair colour with shape, a tick or a fill, so state never relies on hue alone.
- **Do** keep the accent muted and neutrals untinted when adding a seed.
- **Do** check light, dark, keyboard focus, disabled, error and reduced motion for every component change.

### Don't:

The user reviewed and rejected these during design:

- **Don't** simulate depth with a solid bottom edge, a sinking press or inset shading.
- **Don't** change the switch track from rectangular to round.
- **Don't** use hand-drawn or highlighter marks; they read as too playful.
- **Don't** return to near-black backgrounds, bright mint, glowing dots or a thin outline around every box; the user found that version AI-looking.
- **Don't** slow or exaggerate the glide; a 360ms trailing edge felt slow and stretchy.

### Unresolved

Settle these with the user where the look changes:

- **Font coverage:** Vietnamese is checked on macOS only. Check Windows and Linux. Android falls back to its system sans, usually Roboto.
- **Compact size:** explored at 32px and deferred until a screen needs it.
