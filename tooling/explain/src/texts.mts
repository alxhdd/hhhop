/**
 * The explanations: what each fragment the explainer recognises means,
 * with the number of the section of the specification the text is
 * drawn from.
 *
 * These texts are derived from `spec/hhhop-spec-v1.2.md`, which is the
 * source of truth: where a text here differs from that section, the
 * text is wrong.
 */

import type { Entry, OwnerKind } from './types.mjs';

/** Version of the specification the explanations are drawn from. */
export const SPEC_VERSION = '1.2';

/** The explanations of everything but constraints, named guarantees and common types. */
export const TEXTS = {
	comment: { explanation: 'A comment: it runs to the end of the line and carries no specification content. A reader or a tool may drop it without losing any of the meaning.', spec: '3.2' },
	proseMarker: { explanation: 'Marks the line as free prose: what follows is contract text in plain words, not syntax.', spec: '3.3' },
	proseTrailing: { explanation: 'Ends the type before it and opens prose that runs to the end of the line.', spec: '3.3' },
	prose: { explanation: 'Free prose: part of the specification, said in words.', spec: '3.3' },
	proseConstraint: { explanation: 'A constraint said in prose: tooling cannot check it, but the implementor must honor it.', spec: '5.1' },
	proseError: { explanation: 'The description of the error, in prose.', spec: '6.1' },
	proseComponent: { explanation: 'The description of the component: its task and purpose.', spec: '8' },
	proseRequires: { explanation: 'A condition the caller must satisfy, said in prose.', spec: '12.1' },
	proseGuarantees: { explanation: 'Something the caller may rely on, said in prose.', spec: '12.2' },

	referenceLang: { explanation: 'The `reference lang` directive selects the language whose types and type notation the specification uses; it is also the default language of fences. Without the directive the language is TypeScript.', spec: '4' },
	referenceLangName: { explanation: 'The reference language: all its types are available to the specification.', spec: '4' },

	type: { explanation: 'Declares a named type: a base type plus the constraint lines indented under it.', spec: '5.1' },
	struct: { explanation: 'Declares a record of typed fields, one on each indented line.', spec: '5.4' },
	enum: { explanation: 'Declares a base type and a closed set of named members, one on each indented line or all on this one.', spec: '5.3' },
	variant: { explanation: 'Declares a value that is exactly one of a closed set of named cases, each with a payload of its own or none. Which case a value is can always be asked at runtime.', spec: '5.12' },
	error: { explanation: 'Declares an error. Every error an operation returns with `on fail` and every exception it throws must be declared this way.', spec: '6.1' },
	const: { explanation: 'Declares a constant: a name, a type and a value that is fully known.', spec: '5.5' },
	interface: { explanation: 'Declares an interface: a component with no implementation of its own, a contract other components implement.', spec: '15.3' },

	typeName: { explanation: 'The name of the declared type. The names a specification declares for its types start with a capital letter.', spec: '5' },
	errorName: { explanation: 'The name of the error. Like the name of a type, it starts with a capital letter.', spec: '5' },
	componentName: { explanation: 'The name of the component. Like the name of a type, it starts with a capital letter.', spec: '5' },
	constName: { explanation: 'The name of the constant, written in SCREAMING_CASE.', spec: '5' },

	enumBase: { explanation: 'The base type of the enum: `string` or `integer`, nothing else.', spec: '5.3' },
	memberName: { explanation: 'The name of a member; no two members of an enum share one. Everything after it on the line is the value.', spec: '5.3' },
	memberShorthand: { explanation: 'The name of a member. Nothing follows it: in a string enum this is the shorthand for a value equal to the name.', spec: '5.3' },
	memberValue: { explanation: 'The value of the member: everything after the name, with no quotes needed.', spec: '5.3' },
	inlineMemberName: { explanation: 'The name of a member, in the single-line form: a `name = value` pair.', spec: '5.3' },
	inlineMemberSign: { explanation: 'Stands between the name of a member and its value in the single-line form.', spec: '5.3' },
	inlineMemberValue: { explanation: 'The value of the member. In the single-line form, and only there, a string value needs quotes.', spec: '5.3' },
	inlineMemberComma: { explanation: 'Separates the members of the single-line form.', spec: '5.3' },

	fieldName: { explanation: 'The name of a field; no two fields of a struct share one. The type of the field follows.', spec: '5.4' },
	fieldDefaultSign: { explanation: 'Gives the field a default value, which also makes the field optional.', spec: '5.4' },
	fieldDefault: { explanation: 'The default value of the field.', spec: '5.4' },
	payloadName: { explanation: 'The name of a payload field of the error. The type of the field follows.', spec: '6.1' },

	caseName: { explanation: 'The name of a case; no two cases of a variant share one. The type after it is the payload the case carries.', spec: '5.12' },
	caseBare: { explanation: 'The name of a case that carries no payload.', spec: '5.12' },

	constValueSign: { explanation: 'The value of the constant follows.', spec: '5.5' },
	constValue: { explanation: 'The value of the constant. A scalar is written plainly, a compound value as JSON.', spec: '5.5' },
	constJson: { explanation: 'Part of the value of the constant, written as JSON on the lines indented under the declaration.', spec: '5.5' },
	durationLiteral: { explanation: 'A `duration` literal: a number followed by its unit, one of `ms`, `s`, `min` and `h`.', spec: '4' },

	constraintArguments: { explanation: 'The arguments of the constraint: words separated by commas. A `regexp` is written bare, without quotes.', spec: '5.1' },

	typeReference: { explanation: 'A type, referred to by name: one the specification declares, or one the reference language brings.', spec: '5' },
	arrayOf: { explanation: 'An array of the type before it.', spec: '4' },
	optional: { explanation: 'Marks the value as optional: there may be no value, and that is not an error.', spec: '5.8' },
	union: { explanation: 'A union: the value may have the type on either side. A union says nothing about telling the alternatives apart at runtime.', spec: '5.2' },
	typeArguments: { explanation: 'Encloses the type arguments of the type before it.', spec: '4' },
	typeArgumentComma: { explanation: 'Separates type arguments.', spec: '4' },

	op: { explanation: 'Declares an operation intended to be called from outside the component. This is a statement of intent, not of access control.', spec: '11.1' },
	fn: { explanation: 'Declares an operation intended for the own internal use of the component. This is a statement of intent, not of access control.', spec: '11.1' },
	hlpr: { explanation: 'Declares a helper: a small function that is not part of the main data flow, for internal use. A body need not name it with `call`: the implementor should use it wherever it fits.', spec: '11.1' },
	opName: { explanation: 'The name of the operation.', spec: '11.1' },
	parameters: { explanation: 'Encloses the parameters of the operation.', spec: '11.1' },
	parameterName: { explanation: 'The name of a parameter. The type of the parameter follows.', spec: '11.2' },
	parameterByName: { explanation: 'A parameter given by its name alone: the type comes from the `param` dictionary.', spec: '11.2' },
	parameterOptional: { explanation: 'Marks the parameter as optional.', spec: '11.2' },
	parameterComma: { explanation: 'Separates parameters.', spec: '11.2' },
	parameterDefaultSign: { explanation: 'Gives the parameter a default value, which makes the parameter optional.', spec: '11.2' },
	parameterDefault: { explanation: 'The default value: a literal, an enum member in qualified form, a fence or prose.', spec: '11.2' },
	mutates: { explanation: 'The operation mutates the object passed as this parameter.', spec: '11.2' },
	kept: { explanation: 'The operation holds on to the very object it is passed: from then on caller and component share it.', spec: '11.2' },
	returns: { explanation: 'The return type follows. A header without `->` reads as `-> void`.', spec: '11.1' },
	onFail: { explanation: 'Lists the errors the operation may return, as opposed to throw. The result is exactly one of a success carrying the value or a failure carrying the error.', spec: '6.3' },
	returnedError: { explanation: 'An error the operation may return.', spec: '6.3' },
	returnedErrorUnion: { explanation: 'Stands between the errors the operation may return: any one of them.', spec: '6.3' },

	requires: { explanation: 'The section of the obligations of the caller: conditions the caller must satisfy.', spec: '12.1' },
	guarantees: { explanation: 'The section of the obligations of the implementation: the contract the caller may rely on.', spec: '12.2' },
	guaranteeColon: { explanation: 'Text that explains the named guarantee follows.', spec: '12.2' },

	class: { explanation: 'Declares a component that is a class in the target language.', spec: '8' },
	state: { explanation: 'Declares a private property of the component.', spec: '9' },
	tool: { explanation: 'Declares a private member that holds an out-of-domain executor, such as a store or an HTTP client: the component issues requests to it and consumes the results, without understanding its inner logic.', spec: '9' },
	part: { explanation: 'Declares a private member that holds a domain component this one is composed of, typically a class extracted from it.', spec: '9' },
	stateName: { explanation: 'The name of the member. The type of what it holds follows.', spec: '9' },
	supplied: { explanation: 'The environment provides a ready instance; the component neither creates it nor closes it.', spec: '9' },
	managed: { explanation: 'The component owns the lifecycle of the instance: it creates or opens the instance, and it closes it.', spec: '9' },
	deferred: { explanation: 'Marks the operation as asynchronous: the result arrives later. The word claims no mechanism, be it a promise, a future or a channel.', spec: '14' },

	effects: { explanation: 'The section that describes how the operation changes the state of its environment.', spec: '12.3' },
	proseEffects: { explanation: 'An effect of the operation on its environment, in prose.', spec: '12.3' },
	example: { explanation: 'The section of worked examples of the operation: inputs and the results expected for them.', spec: '12.5' },
	proseExample: { explanation: 'A worked example in prose: an input and the result expected for it.', spec: '12.5' },
	scenarios: { explanation: 'The section of worked scenarios of the component: each `scenario` block underneath is a run of calls with concrete data.', spec: '12.5' },
	proseScenarios: { explanation: 'Prose of the section of scenarios; besides prose, the section holds `scenario` blocks and nothing else.', spec: '12.5' },
	scenario: { explanation: 'Opens a scenario and names it. The calls indented underneath are one run of the component, in order.', spec: '12.5' },
	scenarioName: { explanation: 'The name of the scenario: a word, unique among the scenarios of the component. It lives in a namespace of its own, so it collides with no type and no member.', spec: '12.5' },
	proseScenario: { explanation: 'Says what the run is meant to show.', spec: '12.5' },
	scenarioCall: { explanation: 'A call of the scenario: an operation of the component, called with concrete data.', spec: '12.5' },
	expectedArrow: { explanation: 'The result expected of the call follows.', spec: '12.5' },
	expected: { explanation: 'The result expected of the call, as a literal.', spec: '12.5' },
	expectedProse: { explanation: 'The result expected of the call, in prose.', spec: '12.5' },
	init: { explanation: 'Brings a new instance into a usable state. It is described like an `op`, but declares no return type. How instances come into existence, be it a constructor, a factory or dependency injection, is the decision of the implementor.', spec: '10' },
	deinit: { explanation: 'Releases the instance and its resources. It declares neither parameters nor a return type, and the mechanism of the release is the decision of the implementor.', spec: '10' },
	lifecycleParameters: { explanation: 'Encloses the parameters. A dependency listed among the parameters of `init` is supplied: the caller provides a ready instance.', spec: '10' },
	deinitParameters: { explanation: 'Always empty: release is invoked by a mechanism of the target language, which passes no arguments.', spec: '10' },
	visibility: { explanation: 'The section that names the place of the component in the public surface of the product. Without it a component is internal.', spec: '12.12' },
	concurrency: { explanation: 'The section that states what happens when invocations on one instance would overlap in time. Its value says who keeps them apart.', spec: '12.16' },
	proseConcurrency: { explanation: 'Prose about the concurrency of the component, such as what an invocation may observe of another one in progress.', spec: '12.16' },
	invariants: { explanation: 'The section of the conditions that hold between any two invocations of an `op` of the component.', spec: '12.8' },
	proseInvariants: { explanation: 'An invariant in prose: a condition that holds between any two invocations of an `op`.', spec: '12.8' },
	steps: { explanation: 'The section of the mandatory elements of the implementation: everything listed must appear in the implementation, in the order given.', spec: '12.4' },
	must: { explanation: 'The section of hard requirements without an order: everything listed must appear in the implementation, in any order, and the list does not claim to be complete.', spec: '12.4' },
	should: { explanation: 'The section of suggestions: it describes what the operation does, and the implementor may do it differently or leave parts out.', spec: '12.4' },
	stepProse: { explanation: 'A line of a body said in prose. In a body, a line that is not one of the formal phrases is prose, with or without `~`.', spec: '13' },
	inlineProse: { explanation: 'Opens prose that stands in place of the element expected here.', spec: '3.3' },
	inlineProseText: { explanation: 'Prose in place of the element expected here.', spec: '3.3' },
	inlineProseEnd: { explanation: 'Closes the prose: a `~` that stands alone ends it, and the line goes on as syntax.', spec: '3.3' },
	actionArrow: { explanation: 'The action follows on the same line, in place of a body indented underneath.', spec: '13' },

	call: { explanation: 'A call step: the implementation invokes the method named after it.', spec: '13' },
	callSelf: { explanation: 'This component itself: the method called is one of its own.', spec: '13' },
	callSelfDot: { explanation: 'A leading dot stands for `self`: the method called is one of this component.', spec: '13' },
	callSuper: { explanation: 'The parent of this class: the method called is the one of the parent that this class overrides.', spec: '15.2' },
	callDependency: { explanation: 'The dependency whose method is called. The call marks a concrete use of that component.', spec: '8.2' },
	callDot: { explanation: 'Joins the component and the method called on it.', spec: '13' },
	callMethod: { explanation: 'The method that is called.', spec: '13' },
	callParens: { explanation: 'Encloses the arguments of the call.', spec: '13' },
	callArguments: { explanation: 'The arguments of the call.', spec: '13' },
	use: { explanation: 'The implementation draws on the dependency named after it here; which method it calls is not said.', spec: '13' },
	usedDependency: { explanation: 'The dependency the implementation draws on.', spec: '13' },
	useProseMarker: { explanation: 'Opens prose that adds context to the step.', spec: '13' },
	useProse: { explanation: 'Context for the step, in prose.', spec: '13' },
	convert: { explanation: 'Converts a value to a type: the implementor must handle casting and validation. From this step on the name is of that type.', spec: '13' },
	convertValue: { explanation: 'The value that is converted.', spec: '13' },
	convertTo: { explanation: 'The type the value is converted to follows.', spec: '13' },
	if: { explanation: 'Branching: the steps indented underneath, or the action after `->`, are for when the condition holds.', spec: '13' },
	condition: { explanation: 'The condition: formal, prose or a fence.', spec: '13' },
	else: { explanation: 'The branch for when the condition of the `if` above does not hold.', spec: '13' },
	match: { explanation: 'Branches on which case of a variant, or which member of an enum, a value is. The `case` lines stand indented underneath.', spec: '13' },
	matchSubject: { explanation: 'The value whose case decides the branch.', spec: '13' },
	case: { explanation: 'One branch of a `match`: its steps stand indented underneath, or its action after `->`.', spec: '13' },
	caseOf: { explanation: 'The case of the variant, or the member of the enum, this branch is for.', spec: '13' },
	caseAs: { explanation: 'Names the payload of the case for the steps of this branch.', spec: '13' },
	caseBinding: { explanation: 'The name the payload goes by in this branch.', spec: '13' },
	matchElse: { explanation: 'Stands for every case that no `case` line names.', spec: '5.12' },
	iterate: { explanation: 'A loop over what is named after it. The body of the loop stands indented underneath.', spec: '13' },
	iterateSubject: { explanation: 'What the loop runs over: a known identifier, prose or a call.', spec: '13' },
	iterateAs: { explanation: 'Names the element for the body of the loop.', spec: '13' },
	iterateElement: { explanation: 'The name the element goes by in the body of the loop.', spec: '13' },
	iterateParallel: { explanation: 'The runs of the loop have no order between them, and all of them must finish before the next step.', spec: '14.1' },
	inParallel: { explanation: 'The steps indented underneath have no order between them, and all of them must finish before the next step.', spec: '14.1' },
	throw: { explanation: 'Raises the exception named after it at this point.', spec: '6.2' },
	thrownError: { explanation: 'The error that is thrown.', spec: '6.2' },
	emit: { explanation: 'Emits the event named after it at this point.', spec: '13' },
	emittedEvent: { explanation: 'The event that is emitted.', spec: '13' },
	emitParens: { explanation: 'Encloses the payload of the event.', spec: '13' },
	emitPayload: { explanation: 'The payload of the event; it must match the payload type of the event.', spec: '13' },
	failWith: { explanation: 'Returns the error named after it as the failure outcome of the operation.', spec: '6.3' },
	failedError: { explanation: 'The error that is returned.', spec: '6.3' },
	failSame: { explanation: 'Every error is passed on under its own name.', spec: '6.4' },
	yield: { explanation: 'Hands over a value as the next element of a `stream` operation.', spec: '13' },
	yieldValue: { explanation: 'The value that is handed over.', spec: '13' },
	return: { explanation: 'Returns a value.', spec: '13' },
	returnBare: { explanation: 'Returns without a value: an early exit.', spec: '13' },
	returnCall: { explanation: 'Returns the result of the call after it.', spec: '13' },
	returnValue: { explanation: 'The value that is returned: a literal or a known identifier.', spec: '13' },
	on: { explanation: 'A handler for an error of the call above it: it says what happens when the callee throws or returns that error.', spec: '6.4' },
	handledError: { explanation: 'The error this handler is for.', spec: '6.4' },
	onError: { explanation: 'The catch-all: all errors of the callee get this one handling.', spec: '6.4' },
	onAny: { explanation: 'Every error of the callee that no line above catches, each handled under its own name.', spec: '6.4' },
	transitionTo: { explanation: 'The point where the component changes its state.', spec: '16' },
	transitionState: { explanation: 'The state the component is in from here on. The name of a state may contain spaces.', spec: '16' },
	super: { explanation: 'Calls the version the parent has of the operation that is being overridden.', spec: '15.2' },
	superThrough: { explanation: 'The three dots pass the parameters through, in the order of their declaration.', spec: '15.2' },
} as const satisfies Record<string, Entry>;

