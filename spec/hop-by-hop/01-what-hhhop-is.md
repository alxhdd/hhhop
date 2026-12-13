# Hop 1 — What hhhop is

hhhop is a contract specification language for software. A specification
written in hhhop describes *what* a system promises — types, operations,
events, state machines, and the contracts between them — while the
implementation in a target programming language is produced from the spec by
a human or an AI.

This hop covers what every later one relies on: who writes and who reads a
spec, which files make one up, and how a line is told apart as structure,
comment or prose. It ends with a small complete spec.

## 1.1 Roles and design principles

hhhop is designed around an asymmetric pair of roles:

- **The author is always a human.** Syntax must be fast to write and forgiving:
  little ceremony, short words, optional decorations. Nothing should force the
  author to "write for the parser".
- **The reader is a human or an AI.** Conventions deliberately coincide with
  notations that are massively present in model training corpora and in
  programmers' habits: TypeScript type syntax, design-by-contract vocabulary,
  classic OOP keywords. A reader who knows TypeScript should read hhhop
  "for free". Original inventions are limited to areas where no established
  notation exists (prose markers, labels, placeholders, contract sections).

A consequence used throughout this document: **where TypeScript has a settled
notation, hhhop takes it verbatim** (`|` unions, `?` optionality, `Map<K, V>`,
`extends`/`implements`/`satisfies`).

> **Ahead:** prose markers §1.4, labels §7.7, placeholders §3.1, contract
> sections §7.1; unions §23.1, optionality §4.5, borrowed types §4.2, the
> relations §15.1.

## 1.2 The corpus

All `.hhhop` files in a directory **and its subdirectories** are read together
and treated as a single specification — the **corpus**. No import statements
are needed or currently supported.

- The keyword `import` is **reserved** for a future version; do not use it as an
  identifier.
- This whole-directory model is provisional and may change.
- Declaration order carries no meaning: a name may be referenced before its
  declaration, in the same file or another — the corpus is read as a whole,
  and recursive references (§5.4) fall out of the same rule.

> **Ahead:** file boundaries are not ignored everywhere — a file is a
> meaningful unit in exactly three places, and one file, the main file,
> carries the directives that speak for the whole corpus (§26.1).

## 1.3 Layout

Structure is expressed by indentation, as in the examples throughout this
document. A declaration owns the more-indented lines that follow it.

`//` starts a comment that runs to the end of the line.

A comment carries **no specification content** — for contract text the
language has prose (§1.4). Comments serve decoration (section separators) and
the author's notes about the work, never about the contract; a reader (or a
tool) may drop them without losing any of the spec's meaning.

> **Ahead:** inside a multi-line fence — a fragment of the reference
> language — indentation is not nesting and `//` is not a comment (§8.6).

## 1.4 Prose: `~`

A line of free prose inside a specification is marked with a leading tilde:

```hhhop
class Example
	fn validateItemId(id ItemId) -> bool
		guarantees:
			~ if returns true, item id is valid and item with that id exists in catalog
```

The tilde is **optional** when the linter has no doubt the line is prose.

Inside a prose line `//` is literal text, not a comment — `~ see
https://example.com/docs` keeps its URL. A comment can start only outside
prose.

> **Ahead:** prose is not confined to lines of its own — it may trail a
> declaration line, after a type (§5.6), and stand inside a step where a
> condition, an argument or a subject is expected (§8.5).

## 1.5 A first spec

A small corpus of one file. Everything in it is explained in the hops that
follow; the list below says where.

```hhhop
struct Item
	id string
	amount integer

class ShoppingCart
	~ Holds the items a user intends to buy and enforces the cart limits.
	~ The single source of truth for cart contents within a session.
	uses: none

	state contents Item[]      // private property

	op add(item Item) -> bool
		requires:
			~ item.amount is at least 1
		guarantees:
			~ if returns true, the item is in the cart
		effects:
			~ alters the cart contents
```

- `struct Item` — a record of typed fields (§5.4); `string` and `integer` are
  common types (§4.3).
- `class ShoppingCart` — a component (§2.1); the two prose lines under the
  header are its description.
- `uses: none` — the cart depends on no other component (§11.1).
- `state contents Item[]` — a private property (§2.3), here an array of items.
- `op add(item Item) -> bool` — an operation meant to be called from outside
  the component (§2.4), with one parameter (§6.1).
- `requires:`, `guarantees:`, `effects:` — sections of the operation's
  contract (§7.2–§7.4), each stated here in prose.
