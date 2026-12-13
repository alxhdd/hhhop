# Changelog — @hhhop/explain

## 0.7.0 — 2026-12-13

- `init(<parameters>)` and `deinit()` under a class are lifecycle
  members: the parameters of `init` are read as those of an operation,
  and the sections of a contract stand under both. A return type and
  `on fail`, which neither may have, and parameters of `deinit` stay
  unrecognised. `LineRole` has `lifecycle`.
- `visibility:` and `concurrency:` under a class or an interface, each
  with one of its values, on the line of the header or in the block
  form, and every value with its own explanation. A value outside the
  list stays unrecognised. Prose under `concurrency:` has its own
  explanation.
- `invariants:` under a class or an interface opens a section of
  prose. A line with a label stays unrecognised.
- `OwnerKind` has `visibility`, `concurrency` and `invariants`.

## 0.6.0 — 2026-12-13

- `example:` under an operation opens a section of prose, in the block
  form and in the one-line form.
- `example:` under a class or an interface opens the scenarios of the
  component: `scenario <Name>` opens one, prose under the section and
  under a scenario each has its own explanation, and a line of a
  scenario is a call of an operation of the component (`.op(…)`,
  `self.op(…)`, with or without the word `call`) with `-> <expected>`
  after it when it is there, the expected result being prose or a
  literal of one word.
- A call of anything but the component itself is not a call of a
  scenario and stays unrecognised, as does a line with a label.
  Nothing of a scenario is checked: neither that the name called is an
  operation of the component, nor that the names of the scenarios
  differ.
- `OwnerKind` has `example`, `scenarios` and `scenario`, and `LineRole`
  has `scenario`.

## 0.5.0 — 2026-12-13

- `tool` and `part` declare a private member of a class as `state`
  does, each with what it says of the role of the member: `tool` for
  an out-of-domain executor, `part` for a domain component this one is
  composed of. `supplied`, `managed` and prose that trails the type
  are read as under `state`. Under an interface none of the three is
  read.
- `effects:` under an operation opens a section of prose, in the
  block form and in the one-line form. `OwnerKind` has `effects`.

## 0.4.0 — 2026-12-13

- `fn` and `hlpr` open the header of an operation as `op` does, each
  with what it says of the intent: `op` for callers outside the
  component, `fn` for the component's own use, `hlpr` for a small
  helper. They are read under a class and on a line that nothing
  owns; under an interface, which has no implementation of its own,
  only `op` is.
- `must:` and `should:` open a body as `steps:` does, with the same
  vocabulary of steps and each with its own binding strength, in the
  block form and in the one-line form.
- The text for prose in a body speaks of a line of a body, not of a
  step, since it serves all three sections.

## 0.3.0 — 2026-12-13

More of the language is recognised: classes, their state, and the
bodies of operations.

- `class <Name>` is a declaration like `interface`: prose under it is
  the description of the component, and its `op` members are read as
  before. What follows the name, such as `extends`, stays
  unrecognised.
- `state <name> <Type>` under a class, with `supplied` or `managed`
  after the type, or with prose that trails the type.
- `deferred` before the return type of an operation.
- `steps:` opens a body, in the block form and in the one-line form
  with a single step after the colon.
- In a body every formal phrase of the steps vocabulary is read:
  `call` in its three forms, also without the word `call`; `use`;
  `convert … to`; `if` and `else`, with a body or with an action after
  `->`; `match`, `case … as` and the `else` of a match; `iterate over
  … as`, also `in parallel`; the block `in parallel`; `throw`; `emit`;
  `fail with`; `yield`; `return` alone, with a value or with a call;
  `on X`, `on error` and `on *` under a call or a loop;
  `transition to`; `super(...)` and `super.method()`. An element that
  may be prose is read as prose after `~`, up to a `~` that stands
  alone or to the end of the line.
- A line of a body that opens with no formal phrase is prose, with or
  without its `~`: that is the rule of the vocabulary. A line is not
  read so when it could be more than prose: one with a label, a
  placeholder or a fence in it, and one that opens with a word of a
  phrase without going on as the phrase does, stay unrecognised.
- A line is read by its place in a body as well: `case` only under a
  `match`, an `on` handler only under a call or a loop. `OwnerKind`
  has `class`, `steps`, `iterate`, `match` and `call`, and `LineRole`
  has `class`, `state` and `step`.

