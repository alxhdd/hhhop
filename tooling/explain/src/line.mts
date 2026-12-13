/**
 * Explaining one line. What a line is depends on what owns it: the
 * words `success string` are a field under a `struct`, a member with
 * its value under an `enum` and a case with its payload under a
 * `variant`. So a line is read by the reader of its owner, and says in
 * turn what the more-indented lines under it belong to.
 *
 * Whatever a reader does not recognise becomes an `unknown` fragment
 * with no explanation: nothing is guessed.
 */

import { Cursor, fragment } from './cursor.mjs';
import { readStep, scenarioCallLine, stepLine } from './steps.mjs';
import { CONSTRAINTS, GUARANTEES, PROSE_UNDER, SECTION_VALUES, TEXTS } from './texts.mjs';
import { isReserved, typeFragments } from './type-expr.mjs';
import type { Entry, Fragment, LineExplanation, LineRole, OwnerKind, ParameterScan } from './types.mjs';

/** The indentation of a line: tabs and spaces at its start. */
const INDENT = /^[\t ]*/;
/** A word: a name or a keyword. */
const WORD = /^[A-Za-z_][A-Za-z0-9_]*/;
/** A name the specification declares for a type, an error or a component: it starts with a capital letter. */
const DECLARED_NAME = /^[A-Z][A-Za-z0-9]*(?![A-Za-z0-9_])/;
/** The name of a constant, in SCREAMING_CASE. */
const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*(?![A-Za-z0-9_])/;
/** The name of a parameter: it starts with a lowercase letter. */
const PARAMETER_NAME = /^[a-z_][A-Za-z0-9_]*/;
/** The word `kept` standing before a parameter. */
const KEPT = /^kept(?=\s+\S)/;
/** The phrase `on fail` in an operation header. */
const ON_FAIL = /^on fail(?![A-Za-z0-9_])/;
/** The word `deferred` before a return type. */
const DEFERRED = /^deferred(?=\s+\S)/;
/** The header of a scenario: the word and the name of the scenario, a word. */
const SCENARIO = /^scenario\s+([A-Za-z_][A-Za-z0-9_]*)$/;
/** A word that says who owns what a property holds. */
const OWNERSHIP = /^(?:supplied|managed)(?![A-Za-z0-9_])/;
/** A `duration` literal: a number and its unit. */
const DURATION = /^\d+(?:\.\d+)?(?:ms|s|min|h)$/;
/** A member of the single-line form of an enum: its name, `=`, its value. */
const INLINE_MEMBER = /^(\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*)=(\s*)(\S(?:.*\S)?)\s*$/;
/** The header of a named guarantee: `guarantees`, the name, and a colon when text follows. */
const NAMED_GUARANTEE = /^guarantees(\s+)([a-z][a-z-]*)(:?)/;

/** Returns the position at which a `//` comment starts in `body`, or -1: a comment starts only outside prose and outside backticks (§3.2). */
function commentStart(body: string): number {
	let inBackticks = false;
	for (let index = 0; index < body.length; index++) {
		const character = body[index];
		if (character === '`') inBackticks = !inBackticks;
		if (inBackticks) continue;
		if (character === '~') return -1;
		if (character === '/' && body[index + 1] === '/') return index;
	}
	return -1;
}

/** Closes the reading of a line: what `cursor` has not read is not recognised. */
function result(cursor: Cursor, role: LineRole, opens: OwnerKind): LineExplanation {
	return { role, fragments: cursor.finish(), opens };
}

/** Reads `code` as a line that is not recognised. */
function unknownLine(code: string): LineExplanation {
	return result(new Cursor(code), 'unknown', 'unknown');
}

/** Reads the `~` at the position and the prose after it, to the end of the text. */
function readProse(cursor: Cursor, marker: Entry, prose: Entry): void {
	cursor.take(1, 'sign', marker);
	cursor.takePadded(cursor.rest.length, 'prose', prose);
}

/** Reads a line that opens with `~`; what the prose says depends on the owner of the line. */
function proseLine(code: string, owner: OwnerKind): LineExplanation {
	const cursor = new Cursor(code);
	readProse(cursor, TEXTS.proseMarker, PROSE_UNDER.get(owner) ?? TEXTS.prose);
	return result(cursor, 'prose', 'unknown');
}