/** Words of the notation that cannot be names: the placeholders and `SEE` (§3.6). */
export const RESERVED_WORDS: ReadonlySet<string> = new Set(['TBD', 'IMPL', 'IDC', 'IDK', 'PICK', 'REF', 'NT', 'SEE']);

/** A constraint of the catalog (§5.1) on a `string` base. */
const STRING_CONSTRAINT: Entry = { explanation: 'A constraint of the catalog, for a `string` base: it narrows the values the type accepts.', spec: '5.1' };
/** A constraint of the catalog (§5.1) on a numeric base. */
const NUMBER_CONSTRAINT: Entry = { explanation: 'A constraint of the catalog, for a numeric base: it narrows the values the type accepts.', spec: '5.1' };
/** A constraint of the catalog (§5.1) on an array base. */
const ARRAY_CONSTRAINT: Entry = { explanation: 'A constraint of the catalog, for an array base: it narrows the values the type accepts.', spec: '5.1' };

/** The constraints a line under a type or a field may name (§5.1), by name. */
export const CONSTRAINTS: ReadonlyMap<string, Entry> = new Map<string, Entry>([
	...['minLen', 'maxLen', 'length', 'startsWith', 'endsWith', 'contains', 'oneOf', 'format', 'trimmed', 'lowercase', 'uppercase', 'regexp'].map((name): [string, Entry] => [name, STRING_CONSTRAINT]),
	...['min', 'max', 'exclusiveMin', 'exclusiveMax', 'positive', 'nonNegative', 'multipleOf', 'precision'].map((name): [string, Entry] => [name, NUMBER_CONSTRAINT]),
	...['minItems', 'maxItems', 'unique'].map((name): [string, Entry] => [name, ARRAY_CONSTRAINT]),
	['integer', { explanation: 'A constraint of the catalog, for a `float` base: it narrows the values the type accepts.', spec: '5.1' }],
	['nonEmpty', { explanation: 'A constraint of the catalog, for a `string` base and for an array base: it narrows the values the type accepts.', spec: '5.1' }],
	['secret', { explanation: 'A constraint on handling, not on valid values, and it applies to any base: the value must never surface where nobody sent it, such as a log line, an error message or a trace.', spec: '5.1' }],
]);

