# Hop 2 — Components and their members

A specification is made of components. This hop covers how a component is
declared, which kinds there are, and the two sorts of member met first:
properties and operations.

## 2.1 Declaring a component

A component declaration opens with a kind keyword and a name:

```hhhop
class ShoppingCart
```

Directly under the component header, prose is welcome as the component's
**description**. Describe the component's task and purpose in at most four
sentences — and remember it is prose (§1.4) that carries this content, not a
comment after the name (§1.3):

```hhhop
class ShoppingCart
	~ Holds the items a user intends to buy and enforces the cart limits.
	~ The single source of truth for cart contents within a session.
```

## 2.2 Kinds

`class` may be replaced by another kind when the contract does not concern a
class as a literal code artifact:

| Kind | Meaning |
|---|---|
| `class` | a class in the target language |
| `api` | a remotely callable surface (crosses environment boundaries) |
| `component` | a technically unspecified part of the system |
| `executable` | a binary to run |
| `service` | a long-lived, single-responsibility instance called in-process by other components (e.g. wired via DI) |
| `utility` | a container of pure, stateless functions — no instance; see §13.4 |
| `external` | a module from outside the project (an npm package, …) — opaque by design; see §11.3 |
| `interface` | a contract other components implement, described from the outside only — no implementation of its own; see §15.4 |
| `pattern` | a named design shape — never instantiated, absent from the dependency graph; states what to expect of a component that adopts it with `follows` (§16.2, §16.3) |
| `app` | the application being written, as a whole — the root of the dependency graph; at most one per corpus; see §11.4 |

Throughout this document, **component** means a declaration of *any* kind
from this table — a rule stated for components applies to every kind
alike, unless it names a specific kind.

The catalog of kinds is not yet closed, but it is meant to be *defined*, not
arbitrary; the criterion for adding a kind is its invocation model and the
source it comes from.

> **Ahead:** `class`, `component`, `executable` and `service` have no rules
> of their own beyond their row in the table. The other six kinds do:
> `utility` §13.4, `external` §11.3, `interface` §15.4, `pattern` §16.1,
> `app` §11.4, `api` §24.1.

## 2.3 Properties

Five declarators cover component state. The first three:

```hhhop
class Example
	state contents Item[]      // private property
	prop build integer         // public property, read-write by default
	readonly version integer   // public property, read-only
```

- **`state`** — private property: `state <name> <Type>`.
- **`prop`** — public property, read-write by default.
- **`readonly`** — public property that can only be read.

> **Ahead:** the other two declarators, `tool` and `part`, hold what the
> component works through or is composed of (§12.2). A `prop` or `readonly`
> may carry accessor sections, `get()` and `set(value)` (§12.4). A property
> declaration may end with `follows <role>` (§16.3). Types are the subject
> of §4.1–§4.5.

## 2.4 Operations

```hhhop
class Example
	op add(item object) -> bool     // intended to be called from outside
	fn validateItemId(id ItemId) -> bool    // internal to the component
	hlpr formatItemId(id ItemId) -> string  // small helper, incidental to the main flow
```

`op` declares an operation **intended to be called from outside the component**;
`fn` declares one **intended for the component's own internal use**. This is a
statement of intent, not of access control: how (and whether) the target
language enforces it is the implementor's decision (§R3). Both share the same
header shape — `name(parameters) -> ReturnType` — and the same contract
sections (§7.1). The return type may be omitted: a header without
`-> ReturnType` reads as `-> void` — the natural form for operations that
return nothing.

`hlpr` declares a **helper**: a small function that is not part of the main
data flow. It shares the header shape and contract sections of `op`/`fn`, and
its intent is internal, like `fn`. What sets it apart is how it binds the
implementation: a helper does not have to be named with `call` in `steps:` or
`should:` sections. Instead, its mere existence creates a pull — the
implementor should use it wherever it fits, as if its use were written into
every applicable `should:` (which, of course, is exactly what the author
avoids writing out).

> **Ahead:** parameters §6.1; `steps:` and `should:` §8.1, `call` §8.2. A
> header may also bind type parameters (§23.4), end with `follows <role>`
> (§16.3), or declare `never` as its return type (§17.2).

## 2.5 Name collisions

Member names share one namespace:

- Redeclaring a property name in the same component is an **error**.
- An `fn`/`op`/`hlpr` may not share a name with a property — **error**.
- Parameter names may not collide with property or method names — **error**.

The parameter ↔ member rule has two grounds. A name that fits a parameter
rarely fits a property or a method anyway — the collision almost always
signals a naming problem, not a real need. And §8.5's identifier capture
requires it: a word in a step line must resolve to exactly one thing, so a
parameter may not shadow a member.

This binds only the parameter ↔ member relation. The same parameter name in
two different operations of one component is **not** a collision — it is
normal, and the `param` dictionary (§6.2) actively encourages it.

> **Invalid example** — both declarations below are errors: `build` is already
> declared as a `prop` in the same component.
>
> ```hhhop
> class Example
> 	prop build integer
> 	readonly build integer     // ✗ redeclaration of build
> 	fn build() -> void         // ✗ method named like a property
> ```