/** Reads the keyword at the position and the declared name after it; returns whether the name was there. */
function readDeclared(cursor: Cursor, keyword: Entry, name: Entry, pattern: RegExp = DECLARED_NAME): boolean {
	cursor.take(cursor.peek(WORD)?.length ?? 0, 'keyword', keyword);
	cursor.space();
	const found = cursor.peek(pattern);
	if (found === undefined || isReserved(found)) return false;
	cursor.take(found.length, 'name', name);
	cursor.space();
	return true;
}

/** Reads the next `length` characters as a type expression. */
function readType(cursor: Cursor, length: number): void {
	cursor.append(typeFragments(cursor.rest.slice(0, length)));
}

/** Reads `reference lang <language>`. */
function directive(cursor: Cursor): LineExplanation {
	const keyword = cursor.peek(/^reference\s+lang(?![A-Za-z0-9_])/);
	if (keyword === undefined) return result(cursor, 'unknown', 'unknown');
	cursor.take(keyword.length, 'keyword', TEXTS.referenceLang);
	cursor.space();
	cursor.take(cursor.peek(/^\S+$/)?.length ?? 0, 'value', TEXTS.referenceLangName);
	return result(cursor, 'directive', 'unknown');
}

/** Reads `type <Name> <base type>`. */
function typeDeclaration(cursor: Cursor): LineExplanation {
	if (readDeclared(cursor, TEXTS.type, TEXTS.typeName)) readType(cursor, cursor.rest.length);
	return result(cursor, 'type', 'type');
}

/** Splits the members of the single-line form of an enum at the commas that stand outside quotes; the parts joined with `,` give `text`. */
function splitMembers(text: string): string[] {
	const parts: string[] = [];
	let start = 0;
	let quote = '';
	for (let index = 0; index < text.length; index++) {
		const character = text[index]!;
		if (quote !== '') {
			if (character === quote) quote = '';
		} else if (character === '"' || character === "'") {
			quote = character;
		} else if (character === ',') {
			parts.push(text.slice(start, index));
			start = index + 1;
		}
	}
	parts.push(text.slice(start));
	return parts;
}

/** Reads one `name = value` member of the single-line form of an enum. */
function readInlineMember(cursor: Cursor): void {
	const match = INLINE_MEMBER.exec(cursor.rest);
	if (match === null || isReserved(match[2]!)) return;
	cursor.space();
	cursor.take(match[2]!.length, 'name', TEXTS.inlineMemberName);
	cursor.space();
	cursor.take(1, 'sign', TEXTS.inlineMemberSign);
	cursor.space();
	cursor.take(match[5]!.length, 'value', TEXTS.inlineMemberValue);
}

/** Reads `enum <Name> <base>`, and the members after it in the single-line form. */
function enumDeclaration(cursor: Cursor): LineExplanation {
	if (!readDeclared(cursor, TEXTS.enum, TEXTS.typeName)) return result(cursor, 'enum', 'enum');
	const base = cursor.peek(WORD);
	if (base !== 'string' && base !== 'integer') return result(cursor, 'enum', 'enum');
	cursor.take(base.length, 'type', TEXTS.enumBase);
	if (cursor.rest.trim() === '') return result(cursor, 'enum', 'enum');
	if (cursor.peek(/^\s/) === undefined) return result(cursor, 'enum', 'enum');
	splitMembers(cursor.rest).forEach((member, index) => {
		if (index > 0) cursor.take(1, 'sign', TEXTS.inlineMemberComma);
		cursor.within(member.length, readInlineMember);
	});
	return result(cursor, 'enum', 'enum');
}

/** Reads `const <NAME> <type>`, and `= <value>` when the value stands on the line. */
function constDeclaration(cursor: Cursor): LineExplanation {
	if (!readDeclared(cursor, TEXTS.const, TEXTS.constName, CONSTANT_NAME)) return result(cursor, 'const', 'const');
	const equals = cursor.rest.indexOf('=');
	readType(cursor, equals < 0 ? cursor.rest.length : equals);
	if (equals < 0) return result(cursor, 'const', 'const');
	cursor.take(1, 'sign', TEXTS.constValueSign);
	const value = cursor.rest.trim();
	if (value !== '' && !isReserved(value)) cursor.takePadded(cursor.rest.length, 'value', DURATION.test(value) ? TEXTS.durationLiteral : TEXTS.constValue);
	return result(cursor, 'const', 'const');
}