/** The values of the sections that take one of a fixed list (§12.12, §12.16), by section and by value. */
export const SECTION_VALUES: ReadonlyMap<OwnerKind, ReadonlyMap<string, Entry>> = new Map<OwnerKind, ReadonlyMap<string, Entry>>([
	['visibility', new Map<string, Entry>([
		['public', { explanation: 'The component belongs to the surface offered to the consumers of the product. Every type, error and event reachable from its headers belongs to that surface as well.', spec: '12.12' }],
		['internal', { explanation: 'The component exists for the own components of the product. This is also what a component without the section is.', spec: '12.12' }],
	])],
	['concurrency', new Map<string, Entry>([
		['serial', { explanation: 'The component keeps invocations apart: they run one at a time, and one that arrives while another is in progress waits its turn.', spec: '12.16' }],
		['concurrent', { explanation: 'Nobody has to keep invocations apart: they may overlap, and the component keeps its invariants regardless.', spec: '12.16' }],
		['unguarded', { explanation: 'The callers keep invocations apart: the component assumes they never overlap, and letting them overlap is the breach of the caller.', spec: '12.16' }],
	])],
]);

/** The named guarantees of v1 (§12.2), by name. */
export const GUARANTEES: ReadonlyMap<string, Entry> = new Map<string, Entry>([
	['purity', { explanation: 'A named guarantee: the operation changes nothing and reads nothing that can change. The same arguments give the same result at any time.', spec: '12.2' }],
	['read-only', { explanation: 'A named guarantee: the operation changes nothing but may look, at the state of the component, at a dependency, at a store.', spec: '12.2' }],
	['semi-purity', { explanation: 'A named guarantee: business-pure. The operation has no effect the caller or the domain cares about, though a log write or a metric may still happen.', spec: '12.2' }],
	['idempotency', { explanation: 'A named guarantee: one of the predefined, machine-readable properties an operation may promise.', spec: '12.2' }],
	['cancellation', { explanation: 'A named guarantee: the operation can be called off while it runs, and then stops at the earliest point it can.', spec: '12.2' }],
	['atomicity', { explanation: 'A named guarantee: all or nothing. An operation that ends in failure leaves everything as it found it.', spec: '12.2' }],
]);

