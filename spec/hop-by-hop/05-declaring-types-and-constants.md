# Hop 5 — Declaring types and constants

The types of §4.2 and §4.3 come ready-made. This hop covers the ones a
specification declares for itself — a constrained type, an enumeration, a
structure — and the constants that go with them. It ends with prose written
after a type, and with a type or a value whose choice is delegated.

## 5.1 Constrained types: `type`

`type` declares a named type as a base type plus constraint lines:

```hhhop
type ItemId string
	maxLen 10
	minLen 5
	startsWith ITM
	regexp /[a-f0-9]+$/

type ItemAmount integer
	min 1
	max 999
```

Arguments are comma-separated words; a `regexp` is written bare, without
quotes, and matches anywhere in the value — anchor with `^` and `$` when the
pattern is meant to cover the **whole** value (the `ItemId` example splits its
rules across several lines purely for illustration). A constraint the
catalog (§5.2) does not name is expressed as prose — a `~` line among the
constraints (`~ divisible by the tenant's page size`) — which tooling
cannot check but the implementor must honor.

Where a constraint line has no place to stand — a `state`, a return
type — name the type and use the name.

> **Ahead:** constraint lines also stand under a struct field (§5.4), a
> `param` entry (§6.2) and an entry of a `params:` section (§6.4). The base
> of a `type` is not limited to the bases the catalog names: any type of the
> reference language may stand there (§23.6).

## 5.2 The constraint catalog

The known constraints:

| Base | Constraints |
|---|---|
| `string` | `minLen`, `maxLen`, `length N`, `startsWith`, `endsWith`, `contains`, `nonEmpty`, `oneOf a, b, c`, `format <name>` (e.g. `email`, `url`, `uuid`, `iso8601` — any word, like a fence tag), `trimmed`, `lowercase`, `uppercase`, `regexp` |
| numbers | `min`, `max`, `exclusiveMin`, `exclusiveMax`, `integer` (for a `float` base), `positive`, `nonNegative`, `multipleOf`, `precision` |
| `T[]` | `minItems`, `maxItems`, `nonEmpty`, `unique` |

**Bit-width limits.** On an `integer` base, `min` and `max` also accept a
width in place of a number: `i64` stands for a signed 64-bit integer,
`u32` for an unsigned 32-bit one. Under `max` the word means the largest
value that width holds (2^63 − 1, 2^32 − 1), under `min` the smallest
(−2^63, 0):

```hhhop
type MessageId integer
	min 0
	max u64
```

> **Ahead:** one constraint stands outside the table — `secret`, which
> speaks about handling rather than about valid values (§23.7). Fence tags
> are in §8.6.

## 5.3 Enumerations: `enum`

An `enum` declares its base type and a closed set of named members. Member
names must be unique within the enum — a repeated name is an **error**;
repeated *values* are legal. The base type is `string` or `integer` —
nothing else.

**Multi-line form.** For string enums the rule is: *the first word is the member
name, everything after it is the value* — multi-word values need no quotes:

```hhhop
enum Status string
	ready gotowe
	waiting oczekuje na uruchomienie
	ongoing trwa
```

**Shorthand** when the value equals the name:

```hhhop
enum Month string
	jan
	feb
	mar
	apr
```

**Single-line form.** Members are comma-separated `name = value` pairs; string
values **require** quotes (`'` or `"`) in this form only:

```hhhop
enum Location string gdynia = 'Gdynia', london = 'London'
```

**Integer enums** follow the same rule as string enums — the first word is the
member name, what follows is the value:

```hhhop
enum Flag integer
	read 1
	write 2
	append 4
	delete 8

enum SecondaryFlag integer allowed = 1, denied = 2, unknown = 4
```

> **Ahead:** a default value names an enum member in qualified form (§6.3).
> A step may branch on which member a value is, with `match` (§23.3).

## 5.4 Structures: `struct`

