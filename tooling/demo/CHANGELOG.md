# Changelog — @hhhop/demo

## 0.3.0 — 2026-12-13

- A trail next to the buttons shows every step of the scenario as a
  dot, the start step first: the steps taken, the current one, the
  ones still ahead and, dimmed, the ones that can no longer be
  reached. A dot of a step taken is a button that returns to that
  step. `trailOf` computes the trail, a state carries it as `trail`,
  and `Player.backTo` returns to a step of the path.
- A scenario may carry a legend: `marks`, which gives every mark of a
  line its meaning in a few words. The view shows the legend under the
  counter, each mark in the colour of its lines and with how many
  lines carry it at the moment, e.g. `Guessed by the AI: 2 lines`, and
  a marked line has the meaning as its hint. `countMarks` counts the
  lines, and a state carries the result as `marks`. Both scenarios
  explain their mark `guess`.
- A line marked `guess` wavers: a blurred double of its text comes
  and goes behind it, so the line seems to drift out of focus and
  back while it stays readable. `prefers-reduced-motion` switches
  that off, and the line is amber as before.

## 0.2.0 — 2026-12-13

The view shows more of what a step did.

- Links between lines: pointing at a line, or moving the focus to it,
  lights up the lines it was made from and the lines made from it, and
  dims the rest. A click or a tap pins the line, so the links stay
  shown. On a pin, and when the keyboard moves the focus, the other
  panes of the stage layout scroll to the first linked line. `linkMap`
  computes the links of a state.
- A counter under the description of the step: how many lines the step
  touched in the first pane and how many in the others, and the same
  for all steps so far, e.g. `3 lines in cart.hhhop → 4 lines in
  1 file`. A touched line is one inserted, changed in place or
  removed; blank lines are not counted, and the start step is where
  counting begins. `countLines` computes it, and a state carries it as
  `stepCount` and `totalCount`.
- Motion after a move, switched off by `prefers-reduced-motion`. A
  line that stays slides from its old place to the new one. After a
  move forward the changes come in two acts: what changed in the first
  pane is typed in behind a blinking caret, and when that is over the
  other panes change and their new text settles out of random
  characters. A move made in the middle of that cuts it short. The
  view gives the stylesheet the distance of a slide as the custom
  property `--demo-shift`, the only inline style it sets; a
  `style-src 'self'` policy allows it.
- What a step removes goes in sight, after a move forward. In the
  first pane it is selected, the way a pointer drags over it, and then
  deleted at one moment: a stretch of a line before the new text is
  typed in its place, whole lines together. In the other panes a
  removed line, marked `is-removed`, dissolves into random characters.
  Then the lines below slide up into the room.
  `scenarios/removal.json` is a small scenario that removes lines,
  and the test page shows it.
- A presentation can be played as a tutorial: `<hhhop-demo tutor>`,
  or `tutor: true` in the options of `mount`, `PresentationView` and
  `Player`. A diff operation may carry a `note`, a sentence about the
  change. In a tutorial a step comes part by part: a part ends in
  front of the next operation with a note, and its note stands in the
  pane under the line it is about, with a button that shows the next
  part or, after the last part, with the buttons of the next steps.
  `Player.proceed` shows the next part, `applyParts` applies a step up
  to a part, and a state carries the part as `part`. Going back leaves
  a whole step. Without `tutor` the notes change nothing. Both
  scenarios have notes, and the test page shows them as tutorials.
- Between the two acts of a move forward the panes that are about to
  change show for a moment that they are being worked on: marked
  `is-working`, they carry the label "AI at work" in their title, a
  light runs under it and their lines step back. A tutorial shows
  that once in a step, in front of the first part that changes those
  panes.

## 0.1.0 — 2026-12-13

First increment: the scenario format, the core that plays it and a DOM
view.

- `src/types.mts` describes a scenario document: the panes, the graph
  of steps, and per step a diff for each pane. A diff is a list of
  `insert`, `remove` and `set` operations that address lines by id, so
  it applies whichever optional steps were taken before it.
- `scenarios/sample.json` is a small scenario with one optional step.
- `parseScenario` and `validateScenario` check a document: its shape,
  its step graph (no unknown step, no cycle, no unreachable step) and
  every path from the start step, so a diff that fails only after some
  optional step is reported together with that path.
- `applyStep` and `replay` compute the content of the panes, and record
  per pane what the last step inserted, changed and removed. A line
  inserted without an id gets a generated one that is the same on
  every path.
- `Player` holds the path taken: forward along the transitions of the
  current step, back by one step, and back to the start.
- `loadScenario` fetches a scenario document and returns it checked.
  `LoadError` means the document could not be fetched or is not JSON;
  a document that is JSON but not a valid scenario gives
  `ScenarioError`.
- `src/view.mts` (exported as `@hhhop/demo/view`) shows a scenario in
  the page: the panes, the name and description of the current step,
  one button per reachable step, `Back` and `Start over`. Lines the
  last step inserted or changed carry `is-inserted` / `is-changed`;
  marks and origins are written to `data-marks` and `data-from`. A
  scenario that fails to load shows the reason in its place.
- `src/element.mts` (exported as `@hhhop/demo/element`) defines the
  `<hhhop-demo src="…">` custom element: it loads the scenario when it
  enters the page and shows it in place of its own content, in the
  light DOM. Any number of them play independently, and changing
  `src` loads the new scenario.
- `<hhhop-demo layout="stage">` is the large layout: larger type, and
  in a window of at least 901 by 561 pixels the presentation fills the
  window and each pane scrolls on its own, so the buttons and the step
  stay in sight. After a move a pane scrolls to the first line the
  step touched. `--demo-stage-offset` subtracts the height of whatever
  the page shows above the presentation.
- `public/index.html` is a test page and `public/demo.css` the
  stylesheet; `public/stage.html` shows the stage layout. `npm start`
  serves them at `http://127.0.0.1:8377/public/index.html`.
