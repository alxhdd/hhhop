/**
 * Text effects: what a line shows at one moment while it is typed in
 * or settles out of random characters. Nothing here touches the DOM.
 */

import type { LineChange, Segment } from './types.mjs';

/** The characters a random one is drawn from. */
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789';
/** The characters a scramble replaces; all others show as themselves from the start, so the line keeps its shape. */
const SCRAMBLED = /[A-Za-z0-9]/;
/** Share of a scramble that passes before the first character settles. */
const SETTLE_START = 0.3;
/** How many colours a scramble draws from; the stylesheet gives each its look, as `data-tone` from 0 up. */
export const TONES = 6;

/** Draws one of the colours of a scramble with `random`, which returns numbers from 0 up to 1. */
function toneOf(random: () => number): number {
	return Math.floor(random() * TONES);
}

/** Joins neighbouring segments of one kind and one colour and drops the empty ones; a caret has no text and stays. */
function merge(segments: readonly Segment[]): Segment[] {
	const merged: Segment[] = [];
	for (const segment of segments) {
		const last = merged[merged.length - 1];
		if (segment.kind === 'caret') merged.push(segment);
		else if (segment.text === '') continue;
		else if (last && last.kind === segment.kind && last.tone === segment.tone) merged[merged.length - 1] = { ...last, text: last.text + segment.text };
		else merged.push(segment);
	}
	return merged;
}

/**
 * Splits the change of a line from `from` to `to` into what both share
 * at the start and at the end and what differs between. The
 * indentation of a new stretch counts as shared: it is neither typed
 * nor scrambled.
 */
export function changeOf(from: string, to: string): LineChange {
	let head = 0;
	while (head < from.length && head < to.length && from[head] === to[head]) head++;
	let tail = 0;
	while (tail < from.length - head && tail < to.length - head && from[from.length - 1 - tail] === to[to.length - 1 - tail]) tail++;
	const old = from.slice(head, from.length - tail);
	let fresh = to.slice(head, to.length - tail);
	if (old === '') {
		const indent = fresh.length - fresh.trimStart().length;
		head += indent;
		fresh = fresh.slice(indent);
	}
	return { head: to.slice(0, head), old, fresh, tail: to.slice(to.length - tail) };
}

/**
 * Returns what a line shows while the old stretch of `change` is being
 * selected, the way a pointer drags over it: the first `selected`
 * characters of the stretch are marked. With `caret` the moving end of
 * the selection is marked.
 */
export function picked(change: LineChange, selected: number, caret: boolean): Segment[] {
	const end = Math.min(Math.max(selected, 0), change.old.length);
	const segments: Segment[] = [{ kind: 'text', text: change.head }, { kind: 'selected', text: change.old.slice(0, end) }];
	if (caret) segments.push({ kind: 'caret', text: '' });
	segments.push({ kind: 'text', text: change.old.slice(end) + change.tail });
	return merge(segments);
}

/**
 * Returns what a line shows once the old stretch of `change` is
 * deleted and the first `written` characters of the new one are typed.
 * What is not written yet takes its room unseen, so the line has its
 * final layout from the first key. With `caret` the place of the next
 * key is marked.
 */
export function typed(change: LineChange, written: number, caret: boolean): Segment[] {
	const end = Math.min(Math.max(written, 0), change.fresh.length);
	const segments: Segment[] = [{ kind: 'text', text: change.head + change.fresh.slice(0, end) }];
	if (caret) segments.push({ kind: 'caret', text: '' });
	segments.push({ kind: 'pending', text: change.fresh.slice(end) }, { kind: 'text', text: change.tail });
	return merge(segments);
}

/**
 * Returns what a whole line that goes from a typed pane shows: `text`
 * as it was or, when `selected`, marked. A selected empty line shows a
 * marked space, the way an editor marks a selected line break. With
 * `caret` the end of the line is marked.
 */
export function erased(text: string, selected: boolean, caret: boolean): Segment[] {
	const segments: Segment[] = [selected ? { kind: 'selected', text: text === '' ? ' ' : text } : { kind: 'text', text }];
	if (caret) segments.push({ kind: 'caret', text: '' });
	return merge(segments);
}

/**
 * Returns, for every character of `text`, the share of a scramble after
 * which the character shows as itself. Characters settle roughly from
 * left to right; `random`, which returns numbers from 0 up to 1, makes
 * the order uneven.
 */
export function settleTimes(text: string, random: () => number): number[] {
	return Array.from({ length: text.length }, (_, index) => SETTLE_START + (1 - SETTLE_START) * (0.6 * (index / text.length) + 0.4 * random()));
}

/**
 * Returns what a line shows at the share `progress` of scrambling
 * `change`: the new stretch stands in place of the old one, and every
 * letter and digit of it that has not settled, by `times`, is a random
 * character drawn with `random`. Until the scramble is over every
 * character of the new stretch but the blank ones has a colour drawn
 * with `random` too, so the stretch catches the eye however short it
 * is; at `progress` 1 the line is plain text.
 */
export function scrambled(change: LineChange, times: readonly number[], progress: number, random: () => number): Segment[] {
	const segments: Segment[] = [{ kind: 'text', text: change.head }];
	for (let index = 0; index < change.fresh.length; index++) {
		const char = change.fresh.charAt(index);
		if (progress >= 1 || char.trim() === '') segments.push({ kind: 'text', text: char });
		else if (progress >= (times[index] ?? 0) || !SCRAMBLED.test(char)) segments.push({ kind: 'fresh', text: char, tone: toneOf(random) });
		else segments.push({ kind: 'flux', text: GLYPHS.charAt(Math.floor(random() * GLYPHS.length)), tone: toneOf(random) });
	}
	segments.push({ kind: 'text', text: change.tail });
	return merge(segments);
}

/**
 * Returns what a whole line that goes from a scrambled pane shows at
 * the share `progress` of dissolving: the letters and digits of `text`
 * turn into random characters drawn with `random`, the last ones
 * first, each at one minus its time in `times`, and each in a colour
 * drawn with `random` too.
 */
export function dissolved(text: string, times: readonly number[], progress: number, random: () => number): Segment[] {
	const segments: Segment[] = [];
	for (let index = 0; index < text.length; index++) {
		const char = text.charAt(index);
		if (progress < 1 - (times[index] ?? 0) || !SCRAMBLED.test(char)) segments.push({ kind: 'text', text: char });
		else segments.push({ kind: 'flux', text: GLYPHS.charAt(Math.floor(random() * GLYPHS.length)), tone: toneOf(random) });
	}
	return merge(segments);
}
