/**
 * What the field needs to know of its text, without a DOM: which lines
 * are explained, which line the caret is in, which line a point is in.
 */

import { explain } from './source.mjs';
import type { Sheet } from './types.mjs';

/** How many lines of a source the field explains. */
export const MAX_LINES = 100;

/** The end of a line, in any of its three spellings. */
const LINE_END = /\r\n|\n|\r/;

/**
 * Reads `source` for the field: its first `limit` lines are explained,
 * the lines after them are kept as they stand.
 */
export function readSheet(source: string, limit: number = MAX_LINES): Sheet {
	const lines = source.split(LINE_END);
	if (lines.length <= limit) return { lines: explain(source), excess: [] };
	return { lines: explain(lines.slice(0, limit).join('\n')), excess: lines.slice(limit) };
}

/** Returns the index, counted from 0, of the line of `text` in which the position `caret` lies; lines end with `\n`. */
export function caretLine(text: string, caret: number): number {
	let line = 0;
	const end = Math.min(Math.max(caret, 0), text.length);
	for (let index = text.indexOf('\n'); index >= 0 && index < end; index = text.indexOf('\n', index + 1)) line++;
	return line;
}

/**
 * Returns the index, counted from 0, of the row in which a point lies
 * that is `offset` below the top of the first of `count` rows, each
 * `rowHeight` tall; `undefined` when the point is in none of them.
 */
export function rowAt(offset: number, rowHeight: number, count: number): number | undefined {
	if (!(rowHeight > 0) || offset < 0) return undefined;
	const row = Math.floor(offset / rowHeight);
	return row < count ? row : undefined;
}
