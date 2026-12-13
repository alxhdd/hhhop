/**
 * Breaking a line into the rows of its figures. A line that is wider
 * than the panel is repeated in several rows, each with its own notes
 * and wires, so nothing has to be scrolled sideways and a wire never
 * runs through a row of text.
 */

import type { Fragment } from './types.mjs';
import { wireRoom } from './wires.mjs';

/**
 * Splits `fragments`, the fragments of a line, into rows no wider than
 * `width`. `measure` gives the width of a text; a row needs, besides
 * its text, the room of the wires of its fragments, `step` apart. A
 * row takes fragments while they fit and holds at least one that is
 * not whitespace, so a fragment wider than `width` has a row to
 * itself. No row starts or ends with whitespace, and whitespace alone
 * makes no row.
 */
export function figureRows(fragments: readonly Fragment[], width: number, measure: (text: string) => number, step: number): Fragment[][] {
	const rows: Fragment[][] = [];
	let row: Fragment[] = [];
	/** Whitespace met since the last fragment of the row; it joins the row only with a fragment after it. */
	let gap: Fragment[] = [];
	/** Number of fragments of the row that are not whitespace. */
	let count = 0;
	let taken = 0;
	for (const fragment of fragments) {
		if (fragment.kind === 'space') {
			if (count > 0) gap.push(fragment);
			continue;
		}
		const lead = gap.reduce((sum, part) => sum + measure(part.text), 0);
		const own = measure(fragment.text);
		if (count > 0 && taken + lead + own + wireRoom(count + 1, step) > width) {
			rows.push(row);
			row = [fragment];
			count = 1;
			taken = own;
		} else {
			row.push(...gap, fragment);
			count++;
			taken += lead + own;
		}
		gap = [];
	}
	if (count > 0) rows.push(row);
	return rows;
}