/**
 * Finds the parameters of an operation header in `text`, which starts
 * right after the opening parenthesis. A comma separates parameters
 * and a `)` closes the header only outside brackets and quotes; in the
 * type of a parameter `<` and `>` are brackets too, and in a prose
 * default (`= ~ …`) only parentheses count (§3.3).
 */
function scanParameters(text: string): ParameterScan {
	const segments: string[] = [];
	let start = 0;
	let depth = 0;
	let quote = '';
	/** Whether the `=` of the current parameter has been passed. */
	let inDefault = false;
	/** Whether the default of the current parameter is prose; `undefined` until its first character is seen. */
	let proseDefault: boolean | undefined;
	for (let index = 0; index < text.length; index++) {
		const character = text[index]!;
		if (quote !== '') {
			if (character === quote) quote = '';
			continue;
		}
		if (inDefault && proseDefault === undefined && character.trim() !== '') proseDefault = character === '~';
		const prose = proseDefault === true;
		if (!prose && (character === '"' || character === "'" || character === '`')) {
			quote = character;
		} else if (character === '-' && text[index + 1] === '>') {
			index++;
		} else if (character === '(' || (!prose && (character === '[' || character === '{' || (!inDefault && character === '<')))) {
			depth++;
		} else if (character === ')' && depth === 0) {
			segments.push(text.slice(start, index));
			return { segments, end: index };
		} else if (character === ')' || (!prose && (character === ']' || character === '}' || (!inDefault && character === '>')))) {
			depth = Math.max(0, depth - 1);
		} else if (character === '=' && depth === 0 && !inDefault) {
			inDefault = true;
		} else if (character === ',' && depth === 0) {
			segments.push(text.slice(start, index));
			start = index + 1;
			inDefault = false;
			proseDefault = undefined;
		}
	}
	segments.push(text.slice(start));
	return { segments, end: -1 };
}

/** Reads one parameter of an operation header: `kept` and `&` when they are there, the name, then the type, a `?` or a default (§11.2). */
function readParameter(cursor: Cursor): void {
	cursor.space();
	if (cursor.done) return;
	if (cursor.peek(KEPT) !== undefined) {
		cursor.take(4, 'keyword', TEXTS.kept);
		cursor.space();
	}
	if (cursor.rest.startsWith('&')) cursor.take(1, 'sign', TEXTS.mutates);
	const name = cursor.peek(PARAMETER_NAME);
	if (name === undefined || isReserved(name)) return;
	const after = cursor.rest.slice(name.length);
	if (after.trim() === '' || /^\?\s*$/.test(after)) {
		cursor.take(name.length, 'name', TEXTS.parameterByName);
		if (after.startsWith('?')) cursor.take(1, 'sign', TEXTS.parameterOptional);
		return;
	}
	if (!/^\s/.test(after)) return;
	const equals = after.indexOf('=');
	const type = equals < 0 ? after : after.slice(0, equals);
	cursor.take(name.length, 'name', type.trim() === '' ? TEXTS.parameterByName : TEXTS.parameterName);
	readType(cursor, type.length);
	if (equals < 0) return;
	cursor.take(1, 'sign', TEXTS.parameterDefaultSign);
	if (cursor.rest.trim() !== '' && !isReserved(cursor.rest.trim())) cursor.takePadded(cursor.rest.length, 'value', TEXTS.parameterDefault);
}

/** Reads the errors after `on fail`: names with `|` between them. */
function readReturnedErrors(cursor: Cursor): void {
	for (;;) {
		cursor.space();
		const name = cursor.peek(DECLARED_NAME);
		if (name === undefined || isReserved(name)) return;
		cursor.take(name.length, 'type', TEXTS.returnedError);
		cursor.space();
		if (!cursor.rest.startsWith('|')) return;
		cursor.take(1, 'sign', TEXTS.returnedErrorUnion);
	}
}

/** The words that open the header of an operation, each with what it says of the intent (§11.1). */
const OPERATION_WORDS: ReadonlyMap<string, Entry> = new Map<string, Entry>([['op', TEXTS.op], ['fn', TEXTS.fn], ['hlpr', TEXTS.hlpr]]);
/** The body sections, each with its binding strength (§12.4). */
const BODY_SECTIONS: ReadonlyMap<string, Entry> = new Map<string, Entry>([['steps:', TEXTS.steps], ['must:', TEXTS.must], ['should:', TEXTS.should]]);