## 0.2.0 — 2026-12-13

The explainer on a page.

- The `<hhhop-explain>` element shows a field of hhhop source that
  can be edited and, next to it, a panel that explains one line. The
  field starts with the text between the tags, that of a `<pre>` when
  there is one, and the text stays readable where scripts do not run.
  `mount(host, options)` of `./view` draws the same into any element.
  The element draws into the light DOM; `public/explain.css` styles
  it, and `npm start` serves the test page `public/index.html`.
- The field is a `<textarea>` over the same text drawn in colours by
  the kind of each fragment, with the numbers of the lines beside it.
  Lines do not wrap; the field grows with its text and scrolls
  sideways. Tab writes a tab; Escape and then Tab, or Shift+Tab,
  leaves the field. A fragment that is not recognised has a dotted
  underline.
- The line that is explained is the one the pointer was last over or
  the caret was last moved to; it stays when the pointer leaves the
  field. It is repeated in the panel, outside the field, in the manner
  of explainshell: under it stands a note for each of its fragments,
  with the text of the fragment, its kind, its explanation and the
  section of the specification, and a wire runs from every fragment
  to its note. A fragment that is not recognised has a note that says
  so. Pointing at a fragment, a note or a wire lights the three and
  dims the rest. The panel stays in sight while the page scrolls.
- A line wider than the panel is repeated in several rows, each with
  its own notes and wires, so the panel is never scrolled sideways;
  `figureRows` breaks the line. The wires of a row never cross:
  `wirePaths` lays them down the right side of the notes, the wire of
  the leftmost fragment innermost.
- Source in the address of a page: with the attribute `param` the
  element opens with the source the query carries, `?code=…` unless
  the attribute names another parameter. `codeFromQuery` reads such a
  query and `queryForCode` writes one for a link.
- The field explains the first 100 lines (`MAX_LINES`). Lines past
  the limit are shown dimmed and not explained, and a line under the
  field says how many they are; `readSheet` reads a source this way.
- A default of a struct field that is followed by `~` and prose is no
  longer read as one value: the specification gives no such form, so
  what follows the `=` stays unrecognised.

## 0.1.0 — 2026-12-13

First increment: the core of an explainer of hhhop source, in the
manner of explainshell. No interface yet; the core is browser-safe,
with no DOM, no Node APIs and no runtime dependencies.

- `explain(source)` reads a whole source and returns one entry for
  every line: its number, its role and its fragments. `explainLine(line,
  owner)` reads one line. The texts of the fragments of a line, joined,
  give the line back character for character, whitespace and comment
  included.
- A fragment has a kind (`keyword`, `name`, `type`, `sign`, `value`,
  `constraint`, `guarantee`, `prose`, `comment`, `space`, `unknown`)
  and, when it is recognised, a short explanation in English with the
  number of the section of the specification the text is drawn from.
  The explanations follow `spec/hhhop-spec-v1.2.md`; `SPEC_VERSION`
  names that version, and a test checks that every section named
  exists there.
- A line is read by what owns it, the nearest line above with less
  indentation: the words `success string` are a field under a `struct`,
  a member with its value under an `enum` and a case with its payload
  under a `variant`. `explain` keeps track of the owners; a caller of
  `explainLine` names the owner, and gets back what the line opens for
  the lines under it.
- Recognised in this increment: `reference lang`; `type` with the
  constraints of the catalog and `secret`; `struct` with fields,
  defaults and trailing prose; `enum` in the multi-line and the
  single-line form; `variant` and its cases; `error` with its payload
  fields; `const` with its value, a `duration` literal and the lines
  of a JSON value; `interface`; the header of an `op` with the three
  forms of a parameter, `&`, `kept`, the return type and `on fail`;
  `requires:` and `guarantees` with the six named guarantees; prose
  after `~`, which says what its owner makes of it; `//` comments. In
  a type: the common types, a type by name, `[]`, `?`, `|` and type
  arguments.
- Nothing is guessed. Text that is not recognised is an `unknown`
  fragment with no explanation: the other components and members, the
  other sections, steps, labels, placeholders, `deferred`, function
  types. A type expression with an unrecognised part is unrecognised
  as a whole, the lines under an unrecognised line stay unrecognised,
  and the lines of a fence of several lines are left as they stand.