`struct` declares a record of typed fields; a repeated field name is an
**error**. A `?` after the field's type marks
the field optional (§4.5). A default value implies optionality, as in
parameters (§6.1) — an explicit `?` next to a default is redundant but
legal:

```hhhop
struct Item
	id ItemId
	amount ItemAmount
	wrapAsGift bool?
	addDecorativeRibbon bool = false
```

Optionality is abstract — "the value may be absent". How an implementation
renders it (`undefined`, `null`, `Option`, `Maybe`) is the target language's
business.

**Constraint lines.** A field may own indented constraint lines, exactly
as a `type` declaration does (§5.1) — the field's type then reads as that
base plus the constraints, an anonymous constrained type:

```hhhop
struct Grade
	score integer
		min 0
		max 100
```

The §5.2 catalog and its rules apply unchanged: an unnamed constraint is
prose, a base outside the table makes every constraint line but `secret`
prose, and on
an optional field (`?`, §4.5) the constraints bind the value when it is
present. A constraint block that recurs across fields is a signal to name
the type (§5.1).

Types may be recursive: a type may reference itself, directly or through
another type (`struct Block` with a field `children Block[]`).

> **Ahead:** a default that names an enum member is checked as in a
> parameter (§6.3). A base outside the table is in §23.6, `secret` in §23.7.
> A struct may be left open with a trailing placeholder line (§5.7).

## 5.5 Constants: `const`

```hhhop
const MAX_AMOUNT integer = 100
```

A compound value (array, object) is written as **JSON** — inline after `=`
for one-liners, or as the `const` block's indented children for longer
values:

```hhhop
const SECTION_KEYWORDS string[] = ["requires", "guarantees", "steps"]

const DEFAULT_CONFIG Config
	{
		"retries": 3,
		"timeoutMs": 5000
	}
```

Scalars keep the plain forms above (`= 100`, `= 'abc'`). JSON is the one
deliberate departure from "no special characters": it buys validation against
the declared type for free (`string[]` ↔ an array of strings, a `struct` ↔ an
object with its fields, an enum member ↔ its name as a string).
A value that does not parse, does not match the declared type, or violates
its constraints (§5.1) is an **error** — a constant's value is fully known,
so everything about it is checkable.

> **Ahead:** a constant whose value is left to the implementor is written
> `const RETRIES integer = IMPL` (§5.7).

## 5.6 Prose after a type

Prose may also **trail** a declaration line whose last element is a type
expression — a struct field (§5.4), a `state`/`prop` (§2.3), a `param`
entry (§6.2), a header's return type (§2.4), or the header's closing
parenthesis when the return type is omitted: the `~` ends the type
expression and the prose runs to the end of the line.

```hhhop
struct Commit
	expectedVersion Version? ~ omit to skip the version check
```

Type expressions of the reference language contain no `~`, so the first
`~` after the type is unambiguous; within the prose further `~` are
literal. Inside a header's parentheses `~` stays illegal — a parameter's
details go to the `params:` section (§6.4) or a note (§25.2). A prose
default (`= ~ …`, §6.3) already owns the rest of its line and cannot be
combined with trailing prose — use a note or `params:`.

## 5.7 A delegated type or value

**Prefer a declaration over an inline placeholder** when the language has a
declaration for the kind of the open decision: a delegated type is
`type UserData IMPL`, a delegated value `const RETRIES integer = IMPL` — the
name enters the spec's namespaces with the usual reference checking, and the
declaration is the one place to state requirements (constraint lines, §5.1,
prose included). Inline placeholders remain for positions without a
declaration, and for one-offs.

A placeholder-typed declaration is **nominal and opaque**: `type A IMPL` and
`type B IMPL` are two separate decisions even if the implementor picks the
same shape, and the spec cannot address its members formally — prose only.

A trailing placeholder line inside a `struct` means "further fields, the
decision's owner decides" — an open struct.

> **Ahead:** placeholders compose with unions (§23.1). In an `api` operation
> a placeholder type is not an error (§24.2).