/** Reads the header of an operation: `op`, `fn` or `hlpr`, then `<name>(<parameters>) -> <type> on fail <errors>`, with `deferred` before the type when it is there, and prose that trails it. */
function operation(cursor: Cursor): LineExplanation {
	const word = cursor.peek(WORD) ?? '';
	cursor.take(word.length, 'keyword', OPERATION_WORDS.get(word));
	cursor.space();
	const name = cursor.peek(WORD);
	if (name === undefined || isReserved(name) || cursor.rest[name.length] !== '(') return result(cursor, 'op', 'op');
	const { segments, end } = scanParameters(cursor.rest.slice(name.length + 1));
	if (end < 0) return result(cursor, 'op', 'op');
	cursor.take(name.length, 'name', TEXTS.opName);
	cursor.take(1, 'sign', TEXTS.parameters);
	segments.forEach((segment, index) => {
		if (index > 0) cursor.take(1, 'sign', TEXTS.parameterComma);
		cursor.within(segment.length, readParameter);
	});
	cursor.take(1, 'sign', TEXTS.parameters);
	cursor.space();
	if (cursor.rest.startsWith('->')) {
		cursor.take(2, 'sign', TEXTS.returns);
		cursor.space();
		if (cursor.peek(DEFERRED) !== undefined) cursor.take(8, 'keyword', TEXTS.deferred);
		const stop = cursor.rest.search(/\bon fail\b|\bfollows\b|~/);
		readType(cursor, stop < 0 ? cursor.rest.length : stop);
	}
	if (cursor.peek(ON_FAIL) !== undefined) {
		cursor.take(7, 'keyword', TEXTS.onFail);
		const stop = cursor.rest.search(/\bfollows\b|~/);
		cursor.within(stop < 0 ? cursor.rest.length : stop, readReturnedErrors);
	}
	if (cursor.rest.startsWith('~')) readProse(cursor, TEXTS.proseTrailing, TEXTS.prose);
	return result(cursor, 'op', 'op');
}

/**
 * Reads `init(<parameters>)` or `deinit()` (§10): a lifecycle member
 * is described like an operation, so the sections of a contract stand
 * under it, but it has no name of its own and declares no return
 * type, and `deinit` takes no parameters. What breaks these rules is
 * left unread.
 */
function lifecycleLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	const word = /^(init|deinit)\(/.exec(code)?.[1];
	if (word === undefined) return unknownLine(code);
	const { segments, end } = scanParameters(code.slice(word.length + 1));
	if (end < 0) return unknownLine(code);
	const releases = word === 'deinit';
	const brackets = releases ? TEXTS.deinitParameters : TEXTS.lifecycleParameters;
	cursor.take(word.length, 'keyword', releases ? TEXTS.deinit : TEXTS.init);
	cursor.take(1, 'sign', brackets);
	if (releases) {
		cursor.take(cursor.rest.indexOf(')'), 'unknown');
	} else {
		segments.forEach((segment, index) => {
			if (index > 0) cursor.take(1, 'sign', TEXTS.parameterComma);
			cursor.within(segment.length, readParameter);
		});
	}
	if (!cursor.rest.startsWith(')')) return result(cursor, 'lifecycle', 'op');
	cursor.take(1, 'sign', brackets);
	cursor.space();
	if (cursor.rest.startsWith('~')) readProse(cursor, TEXTS.proseTrailing, TEXTS.prose);
	return result(cursor, 'lifecycle', 'op');
}

/** Reads one of the values of the section `section` at the position, when it is all that is left; returns whether it stood there. */
function readSectionValue(cursor: Cursor, section: OwnerKind): boolean {
	const word = cursor.peek(/^[a-z]+(?=\s*$)/);
	const entry = word === undefined ? undefined : SECTION_VALUES.get(section)?.get(word);
	if (word === undefined || entry === undefined) return false;
	cursor.take(word.length, 'keyword', entry);
	return true;
}

/** Reads a line under `visibility:` or `concurrency:` in the block form: the value of the section (§12). */
function sectionValueLine(code: string, section: OwnerKind): LineExplanation {
	const cursor = new Cursor(code);
	return readSectionValue(cursor, section) ? result(cursor, 'value', 'unknown') : unknownLine(code);
}

/**
 * Reads the header of a component section, when `code` opens with
 * one: `example:` with its scenarios (§12.5), `invariants:` (§12.8),
 * `visibility:` (§12.12) or `concurrency:` (§12.16), the last two with
 * their value when it stands on the line.
 */
