# Hop 6 — Parameters and results

An operation header lists its parameters between the parentheses (§2.4). This
hop covers the three ways a parameter is written, the dictionary that lets a
name stand without its type, the forms a default value takes, and the section
where an operation says more about a parameter than its header has room for.

## 6.1 Three parameter forms

A parameter may be written in three ways:

```hhhop
class Example
	fn noop(amount ItemAmount) -> void   // 1. name and type — the classic form
	fn noop2(itemAmount) -> void         // 2. name only — type from the param dictionary (§6.2)
	fn withDefault(amount ItemAmount = 30) -> void   // 3. default value ⇒ optional parameter
```

A single word in a header's parentheses is **always a name** — form 2, with
the type resolved from the `param` dictionary (§6.2); there is no "type only"
form in operation headers (inside function *types*, like `fn(Item) -> bool`,
a bare type is fine). Form 3 marks the parameter optional by giving it a
default.

In form 2 the bare name may carry a trailing `?` — `fn update(pointer,
expectedVersion?)` — marking the parameter optional: the type still
resolves from the `param` dictionary (§6.2), and the `?` applies to that
type exactly as if it had been written out (`expectedVersion Version?`,
§4.5). When the dictionary entry's type is already optional, the extra
`?` is redundant but legal, like an explicit `?` next to a default
(§5.4).

`fn optionalParam(amount ItemAmount = 30)` — with the return type omitted
the header is legal and reads as `-> void` (§2.4).

> **Ahead:** a parameter of any form may additionally carry a leading `&`
> (§14.2) or the word `kept` (§14.3).

## 6.2 The parameter dictionary: `param`

`param` declares a module-level dictionary entry binding a parameter name to a
type. Operations may then use the bare name and omit the type, which also keeps
parameter naming consistent across the spec:

```hhhop
param itemAmount ItemAmount
param itemId ItemId

class Example
	fn checkIfInCart(itemId) -> bool    // type inferred from the param dictionary
```

Dictionary entries live in their own namespace (a `param` name never collides
with types or members).

A `param` entry may own constraint lines, like a `type` declaration
(§5.1) and a struct field (§5.4): `param score integer` with `min 0`
beneath binds the name to an anonymous constrained type, and every
operation using the name in form 2 (§6.1) inherits the constraints. An
operation may further detail any parameter — including an inline-typed
one — in its `params:` section (§6.4).

> **Ahead:** a `param` may also be declared inside a component, and an entry
> resolves through three scopes — the component, the file, the corpus
> (§25.1).

## 6.3 Default values

The default after `=` is a literal, an enum member in qualified form, a
fence with an expression in the reference language, or prose:

```hhhop
class Example
	fn schedule(delay Millis = 100) -> void
	fn sort(direction SortDirection = SortDirection.asc) -> void
	fn stamp(now Millis = ```Date.now()```) -> void
	fn greet(name string = ~ the current user's display name) -> void
```

A placeholder (§3.1) is also legal in the default position — `= TBD` marks a
default the author has not decided yet.

A qualified enum member (`SortDirection.asc`) is fully known, so
everything about it is checkable, as with a constant's value (§5.5): the
enum must be declared, the member must exist in it, and the parameter's
(or field's, §5.4) declared type must be that enum or a union containing
it — each violation is an **error**. A bare member name (`= asc`) is not
a form.

> **Ahead:** fences are in §8.6, unions in §23.1.

## 6.4 Per-parameter details: `params:`

An operation may detail its parameters in a `params:` section: entries
address the header's parameters **by name**, and each entry may carry
trailing prose, indented constraint lines (§5.1), or both:

```hhhop
class Example
	op grade(score integer, comment string?) -> Grade
		params:
			score ~ percentile, not raw points
				min 0
				max 100
			comment ~ shown to the student verbatim
```

Every entry must name a parameter of this operation's header — an
unknown name is an **error**, which catches typos and entries orphaned
by a rename. The entry does not restate the type: the type lives in the
header or the `param` dictionary (§6.2); the section only adds detail.
Constraint lines follow §5.1 and §5.4 unchanged — the parameter's type
is the base, and on an optional parameter the constraints bind the value
when it is present. For a story too long for a section, a note (§25.2)
still serves.

> **Ahead:** `params:` is one of the sections of an operation; the rules
> they share are in §7.1.
