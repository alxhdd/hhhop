# Hop 8 — The body

The contract of §7.1–§7.6 says what an operation does for its caller. The
body says how — as much of it as the author wants to fix. This hop covers the
three body sections and their binding strength, the formal phrases met first
— calls, branching, loops, values — and the two ways to say what no phrase
covers: prose and a fragment of the reference language.

## 8.1 Three binding strengths

The three body sections describe the implementation; they differ in binding
force (RFC 2119 scale):

- **`steps:`** — mandatory elements of the implementation. Everything listed
  MUST appear in the implementation, **in the order given**. The vocabulary of
  step lines is defined in §R6. The single exception to the ordering is an
  `in parallel` block (§18.3), which suspends it for its own branches.
- **`must:`** — hard requirements without ordering: everything listed MUST
  appear, but in any order, and the list does not claim to be complete.
- **`should:`** — a suggestion: describes *what* the operation does; the
  implementor may do it differently or leave parts out.

All three share the §R6 vocabulary. Formal phrases bind in every section:
wherever the implementation does follow a listed `throw`/`emit`/`call`, its
rules apply, and the effective lists (§9.3, §11.1) count all three sections.
The sections may coexist under one operation — an ordered core in `steps:`,
unordered obligations in `must:`, suggestions in `should:`.

Lines inside `steps:` (and `must:`/`should:` alike) use a small vocabulary
of formal phrases; anything else is prose (with optional `~`, §1.4).

A body in `steps:`, taken from the complete example (§R5):

```hhhop
class ShoppingCart
	op add(item object) -> bool
		steps:
			convert item to Item
			call .validateItemId(item.id)
			if contents contains item with id === item.id
				increase amount in cart
				if increased amount > MAX_AMOUNT -> throw TooMuch
			else
				contents push
				emit AddedToCart(item)
```

> **Ahead:** a phrase is introduced where it is first needed: calls §8.2,
> branching and loops §8.3, values §8.4; then `throw` §9.2, `fail with` §9.4,
> `on X` §10.1, `use` §11.2, `super` §15.3, `in parallel` §18.3, `yield`
> §19.2, `emit` §21.3, `transition to` §22.2 and `match` §23.3. The table in
> §R6 gathers them all.

## 8.2 Calls

| Phrase | Meaning |
|---|---|
| `call self.method(args)` | invoke a method of this component; `self` is `this` of PHP/JS |
| `call .method(args)` | same — `self` is optional, a leading dot suffices |
| `call dependency.method(args)` | invoke a dependency's method (§11.1) |

The word `call` itself is optional when the line starts directly with the
call: `self.method(args)`, `.method(args)`, `super.method(args)` and
`dependency.method(args)` at the start of a step line are call steps, not
prose, exactly as if `call` were written. A bare `method(args)` — no dot, no
prefix — remains prose.

> **Ahead:** handlers for the errors of the called operation stand under the
> call (§10.1). A dependency may also be named without a method, with `use`
> (§11.2). `super` calls are in §15.3; calling an operation whose result
> comes later, in §18.2.

## 8.3 Branching and loops

| Phrase | Meaning |
|---|---|
| `if <condition>` / `else` | branching; the condition may be formal, prose (`if ~ credentials valid`), or a fence (§8.6) |
| `if <condition> -> <action>` | single-line conditional action |
| `iterate over <xs> as <x>` | loop over `<xs>` — a known identifier, prose, or a call in any dotted form (`iterate over Lexer.tokens(source) as token`) — with the loop's body indented underneath (like under `if`); `as <x>` is optional and names the element. A call subject follows the `call` rules (§11.1, §18.2); its `on X` handlers (§10.1) stand directly under the loop header, ahead of the body |

> **Ahead:** `match` branches on a case of a `variant` or on a member of an
> `enum` (§23.3). Steps and loop runs without an order between them are
> written with `in parallel` (§18.3, §18.5).

## 8.4 Values

| Phrase | Meaning |
|---|---|
| `convert x to Type` | convert a value from a primitive to a complex type; the implementor must handle casting **and validation**. From this step on `x` is of `Type` — the name is rebound, and later steps rely on the narrower type |
| `return <value>` | return a value: a literal, a known identifier, prose (`return ~ the sorted list`), or a fence |
| `return` | return without a value — early exit; the natural form for `-> void` |
| `return .method(args)` | return the call's result; `call` rules apply (§11.1, `on X`, §18.2) — also with `dependency.` or an explicit `call` |

> **Ahead:** an operation ends in failure with `fail with X` (§9.4) or
> `throw X` (§9.2). A `stream` operation hands over its elements with `yield`
> (§19.2).

## 8.5 Prose inside a step

**Identifier capture in prose.** Inside step lines, words that match a `state`,
`prop`, `readonly`, `param`, or `const` name are treated as references to
them — `contents push` refers to the `contents` property, `> MAX_AMOUNT` to
the constant.
`iterate over lines as line` introduces `line` the same way, scoped to the
loop's indented body.

**Inline prose and its end.** Where a condition (§8.3), a call argument
(a call step, §8.2; a scenario call, §22.5), or an `iterate over` or
`match` subject (§8.3, §23.3) is expected, prose may stand in place of the
element. Such inline prose ends, whichever comes first:

- at a standalone `~` — one surrounded by whitespace — which closes
  the prose explicitly and the line continues as syntax:
  `iterate over ~ the .hhhop entries of corpus ~ as file in parallel`;
- in an argument position, at the first `,` or `)` that does not
  belong to it: parentheses opened within the prose are matched inside
  it, and a `,` or `)` they enclose stays literal; after the
  terminating `,` the next argument begins, after the terminating `)`
  the line continues as syntax — a scenario's `-> <expected>` tail
  (§22.5), an `on X` handler (§10.1);
- at the end of the line.

A `~` not surrounded by whitespace stays literal inside any prose.
Trailing prose (§5.6) is unaffected: it owns the rest of its line,
and every further `~` in it is literal. Declaration headers are
likewise unaffected: inside a header's parentheses `~` stays illegal.

> **Ahead:** `case <name> as <x>` introduces a name the same way as
> `iterate over`, scoped to that case's body (§23.3).

## 8.6 Fences

A fragment enclosed in triple backticks is a snippet in the reference language
(§4.2):

```hhhop
class Example
	fn validateItemId(id ItemId) -> bool
		steps:
			~ check if item with itemId exists in catalog
			```id.startsWith('foo')```
```

Like prose (§8.5), a fence may also stand anywhere a condition is expected:
`if ```Date.now() < 122220000``` `.

**Multi-line form.** A fence may span several lines, Markdown-style: the
opening line's content starts with `` ``` `` and has no closing `` ``` ``
later in the same line; the closing `` ``` `` stands alone on its line. When
in doubt, Markdown's fenced-code-block rules decide. The single-line form
stays as above.

Inside a multi-line fence **all lexical rules are suspended** — indentation is
not nesting, `//` is not a comment, `#X` is not a label, `~` is not prose,
`->` is not a continuation, an empty line is not a block boundary; everything
is literal content. The opening line's indentation is subtracted from every
content line (dedent); a line indented shallower than the opening still
belongs to the fence. An unclosed fence runs to the end of the file.

**Language tag.** In the multi-line form, a word right after the opening
`` ``` `` names the language of **that** fragment — any word, as in Markdown:

```hhhop
class Example
	op add(item object) -> bool
		example:
			```sql
			SELECT id, amount
			FROM cart_items
			```
```

Without a tag the fragment is in the reference language (§4.2). The single-line
form takes no tag — a word after the backticks would be ambiguous with
content.