function componentSection(code: string): LineExplanation | undefined {
	const cursor = new Cursor(code);
	const header = cursor.peek(/^(?:example|invariants|visibility|concurrency):/);
	switch (header) {
		case 'example:':
			cursor.take(header.length, 'keyword', TEXTS.scenarios);
			readInlineContent(cursor, TEXTS.proseScenarios);
			return result(cursor, 'section', 'scenarios');
		case 'invariants:':
			cursor.take(header.length, 'keyword', TEXTS.invariants);
			readInlineContent(cursor, TEXTS.proseInvariants);
			return result(cursor, 'section', 'invariants');
		case 'visibility:':
		case 'concurrency:': {
			const section = header === 'visibility:' ? 'visibility' : 'concurrency';
			cursor.take(header.length, 'keyword', TEXTS[section]);
			cursor.space();
			readSectionValue(cursor, section);
			return result(cursor, 'section', section);
		}
		default:
			return undefined;
	}
}

/** Reads a line that no line above owns: a directive or a declaration, by its first word. */
function topLevelLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	switch (cursor.peek(WORD)) {
		case 'reference':
			return directive(cursor);
		case 'type':
			return typeDeclaration(cursor);
		case 'struct':
			readDeclared(cursor, TEXTS.struct, TEXTS.typeName);
			return result(cursor, 'struct', 'struct');
		case 'enum':
			return enumDeclaration(cursor);
		case 'variant':
			readDeclared(cursor, TEXTS.variant, TEXTS.typeName);
			return result(cursor, 'variant', 'variant');
		case 'error':
			readDeclared(cursor, TEXTS.error, TEXTS.errorName);
			return result(cursor, 'error', 'error');
		case 'const':
			return constDeclaration(cursor);
		case 'interface':
			readDeclared(cursor, TEXTS.interface, TEXTS.componentName);
			return result(cursor, 'interface', 'interface');
		case 'class':
			readDeclared(cursor, TEXTS.class, TEXTS.componentName);
			return result(cursor, 'class', 'class');
		case 'op':
		case 'fn':
		case 'hlpr':
			return operation(cursor);
		default:
			return unknownLine(code);
	}
}

/** The declarators of the private members of a component, each with what it says of the role of the member (§9). */
const PRIVATE_MEMBERS: ReadonlyMap<string, Entry> = new Map<string, Entry>([['state', TEXTS.state], ['tool', TEXTS.tool], ['part', TEXTS.part]]);

/** Reads `state <name> <type>`, or the same under `tool` or `part`, with `supplied` or `managed` after the type, or prose that trails the type, when one of them is there (§9, §3.3). */
function stateLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	const [, word, name] = /^(state|tool|part)\s+([a-z_][A-Za-z0-9_]*)\s+\S/.exec(code) ?? [];
	if (word === undefined || name === undefined || isReserved(name)) return unknownLine(code);
	cursor.take(word.length, 'keyword', PRIVATE_MEMBERS.get(word));
	cursor.space();
	cursor.take(name.length, 'name', TEXTS.stateName);
	const stop = cursor.rest.search(/\b(?:supplied|managed|follows)\b|~/);
	readType(cursor, stop < 0 ? cursor.rest.length : stop);
	const ownership = cursor.peek(OWNERSHIP);
	// Prose trails a line whose last element is a type (§3.3), so not one that ends with a word of ownership.
	if (ownership !== undefined) cursor.take(ownership.length, 'keyword', ownership === 'supplied' ? TEXTS.supplied : TEXTS.managed);
	else if (cursor.rest.startsWith('~')) readProse(cursor, TEXTS.proseTrailing, TEXTS.prose);
	return result(cursor, 'state', 'unknown');
}

/**
 * Reads a line under a component: an `op` header or the header of a
 * component section, and under a class, where `implemented` is set,
 * also an `fn` or `hlpr` header, a lifecycle member and a `state`,
 * `tool` or `part` member; an interface has no implementation of its
 * own, so it takes none of these (§15.3).
 */
function memberLine(code: string, implemented: boolean): LineExplanation {
	const cursor = new Cursor(code);
	const word = cursor.peek(WORD);
	const section = componentSection(code);
	if (section !== undefined) return section;
	if (word === 'op' || (implemented && (word === 'fn' || word === 'hlpr'))) return operation(cursor);
	if (implemented && (word === 'init' || word === 'deinit')) return lifecycleLine(code);
	return implemented && word !== undefined && PRIVATE_MEMBERS.has(word) ? stateLine(code) : unknownLine(code);
}

