# Hop 4 — Types: built-in and borrowed

A contract says what goes into an operation and what comes out of it, and
that takes types. This hop covers the types that need no declaration: how a
type name is told from any other name, the types borrowed from the reference
language, the types every specification shares, and the mark for a value that
may be absent.

## 4.1 Names of types and of values

Type names start with a **capital letter**; parameter and property names start
with a lowercase one (constants stay SCREAMING_CASE, §5.5). This is normative —
a bare word's case immediately tells type from name, for the reader and for
tooling alike.

**The rule binds the names the corpus declares** — those of a `type`,
`struct`, `enum`, `variant`, `error`, `term`, and of a component — not the
ones it borrows. The common types of §4.3 (`bool`, `integer`, `float`,
`string`, `bytes`, `instant`, `duration`, `void`) and every type the
reference language brings with it (`object`, `never`, literal types such as
`true`, and their kin) keep the spelling they have there, lowercase included;
so do the type constructor `fn` (§4.3) and the return type `self` (§14.4).
For tooling the test is therefore the catalog, not the case: a lowercase word
in a type position is a type when §4.2 or §4.3 accounts for it, and a name
otherwise.

A recommendation, not a rule: name array-typed fields and parameters in the
plural (`items Item[]`, `lines LogicalLine[]`) — English irregulars
(`children`, `data`) are why no tool will ever enforce it.

> **Ahead:** the declarations named here are `type` §5.1, `enum` §5.3,
> `struct` §5.4, `error` §9.1, `variant` §23.2 and `term` §25.3.

## 4.2 The reference language

```hhhop
reference lang TypeScript
```

The `reference lang` directive (default when omitted: **TypeScript**) selects
the vocabulary of types and type notation used by the specification. With the
default in effect, all TypeScript types are available: `Map<K, V>`,
`Array<T>`, `Record<K, V>`, literal types such as `true`, and so on.

`reference lang` also selects the default language of fence fragments (§8.6).
As a corpus-wide directive, `reference lang` lives in the corpus's main
file (§26.1).

> **Ahead:** `Map` and `Record` keep their TypeScript meaning; for a key that
> is a struct or other compound value there is the spec-level map
> `Dict<K, V>` (§23.5).

## 4.3 Common types

Regardless of the reference language, the following are always valid: `bool`,
`integer`, `float`, `string`, `bytes`, `instant`, `duration`, `void`,
`Array<T>`, `T[]`, `fn() -> void` (function types, written with `->`).
`bytes` is a finite sequence of octets — binary data that is not text.

> **Ahead:** `instant` and `duration` are the subject of §4.4. One more
> common type, the map `Dict<K, V>`, is in §23.5. How far the return type of
> a function type reaches is settled in §23.6.

## 4.4 Time

`instant` is a point in time and `duration` a span of it. Neither carries a
unit, an epoch or a time zone: how they are represented is the implementor's
decision (§R3), with at least millisecond precision. A `duration` literal is
a number followed by its unit — `ms`, `s`, `min` or `h` — and stands wherever
a value does: a default (§6.3), a constant (§5.5), a step.

```hhhop
const REQUEST_TIMEOUT duration = 30s

class Example
	fn schedule(delay duration = 100ms) -> void
```

An `instant` has no literal form: a concrete one is written in prose or
a fence (`~ the moment the request arrived`).

> **Ahead:** steps are the subject of §8.1, fences of §8.6.

## 4.5 Optional values: `?`

A `?` after any type marks the value as optional: "there may be no value —
and that is not an error" (the third outcome, next to a value and a failure,
§9.4). It is allowed wherever a type appears — a return type, a `state`/`prop`,
a parameter, a struct field, a generic argument:

```hhhop
class Example
	fn parseMember(line LogicalLine) -> MemberHeader?
	state phase BlinkPhase?
```

`?` reads as a postfix on what it directly follows: `Item?[]` is an array of
optional items, `Item[]?` an optional array. Like struct-field optionality
(§5.4), the concept is abstract — do not spell `| null` or `| undefined` in
types; how absence is rendered is the implementor's decision (§R3).

> **Ahead:** a default value also makes a struct field (§5.4) or a parameter
> (§6.1) optional. A parameter written as a bare name may carry `?` too
> (§6.1).
