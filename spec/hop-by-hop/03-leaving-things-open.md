# Hop 3 — Leaving things open

A specification does not have to settle everything before it is useful. This
hop covers the placeholders: formal marks for a detail left open, each one
saying who owns the decision. It also says where a placeholder may stand and
how each one is settled.

## 3.1 Placeholders

A placeholder formally marks a detail that the spec deliberately leaves open.
Tooling must not report a placeholder as an error: it is intentional, visible
incompleteness rather than a mistake. The placeholders differ in *who owns the
open decision* and how much freedom comes with it:

| Placeholder | Reads as | Meaning |
|---|---|---|
| `TBD` | to be decided | no decision yet; the **author** will make it |
| `IMPL` | implementor decides | the decision is delegated to the **implementor**, and the author wants to know what was chosen |
| `IDC` | I don't care | delegated to the **implementor**; the author does not need to hear about the choice |
| `IDK` | I don't know | the author is **unable** to decide; to be settled together (§3.4) |
| `PICK` | pick one of the existing | delegated to the **implementor**, but constrained to what the spec or project already provides — nothing new is introduced |

> **Ahead:** two more marker words are written the same way but leave no
> decision open — `REF.<name>` and `NT.<name>` point to a note (§25.2).

## 3.2 Where a placeholder stands

Every placeholder except `NT` is positional and may stand in place of **any**
element of the language — a type, a parameter, a step, a section's content,
a whole member. Its meaning is exactly as wide as what it replaces: placed
where a return type would go it means "return type unknown", not "this whole
operation is unspecified"; placed where a member would go it means the whole
member.

```hhhop
class Example
	op remove(item Item) -> TBD
	op archive(TBD) -> void        // parameters unknown
		steps:
			IMPL                   // body left to the implementor
```

> **Ahead:** where the open decision is a type or a value, a declaration is
> preferred to an inline placeholder — `type UserData IMPL`,
> `const RETRIES integer = IMPL` (§5.7). `NT`, which occupies no position:
> §25.2. A placeholder as part of a union: §23.1. A placeholder type in an
> `api` operation: §24.2. The `steps:` section: §8.1.

## 3.3 Reserved marker words

The marker words — `TBD`, `IMPL`, `IDC`, `IDK`, `PICK`, `REF`, `NT`, and
`SEE` (§7.7) — are **reserved**: declaring one as an identifier (a type, an
error, a member, a parameter, a label…) is an error.

## 3.4 What happens to an open decision

A document passes through two phases. Placeholders are written in the first,
the spec phase; the second is where the delegated ones are settled:

**Project phase** — the author and the implementor turn the spec into an
implementation plan. This is where delegated decisions are made:

- `IMPL` — the implementor decides and reports the choice back to the
  author.
- `IDC` — the implementor decides; no report is expected.
- `IDK` — triggers a conversation between author and implementor with the
  goal of settling on a concrete solution.
- `PICK` — the implementor chooses among options that already exist in the
  spec or project; introducing anything new turns the choice back into a
  conversation, as with `IDK`.
- `TBD` — remains the author's to resolve; an unresolved `TBD` entering the
  project phase is a signal to the author, not a task for the implementor.

> **Ahead:** the two phases in full, a spec written after the code, and a
> spec that runs ahead of a living implementation (§27.4).