/** Reads a line under the `example:` section of a component: `scenario <Name>`, which opens a scenario (§12.5). */
function scenarioLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	const name = SCENARIO.exec(code)?.[1];
	if (name === undefined || isReserved(name)) return unknownLine(code);
	cursor.take(8, 'keyword', TEXTS.scenario);
	cursor.space();
	cursor.take(name.length, 'name', TEXTS.scenarioName);
	return result(cursor, 'scenario', 'scenario');
}

/** Reads a line under a type or a field: a constraint of the catalog and its arguments (§5.1). */
function constraintLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	const name = cursor.peek(WORD);
	const entry = name === undefined ? undefined : CONSTRAINTS.get(name);
	if (name === undefined || entry === undefined || !/^(\s|$)/.test(code.slice(name.length))) return unknownLine(code);
	cursor.take(name.length, 'constraint', entry);
	cursor.takePadded(cursor.rest.length, 'value', TEXTS.constraintArguments);
	return result(cursor, 'constraint', 'unknown');
}

/**
 * Reads `<name> <type>`: a field of a struct, with `= <default>` or
 * trailing prose when one of them is there (§5.4, §3.3), or with
 * `struct` off a payload field of an error (§6.1), which takes neither.
 */
function fieldLine(code: string, struct: boolean): LineExplanation {
	const cursor = new Cursor(code);
	const name = cursor.peek(WORD);
	if (name === undefined || isReserved(name)) return unknownLine(code);
	const after = code.slice(name.length);
	const stop = struct ? after.search(/[=~]/) : -1;
	const type = stop < 0 ? after : after.slice(0, stop);
	if (!/^\s+\S/.test(type)) return unknownLine(code);
	cursor.take(name.length, 'name', struct ? TEXTS.fieldName : TEXTS.payloadName);
	readType(cursor, type.length);
	if (cursor.rest.startsWith('~')) {
		readProse(cursor, TEXTS.proseTrailing, TEXTS.prose);
	} else if (cursor.rest.startsWith('=')) {
		cursor.take(1, 'sign', TEXTS.fieldDefaultSign);
		const value = cursor.rest.trim();
		// Prose after a default that is not prose itself is not a form the specification gives (§3.3), so it is not read as either.
		if (value !== '' && !isReserved(value) && !/\s~(\s|$)/.test(value)) cursor.takePadded(cursor.rest.length, 'value', TEXTS.fieldDefault);
	}
	return result(cursor, 'field', struct ? 'field' : 'unknown');
}

/** Reads a line under an enum: the name of a member, then its value (§5.3). */
function enumMemberLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	const name = cursor.peek(WORD);
	if (name === undefined || isReserved(name) || !/^(\s|$)/.test(code.slice(name.length))) return unknownLine(code);
	const bare = code.length === name.length;
	cursor.take(name.length, 'name', bare ? TEXTS.memberShorthand : TEXTS.memberName);
	cursor.takePadded(cursor.rest.length, 'value', TEXTS.memberValue);
	return result(cursor, 'member', 'unknown');
}

/** Reads a line under a variant: the name of a case, then the type of its payload (§5.12). */
function caseLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	const name = cursor.peek(WORD);
	if (name === undefined || isReserved(name) || !/^(\s|$)/.test(code.slice(name.length))) return unknownLine(code);
	const bare = code.length === name.length;
	cursor.take(name.length, 'name', bare ? TEXTS.caseBare : TEXTS.caseName);
	readType(cursor, cursor.rest.length);
	return result(cursor, 'case', 'unknown');
}

/** Reads a line under a constant: part of its JSON value (§5.5). */
function jsonLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	cursor.take(code.length, 'value', TEXTS.constJson);
	return result(cursor, 'value', 'const');
}

/** Reads what stands after the colon of a section header: prose, in the one-line form of the section (§12). */
function readInlineContent(cursor: Cursor, prose: Entry): void {
	cursor.space();
	if (cursor.rest.startsWith('~')) readProse(cursor, TEXTS.proseMarker, prose);
}

