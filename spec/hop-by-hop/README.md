# hhhop, Hop by Hop

The hhhop specification in the order a reader needs it: every feature of the
language, introduced step by step, from a first component to large corpora.

Hop by Hop is a second form of the specification, not a second
specification. It says what `spec/hhhop-spec-v1.2.md` says, arranged
differently; where the two differ, this form is wrong and the specification
is right.

A chapter is a **hop**; hops are grouped into stages, and each stage ends at
a point where a reader can stop and already write something. An address such
as `§14.3` names hop 14, section 3, and `§R3` names part 3 of the reference.
A section may point ahead to a later one: such a pointer opens with
**Ahead:** and says what is still to come.

This form is under construction. A hop listed below without a link is not
written yet.

## Stage I — A first contract

After it: a component described in prose, with its open decisions marked.

- [Hop 1 — What hhhop is](01-what-hhhop-is.md)
- [Hop 2 — Components and their members](02-components-and-their-members.md)
- [Hop 3 — Leaving things open](03-leaving-things-open.md)

## Stage II — The precise contract of one component

After it: types, parameters, contract sections, the body of an operation,
errors.

- [Hop 4 — Types: built-in and borrowed](04-types-built-in-and-borrowed.md)
- [Hop 5 — Declaring types and constants](05-declaring-types-and-constants.md)
- [Hop 6 — Parameters and results](06-parameters-and-results.md)
- [Hop 7 — The contract of an operation](07-the-contract-of-an-operation.md)
- [Hop 8 — The body](08-the-body.md)
- Hop 9 — Errors: throwing and returning
- Hop 10 — Handling a callee's errors

## Stage III — A system of components

After it: dependencies, lifecycle, purity, ownership of values, inheritance,
patterns.

- Hop 11 — Dependencies
- Hop 12 — Lifecycle, tools and parts
- Hop 13 — Effects and purity
- Hop 14 — Who owns a value
- Hop 15 — Inheritance and interfaces
- Hop 16 — Patterns
- Hop 17 — More on operations

## Stage IV — Time, events, state

After it: asynchrony, streams, concurrency, events, state machines.

- Hop 18 — Asynchrony
- Hop 19 — Streams
- Hop 20 — Cancellation, atomicity, concurrency
- Hop 21 — Events
- Hop 22 — State machines and protocols

## Stage V — Advanced types and large corpora

After it: unions, variants, type parameters, `api`, organising and evolving
a corpus.

- Hop 23 — Advanced types
- Hop 24 — Remote surfaces: `api`
- Hop 25 — The vocabulary of a corpus
- Hop 26 — Large corpora
- Hop 27 — A spec that changes

## Reference

- R1 — Diagnostics
- R2 — Hard requirements on the implementor
- R3 — Implementation suggestions
- R4 — Reserved and left out
- R5 — Complete example
- R6 — Index and tables
- R7 — Editorial notes
