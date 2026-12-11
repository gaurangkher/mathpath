# Accessibility audit (MPA-24, WCAG 2.2 AA)

Audit date: 6 December 2026. Tool: `tests/e2e/a11y_audit.js` (Playwright + axe-core 4.10, plus MathPath-specific checks).
Re-run it any time with `node tests/e2e/a11y_audit.js` (see the README); CI runs it as the `a11y-audit` job.

## What is checked

| Area | How |
|---|---|
| Automated WCAG 2.0/2.1/2.2 A and AA rules (contrast, names, roles, ARIA, landmarks, scrollable regions …) | axe-core on Home, a grade page, a lesson page, the contest page and a contest lesson, the worksheet maker, the garden, the placement check, the Play page, a story adventure, a fact game, an open worked example (MPA-12, MPA-15) and a mini mock, in the standard **and** the high-contrast theme, plus the question screen of every topic |
| Text alternatives for pictures (1.1.1) | every SVG picture and emoji group in a question, for every topic at Easy and Hard (about 1,000 questions) |
| Keyboard only (2.1.1, 2.4.3, 2.4.7) | Tab to **Practice**, start with Enter, answer multiple choice with Tab + Enter and keypad questions by typing, focus moves to **Next**; focus outline at least 2 px |
| Target size (2.5.8) | buttons, button links, checkboxes and selects at least 24 × 24 CSS px |
| Display options | larger text, easy-read font, reduced motion (no confetti) and high contrast are applied |

## Baseline (before the fixes)

* **Pictures had no text alternative.** Every SVG picture (ten frames, base-ten blocks, clocks, coins, shapes, fractions,
  arrays, rulers, tally marks, bar graphs, number lines, bar models, hundred-chart pieces, angles, protractors, coordinate
  grids, line plots, prisms, contest figures) was `aria-hidden`, so a screen reader announced only the question text.
  125 of the 359 pictures sampled failed; crossed-out emoji (“take away”) were shown only through CSS.
* **Colour contrast:** 32 failures. White text on the grade colours (Kindergarten, Grades 1–4, Kangaroo 1–2 and 3–4:
  2.4–4.3 : 1), the green **Start** buttons (3.5 : 1), the orange mock button (2.3 : 1) and the Easy/Medium level badges
  (4.4 and 3.3 : 1).
* **Keyboard focus** was the browser default thin ring (under 2 px) and hard to see on coloured buttons.
* **Scrollable worksheet preview** could not be reached with the keyboard.
* **Target size:** the “← Back” and “✕ Quit” links were under 24 px tall.
* No larger-text, dyslexia-friendly font, reduced-motion or high-contrast option (reduced motion only followed the
  device setting).

## Fixes

* **Text alternatives for each visual type.** The SVG helper now takes a label and renders `role="img"` with an
  `aria-label` that describes what a child sees, without adding information the picture does not show: clock hands
  (“the short hour hand points between the 3 and the 4; the long minute hand points 2 small marks after the 6”), shapes
  by their sides and corners (not their names), fractions as “cut into 4 equal parts, 1 part shaded”, number lines as
  ticks after the nearest printed number, coins left to right, base-ten blocks, ten frames, arrays, tallies, graphs, line
  plots, bar models, hundred-chart pieces, angles (“narrower than a square corner”), protractors, coordinate grids,
  prisms, the drawn and turned shapes of the level-variety topics, and all contest figures. Crossed-out emoji groups say
  how many are crossed out. The hands-on number line’s slider label now names its ticks and printed numbers.
* **Contrast:** grade colours, the green and orange buttons and the level badges were darkened to at least 4.5 : 1
  with white text (the colours keep their hue).
* **Focus:** a 3 px outline on every focused control (`:focus-visible`), thicker with a yellow halo in high contrast.
* **Worksheet preview** is a labelled, focusable region.
* **Back/Quit links** are at least 32 px tall.
* **Display options** (the new **Aa** button in the top bar, also linked from the Grown-ups page; saved on the device,
  no PIN needed): text size Normal / Large / Extra large, an easy-read font (a plain sans-serif with wider letter, word and
  line spacing, following the British Dyslexia Association style guide), reduced motion (no confetti, shake, pop or
  smooth scrolling) and a high-contrast black-on-white theme. The device’s own reduce-motion setting is still honoured.

## Re-audit (after the fixes)

`node tests/e2e/a11y_audit.js`: 143 axe scans, 1,000 questions and 334 pictures checked (the sample is random): **no problems found**. All 10 browser-test shards (`tests/e2e/ui_test.js`) also pass.

## Not covered by this audit

Automated checks cannot judge everything. Still to do by hand: a pass with VoiceOver (iPad) and NVDA or JAWS (Windows)
through a practice round, a mock and the worksheet maker; checking that the picture descriptions read naturally to a
child; and the drag-and-drop hands-on questions with switch access. Printed worksheets are outside the scope of WCAG.
