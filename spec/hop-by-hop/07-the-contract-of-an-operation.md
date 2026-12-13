# Hop 7 — The contract of an operation

The header says what an operation takes and what it returns (§2.4). Its
contract is written underneath, in sections. This hop covers how a section is
written and the five that state the contract itself: what the caller owes,
what the implementation promises, what changes in the environment, a worked
example, and what always holds for the component. It closes with labels,
which give a line a name to refer to.

## 7.1 Sections

Sections appear indented under an operation header (or at component level where
noted). All are optional unless a rule below says otherwise.

Every section has two equivalent forms: the **block form** (content indented
underneath) and the **one-line form** — content on the header line, after the
colon (`uses: none`, `should: do fn stuff`, `throws: TooMuch`). The one-line
form carries exactly one line of content: for `steps:` a single step with the
full §8.1 vocabulary, for a named guarantee (`guarantees purity: …`) the name
plus its description. Both forms may even meet: the inline content counts as
the first line, indented children follow. The colon itself is dropped only
when nothing follows at all (`guarantees purity`, §7.3).

A section may be split into several blocks of the same kind — they are read
as **one section**, concatenated in source order; this is not an error —
`throws:`/`emits:` under one operation sum their names. The rule covers
component-level sections too: `uses:` in two places is the union, `states:`
is the sum of the transitions. `uses: none` alongside named entries is a
**contradiction**. The
relative order of *different* sections carries no meaning.

> **Ahead:** the sections named here as examples are `steps:` and `should:`
> §8.1, `throws:` §9.2, `uses:` §11.1, `emits:` §21.3 and `states:` §22.1.
> The table of all sections is in §R6.

## 7.2 `requires:`

Conditions the caller must satisfy (typically about parameters or state):

```hhhop
class Example
	op add(item object) -> bool
		requires:
			#ItemExists item.id exists in catalog
```

> **Ahead:** `#ItemExists` is a label (§7.7). For state-machine components,
> `requires:` accepts the formal phrase `state is <name>` (§22.2).

## 7.3 `guarantees`

The contract the caller may rely on:

```hhhop
class Example
	fn validateItemId(id ItemId) -> bool
		guarantees:
			~ if returns true, item id is valid and item with that id exists in catalog
```

`guarantees` may also carry **named guarantees** — predefined, machine-readable
properties. When the section holds only the named guarantee and no further text,
the colon is omitted:

```hhhop
class Example
	hlpr formatItemId(id ItemId) -> string
		guarantees purity          // pure function; no colon — nothing follows

	op remove(id ItemId) -> void
		guarantees idempotency:    // named guarantee plus explanatory text
			~ no-op if item is not in cart
```

Named guarantees in v1: **`purity`**, **`read-only`**, **`semi-purity`**,
**`idempotency`**, **`cancellation`**, **`atomicity`**.

> **Ahead:** `purity`, `read-only` and `semi-purity` are rungs of one ladder
> (§13.1); `cancellation` is in §20.1 and `atomicity` in §20.2.

## 7.4 `effects:`

Describes how the operation changes the state of its environment:

```hhhop
class Example
	op add(item object) -> bool
		effects:
			~ alters user's cart contents, writes to db
```

> **Ahead:** `effects:` and the guarantees `purity`, `read-only` and
> `semi-purity` constrain each other; which pairs are errors, and the warning
> for an operation that declares none of them, are in §13.2.

## 7.5 `example:`

Inputs and expected results, as prose or literals:

```hhhop
class Example
	fn validateItemId(id ItemId) -> bool
		example:
			~ validateItemId('non-existent') -> false
```

> **Ahead:** at component level `example:` holds scenarios — named runs of
> calls with concrete data (§22.5).

## 7.6 `invariants:`

`invariants:` stands at component level. Conditions that hold between any two
`op` invocations:

```hhhop
class Example
	invariants:
		~ every item in contents has amount within ItemAmount bounds
		#NoDuplicates no two items in contents share an id
```

## 7.7 Labels: `#Name` and `SEE.<name>`

`#Name` attaches a label to a line — typically to a requirement or an invariant,
so it can be referenced elsewhere:

```hhhop
class Example
	op add(item object) -> bool
		requires:
			#ItemExists item.id exists in catalog
```

A label may appear anywhere in the line, including mid-text. Elsewhere the
labeled line is referenced with `SEE.<name>` (`SEE.ItemExists`), a marker in
the `REF`/`NT` style (§25.2). Defining the same label twice in the corpus is
an error, as is a `SEE` reference to a label that is never defined.