/** A common type that the specification names without saying more of it (§4). */
const COMMON_TYPE: Entry = { explanation: 'A common type: valid whatever the reference language is.', spec: '4' };

/** The common types (§4), by name. */
export const COMMON_TYPES: ReadonlyMap<string, Entry> = new Map<string, Entry>([
	...['bool', 'integer', 'float', 'string', 'void', 'Array'].map((name): [string, Entry] => [name, COMMON_TYPE]),
	['bytes', { explanation: 'A common type: a finite sequence of octets, binary data that is not text.', spec: '4' }],
	['instant', { explanation: 'A common type: a point in time. It carries no unit, epoch or time zone.', spec: '4' }],
	['duration', { explanation: 'A common type: a span of time. It carries no unit, epoch or time zone.', spec: '4' }],
	['Dict', { explanation: 'A common type: a finite mapping from keys to values in which two keys are the same key when their values are equal.', spec: '4' }],
]);

/** How a prose line reads under each owner that gives prose a meaning of its own; under any other it is `TEXTS.prose`. */
export const PROSE_UNDER: ReadonlyMap<OwnerKind, Entry> = new Map<OwnerKind, Entry>([
	['type', TEXTS.proseConstraint],
	['field', TEXTS.proseConstraint],
	['error', TEXTS.proseError],
	['interface', TEXTS.proseComponent],
	['class', TEXTS.proseComponent],
	['steps', TEXTS.stepProse],
	['iterate', TEXTS.stepProse],
	['requires', TEXTS.proseRequires],
	['guarantees', TEXTS.proseGuarantees],
	['effects', TEXTS.proseEffects],
	['example', TEXTS.proseExample],
	['scenarios', TEXTS.proseScenarios],
	['scenario', TEXTS.proseScenario],
	['concurrency', TEXTS.proseConcurrency],
	['invariants', TEXTS.proseInvariants],
]);

/** Every explanation the explainer can give, for a check against the specification. */
export function allEntries(): Entry[] {
	const values = [...SECTION_VALUES.values()].flatMap((section) => [...section.values()]);
	return [...Object.values(TEXTS), ...CONSTRAINTS.values(), ...GUARANTEES.values(), ...COMMON_TYPES.values(), ...values];
}