/** Reads a line under an operation: the header of `requires:`, of `effects:`, of `example:`, of `guarantees`, with a named guarantee when there is one, or of a body section, `steps:`, `must:` or `should:` (§12.1 to §12.5). */
function sectionLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	const body = cursor.peek(/^(?:steps|must|should):/);
	if (body !== undefined) {
		cursor.take(body.length, 'keyword', BODY_SECTIONS.get(body));
		cursor.space();
		// The one-line form: a single line of the body stands after the colon (§12).
		if (!cursor.done) readStep(cursor, 'steps');
		return result(cursor, 'section', 'steps');
	}
	if (code.startsWith('requires:')) {
		cursor.take(9, 'keyword', TEXTS.requires);
		readInlineContent(cursor, TEXTS.proseRequires);
		return result(cursor, 'section', 'requires');
	}
	if (code.startsWith('effects:')) {
		cursor.take(8, 'keyword', TEXTS.effects);
		readInlineContent(cursor, TEXTS.proseEffects);
		return result(cursor, 'section', 'effects');
	}
	if (code.startsWith('example:')) {
		cursor.take(8, 'keyword', TEXTS.example);
		readInlineContent(cursor, TEXTS.proseExample);
		return result(cursor, 'section', 'example');
	}
	if (code.startsWith('guarantees:')) {
		cursor.take(11, 'keyword', TEXTS.guarantees);
		readInlineContent(cursor, TEXTS.proseGuarantees);
		return result(cursor, 'section', 'guarantees');
	}
	const named = NAMED_GUARANTEE.exec(code);
	const entry = named === null ? undefined : GUARANTEES.get(named[2]!);
	if (named === null || entry === undefined) return unknownLine(code);
	cursor.take(10, 'keyword', TEXTS.guarantees);
	cursor.space();
	cursor.take(named[2]!.length, 'guarantee', entry);
	if (named[3] === '') return result(cursor, 'section', 'unknown');
	cursor.take(1, 'sign', TEXTS.guaranteeColon);
	readInlineContent(cursor, TEXTS.proseGuarantees);
	return result(cursor, 'section', 'guarantees');
}

/** Reads `code`, a line without its indentation and its comment, as a line owned by `owner`. */
function readCode(code: string, owner: OwnerKind): LineExplanation {
	if (code.startsWith('~')) return proseLine(code, owner);
	switch (owner) {
		case 'root':
			return topLevelLine(code);
		case 'interface':
			return memberLine(code, false);
		case 'class':
			return memberLine(code, true);
		case 'steps':
		case 'iterate':
		case 'match':
		case 'call':
			return stepLine(code, owner);
		case 'type':
		case 'field':
			return constraintLine(code);
		case 'struct':
			return fieldLine(code, true);
		case 'error':
			return fieldLine(code, false);
		case 'enum':
			return enumMemberLine(code);
		case 'variant':
			return caseLine(code);
		case 'const':
			return jsonLine(code);
		case 'op':
			return sectionLine(code);
		case 'scenarios':
			return scenarioLine(code);
		case 'scenario':
			return scenarioCallLine(code);
		case 'visibility':
		case 'concurrency':
			return sectionValueLine(code, owner);
		default:
			return unknownLine(code);
	}
}

/**
 * Explains one line of hhhop. `owner` says what the line belongs to;
 * without it the line is read as one that nothing owns, whatever its
 * indentation. The texts of the fragments, joined, give `line`.
 */
export function explainLine(line: string, owner: OwnerKind = 'root'): LineExplanation {
	const indent = INDENT.exec(line)?.[0] ?? '';
	const body = line.slice(indent.length);
	const commentAt = commentStart(body);
	const beforeComment = commentAt < 0 ? body : body.slice(0, commentAt);
	const code = beforeComment.trimEnd();
	const before: Fragment = fragment(indent, 'space');
	const gap: Fragment = fragment(beforeComment.slice(code.length), 'space');
	const comment: Fragment = fragment(commentAt < 0 ? '' : body.slice(commentAt), 'comment', TEXTS.comment);
	const read: LineExplanation = code === '' ? { role: comment.text === '' ? 'blank' : 'comment', fragments: [], opens: 'unknown' } : readCode(code, owner);
	return { ...read, fragments: [before, ...read.fragments, gap, comment].filter((part) => part.text !== '') };
}

/** Explains a line of an open fence, or any other that is taken as it stands: its text is one fragment that is not recognised. */
export function opaqueLine(line: string): LineExplanation {
	return result(new Cursor(line), 'unknown', 'unknown');
}
