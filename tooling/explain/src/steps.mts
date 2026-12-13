/**
 * Reading a line of a body: the formal phrases of the steps vocabulary
 * (§13). A line that opens with none of them is prose, with or without
 * its `~`; that is the rule of the vocabulary, not a guess. A line
 * that opens with a word of a phrase and does not go on as the phrase
 * does is not read as prose: it stays unrecognised.
 */

import { Cursor } from './cursor.mjs';
import { TEXTS } from './texts.mjs';
import { isReserved, typeFragments } from './type-expr.mjs';
import type { Entry, LineExplanation, OwnerKind } from './types.mjs';

/** A word: a name or a keyword. */
const WORD = /^[A-Za-z_][A-Za-z0-9_]*/;
/** A name the specification declares for an error, an event or a component: it starts with a capital letter. */
const DECLARED_NAME = /^[A-Z][A-Za-z0-9]*(?![A-Za-z0-9_])/;
/** A call: the component when it is named, a dot, the method and the parenthesis that opens the arguments. */
const CALL = /^(self|super|[A-Z][A-Za-z0-9]*)?\.([A-Za-z_][A-Za-z0-9_]*)\(/;
/** The words a formal phrase opens with. */
const PHRASE_WORDS: ReadonlySet<string> = new Set(['call', 'use', 'convert', 'if', 'else', 'match', 'case', 'iterate', 'in', 'throw', 'emit', 'fail', 'yield', 'return', 'on', 'transition', 'super']);
/** What keeps a line from being read as plain prose: a label, a placeholder or a reference to one, a fence. */
const NOT_PLAIN = /(?:^|\s)#[A-Za-z]|\b(?:TBD|IMPL|IDC|IDK|PICK|REF|NT|SEE)\b|`/;
/** A `~` that stands alone, with the whitespace before it: the end of inline prose (§3.3). */
const PROSE_END = /\s~(?=\s|$)/;
/** An arrow that stands alone, with the whitespace before it: an action follows. */
const ARROW = /\s->(?=\s|$)/;
/** The word `else` as a phrase has: alone, or with an action after an arrow. */
const ELSE = /^else(?=\s*$|\s+->)/;

/** Returns the position of the parenthesis that closes the one opened just before `from` in `text`, or -1. */
function closingParenthesis(text: string, from: number): number {
	let depth = 0;
	for (let index = from; index < text.length; index++) {
		if (text[index] === '(') depth++;
		else if (text[index] === ')' && depth-- === 0) return index;
	}
	return -1;
}

/**
 * Reads an element of a phrase that may be given in prose: after a
 * `~`, prose up to a `~` that stands alone or to the end of the text
 * (§3.3), explained by `prose`; otherwise the text up to where `stop`
 * matches, or to the end. Text with a fence in it is left unread.
 */
function readElement(cursor: Cursor, entry: Entry, stop?: RegExp, prose: Entry = TEXTS.inlineProseText): void {
	if (cursor.rest.startsWith('~')) {
		cursor.take(1, 'sign', TEXTS.inlineProse);
		const close = cursor.rest.search(PROSE_END);
		cursor.takePadded(close < 0 ? cursor.rest.length : close, 'prose', prose);
		if (close < 0) return;
		cursor.space();
		cursor.take(1, 'sign', TEXTS.inlineProseEnd);
		return;
	}
	const end = stop === undefined ? -1 : cursor.rest.search(stop);
	const length = end < 0 ? cursor.rest.length : end;
	if (cursor.rest.slice(0, length).includes('`')) return;
	cursor.takePadded(length, 'value', entry);
}

/** Reads the name of an error, an event or a component at the position; returns whether one stood there. */
function readDeclaredName(cursor: Cursor, entry: Entry): boolean {
	const name = cursor.peek(DECLARED_NAME);
	if (name === undefined || isReserved(name)) return false;
	cursor.take(name.length, 'type', entry);
	return true;
}

/** Returns the position of the parenthesis that closes the call `text` starts with, or -1 when `text` does not start with a whole call. */
function callEnd(text: string): number {
	const match = CALL.exec(text);
	return match === null || isReserved(match[1] ?? '') ? -1 : closingParenthesis(text, match[0].length);
}

/** Reads a call at the position: `self.method(…)`, `.method(…)`, `super.method(…)` or `Dependency.method(…)`; returns whether one stood there. */
function readCall(cursor: Cursor): boolean {
	const match = CALL.exec(cursor.rest);
	const close = callEnd(cursor.rest);
	if (match === null || close < 0) return false;
	const target = match[1] ?? '';
	if (target === '') {
		cursor.take(1, 'sign', TEXTS.callSelfDot);
	} else {
		if (target === 'self') cursor.take(4, 'keyword', TEXTS.callSelf);
		else if (target === 'super') cursor.take(5, 'keyword', TEXTS.callSuper);
		else cursor.take(target.length, 'type', TEXTS.callDependency);
		cursor.take(1, 'sign', TEXTS.callDot);
	}
	cursor.take(match[2]!.length, 'name', TEXTS.callMethod);
	cursor.take(1, 'sign', TEXTS.callParens);
	cursor.takePadded(close - match[0].length, 'value', TEXTS.callArguments);
	cursor.take(1, 'sign', TEXTS.callParens);
	return true;
}

/** Reads `-> <action>` at the position, the action being a step of its own; returns whether an arrow stood there. */
function readAction(cursor: Cursor): boolean {
	cursor.space();
	if (!cursor.rest.startsWith('->')) return false;
	cursor.take(2, 'sign', TEXTS.actionArrow);
	cursor.space();
	if (!cursor.done) readStep(cursor, 'steps');
	return true;
}

/** Reads what follows the keyword of a block that may take its action on the same line; returns what the line opens. */
function readBody(cursor: Cursor): OwnerKind {
	return readAction(cursor) ? 'unknown' : 'steps';
}

/** Reads `iterate over <xs>`, with `as <x>` and `in parallel` when they are there; `length` is that of the keyword. */
function readLoop(cursor: Cursor, length: number): OwnerKind {
	cursor.take(length, 'keyword', TEXTS.iterate);
	cursor.space();
	readElement(cursor, TEXTS.iterateSubject, /\sas\s|\sin\s+parallel\s*$/);
	cursor.space();
	if (cursor.peek(/^as(?=\s)/) !== undefined) {
		cursor.take(2, 'keyword', TEXTS.iterateAs);
		cursor.space();
		const name = cursor.peek(WORD);
		if (name === undefined || isReserved(name)) return 'iterate';
		cursor.take(name.length, 'name', TEXTS.iterateElement);
		cursor.space();
	}
	cursor.take(cursor.peek(/^in\s+parallel$/)?.length ?? 0, 'keyword', TEXTS.iterateParallel);
	return 'iterate';
}

/** Reads `on <X>`, `on error` or `on *`, with its action when it stands on the line (§6.4). */
function readHandler(cursor: Cursor): OwnerKind {
	if (cursor.peek(/^on\s+(?:\*|error(?![A-Za-z0-9_])|[A-Z])/) === undefined) return 'unknown';
	cursor.take(2, 'keyword', TEXTS.on);
	cursor.space();
	if (cursor.rest.startsWith('*')) cursor.take(1, 'sign', TEXTS.onAny);
	else if (cursor.peek(/^error(?![A-Za-z0-9_])/) !== undefined) cursor.take(5, 'keyword', TEXTS.onError);
	else if (!readDeclaredName(cursor, TEXTS.handledError)) return 'unknown';
	return readBody(cursor);
}

/** Reads a line under a `match`: `case <name>`, with `as <x>` when it is there, or `else`; each with its action when it stands on the line. */
function readBranch(cursor: Cursor): OwnerKind {
	const word = cursor.peek(WORD);
	if (word === 'else') {
		if (cursor.peek(ELSE) === undefined) return 'unknown';
		cursor.take(4, 'keyword', TEXTS.matchElse);
		return readBody(cursor);
	}
	if (word !== 'case' || cursor.peek(/^case\s+\S/) === undefined) return 'unknown';
	cursor.take(4, 'keyword', TEXTS.case);
	cursor.space();
	const name = cursor.peek(WORD);
	if (name === undefined || isReserved(name)) return 'unknown';
	cursor.take(name.length, 'name', TEXTS.caseOf);
	if (cursor.peek(/^\s+as\s+\S/) !== undefined) {
		cursor.space();
		cursor.take(2, 'keyword', TEXTS.caseAs);
		cursor.space();
		const binding = cursor.peek(WORD);
		if (binding === undefined || isReserved(binding)) return 'unknown';
		cursor.take(binding.length, 'name', TEXTS.caseBinding);
	}
	return readBody(cursor);
}

/** Reads `return`, alone or with what it returns: a call, prose, or a literal or an identifier of one word. */
function readReturn(cursor: Cursor): OwnerKind {
	const value = cursor.rest.slice(6).trim();
	if (value === '') {
		cursor.take(6, 'keyword', TEXTS.returnBare);
		return 'unknown';
	}
	const called = value.replace(/^call\s+/, '');
	if (callEnd(called) >= 0) {
		cursor.take(6, 'keyword', TEXTS.returnCall);
		cursor.space();
		if (called !== value) {
			cursor.take(4, 'keyword', TEXTS.call);
			cursor.space();
		}
		return readCall(cursor) ? 'call' : 'unknown';
	}
	cursor.take(6, 'keyword', TEXTS.return);
	if (value.startsWith('~')) {
		cursor.space();
		readElement(cursor, TEXTS.returnValue);
	} else if (!/\s/.test(value) && !isReserved(value) && !value.includes('`')) {
		cursor.takePadded(cursor.rest.length, 'value', TEXTS.returnValue);
	}
	return 'unknown';
}

/** Reads the phrase that opens with the word `word`, which stands at the position; returns what the line opens. */
function readPhrase(cursor: Cursor, word: string, owner: OwnerKind): OwnerKind {
	switch (word) {
		case 'call':
			if (cursor.peek(/^call\s+\S/) === undefined || callEnd(cursor.rest.slice(4).trimStart()) < 0) return 'unknown';
			cursor.take(4, 'keyword', TEXTS.call);
			cursor.space();
			return readCall(cursor) ? 'call' : 'unknown';
		case 'use':
			if (cursor.peek(/^use\s+[A-Z]/) === undefined) return 'unknown';
			cursor.take(3, 'keyword', TEXTS.use);
			cursor.space();
			if (!readDeclaredName(cursor, TEXTS.usedDependency)) return 'unknown';
			cursor.space();
			if (cursor.rest.startsWith('~')) {
				cursor.take(1, 'sign', TEXTS.useProseMarker);
				cursor.takePadded(cursor.rest.length, 'prose', TEXTS.useProse);
			}
			return 'unknown';
		case 'convert': {
			const to = cursor.rest.search(/\sto\s+\S/);
			if (cursor.peek(/^convert\s+\S/) === undefined || to < 0) return 'unknown';
			cursor.take(7, 'keyword', TEXTS.convert);
			cursor.takePadded(to - 7, 'value', TEXTS.convertValue);
			cursor.space();
			cursor.take(2, 'keyword', TEXTS.convertTo);
			cursor.append(typeFragments(cursor.rest));
			return 'unknown';
		}
		case 'if':
			if (cursor.peek(/^if\s+\S/) === undefined) return 'unknown';
			cursor.take(2, 'keyword', TEXTS.if);
			cursor.space();
			readElement(cursor, TEXTS.condition, ARROW);
			return readBody(cursor);
		case 'else':
			if (cursor.peek(ELSE) === undefined) return 'unknown';
			cursor.take(4, 'keyword', TEXTS.else);
			return readBody(cursor);
		case 'match':
			if (cursor.peek(/^match\s+\S/) === undefined) return 'unknown';
			cursor.take(5, 'keyword', TEXTS.match);
			cursor.space();
			readElement(cursor, TEXTS.matchSubject);
			return 'match';
		case 'throw':
			if (cursor.peek(/^throw\s+[A-Z]/) === undefined) return 'unknown';
			cursor.take(5, 'keyword', TEXTS.throw);
			cursor.space();
			readDeclaredName(cursor, TEXTS.thrownError);
			return 'unknown';
		case 'emit': {
			if (cursor.peek(/^emit\s+[A-Z]/) === undefined) return 'unknown';
			cursor.take(4, 'keyword', TEXTS.emit);
			cursor.space();
			if (!readDeclaredName(cursor, TEXTS.emittedEvent) || !cursor.rest.startsWith('(')) return 'unknown';
			const close = closingParenthesis(cursor.rest, 1);
			if (close < 0) return 'unknown';
			cursor.take(1, 'sign', TEXTS.emitParens);
			cursor.takePadded(close - 1, 'value', TEXTS.emitPayload);
			cursor.take(1, 'sign', TEXTS.emitParens);
			return 'unknown';
		}
		case 'yield':
			if (cursor.peek(/^yield\s+\S/) === undefined) return 'unknown';
			cursor.take(5, 'keyword', TEXTS.yield);
			cursor.space();
			if (cursor.rest.startsWith('~') || (!/\s/.test(cursor.rest.trim()) && !isReserved(cursor.rest.trim()))) readElement(cursor, TEXTS.yieldValue);
			return 'unknown';
		case 'return':
			return readReturn(cursor);
		case 'on':
			return owner === 'call' || owner === 'iterate' ? readHandler(cursor) : 'unknown';
		case 'super': {
			if (readCall(cursor)) return 'call';
			const close = cursor.rest.startsWith('super(') ? closingParenthesis(cursor.rest, 6) : -1;
			if (close < 0) return 'unknown';
			cursor.take(5, 'keyword', TEXTS.super);
			cursor.take(1, 'sign', TEXTS.callParens);
			cursor.takePadded(close - 6, 'value', cursor.rest.slice(0, close - 6).trim() === '...' ? TEXTS.superThrough : TEXTS.callArguments);
			cursor.take(1, 'sign', TEXTS.callParens);
			return 'call';
		}
		default:
			return 'unknown';
	}
}

/**
 * Reads a step at the position of `cursor`, to the end of its text,
 * and returns what the lines indented under it belong to. `owner` is
 * what the step itself belongs to: under a `match` only `case` and
 * `else` are read, under a call only `on` handlers, and an `on`
 * handler is read under a call and under a loop alone. What is not
 * recognised is left unread.
 */
export function readStep(cursor: Cursor, owner: OwnerKind): OwnerKind {
	if (cursor.rest.startsWith('~')) {
		cursor.take(1, 'sign', TEXTS.proseMarker);
		cursor.takePadded(cursor.rest.length, 'prose', TEXTS.stepProse);
		return 'unknown';
	}
	if (owner === 'match') return readBranch(cursor);
	const word = cursor.peek(WORD);
	if (owner === 'call') return word === 'on' ? readHandler(cursor) : 'unknown';
	const loop = cursor.peek(/^iterate\s+over(?=\s+\S)/);
	if (loop !== undefined) return readLoop(cursor, loop.length);
	const parallel = cursor.peek(/^in\s+parallel$/);
	if (parallel !== undefined) {
		cursor.take(parallel.length, 'keyword', TEXTS.inParallel);
		return 'steps';
	}
	const fail = cursor.peek(/^fail\s+with(?=\s+(?:\*$|[A-Z]))/);
	if (fail !== undefined) {
		cursor.take(fail.length, 'keyword', TEXTS.failWith);
		cursor.space();
		if (cursor.rest === '*') cursor.take(1, 'sign', TEXTS.failSame);
		else readDeclaredName(cursor, TEXTS.failedError);
		return 'unknown';
	}
	const transition = cursor.peek(/^transition\s+to(?=\s+\S)/);
	if (transition !== undefined) {
		cursor.take(transition.length, 'keyword', TEXTS.transitionTo);
		if (!NOT_PLAIN.test(cursor.rest)) cursor.takePadded(cursor.rest.length, 'value', TEXTS.transitionState);
		return 'unknown';
	}
	if (word !== undefined && PHRASE_WORDS.has(word)) return readPhrase(cursor, word, owner);
	if (readCall(cursor)) return 'call';
	if (!NOT_PLAIN.test(cursor.rest)) cursor.takePadded(cursor.rest.length, 'prose', TEXTS.stepProse);
	return 'unknown';
}

/** Reads `code`, a line of a body without its indentation and its comment, as a step owned by `owner`. */
export function stepLine(code: string, owner: OwnerKind): LineExplanation {
	const cursor = new Cursor(code);
	const opens = readStep(cursor, owner);
	const fragments = cursor.finish();
	return { role: fragments.some((part) => part.explanation !== undefined) ? 'step' : 'unknown', fragments, opens };
}

/**
 * Reads `code`, a line under a `scenario` without its indentation and
 * its comment: a call of an operation of the component, with or
 * without the word `call`, and `-> <expected>` after it when it is
 * there, the expected result being prose or a literal of one word
 * (§12.5). A call of anything but the component itself is not a call
 * of a scenario, and is left unread.
 */
export function scenarioCallLine(code: string): LineExplanation {
	const cursor = new Cursor(code);
	const worded = cursor.peek(/^call\s+/);
	const target = CALL.exec(code.slice(worded?.length ?? 0))?.[1] ?? '';
	if ((target !== '' && target !== 'self') || callEnd(code.slice(worded?.length ?? 0)) < 0) return { role: 'unknown', fragments: cursor.finish(), opens: 'unknown' };
	if (worded !== undefined) {
		cursor.take(4, 'keyword', TEXTS.scenarioCall);
		cursor.space();
	}
	readCall(cursor);
	cursor.space();
	if (/^->\s+\S/.test(cursor.rest)) {
		cursor.take(2, 'sign', TEXTS.expectedArrow);
		cursor.space();
		const literal = cursor.rest.trim();
		if (cursor.rest.startsWith('~') || (!/\s/.test(literal) && !isReserved(literal))) readElement(cursor, TEXTS.expected, undefined, TEXTS.expectedProse);
	}
	return { role: 'step', fragments: cursor.finish(), opens: 'unknown' };
}
