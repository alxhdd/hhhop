/**
 * Reading a type expression: names of types, `[]`, `?`, `|` and type
 * arguments in `<` `>`. An expression with anything else in it, or
 * with these out of order, is not recognised as a whole: half an
 * explanation of a type would mislead.
 */

import { fragment } from './cursor.mjs';
import { COMMON_TYPES, RESERVED_WORDS, TEXTS } from './texts.mjs';
import type { Entry, Fragment } from './types.mjs';

/** One token of a type expression: whitespace, `[]`, a word or a sign. */
const TOKEN = /\s+|\[\]|[A-Za-z_][A-Za-z0-9_]*|[?|<>,]/y;

/** Whether `word` is one of the words that cannot be names. */
export function isReserved(word: string): boolean {
	return RESERVED_WORDS.has(word);
}

/** Returns the explanation of `word` standing as a type, or `undefined` when the word is not known to be one. */
function typeWord(word: string): Entry | undefined {
	if (isReserved(word)) return undefined;
	return COMMON_TYPES.get(word) ?? (/^[A-Z]/.test(word) ? TEXTS.typeReference : undefined);
}

/** Returns `text` as one fragment that is not recognised, with the whitespace on either end of it apart. */
export function unrecognised(text: string): Fragment[] {
	const core = text.trim();
	const leading = text.length - text.trimStart().length;
	const parts = [fragment(text.slice(0, leading), 'space'), fragment(core, 'unknown'), fragment(text.slice(leading + core.length), 'space')];
	return parts.filter((part) => part.text !== '');
}

/**
 * Returns the fragments of the type expression `text`; whitespace
 * around and within it becomes `space` fragments. The fragments
 * joined give `text`.
 */
export function typeFragments(text: string): Fragment[] {
	const out: Fragment[] = [];
	let position = 0;
	let depth = 0;
	/** Whether a type name is what must come next. */
	let wantsName = true;
	while (position < text.length) {
		TOKEN.lastIndex = position;
		const token = TOKEN.exec(text)?.[0];
		if (token === undefined) return unrecognised(text);
		position += token.length;
		if (token.trim() === '') {
			out.push(fragment(token, 'space'));
			continue;
		}
		if (token === '[]' || token === '?') {
			if (wantsName) return unrecognised(text);
			out.push(fragment(token, 'sign', token === '?' ? TEXTS.optional : TEXTS.arrayOf));
		} else if (token === '|') {
			if (wantsName) return unrecognised(text);
			out.push(fragment(token, 'sign', TEXTS.union));
			wantsName = true;
		} else if (token === '<') {
			if (wantsName || out[out.length - 1]?.kind !== 'type') return unrecognised(text);
			out.push(fragment(token, 'sign', TEXTS.typeArguments));
			depth++;
			wantsName = true;
		} else if (token === '>') {
			if (wantsName || depth === 0) return unrecognised(text);
			out.push(fragment(token, 'sign', TEXTS.typeArguments));
			depth--;
		} else if (token === ',') {
			if (wantsName || depth === 0) return unrecognised(text);
			out.push(fragment(token, 'sign', TEXTS.typeArgumentComma));
			wantsName = true;
		} else {
			const entry = typeWord(token);
			if (!wantsName || entry === undefined) return unrecognised(text);
			out.push(fragment(token, 'type', entry));
			wantsName = false;
		}
	}
	return wantsName || depth !== 0 ? unrecognised(text) : out;
}
